// src/services/reportService.js
import { paiseToInr, calculateBalance } from '../utils/currency.js';
import { formatDisplayDate } from '../utils/date.js';

export class ReportService {
  /**
   * @param {import('../db/client.js').DbClient} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Generate CSV content for all members in a gym
   * @param {string} gymId
   * @returns {Promise<string>}
   */
  async generateMembersCsv(gymId) {
    const members = await this.db.getGymMembersForCsv(gymId);

    const headers = [
      'Member Code',
      'Full Name',
      'Mobile Number',
      'Status',
      'Plan Name',
      'Joining Date',
      'Expiry Date',
      'Total Fee (INR)',
      'Paid Fee (INR)',
      'Balance Due (INR)'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = [headers.map(escapeCsv).join(',')];

    for (const m of members) {
      const totalInr = paiseToInr(m.total_fee_paise || 0);
      const paidInr = paiseToInr(m.paid_fee_paise || 0);
      const balanceInr = paiseToInr(calculateBalance(m.total_fee_paise, m.paid_fee_paise));

      const row = [
        escapeCsv(m.member_code),
        escapeCsv(m.full_name),
        escapeCsv(m.mobile),
        escapeCsv(m.member_status),
        escapeCsv(m.plan_name || 'None'),
        escapeCsv(m.joining_date ? formatDisplayDate(m.joining_date) : ''),
        escapeCsv(m.end_date ? formatDisplayDate(m.end_date) : ''),
        escapeCsv(totalInr),
        escapeCsv(paidInr),
        escapeCsv(balanceInr)
      ];
      rows.push(row.join(','));
    }

    return rows.join('\r\n');
  }
}
