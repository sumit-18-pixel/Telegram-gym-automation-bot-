// src/services/reminderService.js
import { sendMessage } from '../telegram/api.js';
import { getTodayIST, diffInDays, formatDisplayDate } from '../utils/date.js';
import { formatINR } from '../utils/currency.js';
import { t } from '../locales/index.js';

export class ReminderService {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Main scheduled cron entrypoint: run daily automated checks & notifications
   */
  async runDailyAutomation() {
    const gyms = await this.db.getAllGyms();
    const results = [];

    for (const gym of gyms) {
      if (gym.status !== 'active' || !gym.owner_telegram_id) continue;

      try {
        const reminderCount = await this.sendGymReminders(gym);
        const reportSent = await this.sendGymDailyDigest(gym);
        results.push({ gymId: gym.id, reminderCount, reportSent });
      } catch (err) {
        console.error(`Error processing automation for gym ${gym.id}:`, err);
      }
    }

    return results;
  }

  /**
   * Scan and send expiry reminders to gym manager for their members
   */
  async sendGymReminders(gym) {
    const today = getTodayIST();
    // Look ahead 7 days and look back 2 days
    const fromDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const toDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const subscriptions = await this.db.getExpiringSubscriptions(gym.id, fromDate, toDate);
    const ownerUser = await this.db.getUserByTelegramId(gym.owner_telegram_id);
    const lang = ownerUser?.language || 'en';

    let sentCount = 0;

    for (const sub of subscriptions) {
      const daysUntilExpiry = diffInDays(sub.end_date, today);
      let reminderType = null;

      if (daysUntilExpiry === 7) reminderType = '7_days';
      else if (daysUntilExpiry === 3) reminderType = '3_days';
      else if (daysUntilExpiry === 0) reminderType = 'today';
      else if (daysUntilExpiry === -1) reminderType = 'expired';

      if (!reminderType) continue;

      // 1. Check if already sent (Deduplication)
      const alreadySent = await this.db.hasReminderBeenSent(sub.id, reminderType, today);
      if (alreadySent) continue;

      // 2. Format alert message
      let message = '';
      if (reminderType === '7_days') {
        message = `⚠️ *Membership Expiring in 7 Days*\n\n👤 *Member:* ${sub.full_name}\n🆔 *Code:* \`${sub.member_code}\`\n📱 *Mobile:* ${sub.mobile}\n⏳ *Expiry:* ${formatDisplayDate(sub.end_date)}`;
      } else if (reminderType === '3_days') {
        message = `⚠️ *URGENT: Membership Expiring in 3 Days*\n\n👤 *Member:* ${sub.full_name}\n🆔 *Code:* \`${sub.member_code}\`\n📱 *Mobile:* ${sub.mobile}\n⏳ *Expiry:* ${formatDisplayDate(sub.end_date)}`;
      } else if (reminderType === 'today') {
        message = `🚨 *ATTENTION: Membership Expires TODAY!*\n\n👤 *Member:* ${sub.full_name}\n🆔 *Code:* \`${sub.member_code}\`\n📱 *Mobile:* ${sub.mobile}\n⏳ *Expiry:* ${formatDisplayDate(sub.end_date)}`;
      } else if (reminderType === 'expired') {
        message = `🔴 *MEMBERSHIP EXPIRED!*\n\n👤 *Member:* ${sub.full_name}\n🆔 *Code:* \`${sub.member_code}\`\n📱 *Mobile:* ${sub.mobile}\n⏳ *Expired On:* ${formatDisplayDate(sub.end_date)}`;
      }

      // Add renewal action button
      const replyMarkup = {
        inline_keyboard: [
          [{ text: t('btn_quick_renew', lang), callback_data: `member_renew:${sub.member_id}` }]
        ]
      };

      // 3. Send via Telegram to Gym Owner
      await sendMessage(this.botToken, gym.owner_telegram_id, message, {
        reply_markup: replyMarkup
      });

      // 3b. Send direct personal reminder to Member if connected on Telegram
      if (sub.member_telegram_id) {
        let memberMsg = '';
        if (reminderType === '7_days') {
          memberMsg = `👋 *Hello ${sub.full_name}!*\n\n` +
            `Your gym membership at *${gym.name}* will expire in *7 days* (on ${formatDisplayDate(sub.end_date)}).\n\n` +
            `To keep working towards your fitness goals without interruption, please renew your membership at the front desk or tap below to request renewal!`;
        } else if (reminderType === '3_days') {
          memberMsg = `⚠️ *Reminder: 3 Days Left!*\n\n` +
            `Hello ${sub.full_name}, your membership at *${gym.name}* expires in *3 days* (on ${formatDisplayDate(sub.end_date)}).\n\n` +
            `Tap below to request a renewal or visit the gym desk today!`;
        } else if (reminderType === 'today') {
          memberMsg = `🚨 *Your Membership Expires Today!*\n\n` +
            `Hello ${sub.full_name}, your membership at *${gym.name}* expires *TODAY* (${formatDisplayDate(sub.end_date)}).\n\n` +
            `Please renew today to avoid any break in gym access.`;
        } else if (reminderType === 'expired') {
          memberMsg = `🔴 *Membership Expired*\n\n` +
            `Hello ${sub.full_name}, your membership at *${gym.name}* expired on ${formatDisplayDate(sub.end_date)}.\n\n` +
            `We miss you at the gym! Tap below to request renewal and get back on track.`;
        }

        const memberMarkup = {
          inline_keyboard: [
            [{ text: '🔄 Request Renewal', callback_data: `mem_renew` }],
            [{ text: '🪪 View Membership Pass', callback_data: `mem_card` }]
          ]
        };

        try {
          await sendMessage(this.botToken, sub.member_telegram_id, memberMsg, {
            reply_markup: memberMarkup
          });
        } catch (mErr) {
          console.warn(`Failed to deliver direct reminder to member ${sub.member_id}:`, mErr.message);
        }
      }

      // 4. Record sent reminder in database
      await this.db.recordReminderSent(gym.id, sub.member_id, sub.id, reminderType, today);
      sentCount++;
    }

    return sentCount;
  }

  /**
   * Send daily morning business summary to gym owner
   */
  async sendGymDailyDigest(gym) {
    const stats = await this.db.getGymDashboardStats(gym.id);
    const ownerUser = await this.db.getUserByTelegramId(gym.owner_telegram_id);
    const lang = ownerUser?.language || 'en';
    const today = getTodayIST();

    const digestMessage = `☀️ *GYM DAILY MORNING DIGEST*
🏢 *${gym.name}*
📅 *${formatDisplayDate(today)}*

👥 *Active Members:* ${stats.activeMembers}
🟡 *Expiring Soon (7 days):* ${stats.expiringMembers}
🔴 *Expired Memberships:* ${stats.expiredMembers}

💰 *Today's Collection:* ${formatINR(stats.todayCollectionPaise)}
📅 *This Month's Collection:* ${formatINR(stats.monthCollectionPaise)}
⚠️ *Total Pending Dues:* ${formatINR(stats.totalDuesPaise)}`;

    await sendMessage(this.botToken, gym.owner_telegram_id, digestMessage, {
      reply_markup: {
        inline_keyboard: [
          [{ text: t('btn_reports', lang), callback_data: 'action:reports' }]
        ]
      }
    });

    return true;
  }
}
