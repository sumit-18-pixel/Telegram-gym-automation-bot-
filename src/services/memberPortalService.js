// src/services/memberPortalService.js
import { formatINR, paiseToInr } from '../utils/currency.js';
import { formatDisplayDate, diffInDays, getTodayIST } from '../utils/date.js';
import { t } from '../locales/index.js';
import { sendMessage } from '../telegram/api.js';

export class MemberPortalService {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string} botToken
   */
  constructor(db, botToken) {
    this.db = db;
    this.botToken = botToken;
  }

  /**
   * Find all memberships by 10-digit mobile number
   */
  async findMemberships(mobile) {
    return this.db.getMembersByMobile(mobile);
  }

  /**
   * Link member account to Telegram ID
   */
  async linkAccount(gymId, memberId, telegramId) {
    return this.db.linkMemberTelegram(gymId, memberId, telegramId);
  }

  /**
   * Unlink member account
   */
  async unlinkAccount(telegramId) {
    return this.db.unlinkMemberTelegram(telegramId);
  }

  /**
   * Get member payment history
   */
  async getPaymentHistory(gymId, memberId) {
    return this.db.getMemberPaymentHistory(gymId, memberId);
  }

  /**
   * Format Member Digital Pass / Membership Card Text
   */
  formatMemberCard(member, lang = 'en') {
    const today = getTodayIST();
    const daysLeft = member.end_date ? diffInDays(member.end_date, today) : null;

    let statusText = '';
    if (member.end_date) {
      if (daysLeft > 0) {
        statusText = t('mem_card_status_active', lang, { days: daysLeft });
      } else if (daysLeft === 0) {
        statusText = t('mem_card_status_today', lang);
      } else {
        statusText = t('mem_card_status_expired', lang, { days: Math.abs(daysLeft) });
      }
    } else {
      statusText = t('mem_card_no_active_plan', lang);
    }

    const totalFee = member.total_fee_paise ? formatINR(member.total_fee_paise) : '₹0';
    const paidFee = member.paid_fee_paise ? formatINR(member.paid_fee_paise) : '₹0';
    const balancePaise = Math.max(0, (member.total_fee_paise || 0) - (member.paid_fee_paise || 0));
    const balance = formatINR(balancePaise);

    const balanceNotice = balancePaise > 0 
      ? `\n⚠️ *${t('mem_card_due', lang)}:* ${balance}` 
      : `\n✅ *${t('mem_card_all_clear', lang)}*`;

    return t('mem_card_template', lang, {
      gym_name: member.gym_name || 'Fitness Center',
      name: member.full_name,
      code: member.member_code,
      mobile: member.mobile,
      plan: member.plan_name || 'Standard',
      start_date: member.start_date ? formatDisplayDate(member.start_date) : 'N/A',
      end_date: member.end_date ? formatDisplayDate(member.end_date) : 'N/A',
      status: statusText,
      total_fee: totalFee,
      paid_fee: paidFee,
      balance_notice: balanceNotice
    });
  }

  /**
   * Format Payment Receipts list
   */
  formatPaymentHistory(payments, lang = 'en') {
    if (!payments || payments.length === 0) {
      return t('mem_no_payments', lang);
    }

    let text = `${t('mem_payments_title', lang)}\n\n`;
    for (let i = 0; i < payments.length; i++) {
      const p = payments[i];
      const date = formatDisplayDate(p.created_at.split(' ')[0]);
      const amount = formatINR(p.amount_paise);
      const mode = (p.payment_mode || 'Cash').toUpperCase();
      text += `🧾 *Receipt #${p.id}* — ${date}\n💰 *Amount:* ${amount} | *Mode:* ${mode}\n`;
      if (p.notes) {
        text += `📝 *Note:* ${p.notes}\n`;
      }
      text += `────────────────────\n`;
    }
    return text;
  }

  /**
   * Send Renewal Request to Gym Owner
   */
  async notifyOwnerRenewalRequest(gymOwnerTelegramId, member, planName, planPricePaise) {
    if (!gymOwnerTelegramId) return false;

    const price = formatINR(planPricePaise);
    const alertText = `🔔 *New Membership Renewal Request!*\n\n` +
      `👤 *Member:* ${member.full_name}\n` +
      `🆔 *Member ID:* \`${member.member_code}\`\n` +
      `📱 *Mobile:* \`${member.mobile}\`\n` +
      `📦 *Requested Plan:* *${planName}* (${price})\n\n` +
      `_The member has requested renewal through their Telegram pass. Please contact them or tap below to record payment._`;

    const replyMarkup = {
      inline_keyboard: [
        [{ text: '🔄 Process Renewal', callback_data: `member_renew:${member.id}` }],
        [{ text: '👤 View Member', callback_data: `member_view:${member.id}` }]
      ]
    };

    return sendMessage(this.botToken, gymOwnerTelegramId, alertText, { reply_markup: replyMarkup });
  }
}
