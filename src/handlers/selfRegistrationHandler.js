// src/handlers/selfRegistrationHandler.js
import { sendMessage, sendPhoto } from '../telegram/api.js';
import {
  getCancelKeyboard,
  getFeeKeyboard,
  getPaymentAmountKeyboard,
  getPaymentModeKeyboard,
  getConfirmKeyboard,
  getMemberProfileKeyboard,
  getMemberShareContactKeyboard,
  getSelfRegPlanKeyboard,
  getSelfRegConfirmKeyboard,
  getPendingRegOwnerActionKeyboard,
  getPendingRegistrationsListKeyboard
} from '../telegram/keyboards.js';
import { validateName, validateMobile, validateAmount } from '../utils/validator.js';
import { inrToPaise, formatINR, calculateBalance } from '../utils/currency.js';
import { getTodayIST, addMonths, formatDisplayDate } from '../utils/date.js';
import { t } from '../locales/index.js';

export class SelfRegistrationHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   * @param {import('./memberPortalHandler.js').MemberPortalHandler} memberPortalHandler
   */
  constructor(db, botToken, memberPortalHandler) {
    this.db = db;
    this.botToken = botToken;
    this.memberPortalHandler = memberPortalHandler;
  }

  // ==========================================================================
  // 1. FRONT DESK QR CODE DISPLAY (For Gym Owners / Staff)
  // ==========================================================================

  /**
   * Render Gym Front Desk QR Code
   */
  async renderGymQrCode(chatId, gym, lang = 'en') {
    if (!gym) {
      return sendMessage(this.botToken, chatId, t('error_generic', lang));
    }

    const link = `https://t.me/gym_automation_bot?start=join_${gym.id}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(link)}`;
    const caption = t('qr_caption', lang, { gym_name: gym.name, link });

    const keyboard = {
      inline_keyboard: [
        [{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]
      ]
    };

    return sendPhoto(this.botToken, chatId, qrUrl, caption, {
      reply_markup: keyboard
    });
  }

  // ==========================================================================
  // 2. MEMBER SELF-REGISTRATION WIZARD (For Customers Scanning QR)
  // ==========================================================================

  /**
   * Entrypoint when a customer scans QR code (deep link /start join_<gym_id>)
   */
  async startSelfRegistration(chatId, telegramId, gymId, lang = 'en') {
    const gym = await this.db.getGymById(gymId);
    if (!gym) {
      return sendMessage(this.botToken, chatId, '❌ Gym not found. Please verify the QR code with front desk.');
    }

    if (gym.status !== 'active') {
      return sendMessage(this.botToken, chatId, t('gym_suspended', lang));
    }

    // If a gym staff member scans their own QR code, provide informative guide
    const staffUser = await this.db.getUserByTelegramId(telegramId);
    if (staffUser && staffUser.gym_id === gymId) {
      return sendMessage(
        this.botToken,
        chatId,
        `📲 *Front Desk QR Code Link*\n\nYou are logged in as staff for *${gym.name}*.\n\nTo test customer self-registration, open this link with a separate Telegram account or a customer's phone:\nhttps://t.me/gym_automation_bot?start=join_${gym.id}`,
        {
          reply_markup: {
            inline_keyboard: [[{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]]
          }
        }
      );
    }

    // Check if user is already an active member of this gym
    const existingMember = await this.db.getMemberByTelegramId(telegramId);
    if (existingMember && existingMember.gym_id === gymId && existingMember.status === 'active') {
      await sendMessage(
        this.botToken,
        chatId,
        `ℹ️ You are already registered as an active member of *${gym.name}*! Here is your Digital Pass:`
      );
      return this.memberPortalHandler.renderMemberCard(chatId, existingMember, lang);
    }

    // Check if user already has an active pending registration
    const pending = await this.db.getPendingRegistrationByTelegram(gymId, telegramId);
    if (pending) {
      const text = t('self_reg_pending_view', lang, {
        gym_name: gym.name,
        name: pending.full_name,
        mobile: pending.mobile,
        plan: pending.requested_plan_name || 'Membership'
      });
      return sendMessage(this.botToken, chatId, text, {
        reply_markup: {
          inline_keyboard: [[{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]]
        }
      });
    }

    // Start Step 1: Full Name
    await this.db.setConversation(telegramId, gymId, 'SELF_REG_NAME', 'NAME', {
      gymId,
      gymName: gym.name
    });

    return sendMessage(
      this.botToken,
      chatId,
      t('self_reg_welcome', lang, { gym_name: gym.name }),
      { reply_markup: getCancelKeyboard(lang) }
    );
  }

  /**
   * Process Name Step
   */
  async processNameStep(chatId, telegramId, text, lang, conv) {
    const validName = validateName(text);
    if (!validName) {
      return sendMessage(this.botToken, chatId, t('error_invalid_name', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    const data = conv.data || {};
    data.fullName = validName;

    await this.db.setConversation(telegramId, data.gymId, 'SELF_REG_MOBILE', 'MOBILE', data);

    return sendMessage(
      this.botToken,
      chatId,
      t('self_reg_mobile_prompt', lang),
      { reply_markup: getMemberShareContactKeyboard(lang) }
    );
  }

  /**
   * Process Mobile Step (Text or shared contact)
   */
  async processMobileStep(chatId, telegramId, rawInput, lang, conv) {
    let cleaned = String(rawInput || '').replace(/\D/g, '');
    if (cleaned.length === 12 && cleaned.startsWith('91')) {
      cleaned = cleaned.substring(2);
    } else if (cleaned.length === 11 && cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }

    if (!validateMobile(cleaned)) {
      return sendMessage(this.botToken, chatId, t('error_invalid_mobile', lang), {
        reply_markup: getMemberShareContactKeyboard(lang)
      });
    }

    const data = conv.data || {};

    // Check duplicate mobile in same gym
    const duplicate = await this.db.checkDuplicateMobile(data.gymId, cleaned);
    if (duplicate) {
      return sendMessage(
        this.botToken,
        chatId,
        t('error_duplicate_mobile', lang, { mobile: cleaned }),
        { reply_markup: getCancelKeyboard(lang) }
      );
    }

    data.mobile = cleaned;

    // Fetch active plans for this gym
    const plans = await this.db.getPlansByGym(data.gymId);
    if (!plans || plans.length === 0) {
      return sendMessage(
        this.botToken,
        chatId,
        '⚠️ No membership plans are currently active for this gym. Please speak with the front desk staff.',
        { reply_markup: getCancelKeyboard(lang) }
      );
    }

    await this.db.setConversation(telegramId, data.gymId, 'SELF_REG_PLAN', 'SELECT_PLAN', data);

    return sendMessage(
      this.botToken,
      chatId,
      t('self_reg_plan_prompt', lang),
      { reply_markup: getSelfRegPlanKeyboard(plans, lang) }
    );
  }

  /**
   * Handle Plan Selection
   */
  async handlePlanSelect(chatId, telegramId, planId, lang, conv) {
    const data = conv.data || {};
    const plan = await this.db.getPlanById(data.gymId, planId);
    if (!plan) return;

    data.planId = plan.id;
    data.planName = plan.name;
    data.durationMonths = plan.duration_months;
    data.standardFeePaise = plan.price_paise;

    await this.db.setConversation(telegramId, data.gymId, 'SELF_REG_CONFIRM', 'CONFIRM', data);

    const body = t('self_reg_confirm_body', lang, {
      name: data.fullName,
      mobile: data.mobile,
      plan: data.planName,
      duration: data.durationMonths,
      fee: formatINR(data.standardFeePaise),
      gym_name: data.gymName
    });

    const text = `${t('self_reg_confirm_title', lang)}\n\n${body}`;

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: getSelfRegConfirmKeyboard(lang)
    });
  }

  /**
   * Final Customer Submission
   */
  async submitRegistration(chatId, telegramId, lang, conv) {
    const data = conv.data || {};

    // Final check for duplicate mobile or pending
    const duplicate = await this.db.checkDuplicateMobile(data.gymId, data.mobile);
    if (duplicate) {
      return sendMessage(
        this.botToken,
        chatId,
        t('error_duplicate_mobile', lang, { mobile: data.mobile }),
        { reply_markup: getCancelKeyboard(lang) }
      );
    }

    const pending = await this.db.getPendingRegistrationByTelegram(data.gymId, telegramId);
    if (pending) {
      await this.db.clearConversation(telegramId);
      return sendMessage(this.botToken, chatId, t('self_reg_pending_view', lang, {
        gym_name: data.gymName,
        name: pending.full_name,
        mobile: pending.mobile,
        plan: pending.plan_name
      }));
    }

    // Insert pending registration
    const pendingReg = await this.db.createPendingRegistration({
      gymId: data.gymId,
      telegramId: telegramId,
      fullName: data.fullName,
      mobile: data.mobile,
      planId: data.planId,
      planName: data.planName,
      durationMonths: data.durationMonths,
      standardFeePaise: data.standardFeePaise
    });

    await this.db.clearConversation(telegramId);

    // Send confirmation to applicant
    await sendMessage(
      this.botToken,
      chatId,
      t('self_reg_submitted', lang, { gym_name: data.gymName })
    );

    // Notify Gym Owner / Managers
    const gym = await this.db.getGymById(data.gymId);
    if (gym && gym.owner_telegram_id) {
      const ownerUser = await this.db.getUserByTelegramId(gym.owner_telegram_id);
      const ownerLang = ownerUser?.language || 'en';

      const alertMsg = t('owner_alert_new_self_reg', ownerLang, {
        gym_name: gym.name,
        name: data.fullName,
        mobile: data.mobile,
        plan: data.planName,
        duration: data.durationMonths,
        fee: formatINR(data.standardFeePaise)
      });

      await sendMessage(this.botToken, gym.owner_telegram_id, alertMsg, {
        reply_markup: getPendingRegOwnerActionKeyboard(pendingReg.id, ownerLang)
      });
    }
  }

  // ==========================================================================
  // 3. OWNER FEE COLLECTION & ACTIVATION WIZARD
  // ==========================================================================

  /**
   * Owner clicks [ 💰 Collect Fee & Activate ]
   */
  async startOwnerApproval(chatId, ownerTelegramId, regId, authCtx) {
    const lang = authCtx.language || 'en';
    const reg = await this.db.getPendingRegistrationById(regId);

    if (!reg || reg.status !== 'pending') {
      return sendMessage(this.botToken, chatId, 'ℹ️ This registration request has already been processed or cancelled.');
    }

    if (reg.gym_id !== authCtx.gymId && !authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, '⛔ Unauthorized access to this registration.');
    }

    const plan = await this.db.getPlanById(reg.gym_id, reg.plan_id);

    const data = {
      regId: reg.id,
      gymId: reg.gym_id,
      memberTelegramId: reg.telegram_id,
      fullName: reg.full_name,
      mobile: reg.mobile,
      planId: plan ? plan.id : reg.plan_id,
      planName: plan ? plan.name : reg.plan_name,
      durationMonths: plan ? plan.duration_months : reg.duration_months,
      standardFeePaise: reg.standard_fee_paise,
      totalFeePaise: reg.standard_fee_paise
    };

    await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_FEE', 'FEE', data);

    return sendMessage(
      this.botToken,
      chatId,
      t('step_fee', lang, { fee: formatINR(reg.standard_fee_paise) }),
      { reply_markup: getFeeKeyboard(reg.standard_fee_paise, lang) }
    );
  }

  /**
   * Owner types custom fee
   */
  async processOwnerFeeStep(chatId, ownerTelegramId, text, authCtx, conv) {
    const lang = authCtx.language || 'en';
    const validAmt = validateAmount(text);
    if (validAmt === null) {
      return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    conv.data.totalFeePaise = inrToPaise(validAmt);
    await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_PAID', 'PAID', conv.data);

    return sendMessage(
      this.botToken,
      chatId,
      t('step_paid', lang, { fee: formatINR(conv.data.totalFeePaise) }),
      { reply_markup: getPaymentAmountKeyboard(conv.data.totalFeePaise, lang) }
    );
  }

  /**
   * Owner types custom paid amount
   */
  async processOwnerPaidStep(chatId, ownerTelegramId, text, authCtx, conv) {
    const lang = authCtx.language || 'en';
    const validAmt = validateAmount(text);
    if (validAmt === null) {
      return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    conv.data.paidFeePaise = inrToPaise(validAmt);

    if (conv.data.paidFeePaise > 0) {
      await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_MODE', 'MODE', conv.data);
      return sendMessage(
        this.botToken,
        chatId,
        t('step_payment_mode', lang, { amount: formatINR(conv.data.paidFeePaise) }),
        { reply_markup: getPaymentModeKeyboard(lang) }
      );
    } else {
      conv.data.paymentMode = 'none';
      return this.showOwnerApprovalConfirmation(chatId, ownerTelegramId, authCtx, conv.data);
    }
  }

  /**
   * Handle Owner Approval Buttons (Fee keep, Paid amounts, Mode, Confirm)
   */
  async handleOwnerApprovalCallback(chatId, ownerTelegramId, dataKey, authCtx, conv) {
    const lang = authCtx.language || 'en';
    const data = conv.data || {};

    // Keep fee button
    if (dataKey.startsWith('fee_select:')) {
      const feePaise = parseInt(dataKey.split(':')[1], 10);
      data.totalFeePaise = feePaise;

      await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_PAID', 'PAID', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_paid', lang, { fee: formatINR(data.totalFeePaise) }),
        { reply_markup: getPaymentAmountKeyboard(data.totalFeePaise, lang) }
      );
    }

    // Paid amount buttons
    if (dataKey.startsWith('paid_select:')) {
      const val = dataKey.split(':')[1];
      if (val === 'custom') {
        return sendMessage(
          this.botToken,
          chatId,
          '💵 Please type the custom amount received in ₹ (e.g. 500):',
          { reply_markup: getCancelKeyboard(lang) }
        );
      }

      const paidPaise = parseInt(val, 10);
      data.paidFeePaise = paidPaise;

      if (paidPaise > 0) {
        await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_MODE', 'MODE', data);
        return sendMessage(
          this.botToken,
          chatId,
          t('step_payment_mode', lang, { amount: formatINR(paidPaise) }),
          { reply_markup: getPaymentModeKeyboard(lang) }
        );
      } else {
        data.paymentMode = 'none';
        return this.showOwnerApprovalConfirmation(chatId, ownerTelegramId, authCtx, data);
      }
    }

    // Payment mode button
    if (dataKey.startsWith('mode_select:')) {
      const mode = dataKey.split(':')[1];
      data.paymentMode = mode;
      return this.showOwnerApprovalConfirmation(chatId, ownerTelegramId, authCtx, data);
    }

    // Final confirmation & member activation
    if (dataKey === 'confirm:activate_self_reg') {
      const today = getTodayIST();
      const endDate = addMonths(today, data.durationMonths);

      const result = await this.db.createMemberWithSubscription({
        gymId: data.gymId,
        fullName: data.fullName,
        mobile: data.mobile,
        telegramId: data.memberTelegramId || null,
        joiningDate: today,
        planId: data.planId,
        planName: data.planName,
        durationMonths: data.durationMonths,
        endDate: endDate,
        totalFeePaise: data.totalFeePaise,
        paidFeePaise: data.paidFeePaise || 0,
        paymentMode: data.paymentMode || 'cash',
        recordedByTelegramId: ownerTelegramId
      });

      // Update pending registration record
      await this.db.updatePendingRegistrationStatus(data.regId, 'approved');
      await this.db.clearConversation(ownerTelegramId);

      const balance = formatINR(calculateBalance(data.totalFeePaise, data.paidFeePaise || 0));

      const successMsg = t('member_added_success', lang, {
        code: result.memberCode,
        name: data.fullName,
        mobile: data.mobile,
        end_date: formatDisplayDate(endDate),
        balance: balance
      });

      await sendMessage(this.botToken, chatId, successMsg, {
        reply_markup: getMemberProfileKeyboard(result.memberId, lang)
      });

      // Notify Member and Deliver Digital Pass
      if (data.memberTelegramId) {
        const memberUser = await this.db.getUserByTelegramId(data.memberTelegramId);
        const memberLang = memberUser?.language || 'en';

        await sendMessage(
          this.botToken,
          data.memberTelegramId,
          t('member_reg_activated', memberLang, {
            name: data.fullName,
            gym_name: authCtx.gymName || 'the Gym'
          })
        );

        const fullMember = await this.db.getMemberById(data.gymId, result.memberId);
        if (fullMember) {
          await this.memberPortalHandler.renderMemberCard(data.memberTelegramId, fullMember, memberLang);
        }
      }
    }
  }

  /**
   * Display Owner Confirmation Screen
   */
  async showOwnerApprovalConfirmation(chatId, ownerTelegramId, authCtx, data) {
    const lang = authCtx.language || 'en';
    const balance = calculateBalance(data.totalFeePaise, data.paidFeePaise || 0);

    const confirmText = `${t('confirm_member_title', lang)}\n\n` +
      `👤 *${t('lbl_name', lang)}:* ${data.fullName}\n` +
      `📱 *${t('lbl_mobile', lang)}:* ${data.mobile}\n` +
      `📦 *${t('lbl_plan', lang)}:* ${data.planName}\n` +
      `💰 *${t('lbl_fee', lang)}:* ${formatINR(data.totalFeePaise)}\n` +
      `💵 *${t('lbl_paid', lang)}:* ${formatINR(data.paidFeePaise || 0)}\n` +
      `⏳ *${t('lbl_balance', lang)}:* ${formatINR(balance)}\n` +
      `💳 *${t('lbl_mode', lang)}:* ${data.paymentMode.toUpperCase()}`;

    await this.db.setConversation(ownerTelegramId, authCtx.gymId, 'APPROVE_REG_CONFIRM', 'CONFIRM', data);

    return sendMessage(this.botToken, chatId, confirmText, {
      reply_markup: getConfirmKeyboard('activate_self_reg', lang)
    });
  }

  /**
   * Owner clicks [ ❌ Reject / Cancel ]
   */
  async handleOwnerReject(chatId, ownerTelegramId, regId, authCtx) {
    const lang = authCtx.language || 'en';
    const reg = await this.db.getPendingRegistrationById(regId);
    if (!reg) return;

    if (reg.gym_id !== authCtx.gymId && !authCtx.isPlatformAdmin) return;

    await this.db.updatePendingRegistrationStatus(regId, 'rejected');

    await sendMessage(
      this.botToken,
      chatId,
      t('owner_reg_rejected', lang, { name: reg.full_name })
    );

    if (reg.telegram_id) {
      const memberUser = await this.db.getUserByTelegramId(reg.telegram_id);
      const memberLang = memberUser?.language || 'en';
      await sendMessage(
        this.botToken,
        reg.telegram_id,
        t('member_reg_rejected', memberLang, { gym_name: authCtx.gymName || 'the gym' })
      );
    }
  }

  // ==========================================================================
  // 4. PENDING REGISTRATIONS QUEUE VIEW
  // ==========================================================================

  /**
   * List pending registrations for the gym
   */
  async listPendingRegistrations(chatId, authCtx) {
    const lang = authCtx.language || 'en';
    const list = await this.db.getPendingRegistrationsByGym(authCtx.gymId);

    if (!list || list.length === 0) {
      return sendMessage(this.botToken, chatId, t('no_pending_reg', lang), {
        reply_markup: {
          inline_keyboard: [[{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]]
        }
      });
    }

    const title = t('pending_reg_title', lang, { count: list.length });

    return sendMessage(this.botToken, chatId, title, {
      reply_markup: getPendingRegistrationsListKeyboard(list, lang)
    });
  }
}
