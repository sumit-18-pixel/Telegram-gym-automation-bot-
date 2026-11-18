// src/handlers/startHandler.js
import { sendMessage } from '../telegram/api.js';
import { getMainDashboardKeyboard, getLanguageKeyboard } from '../telegram/keyboards.js';
import { t } from '../locales/index.js';

export class StartHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Handle /start command
   */
  async handleStart(chatId, telegramId, authCtx) {
    // Clear any active wizard state
    await this.db.clearConversation(telegramId);

    // If user is not authenticated and not platform admin
    if (!authCtx.isAuthenticated && !authCtx.isPlatformAdmin) {
      return sendMessage(
        this.botToken,
        chatId,
        t('unregistered_user', 'en', { telegram_id: telegramId })
      );
    }

    // If gym is suspended
    if (authCtx.user?.gym_id && !authCtx.isGymActive && !authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, t('gym_suspended', authCtx.language));
    }

    // First time user check: if user has no language preference recorded, show language picker
    if (!authCtx.user?.language) {
      return sendMessage(
        this.botToken,
        chatId,
        t('select_language_prompt', 'en'),
        { reply_markup: getLanguageKeyboard() }
      );
    }

    // Render Main Dashboard
    return this.renderDashboard(chatId, authCtx);
  }

  /**
   * Render Main Dashboard
   */
  async renderDashboard(chatId, authCtx) {
    const lang = authCtx.language || 'en';
    const gymName = authCtx.gymName || 'Gym Manager';

    const text = `${t('welcome_title', lang, { gym_name: gymName })}\n\n${t('welcome_sub', lang)}\n\n${t('dashboard_desc', lang)}`;
    const keyboard = getMainDashboardKeyboard(lang, authCtx.isPlatformAdmin);

    return sendMessage(this.botToken, chatId, text, { reply_markup: keyboard });
  }
}
