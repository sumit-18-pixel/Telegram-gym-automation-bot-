// src/handlers/renewHandler.js
import { sendMessage } from '../telegram/api.js';
import {
  getPlanSelectionKeyboard,
  getFeeKeyboard,
  getPaymentAmountKeyboard,
  getPaymentModeKeyboard,
  getConfirmKeyboard,
  getMemberProfileKeyboard,
  getCancelKeyboard
} from '../telegram/keyboards.js';
import { t } from '../locales/index.js';
import { validateAmount } from '../utils/validator.js';
import { inrToPaise, formatINR, calculateBalance } from '../utils/currency.js';
import { calculateRenewalDates, formatDisplayDate } from '../utils/date.js';

export class RenewHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Start Renewal: Ask to select / search member, or if memberId is given directly from member profile
   */
  async startRenewal(chatId, telegramId, authCtx, memberId = null) {
    const lang = authCtx.language;

    if (memberId) {
      return this.initiateMemberRenewal(chatId, telegramId, memberId, authCtx);
    }

    // Otherwise prompt user to search/select member to renew
    await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'SEARCH', {});

    return sendMessage(
      this.botToken,
      chatId,
      `🔄 *${t('renew_wizard_title', lang)}*\n\n${t('renew_select_member', lang)}\nEnter member name or mobile:`,
      { reply_markup: getCancelKeyboard(lang) }
    );
  }

  /**
   * Member selected: show plan options
   */
  async initiateMemberRenewal(chatId, telegramId, memberId, authCtx) {
    const lang = authCtx.language;
    const member = await this.db.getMemberProfile(authCtx.gymId, memberId);

    if (!member) {
      return sendMessage(this.botToken, chatId, '❌ Member not found.');
    }

    const data = {
      memberId: member.id,
      fullName: member.full_name,
      currentExpiry: member.end_date || null
    };

    await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'PLAN', data);

    const plans = await this.db.getPlansByGym(authCtx.gymId);
    const currentExpiryDisplay = member.end_date ? formatDisplayDate(member.end_date) : 'None';

    const text = t('renew_step_plan', lang, {
      name: member.full_name,
      current_expiry: currentExpiryDisplay
    });

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: getPlanSelectionKeyboard(plans, lang)
    });
  }

  /**
   * Process text input in renewal wizard
   */
  async processRenewStep(chatId, telegramId, text, authCtx, conv) {
    const lang = authCtx.language;
    const step = conv.step;
    const data = conv.data || {};

    if (step === 'SEARCH') {
      const members = await this.db.searchMembers(authCtx.gymId, text, 5);
      if (members.length === 0) {
        return sendMessage(this.botToken, chatId, t('no_members_found', lang, { query: text }), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      const keyboard = members.map(m => [
        {
          text: `🔄 ${m.full_name} (${m.member_code})`,
          callback_data: `member_renew:${m.id}`
        }
      ]);
      keyboard.push([{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]);

      return sendMessage(this.botToken, chatId, 'Select member to renew:', {
        reply_markup: { inline_keyboard: keyboard }
      });
    }

    if (step === 'FEE') {
      const validAmt = validateAmount(text);
      if (validAmt === null) {
        return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      data.totalFeePaise = inrToPaise(validAmt);
      await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'PAID', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('renew_step_paid', lang, { fee: formatINR(data.totalFeePaise) }),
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
        await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'PAYMENT_MODE', data);
        return sendMessage(
          this.botToken,
          chatId,
          t('step_payment_mode', lang, { amount: formatINR(data.paidFeePaise) }),
          { reply_markup: getPaymentModeKeyboard(lang) }
        );
      } else {
        data.paymentMode = 'none';
        return this.showRenewalConfirmation(chatId, telegramId, authCtx, data);
      }
    }
  }

  /**
   * Process callback query in renewal wizard
   */
  async handleRenewCallback(chatId, telegramId, dataKey, authCtx, conv) {
    const lang = authCtx.language;
    const data = conv.data || {};

    if (dataKey.startsWith('plan_select:')) {
      const planId = parseInt(dataKey.split(':')[1], 10);
      const plan = await this.db.getPlanById(authCtx.gymId, planId);
      if (!plan) return;

      const { startDate, endDate } = calculateRenewalDates(data.currentExpiry, plan.duration_months);

      data.planId = plan.id;
      data.planName = plan.name;
      data.durationMonths = plan.duration_months;
      data.startDate = startDate;
      data.endDate = endDate;
      data.standardFeePaise = plan.price_paise;
      data.totalFeePaise = plan.price_paise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'FEE', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('renew_step_fee', lang, { plan: plan.name, fee: formatINR(data.standardFeePaise) }),
        { reply_markup: getFeeKeyboard(data.standardFeePaise, lang) }
      );
    }

    if (dataKey.startsWith('fee_select:')) {
      const feePaise = parseInt(dataKey.split(':')[1], 10);
      data.totalFeePaise = feePaise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'PAID', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('renew_step_paid', lang, { fee: formatINR(data.totalFeePaise) }),
        { reply_markup: getPaymentAmountKeyboard(data.totalFeePaise, lang) }
      );
    }

    if (dataKey.startsWith('paid_select:')) {
      const val = dataKey.split(':')[1];
      if (val === 'custom') {
        return sendMessage(
          this.botToken,
          chatId,
          '💵 Please type the renewal payment amount received in ₹:',
          { reply_markup: getCancelKeyboard(lang) }
        );
      }

      const paidPaise = parseInt(val, 10);
      data.paidFeePaise = paidPaise;

      if (paidPaise > 0) {
        await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'PAYMENT_MODE', data);
        return sendMessage(
          this.botToken,
          chatId,
          t('step_payment_mode', lang, { amount: formatINR(paidPaise) }),
          { reply_markup: getPaymentModeKeyboard(lang) }
        );
      } else {
        data.paymentMode = 'none';
        return this.showRenewalConfirmation(chatId, telegramId, authCtx, data);
      }
    }

    if (dataKey.startsWith('mode_select:')) {
      const mode = dataKey.split(':')[1];
      data.paymentMode = mode;
      return this.showRenewalConfirmation(chatId, telegramId, authCtx, data);
    }

    if (dataKey === 'confirm:save_renewal') {
      const result = await this.db.renewMemberSubscription({
        gymId: authCtx.gymId,
        memberId: data.memberId,
        planId: data.planId,
        planName: data.planName,
        durationMonths: data.durationMonths,
        startDate: data.startDate,
        endDate: data.endDate,
        totalFeePaise: data.totalFeePaise,
        paidFeePaise: data.paidFeePaise || 0,
        paymentMode: data.paymentMode || 'cash',
        recordedByTelegramId: telegramId
      });

      await this.db.clearConversation(telegramId);

      const balance = formatINR(calculateBalance(data.totalFeePaise, data.paidFeePaise));

      const successMsg = t('renew_success', lang, {
        name: data.fullName,
        end_date: formatDisplayDate(result.endDate),
        balance: balance
      });

      return sendMessage(this.botToken, chatId, successMsg, {
        reply_markup: getMemberProfileKeyboard(data.memberId, lang)
      });
    }
  }

  async showRenewalConfirmation(chatId, telegramId, authCtx, data) {
    const lang = authCtx.language;
    await this.db.setConversation(telegramId, authCtx.gymId, 'RENEW_MEMBER', 'CONFIRM', data);

    const balance = formatINR(calculateBalance(data.totalFeePaise, data.paidFeePaise));
    const modeLabel = data.paymentMode && data.paymentMode !== 'none'
      ? t(`btn_${data.paymentMode}`, lang)
      : t('btn_zero_amount', lang);

    const text = t('renew_confirm_body', lang, {
      name: data.fullName,
      plan: data.planName,
      start_date: formatDisplayDate(data.startDate),
      end_date: formatDisplayDate(data.endDate),
      total_fee: formatINR(data.totalFeePaise),
      paid_fee: formatINR(data.paidFeePaise || 0),
      balance: balance,
      mode: modeLabel
    });

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: getConfirmKeyboard('save_renewal', lang)
    });
  }
}
