// src/handlers/reportHandler.js
import { sendMessage, sendDocument } from '../telegram/api.js';
import { getReportsKeyboard } from '../telegram/keyboards.js';
import { t } from '../locales/index.js';
import { formatINR } from '../utils/currency.js';
import { getTodayIST, formatDisplayDate } from '../utils/date.js';
import { ReportService } from '../services/reportService.js';

export class ReportHandler {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
    this.reportService = new ReportService(db);
  }

  /**
   * Show Reports & Stats Dashboard
   */
  async renderReports(chatId, authCtx) {
    const lang = authCtx.language;
    const stats = await this.db.getGymDashboardStats(authCtx.gymId);

    const title = t('reports_title', lang, { gym_name: authCtx.gymName });
    const body = t('reports_summary', lang, {
      total_members: stats.totalMembers,
      active_members: stats.activeMembers,
      expiring_members: stats.expiringMembers,
      expired_members: stats.expiredMembers,
      today_collection: formatINR(stats.todayCollectionPaise),
      month_collection: formatINR(stats.monthCollectionPaise),
      total_dues: formatINR(stats.totalDuesPaise)
    });

    return sendMessage(this.botToken, chatId, `${title}\n\n${body}`, {
      reply_markup: getReportsKeyboard(lang)
    });
  }

  /**
   * Handle CSV Export and send document
   */
  async handleDownloadCsv(chatId, authCtx) {
    const lang = authCtx.language;
    await sendMessage(this.botToken, chatId, t('csv_generating', lang));

    const csvContent = await this.reportService.generateMembersCsv(authCtx.gymId);
    const today = getTodayIST();
    const filename = `members_${authCtx.gymId}_${today}.csv`;
    const caption = t('csv_caption', lang, {
      gym_name: authCtx.gymName,
      date: formatDisplayDate(today)
    });

    return sendDocument(this.botToken, chatId, filename, csvContent, caption);
  }
}
