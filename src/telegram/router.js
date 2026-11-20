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
import { MemberPortalHandler } from '../handlers/memberPortalHandler.js';
import { SelfRegistrationHandler } from '../handlers/selfRegistrationHandler.js';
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
    this.memberPortalHandler = new MemberPortalHandler(db, botToken);
    this.selfRegHandler = new SelfRegistrationHandler(db, botToken, this.memberPortalHandler);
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

    // 1. Native Contact Sharing
    if (message.contact && message.contact.phone_number) {
      const conv = await this.db.getConversation(telegramId);
      if (conv && conv.state === 'SELF_REG_MOBILE') {
        return this.selfRegHandler.processMobileStep(chatId, telegramId, message.contact.phone_number, authCtx.language, conv);
      }
      return this.memberPortalHandler.processPhoneSubmission(
        chatId,
        telegramId,
        message.contact.phone_number,
        authCtx.language
      );
    }

    // 2. Slash Commands
    if (text.startsWith('/start') || text === '/help') {
      const startPayload = text.startsWith('/start') ? (text.split(' ')[1] || null) : null;
      return this.startHandler.handleStart(chatId, telegramId, authCtx, startPayload);
    }

    if (text === '/admin') {
      return this.adminHandler.renderAdminMenu(chatId, authCtx);
    }

    if (text === '/cancel' || text === '❌ Cancel' || text === t('btn_cancel', authCtx.language)) {
      await this.db.clearConversation(telegramId);
      await sendMessage(this.botToken, chatId, t('action_cancelled', authCtx.language));
      if (authCtx.role === 'member' && authCtx.member) {
        return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language);
      }
      if (authCtx.role === 'guest') {
        return this.startHandler.renderGuestWelcome(chatId, telegramId, authCtx.language);
      }
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    // 3. Active Conversational State Machine Check
    const conv = await this.db.getConversation(telegramId);
    if (conv && conv.state !== 'IDLE') {
      if (conv.state === 'MEMBER_LOGIN') {
        return this.memberPortalHandler.processPhoneSubmission(
          chatId,
          telegramId,
          text,
          authCtx.language
        );
      }
      if (conv.state === 'SELF_REG_NAME') {
        return this.selfRegHandler.processNameStep(chatId, telegramId, text, authCtx.language, conv);
      }
      if (conv.state === 'SELF_REG_MOBILE') {
        return this.selfRegHandler.processMobileStep(chatId, telegramId, text, authCtx.language, conv);
      }
      if (conv.state === 'APPROVE_REG_FEE') {
        return this.selfRegHandler.processOwnerFeeStep(chatId, telegramId, text, authCtx, conv);
      }
      if (conv.state === 'APPROVE_REG_PAID') {
        return this.selfRegHandler.processOwnerPaidStep(chatId, telegramId, text, authCtx, conv);
      }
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

    // 4. If no active wizard, display role-appropriate screen
    if (authCtx.role === 'member' && authCtx.member) {
      return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language);
    }
    if (authCtx.role === 'guest') {
      return this.startHandler.renderGuestWelcome(chatId, telegramId, authCtx.language);
    }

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
      await this.settingsHandler.setLanguage(chatId, telegramId, selectedLang);
      const updatedCtx = await this.authService.resolveUser(telegramId, query.from);
      if (updatedCtx.role === 'member' && updatedCtx.member) {
        return this.memberPortalHandler.renderMemberCard(chatId, updatedCtx.member, selectedLang);
      }
      if (updatedCtx.role === 'guest') {
        return this.startHandler.renderGuestWelcome(chatId, telegramId, selectedLang);
      }
      return this.startHandler.renderDashboard(chatId, updatedCtx);
    }

    // 2. Guest Actions
    if (data === 'guest:member_login') {
      return this.memberPortalHandler.startLoginFlow(chatId, telegramId, authCtx.language);
    }
    if (data === 'guest:owner_info') {
      return this.startHandler.renderOwnerInfo(chatId, telegramId, authCtx.language);
    }
    if (data === 'guest:lang') {
      return this.settingsHandler.promptLanguageChange(chatId);
    }

    // 3. Member Portal Actions
    if (data === 'mem:card') {
      return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language, query.message.message_id);
    }
    if (data === 'mem:payments') {
      return this.memberPortalHandler.renderPayments(chatId, authCtx.member, authCtx.language, query.message.message_id);
    }
    if (data === 'mem:renew') {
      return this.memberPortalHandler.renderRenewPlans(chatId, authCtx.member, authCtx.language, query.message.message_id);
    }
    if (data.startsWith('mem_plan:')) {
      const planId = parseInt(data.split(':')[1], 10);
      return this.memberPortalHandler.processRenewPlanSelect(chatId, authCtx.member, planId, authCtx.language, query.message.message_id);
    }
    if (data === 'mem:contact') {
      return this.memberPortalHandler.renderGymContact(chatId, authCtx.member, authCtx.language, query.message.message_id);
    }
    if (data === 'mem:unlink') {
      return this.memberPortalHandler.processUnlink(chatId, telegramId, authCtx.language);
    }
    if (data === 'mem:lang') {
      return this.settingsHandler.promptLanguageChange(chatId);
    }
    if (data.startsWith('mem_select_gym:')) {
      const memberId = parseInt(data.split(':')[1], 10);
      return this.memberPortalHandler.handleGymSelection(chatId, telegramId, memberId, authCtx.language);
    }

    // 4. Member Self-Registration Applicant Actions (Allowed for guests)
    if (data.startsWith('reg_plan:')) {
      const planId = parseInt(data.split(':')[1], 10);
      const conv = await this.db.getConversation(telegramId);
      if (conv && conv.state === 'SELF_REG_PLAN') {
        return this.selfRegHandler.handlePlanSelect(chatId, telegramId, planId, authCtx.language, conv);
      }
    }

    if (data === 'self_reg:submit') {
      const conv = await this.db.getConversation(telegramId);
      if (conv && conv.state === 'SELF_REG_CONFIRM') {
        return this.selfRegHandler.submitRegistration(chatId, telegramId, authCtx.language, conv);
      }
    }

    // 5. Cancel & Return Actions
    if (data === 'action:cancel' || data === 'action:start') {
      await this.db.clearConversation(telegramId);
      if (data === 'action:cancel') {
        await sendMessage(this.botToken, chatId, t('action_cancelled', authCtx.language));
      }
      if (authCtx.role === 'member' && authCtx.member) {
        return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language);
      }
      if (authCtx.role === 'guest') {
        return this.startHandler.renderGuestWelcome(chatId, telegramId, authCtx.language);
      }
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    // 5. Navigation Actions
    if (data === 'action:dashboard') {
      await this.db.clearConversation(telegramId);
      if (authCtx.role === 'member' && authCtx.member) {
        return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language);
      }
      if (authCtx.role === 'guest') {
        return this.startHandler.renderGuestWelcome(chatId, telegramId, authCtx.language);
      }
      return this.startHandler.renderDashboard(chatId, authCtx);
    }

    // RBAC: Block members and guests from triggering staff or admin actions
    if (authCtx.role === 'member' || authCtx.role === 'guest') {
      if (authCtx.role === 'member' && authCtx.member) {
        return this.memberPortalHandler.renderMemberCard(chatId, authCtx.member, authCtx.language);
      }
      return this.startHandler.renderGuestWelcome(chatId, telegramId, authCtx.language);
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

    if (data === 'action:gym_qr') {
      const gym = await this.db.getGymById(authCtx.gymId);
      return this.selfRegHandler.renderGymQrCode(chatId, gym, authCtx.language);
    }

    if (data === 'action:pending_reg') {
      return this.selfRegHandler.listPendingRegistrations(chatId, authCtx);
    }

    if (data.startsWith('appr_reg:start:')) {
      const regId = parseInt(data.replace('appr_reg:start:', ''), 10);
      return this.selfRegHandler.startOwnerApproval(chatId, telegramId, regId, authCtx);
    }

    if (data.startsWith('appr_reg:reject:')) {
      const regId = parseInt(data.replace('appr_reg:reject:', ''), 10);
      return this.selfRegHandler.handleOwnerReject(chatId, telegramId, regId, authCtx);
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

    // 7. Wizard-specific callbacks (Add Member, Renew, Payment, Self-Reg Approval)
    const conv = await this.db.getConversation(telegramId);
    if (conv) {
      if (conv.state.startsWith('APPROVE_REG_')) {
        return this.selfRegHandler.handleOwnerApprovalCallback(chatId, telegramId, data, authCtx, conv);
      }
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
