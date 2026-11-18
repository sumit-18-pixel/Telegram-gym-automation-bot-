// src/handlers/settingsHandler.js
import { sendMessage } from '../telegram/api.js';
import { getSettingsKeyboard, getLanguageKeyboard } from '../telegram/keyboards.js';
import { t } from '../locales/index.js';
import { formatINR } from '../utils/currency.js';

export class SettingsHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Render Settings menu
   */
  async renderSettings(chatId, authCtx) {
    const lang = authCtx.language;
    const currentLangLabel = lang === 'hi' ? '🇮🇳 हिन्दी (Hindi)' : '🇬🇧 English';

    const title = t('settings_title', lang, { gym_name: authCtx.gymName });
    const body = t('settings_body', lang, {
      language: currentLangLabel,
      gym_name: authCtx.gymName,
      gym_id: authCtx.gymId
    });

    return sendMessage(this.botToken, chatId, `${title}\n\n${body}`, {
      reply_markup: getSettingsKeyboard(lang)
    });
  }

  /**
   * Show Language Selection Keyboard
   */
  async promptLanguageChange(chatId) {
    return sendMessage(
      this.botToken,
      chatId,
      t('select_language_prompt', 'en'),
      { reply_markup: getLanguageKeyboard() }
    );
  }

  /**
   * Set user language
   */
  async setLanguage(chatId, telegramId, newLang) {
    await this.db.updateUserLanguage(telegramId, newLang);
    const msg = t('language_updated', newLang);
    return sendMessage(this.botToken, chatId, msg, {
      reply_markup: {
        inline_keyboard: [
          [{ text: t('btn_back', newLang), callback_data: 'action:dashboard' }]
        ]
      }
    });
  }

  /**
   * View configured gym membership plans
   */
  async renderPlans(chatId, authCtx) {
    const lang = authCtx.language;
    const plans = await this.db.getPlansByGym(authCtx.gymId);

    let text = `📋 *${authCtx.gymName} – Membership Plans*\n\n`;
    for (const p of plans) {
      text += `• *${p.name}* (${p.duration_months} Months) – ${formatINR(p.price_paise)}\n`;
    }

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: {
        inline_keyboard: [
          [{ text: t('btn_back', lang), callback_data: 'action:settings' }]
        ]
      }
    });
  }
}
