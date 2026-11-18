// src/telegram/router.js
import { answerCallbackQuery, sendMessage } from './api.js';
import { AuthService } from '../services/authService.js';
import { StartHandler } from '../handlers/startHandler.js';
import { MemberHandler } from '../handlers/memberHandler.js';
import { RenewHandler } from '../handlers/renewHandler.js';
import { PaymentHandler } from '../handlers/paymentHandler.js';
import { ReportHandler } from '../handlers/reportHandler.js';
import { SettingsHandler } from '../handlers/settingsHandler.js';
import { AdminHandler } from '../handlers/adminHandler.js';
import { t } from '../locales/index.js';

export class TelegramRouter {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   * @param {string|number} platformAdminId
   */
  constructor(db, botToken, platformAdminId) {
    this.db = db;
    this.botToken = botToken;
    this.authService = new AuthService(db, platformAdminId);

    // Initialize Handlers
    this.startHandler = new StartHandler(db, botToken);
    this.memberHandler = new MemberHandler(db, botToken);
    this.renewHandler = new RenewHandler(db, botToken);
    this.paymentHandler = new PaymentHandler(db, botToken);
    this.reportHandler = new ReportHandler(db, botToken);
    this.settingsHandler = new SettingsHandler(db, botToken);
    this.adminHandler = new AdminHandler(db, botToken);
  }

  /**
   * Main webhook entrypoint for Telegram Updates
   */
  async handleUpdate(update) {
    try {
      if (update.message) {
        await this.handleMessage(update.message);
      } else if (update.callback_query) {
        await this.handleCallbackQuery(update.callback_query);
      }
    } catch (err) {
      console.error('Unhandled router error:', err);
      // Fallback message to prevent silent failure
      const chatId = update.message?.chat?.id || update.callback_query?.message?.chat?.id;
      if (chatId) {
        await sendMessage(this.botToken, chatId, '⚠️ An unexpected error occurred. Please type /start to return to the main dashboard.');
      }
    }
  }

  /**
   * Handle text messages and commands
   */
  async handleMessage(message) {
    const chatId = message.chat.id;
    const telegramId = message.from.id;
    const text = message.text ? message.text.trim() : '';

    const authCtx = await this.authService.resolveUser(telegramId, message.from);

    // 1. Slash Commands
    if (text === '/start' || text === '/help') {
      return this.startHandler.handleStart(chatId, telegramId, authCtx);
    }

    if (text === '/admin') {
      return this.adminHandler.renderAdminMenu(chatId, authCtx);
    }

    if (text === '/cancel') {
      await this.db.clearConversation(telegramId);
      await sendMessage(this.botToken, chatId, t('action_cancelled', authCtx.language));
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    // 2. Active Conversational State Machine Check
    const conv = await this.db.getConversation(telegramId);
    if (conv && conv.state !== 'IDLE') {
      if (conv.state === 'ADD_MEMBER') {
        return this.memberHandler.processAddMemberStep(chatId, telegramId, text, authCtx, conv);
      }
      if (conv.state === 'SEARCH_MEMBER') {
        return this.memberHandler.processSearchInput(chatId, telegramId, text, authCtx);
      }
      if (conv.state === 'RENEW_MEMBER') {
        return this.renewHandler.processRenewStep(chatId, telegramId, text, authCtx, conv);
      }
      if (conv.state === 'RECORD_PAYMENT') {
        return this.paymentHandler.processPaymentStep(chatId, telegramId, text, authCtx, conv);
      }
      if (conv.state === 'ADMIN_ADD_GYM') {
        return this.adminHandler.processAdminStep(chatId, telegramId, text, authCtx, conv);
      }
    }

    // If no active wizard, display dashboard
    return this.startHandler.renderDashboard(chatId, authCtx);
  }

  /**
   * Handle Inline Button Clicks (Callback Queries)
   */
  async handleCallbackQuery(query) {
    const callbackQueryId = query.id;
    const chatId = query.message.chat.id;
    const telegramId = query.from.id;
    const data = query.data || '';

    // Acknowledge callback immediately to dismiss Telegram's loading spinner
    await answerCallbackQuery(this.botToken, callbackQueryId);

    const authCtx = await this.authService.resolveUser(telegramId, query.from);

    // 1. Language Selection
    if (data.startsWith('lang:')) {
      const selectedLang = data.split(':')[1];
      return this.settingsHandler.setLanguage(chatId, telegramId, selectedLang);
    }

    // 2. Cancel Action
    if (data === 'action:cancel') {
      await this.db.clearConversation(telegramId);
      await sendMessage(this.botToken, chatId, t('action_cancelled', authCtx.language));
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    // 3. Navigation Actions
    if (data === 'action:dashboard') {
      await this.db.clearConversation(telegramId);
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    if (data === 'action:add_member') {
      return this.memberHandler.startAddMember(chatId, telegramId, authCtx);
    }

    if (data === 'action:all_members') {
      return this.memberHandler.renderAllMembers(chatId, authCtx, 1);
    }

    if (data === 'action:search_member') {
      return this.memberHandler.startSearchMember(chatId, telegramId, authCtx);
    }

    if (data === 'action:expiring') {
      return this.memberHandler.renderExpiringMembers(chatId, authCtx);
    }

    if (data === 'action:renew') {
      return this.renewHandler.startRenewal(chatId, telegramId, authCtx);
    }

    if (data === 'action:payments') {
      return this.paymentHandler.startPayment(chatId, telegramId, authCtx);
    }

    if (data === 'action:reports') {
      return this.reportHandler.renderReports(chatId, authCtx);
    }

    if (data === 'action:download_csv') {
      return this.reportHandler.handleDownloadCsv(chatId, authCtx);
    }

    if (data === 'action:settings') {
      return this.settingsHandler.renderSettings(chatId, authCtx);
    }

    if (data === 'action:change_language') {
      return this.settingsHandler.promptLanguageChange(chatId);
    }

    if (data === 'action:view_plans') {
      return this.settingsHandler.renderPlans(chatId, authCtx);
    }

    if (data === 'action:admin_menu') {
      return this.adminHandler.renderAdminMenu(chatId, authCtx);
    }

    // 4. Member Actions
    if (data.startsWith('members_page:')) {
      const page = parseInt(data.split(':')[1], 10) || 1;
      return this.memberHandler.renderAllMembers(chatId, authCtx, page);
    }

    if (data.startsWith('member_view:')) {
      const memberId = parseInt(data.split(':')[1], 10);
      return this.memberHandler.viewMemberProfile(chatId, memberId, authCtx);
    }

    if (data.startsWith('member_renew:')) {
      const memberId = parseInt(data.split(':')[1], 10);
      return this.renewHandler.startRenewal(chatId, telegramId, authCtx, memberId);
    }

    if (data.startsWith('member_pay:')) {
      const memberId = parseInt(data.split(':')[1], 10);
      return this.paymentHandler.startPayment(chatId, telegramId, authCtx, memberId);
    }

    if (data.startsWith('member_archive:')) {
      const memberId = parseInt(data.split(':')[1], 10);
      return this.memberHandler.archiveMember(chatId, telegramId, memberId, authCtx);
    }

    // 5. Payment Due button click
    if (data.startsWith('pay_due:')) {
      const conv = await this.db.getConversation(telegramId);
      return this.paymentHandler.handlePaymentCallback(chatId, telegramId, data, authCtx, conv);
    }

    // 6. Super Admin Buttons
    if (data === 'admin:register_gym') {
      return this.adminHandler.startRegisterGym(chatId, telegramId, authCtx);
    }

    if (data === 'admin:list_gyms') {
      return this.adminHandler.listAllGyms(chatId, authCtx);
    }

    if (data.startsWith('admin:toggle_')) {
      return this.adminHandler.handleToggleGymStatus(chatId, data, authCtx);
    }

    // 7. Wizard-specific callbacks (Add Member, Renew, Payment)
    const conv = await this.db.getConversation(telegramId);
    if (conv) {
      if (conv.state === 'ADD_MEMBER') {
        return this.memberHandler.handleAddMemberCallback(chatId, telegramId, data, authCtx, conv);
      }
      if (conv.state === 'RENEW_MEMBER') {
        return this.renewHandler.handleRenewCallback(chatId, telegramId, data, authCtx, conv);
      }
      if (conv.state === 'RECORD_PAYMENT') {
        return this.paymentHandler.handlePaymentCallback(chatId, telegramId, data, authCtx, conv);
      }
    }
  }
}
