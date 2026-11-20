// src/handlers/startHandler.js
import { sendMessage } from '../telegram/api.js';
import {
  getMainDashboardKeyboard,
  getLanguageKeyboard,
  getGuestWelcomeKeyboard
} from '../telegram/keyboards.js';
import { MemberPortalHandler } from './memberPortalHandler.js';
import { SelfRegistrationHandler } from './selfRegistrationHandler.js';
import { t } from '../locales/index.js';

export class StartHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
    this.memberHandler = new MemberPortalHandler(db, botToken);
    this.selfRegHandler = new SelfRegistrationHandler(db, botToken, this.memberHandler);
  }

  /**
   * Handle /start command
   */
  async handleStart(chatId, telegramId, authCtx, startPayload = null) {
    // Clear any active wizard state
    await this.db.clearConversation(telegramId);

    // Deep Link Handling (e.g. /start join_<gymId> from Front Desk QR)
    if (startPayload && startPayload.startsWith('join_')) {
      const gymId = startPayload.replace('join_', '').trim();
      if (gymId) {
        return this.selfRegHandler.startSelfRegistration(chatId, telegramId, gymId, authCtx.language);
      }
    }

    // 1. If user is a linked Gym Member
    if (authCtx.role === 'member' && authCtx.member) {
      if (!authCtx.isGymActive) {
        return sendMessage(this.botToken, chatId, t('gym_suspended', authCtx.language));
      }
      const isStaff = !!(authCtx.user && (authCtx.user.role === 'gym_owner' || authCtx.user.role === 'gym_manager' || authCtx.isPlatformAdmin));
      return this.memberHandler.renderMemberCard(chatId, authCtx.member, authCtx.language, null, isStaff);
    }

    // 2. If user is a Guest (Unlinked / Not logged in)
    if (!authCtx.isAuthenticated || authCtx.role === 'guest') {
      return this.renderGuestWelcome(chatId, telegramId, authCtx.language);
    }

    // 3. If gym is suspended (for owners/managers)
    if (authCtx.user?.gym_id && !authCtx.isGymActive && !authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, t('gym_suspended', authCtx.language));
    }

    // 4. First time user check: if user has no language preference recorded, show language picker
    if (!authCtx.user?.language) {
      return sendMessage(
        this.botToken,
        chatId,
        t('select_language_prompt', 'en'),
        { reply_markup: getLanguageKeyboard() }
      );
    }

    // 5. Render Main Staff Dashboard
    return this.renderDashboard(chatId, authCtx);
  }

  /**
   * Render Guest Welcome Gateway
   */
  async renderGuestWelcome(chatId, telegramId, lang = 'en') {
    const text = `${t('guest_welcome_title', lang)}\n\n${t('guest_welcome_body', lang)}`;
    const keyboard = getGuestWelcomeKeyboard(lang);
    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }

  /**
   * Render Gym Owner Onboarding Info
   */
  async renderOwnerInfo(chatId, telegramId, lang = 'en') {
    const text = t('guest_owner_info_text', lang, { telegram_id: telegramId });
    const keyboard = {
      inline_keyboard: [
        [{ text: t('btn_guest_member', lang), callback_data: 'guest:member_login' }],
        [{ text: t('btn_cancel', lang), callback_data: 'action:start' }]
      ]
    };
    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }

  /**
   * Render Main Dashboard
   */
  async renderDashboard(chatId, authCtx) {
    const lang = authCtx.language || 'en';
    const gymName = authCtx.gymName || 'Gym Manager';

    let pendingCount = 0;
    if (authCtx.gymId) {
      pendingCount = await this.db.countPendingRegistrations(authCtx.gymId);
    }

    const text = `${t('welcome_title', lang, { gym_name: gymName })}\n\n${t('welcome_sub', lang)}\n\n${t('dashboard_desc', lang)}`;
    const keyboard = getMainDashboardKeyboard(lang, authCtx.isPlatformAdmin, !!authCtx.member, pendingCount);

    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }
}
