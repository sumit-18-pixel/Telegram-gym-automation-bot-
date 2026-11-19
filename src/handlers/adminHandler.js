// src/handlers/adminHandler.js
import { sendMessage } from '../telegram/api.js';
import { getAdminMenuKeyboard, getCancelKeyboard } from '../telegram/keyboards.js';
import { t } from '../locales/index.js';

export class AdminHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Render Platform Super Admin Menu
   */
  async renderAdminMenu(chatId, authCtx) {
    if (!authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, t('admin_unauthorized', authCtx.language));
    }

    const title = t('admin_title', authCtx.language);
    const body = t('admin_body', authCtx.language);

    return sendMessage(this.botToken, chatId, `${title}\n\n${body}`, {
      reply_markup: getAdminMenuKeyboard()
    });
  }

  /**
   * Start Gym Registration Wizard
   */
  async startRegisterGym(chatId, telegramId, authCtx) {
    if (!authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, t('admin_unauthorized', authCtx.language));
    }

    await this.db.setConversation(telegramId, null, 'ADMIN_ADD_GYM', 'GYM_NAME', {});

    return sendMessage(this.botToken, chatId, t('admin_enter_gym_name', authCtx.language), {
      reply_markup: getCancelKeyboard(authCtx.language)
    });
  }

  /**
   * Process steps in Gym Registration wizard
   */
  async processAdminStep(chatId, telegramId, text, authCtx, conv) {
    const lang = authCtx.language;
    const step = conv.step;
    const data = conv.data || {};

    if (step === 'GYM_NAME') {
      const name = text.trim();
      if (name.length < 3) {
        return sendMessage(this.botToken, chatId, '❌ Gym Name must be at least 3 characters. Please try again:');
      }

      data.name = name;
      // Generate unique gym ID slug, e.g. "gym-fit-zone" or "gym-1001"
      const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 15);
      data.gymId = `gym_${slug}_${Math.floor(1000 + Math.random() * 9000)}`;

      await this.db.setConversation(telegramId, null, 'ADMIN_ADD_GYM', 'OWNER_TG_ID', data);
      return sendMessage(this.botToken, chatId, t('admin_enter_owner_telegram', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    if (step === 'OWNER_TG_ID') {
      const ownerTgId = parseInt(text.trim(), 10);
      if (isNaN(ownerTgId) || ownerTgId <= 0) {
        return sendMessage(this.botToken, chatId, '❌ Please enter a valid numeric Telegram ID (e.g. 12345678):');
      }

      data.ownerTelegramId = ownerTgId;
      await this.db.setConversation(telegramId, null, 'ADMIN_ADD_GYM', 'PHONE', data);

      return sendMessage(this.botToken, chatId, t('admin_enter_phone', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    if (step === 'PHONE') {
      data.phone = text.trim();
      await this.db.setConversation(telegramId, null, 'ADMIN_ADD_GYM', 'CITY', data);

      return sendMessage(this.botToken, chatId, t('admin_enter_city', lang), {
        reply_markup: getCancelKeyboard(lang)
      });
    }

    if (step === 'CITY') {
      data.city = text.trim();

      // Create the gym and assign the owner
      await this.db.createGym({
        id: data.gymId,
        name: data.name,
        ownerTelegramId: data.ownerTelegramId,
        phone: data.phone,
        city: data.city
      });

      // Proactively notify the new gym owner
      try {
        const ownerWelcomeText = t('owner_onboarded_notification', 'en', {
          gym_name: data.name,
          city: data.city
        });
        await sendMessage(this.botToken, data.ownerTelegramId, ownerWelcomeText, {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🚀 Open My Gym Dashboard', callback_data: 'action:start' }]
            ]
          }
        });
      } catch (notifyErr) {
        console.warn('Could not send direct notification to new owner:', notifyErr);
      }

      await this.db.clearConversation(telegramId);

      const successText = t('admin_gym_created', lang, {
        gym_id: data.gymId,
        name: data.name,
        owner_id: data.ownerTelegramId,
        city: data.city
      });

      return sendMessage(this.botToken, chatId, successText, {
        reply_markup: {
          inline_keyboard: [
            [{ text: '🏢 View All Gyms', callback_data: 'admin:list_gyms' }],
            [{ text: '⬅️ Admin Menu', callback_data: 'action:admin_menu' }]
          ]
        }
      });
    }
  }

  /**
   * List all registered gyms for platform admin
   */
  async listAllGyms(chatId, authCtx) {
    if (!authCtx.isPlatformAdmin) {
      return sendMessage(this.botToken, chatId, t('admin_unauthorized', authCtx.language));
    }

    const gyms = await this.db.getAllGyms();

    if (gyms.length === 0) {
      return sendMessage(this.botToken, chatId, '📋 No gyms registered yet. Use *Register New Gym* to add one.', {
        reply_markup: {
          inline_keyboard: [
            [{ text: '🏢 Register New Gym', callback_data: 'admin:register_gym' }],
            [{ text: '⬅️ Admin Menu', callback_data: 'action:admin_menu' }]
          ]
        }
      });
    }

    let text = `📋 *Registered Gyms (${gyms.length})*\n\n`;
    const keyboard = [];

    for (const g of gyms) {
      const statusIcon = g.status === 'active' ? '🟢' : '🔴';
      text += `${statusIcon} *${g.name}*\n🆔 \`${g.id}\` | 👤 Owner: \`${g.owner_telegram_id}\`\n👥 Active Members: ${g.active_members} / Total: ${g.total_members}\n\n`;

      const toggleAction = g.status === 'active' ? 'suspend' : 'activate';
      const toggleLabel = g.status === 'active' ? `🔴 Suspend ${g.name}` : `🟢 Activate ${g.name}`;
      keyboard.push([
        { text: toggleLabel, callback_data: `admin:toggle_${toggleAction}:${g.id}` }
      ]);
    }

    keyboard.push([{ text: '⬅️ Admin Menu', callback_data: 'action:admin_menu' }]);

    return sendMessage(this.botToken, chatId, text, {
      reply_markup: { inline_keyboard: keyboard }
    });
  }

  /**
   * Toggle gym status (suspend / activate)
   */
  async handleToggleGymStatus(chatId, dataKey, authCtx) {
    if (!authCtx.isPlatformAdmin) return;

    const parts = dataKey.split(':');
    const action = parts[1]; // 'toggle_suspend' or 'toggle_activate'
    const gymId = parts[2];

    const newStatus = action === 'toggle_suspend' ? 'suspended' : 'active';
    await this.db.updateGymStatus(gymId, newStatus);

    return this.listAllGyms(chatId, authCtx);
  }
}
