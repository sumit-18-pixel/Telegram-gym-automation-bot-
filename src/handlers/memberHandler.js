// src/handlers/memberHandler.js
import { sendMessage } from '../telegram/api.js';
import {
  getPlanSelectionKeyboard,
  getJoiningDateKeyboard,
  getFeeKeyboard,
  getPaymentAmountKeyboard,
  getPaymentModeKeyboard,
  getConfirmKeyboard,
  getMemberProfileKeyboard,
  getPaginationKeyboard,
  getCancelKeyboard
} from '../telegram/keyboards.js';
import { t } from '../locales/index.js';
import { validateName, validateMobile, validateAmount, validateDate } from '../utils/validator.js';
import { inrToPaise, formatINR, calculateBalance } from '../utils/currency.js';
import { getTodayIST, addMonths, formatDisplayDate } from '../utils/date.js';
import { MemberService } from '../services/memberService.js';

export class MemberHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
    this.memberService = new MemberService(db);
  }

  // ==========================================================================
  // ADD MEMBER WIZARD
  // ==========================================================================

  /**
   * Start Add Member Flow
   */
  async startAddMember(chatId, telegramId, authCtx) {
    const lang = authCtx.language;
    await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'NAME', {});

    return sendMessage(this.botToken, chatId, t('step_name', lang), {
      reply_markup: getCancelKeyboard(lang)
    });
  }

  /**
   * Process step in Add Member wizard
   */
  async processAddMemberStep(chatId, telegramId, text, authCtx, conv) {
    const lang = authCtx.language;
    const step = conv.step;
    const data = conv.data || {};

    if (step === 'NAME') {
      const validName = validateName(text);
      if (!validName) {
        return sendMessage(this.botToken, chatId, t('error_invalid_name', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      data.fullName = validName;
      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'MOBILE', data);

      return sendMessage(this.botToken, chatId, t('step_mobile', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    if (step === 'MOBILE') {
      const validMobile = validateMobile(text);
      if (!validMobile) {
        return sendMessage(this.botToken, chatId, t('error_invalid_mobile', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      // Check duplicate mobile in same gym
      const existing = await this.db.checkDuplicateMobile(authCtx.gymId, validMobile);
      if (existing) {
        return sendMessage(
          this.botToken,
          chatId,
          t('error_duplicate_mobile', lang, { mobile: validMobile }),
          { reply_markup: getCancelKeyboard(lang) }
        );
      }

      data.mobile = validMobile;
      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'PLAN', data);

      // Fetch plans for this gym
      const plans = await this.db.getPlansByGym(authCtx.gymId);
      return sendMessage(this.botToken, chatId, t('step_plan', lang), {
        reply_markup: getPlanSelectionKeyboard(plans, lang)
      });
    }

    if (step === 'START_DATE') {
      const validDate = validateDate(text);
      if (!validDate) {
        return sendMessage(
          this.botToken,
          chatId,
          '❌ Please enter a valid date in `YYYY-MM-DD` format (or click Today):',
          { reply_markup: getJoiningDateKeyboard(lang) }
        );
      }

      data.startDate = validDate;
      data.endDate = addMonths(validDate, data.durationMonths);
      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'FEE', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_fee', lang, { fee: formatINR(data.standardFeePaise) }),
        { reply_markup: getFeeKeyboard(data.standardFeePaise, lang) }
      );
    }

    if (step === 'FEE') {
      const validAmt = validateAmount(text);
      if (validAmt === null) {
        return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      data.totalFeePaise = inrToPaise(validAmt);
      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'PAID', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_paid', lang, { fee: formatINR(data.totalFeePaise) }),
        { reply_markup: getPaymentAmountKeyboard(data.totalFeePaise, lang) }
      );
    }

    if (step === 'PAID') {
      const validAmt = validateAmount(text);
      if (validAmt === null) {
        return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      data.paidFeePaise = inrToPaise(validAmt);

      if (data.paidFeePaise > 0) {
        await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'PAYMENT_MODE', data);
        return sendMessage(
          this.botToken,
          chatId,
          t('step_payment_mode', lang, { amount: formatINR(data.paidFeePaise) }),
          { reply_markup: getPaymentModeKeyboard(lang) }
        );
      } else {
        data.paymentMode = 'none';
        return this.showMemberConfirmation(chatId, telegramId, authCtx, data);
      }
    }
  }

  /**
   * Handle Callback Query buttons for Add Member flow
   */
  async handleAddMemberCallback(chatId, telegramId, dataKey, authCtx, conv) {
    const lang = authCtx.language;
    const data = conv.data || {};

    // Plan selection button
    if (dataKey.startsWith('plan_select:')) {
      const planId = parseInt(dataKey.split(':')[1], 10);
      const plan = await this.db.getPlanById(authCtx.gymId, planId);
      if (!plan) return;

      data.planId = plan.id;
      data.planName = plan.name;
      data.durationMonths = plan.duration_months;
      data.standardFeePaise = plan.price_paise;
      data.totalFeePaise = plan.price_paise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'START_DATE', data);

      return sendMessage(this.botToken, chatId, t('step_joining_date', lang), {
        reply_markup: getJoiningDateKeyboard(lang)
      });
    }

    // Joining date quick button: Today
    if (dataKey === 'date_select:today') {
      const today = getTodayIST();
      data.startDate = today;
      data.endDate = addMonths(today, data.durationMonths);

      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'FEE', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_fee', lang, { fee: formatINR(data.standardFeePaise) }),
        { reply_markup: getFeeKeyboard(data.standardFeePaise, lang) }
      );
    }

    // Fee quick button: Keep standard fee
    if (dataKey.startsWith('fee_select:')) {
      const feePaise = parseInt(dataKey.split(':')[1], 10);
      data.totalFeePaise = feePaise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'PAID', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_paid', lang, { fee: formatINR(data.totalFeePaise) }),
        { reply_markup: getPaymentAmountKeyboard(data.totalFeePaise, lang) }
      );
    }

    // Paid amount selection buttons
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
        await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'PAYMENT_MODE', data);
        return sendMessage(
          this.botToken,
          chatId,
          t('step_payment_mode', lang, { amount: formatINR(paidPaise) }),
          { reply_markup: getPaymentModeKeyboard(lang) }
        );
      } else {
        data.paymentMode = 'none';
        return this.showMemberConfirmation(chatId, telegramId, authCtx, data);
      }
    }

    // Payment mode selection
    if (dataKey.startsWith('mode_select:')) {
      const mode = dataKey.split(':')[1];
      data.paymentMode = mode;
      return this.showMemberConfirmation(chatId, telegramId, authCtx, data);
    }

    // Final confirmation & save
    if (dataKey === 'confirm:save_member') {
      const result = await this.db.createMemberWithSubscription({
        gymId: authCtx.gymId,
        fullName: data.fullName,
        mobile: data.mobile,
        joiningDate: data.startDate,
        planId: data.planId,
        planName: data.planName,
        durationMonths: data.durationMonths,
        endDate: data.endDate,
        totalFeePaise: data.totalFeePaise,
        paidFeePaise: data.paidFeePaise || 0,
        paymentMode: data.paymentMode || 'cash',
        recordedByTelegramId: telegramId
      });

      await this.db.clearConversation(telegramId);

      const balance = formatINR(calculateBalance(data.totalFeePaise, data.paidFeePaise));

      const successMsg = t('member_added_success', lang, {
        code: result.memberCode,
        name: data.fullName,
        mobile: data.mobile,
        end_date: formatDisplayDate(data.endDate),
        balance: balance
      });

      return sendMessage(this.botToken, chatId, successMsg, {
        reply_markup: getMemberProfileKeyboard(result.memberId, lang)
      });
    }
  }

  /**
   * Display confirmation screen before saving
   */
  async showMemberConfirmation(chatId, telegramId, authCtx, data) {
    const lang = authCtx.language;
    await this.db.setConversation(telegramId, authCtx.gymId, 'ADD_MEMBER', 'CONFIRM', data);

    const balance = formatINR(calculateBalance(data.totalFeePaise, data.paidFeePaise));
    const modeLabel = data.paymentMode && data.paymentMode !== 'none'
      ? t(`btn_${data.paymentMode}`, lang)
      : t('btn_zero_amount', lang);

    const text = `${t('confirm_member_title', lang)}\n\n${t('confirm_member_body', lang, {
      name: data.fullName,
      mobile: data.mobile,
      plan: data.planName,
      duration: data.durationMonths,
      start_date: formatDisplayDate(data.startDate),
      end_date: formatDisplayDate(data.endDate),
      total_fee: formatINR(data.totalFeePaise),
      paid_fee: formatINR(data.paidFeePaise || 0),
      balance: balance,
      mode: modeLabel
    })}`;

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: getConfirmKeyboard('save_member', lang)
    });
  }

  // ==========================================================================
  // ALL MEMBERS (PAGINATED)
  // ==========================================================================

  async renderAllMembers(chatId, authCtx, page = 1) {
    const lang = authCtx.language;
    const result = await this.db.listMembers(authCtx.gymId, { page, limit: 5 });

    if (result.members.length === 0) {
      return sendMessage(this.botToken, chatId, '📋 No members found in your gym yet.\nTap *Add New Member* to add one!', {
        reply_markup: {
          inline_keyboard: [
            [{ text: t('btn_add_member', lang), callback_data: 'action:add_member' }],
            [{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]
          ]
        }
      });
    }

    const title = `${t('all_members_title', lang, { total: result.total })}\n${t('page_indicator', lang, { page: result.page, totalPages: result.totalPages })}\n`;
    
    const inlineKeyboard = result.members.map(m => {
      const statusIcon = m.status === 'active' ? '🟢' : (m.status === 'expired' ? '🔴' : '⚪');
      return [
        {
          text: `${statusIcon} ${m.full_name} (${m.member_code})`,
          callback_data: `member_view:${m.id}`
        }
      ];
    });

    // Add pagination controls
    const navRow = [];
    if (result.page > 1) {
      navRow.push({ text: t('btn_prev', lang), callback_data: `members_page:${result.page - 1}` });
    }
    if (result.page < result.totalPages) {
      navRow.push({ text: t('btn_next', lang), callback_data: `members_page:${result.page + 1}` });
    }
    if (navRow.length > 0) inlineKeyboard.push(navRow);
    inlineKeyboard.push([{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]);

    return sendMessage(this.botToken, chatId, title, {
      reply_markup: { inline_keyboard: inlineKeyboard }
    });
  }

  // ==========================================================================
  // SEARCH MEMBERS
  // ==========================================================================

  async startSearchMember(chatId, telegramId, authCtx) {
    const lang = authCtx.language;
    await this.db.setConversation(telegramId, authCtx.gymId, 'SEARCH_MEMBER', 'INPUT', {});

    return sendMessage(this.botToken, chatId, t('search_prompt', lang), {
      reply_markup: getCancelKeyboard(lang)
    });
  }

  async processSearchInput(chatId, telegramId, query, authCtx) {
    const lang = authCtx.language;
    await this.db.clearConversation(telegramId);

    const members = await this.db.searchMembers(authCtx.gymId, query, 8);

    if (members.length === 0) {
      return sendMessage(this.botToken, chatId, t('no_members_found', lang, { query }), {
        reply_markup: {
          inline_keyboard: [
            [{ text: t('btn_search_member', lang), callback_data: 'action:search_member' }],
            [{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]
          ]
        }
      });
    }

    const title = `${t('search_results_title', lang, { count: members.length })}\nTap a member to view full details:`;
    const keyboard = members.map(m => [
      {
        text: `👤 ${m.full_name} (${m.member_code}) - ${m.mobile}`,
        callback_data: `member_view:${m.id}`
      }
    ]);
    keyboard.push([{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]);

    return sendMessage(this.botToken, chatId, title, {
      reply_markup: { inline_keyboard: keyboard }
    });
  }

  // ==========================================================================
  // VIEW MEMBER PROFILE & ACTIONS
  // ==========================================================================

  async viewMemberProfile(chatId, memberId, authCtx) {
    const lang = authCtx.language;
    const member = await this.db.getMemberProfile(authCtx.gymId, memberId);

    if (!member) {
      return sendMessage(this.botToken, chatId, '❌ Member not found.', {
        reply_markup: {
          inline_keyboard: [[{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]]
        }
      });
    }

    const card = this.memberService.formatMemberCard(member, lang);
    return sendMessage(this.botToken, chatId, `${card.title}\n\n${card.body}`, {
      reply_markup: getMemberProfileKeyboard(member.id, lang)
    });
  }

  async archiveMember(chatId, telegramId, memberId, authCtx) {
    const lang = authCtx.language;
    const member = await this.db.getMemberProfile(authCtx.gymId, memberId);
    if (!member) return;

    await this.db.archiveMember(authCtx.gymId, memberId, telegramId);

    return sendMessage(
      this.botToken,
      chatId,
      t('member_archived_success', lang, { code: member.member_code }),
      {
        reply_markup: {
          inline_keyboard: [[{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]]
        }
      }
    );
  }

  // ==========================================================================
  // EXPIRING MEMBERSHIPS
  // ==========================================================================

  async renderExpiringMembers(chatId, authCtx) {
    const lang = authCtx.language;
    const today = getTodayIST();
    const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Subscriptions expiring in next 7 days or already expired
    const pastDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const expiring = await this.db.getExpiringSubscriptions(authCtx.gymId, pastDate, in7Days);

    if (expiring.length === 0) {
      return sendMessage(this.botToken, chatId, t('no_expiring_members', lang), {
        reply_markup: {
          inline_keyboard: [[{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]]
        }
      });
    }

    const title = `${t('expiring_title', lang)} (${expiring.length}):\n`;
    const keyboard = expiring.map(sub => {
      const isPast = sub.end_date < today;
      const icon = isPast ? '🔴' : '🟡';
      return [
        {
          text: `${icon} ${sub.full_name} - Exp: ${formatDisplayDate(sub.end_date)}`,
          callback_data: `member_view:${sub.member_id}`
        }
      ];
    });

    keyboard.push([{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]);

    return sendMessage(this.botToken, chatId, title, {
      reply_markup: { inline_keyboard: keyboard }
    });
  }
}
