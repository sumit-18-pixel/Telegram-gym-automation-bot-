// src/services/memberService.js
import { t } from '../locales/index.js';
import { formatINR, calculateBalance } from '../utils/currency.js';
import { formatDisplayDate, diffInDays, getTodayIST } from '../utils/date.js';

export class MemberService {
  /**
   * @param {import('../db/client.js').DbClient} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Format human readable member profile card for Telegram
   */
  formatMemberCard(member, lang = 'en') {
    const today = getTodayIST();
    let statusText = t('status_active', lang);
    let daysLeftText = '';

    if (member.status === 'archived') {
      statusText = t('status_archived', lang);
    } else if (member.end_date) {
      const diff = diffInDays(member.end_date, today);
      if (diff < 0) {
        statusText = t('status_expired', lang);
        daysLeftText = t('days_left_negative', lang, { days: Math.abs(diff) });
      } else if (diff === 0) {
        statusText = t('status_expiring', lang);
        daysLeftText = t('days_left_today', lang);
      } else if (diff <= 7) {
        statusText = t('status_expiring', lang);
        daysLeftText = t('days_left_positive', lang, { days: diff });
      } else {
        daysLeftText = t('days_left_positive', lang, { days: diff });
      }
    }

    const totalFee = formatINR(member.total_fee_paise || 0);
    const paidFee = formatINR(member.paid_fee_paise || 0);
    const balance = formatINR(calculateBalance(member.total_fee_paise, member.paid_fee_paise));

    return {
      title: t('member_profile_title', lang, { code: member.member_code }),
      body: t('member_profile_body', lang, {
        code: member.member_code,
        name: member.full_name,
        mobile: member.mobile,
        status: statusText,
        joining_date: formatDisplayDate(member.joining_date),
        plan: member.plan_name || 'N/A',
        end_date: formatDisplayDate(member.end_date),
        days_left: daysLeftText,
        total_fee: totalFee,
        paid_fee: paidFee,
        balance: balance
      })
    };
  }
}
