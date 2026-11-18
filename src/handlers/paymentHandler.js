// src/handlers/paymentHandler.js
import { sendMessage } from '../telegram/api.js';
import {
  getPaymentModeKeyboard,
  getConfirmKeyboard,
  getMemberProfileKeyboard,
  getCancelKeyboard
} from '../telegram/keyboards.js';
import { t } from '../locales/index.js';
import { validateAmount } from '../utils/validator.js';
import { inrToPaise, formatINR, calculateBalance } from '../utils/currency.js';

export class PaymentHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Start Payment Recording: Search/Select member or use direct memberId
   */
  async startPayment(chatId, telegramId, authCtx, memberId = null) {
    const lang = authCtx.language;

    if (memberId) {
      return this.initiateMemberPayment(chatId, telegramId, memberId, authCtx);
    }

    await this.db.setConversation(telegramId, authCtx.gymId, 'RECORD_PAYMENT', 'SEARCH', {});

    return sendMessage(
      this.botToken,
      chatId,
      `💳 *${t('payment_wizard_title', lang)}*\n\n${t('payment_select_member', lang)}\nEnter member name or mobile:`,
      { reply_markup: getCancelKeyboard(lang) }
    );
  }

  /**
   * Member selected: Check balance and ask amount
   */
  async initiateMemberPayment(chatId, telegramId, memberId, authCtx) {
    const lang = authCtx.language;
    const member = await this.db.getMemberProfile(authCtx.gymId, memberId);

    if (!member) {
      return sendMessage(this.botToken, chatId, '❌ Member not found.');
    }

    const balancePaise = calculateBalance(member.total_fee_paise, member.paid_fee_paise);
    if (balancePaise <= 0) {
      return sendMessage(
        this.botToken,
        chatId,
        `👤 *${member.full_name}*\n${t('payment_no_dues', lang)}`,
        { reply_markup: getMemberProfileKeyboard(member.id, lang) }
      );
    }

    const data = {
      memberId: member.id,
      fullName: member.full_name,
      subscriptionId: member.subscription_id,
      balancePaise: balancePaise
    };

    await this.db.setConversation(telegramId, authCtx.gymId, 'RECORD_PAYMENT', 'AMOUNT', data);

    const balanceFormatted = formatINR(balancePaise);
    const text = t('payment_step_amount', lang, {
      name: member.full_name,
      balance: balanceFormatted
    });

    // Provide quick button to pay full balance or cancel
    const keyboard = [
      [{ text: `💰 Pay Full Due (${balanceFormatted})`, callback_data: `pay_due:${balancePaise}` }],
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ];

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: { inline_keyboard: keyboard }
    });
  }

  /**
   * Process text input in payment wizard
   */
  async processPaymentStep(chatId, telegramId, text, authCtx, conv) {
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
          text: `💵 ${m.full_name} (${m.member_code})`,
          callback_data: `member_pay:${m.id}`
        }
      ]);
      keyboard.push([{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]);

      return sendMessage(this.botToken, chatId, 'Select member to collect fee from:', {
        reply_markup: { inline_keyboard: keyboard }
      });
    }

    if (step === 'AMOUNT') {
      const validAmt = validateAmount(text);
      if (validAmt === null || validAmt <= 0) {
        return sendMessage(this.botToken, chatId, t('error_invalid_amount', lang), {
          reply_markup: getCancelKeyboard(lang)
        });
      }

      const amountPaise = inrToPaise(validAmt);
      data.amountPaise = amountPaise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'RECORD_PAYMENT', 'PAYMENT_MODE', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_payment_mode', lang, { amount: formatINR(amountPaise) }),
        { reply_markup: getPaymentModeKeyboard(lang) }
      );
    }
  }

  /**
   * Process callback buttons in payment wizard
   */
  async handlePaymentCallback(chatId, telegramId, dataKey, authCtx, conv) {
    const lang = authCtx.language;
    const data = conv.data || {};

    // Quick pay full due
    if (dataKey.startsWith('pay_due:')) {
      const amountPaise = parseInt(dataKey.split(':')[1], 10);
      data.amountPaise = amountPaise;

      await this.db.setConversation(telegramId, authCtx.gymId, 'RECORD_PAYMENT', 'PAYMENT_MODE', data);

      return sendMessage(
        this.botToken,
        chatId,
        t('step_payment_mode', lang, { amount: formatINR(amountPaise) }),
        { reply_markup: getPaymentModeKeyboard(lang) }
      );
    }

    // Payment mode selection
    if (dataKey.startsWith('mode_select:')) {
      const mode = dataKey.split(':')[1];
      data.paymentMode = mode;

      await this.db.setConversation(telegramId, authCtx.gymId, 'RECORD_PAYMENT', 'CONFIRM', data);

      const remainingPaise = calculateBalance(data.balancePaise, data.amountPaise);

      const text = t('payment_confirm_body', lang, {
        name: data.fullName,
        amount: formatINR(data.amountPaise),
        mode: t(`btn_${mode}`, lang),
        remaining: formatINR(remainingPaise)
      });

      return sendMessage(this.botToken, chatId, text, {
        reply_markup: getConfirmKeyboard('save_payment', lang)
      });
    }

    // Confirm & save payment
    if (dataKey === 'confirm:save_payment') {
      await this.db.recordPayment({
        gymId: authCtx.gymId,
        memberId: data.memberId,
        subscriptionId: data.subscriptionId,
        amountPaise: data.amountPaise,
        paymentMode: data.paymentMode,
        recordedByTelegramId: telegramId
      });

      await this.db.clearConversation(telegramId);

      const remainingPaise = calculateBalance(data.balancePaise, data.amountPaise);

      const successMsg = t('payment_success', lang, {
        name: data.fullName,
        amount: formatINR(data.amountPaise),
        mode: t(`btn_${data.paymentMode}`, lang),
        balance: formatINR(remainingPaise)
      });

      return sendMessage(this.botToken, chatId, successMsg, {
        reply_markup: getMemberProfileKeyboard(data.memberId, lang)
      });
    }
  }
}
