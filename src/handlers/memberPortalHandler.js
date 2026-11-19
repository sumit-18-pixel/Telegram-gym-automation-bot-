// src/handlers/memberPortalHandler.js
import { sendMessage, editMessageText, deleteMessage } from '../telegram/api.js';
import {
  getMemberDashboardKeyboard,
  getMemberRenewKeyboard,
  getMemberShareContactKeyboard,
  getGymSelectionKeyboard,
  getLanguageKeyboard
} from '../telegram/keyboards.js';
import { MemberPortalService } from '../services/memberPortalService.js';
import { validateMobile } from '../utils/validator.js';
import { formatINR } from '../utils/currency.js';
import { t } from '../locales/index.js';

export class MemberPortalHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
    this.portalService = new MemberPortalService(db, botToken);
  }

  /**
   * Start member login flow (ask for mobile number)
   */
  async startLoginFlow(chatId, telegramId, lang = 'en') {
    await this.db.setConversation(telegramId, null, 'MEMBER_LOGIN', 'PHONE');
    return sendMessage(
      this.botToken,
      chatId,
      t('step_member_login_phone', lang),
      { reply_markup: getMemberShareContactKeyboard(lang) }
    );
  }

  /**
   * Process phone submission from text or shared contact
   */
  async processPhoneSubmission(chatId, telegramId, rawInput, lang = 'en') {
    // Clean input: remove +91, spaces, hyphens
    let cleaned = String(rawInput || '').replace(/\D/g, '');
    if (cleaned.length === 12 && cleaned.startsWith('91')) {
      cleaned = cleaned.substring(2);
    } else if (cleaned.length === 11 && cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }

    if (!validateMobile(cleaned)) {
      return sendMessage(this.botToken, chatId, t('error_invalid_mobile', lang));
    }

    const memberships = await this.portalService.findMemberships(cleaned);

    if (memberships.length === 0) {
      await this.db.clearConversation(telegramId);
      return sendMessage(
        this.botToken,
        chatId,
        t('mem_not_found', lang, { mobile: cleaned })
      );
    }

    if (memberships.length === 1) {
      const mem = memberships[0];
      await this.portalService.linkAccount(mem.gym_id, mem.id, telegramId);
      await this.db.clearConversation(telegramId);

      await sendMessage(
        this.botToken,
        chatId,
        t('mem_login_success', lang, { name: mem.full_name, gym_name: mem.gym_name })
      );

      const fullMember = await this.db.getMemberByTelegramId(telegramId);
      return this.renderMemberCard(chatId, fullMember, lang);
    }

    // Multiple gyms found with the same phone number
    await this.db.setConversation(telegramId, null, 'MEMBER_PICK_GYM', 'SELECT', {
      mobile: cleaned
    });

    return sendMessage(
      this.botToken,
      chatId,
      t('mem_multiple_gyms_found', lang),
      { reply_markup: getGymSelectionKeyboard(memberships, lang) }
    );
  }

  /**
   * Handle gym selection callback if member has accounts at multiple gyms
   */
  async handleGymSelection(chatId, telegramId, memberId, lang = 'en') {
    const mem = await this.db.db
      .prepare(`SELECT m.*, g.name as gym_name FROM members m JOIN gyms g ON m.gym_id = g.id WHERE m.id = ?`)
      .bind(memberId)
      .first();

    if (!mem) {
      return sendMessage(this.botToken, chatId, t('error_generic', lang));
    }

    await this.portalService.linkAccount(mem.gym_id, mem.id, telegramId);
    await this.db.clearConversation(telegramId);

    await sendMessage(
      this.botToken,
      chatId,
      t('mem_login_success', lang, { name: mem.full_name, gym_name: mem.gym_name })
    );

    const fullMember = await this.db.getMemberByTelegramId(telegramId);
    return this.renderMemberCard(chatId, fullMember, lang);
  }

  /**
   * Render Digital Member Pass / Card
   */
  async renderMemberCard(chatId, member, lang = 'en', messageId = null, isStaff = null) {
    if (!member) {
      return sendMessage(this.botToken, chatId, t('error_generic', lang));
    }

    if (isStaff === null && member.telegram_id) {
      const user = await this.db.getUserByTelegramId(member.telegram_id);
      isStaff = !!(user && (user.role === 'gym_owner' || user.role === 'gym_manager' || user.role === 'platform_admin'));
    }

    const cardText = this.portalService.formatMemberCard(member, lang);
    const keyboard = getMemberDashboardKeyboard(lang, !!isStaff);

    if (messageId) {
      return editMessageText(this.botToken, chatId, messageId, cardText, {
        reply_markup: keyboard
      });
    }

    return sendMessage(this.botToken, chatId, cardText, { reply_markup: keyboard });
  }

  /**
   * Render Member Payment Receipts
   */
  async renderPayments(chatId, member, lang = 'en', messageId = null) {
    const payments = await this.portalService.getPaymentHistory(member.gym_id, member.id);
    const text = this.portalService.formatPaymentHistory(payments, lang);
    const keyboard = {
      inline_keyboard: [
        [{ text: t('btn_back_to_pass', lang), callback_data: 'mem:card' }]
      ]
    };

    if (messageId) {
      return editMessageText(this.botToken, chatId, messageId, text, {
        reply_markup: keyboard
      });
    }

    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }

  /**
   * Render Plan Selection for Renewal Request
   */
  async renderRenewPlans(chatId, member, lang = 'en', messageId = null) {
    const plans = await this.db.getPlansByGym(member.gym_id);
    const text = t('mem_renew_select_plan', lang);
    const keyboard = getMemberRenewKeyboard(plans, lang);

    if (messageId) {
      return editMessageText(this.botToken, chatId, messageId, text, {
        reply_markup: keyboard
      });
    }

    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }

  /**
   * Process Member Renewal Plan Selection
   */
  async processRenewPlanSelect(chatId, member, planId, lang = 'en', messageId = null) {
    const plan = await this.db.getPlanById(member.gym_id, planId);
    if (!plan) {
      return sendMessage(this.botToken, chatId, t('error_generic', lang));
    }

    const gym = await this.db.getGymById(member.gym_id);

    // Notify gym owner directly on Telegram
    if (gym?.owner_telegram_id) {
      await this.portalService.notifyOwnerRenewalRequest(
        gym.owner_telegram_id,
        member,
        plan.name,
        plan.price_paise
      );
    }

    const price = formatINR(plan.price_paise);
    const confirmText = t('mem_renew_success', lang, {
      plan_name: plan.name,
      price,
      gym_name: gym?.name || 'Gym'
    });

    const keyboard = {
      inline_keyboard: [
        [{ text: t('btn_back_to_pass', lang), callback_data: 'mem:card' }]
      ]
    };

    if (messageId) {
      return editMessageText(this.botToken, chatId, messageId, confirmText, {
        reply_markup: keyboard
      });
    }

    return sendMessage(this.botToken, chatId, confirmText, { reply_markup: keyboard });
  }

  /**
   * Render Gym Contact Information
   */
  async renderGymContact(chatId, member, lang = 'en', messageId = null) {
    const gym = await this.db.getGymById(member.gym_id);
    const text = t('mem_contact_info', lang, {
      gym_name: gym?.name || member.gym_name || 'Gym',
      city: gym?.city || 'India',
      phone: gym?.phone || 'Contact Front Desk'
    });

    const keyboard = {
      inline_keyboard: [
        [{ text: t('btn_back_to_pass', lang), callback_data: 'mem:card' }]
      ]
    };

    if (messageId) {
      return editMessageText(this.botToken, chatId, messageId, text, {
        reply_markup: keyboard
      });
    }

    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }

  /**
   * Disconnect member account
   */
  async processUnlink(chatId, telegramId, lang = 'en') {
    await this.portalService.unlinkAccount(telegramId);
    return sendMessage(this.botToken, chatId, t('mem_unlinked_success', lang));
  }
}
