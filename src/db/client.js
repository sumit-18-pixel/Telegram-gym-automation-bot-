// src/db/client.js
import { CONFIG } from '../config.js';
import { inrToPaise } from '../utils/currency.js';
import { getTodayIST, getNowIST } from '../utils/date.js';

export class DbClient {
  /**
   * @param {D1Database} d1
   */
  constructor(d1) {
    this.db = d1;
  }

  // ==========================================================================
  // 1. GYM MANAGEMENT & ONBOARDING (Platform Admin)
  // ==========================================================================

  /**
   * Create a new gym, attach default plans and settings, and register the owner
   */
  async createGym({ id, name, ownerTelegramId, phone = '', city = '' }) {
    const now = getNowIST();

    // 1. Insert gym
    await this.db
      .prepare(
        `INSERT INTO gyms (id, name, owner_telegram_id, phone, city, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .bind(id, name, ownerTelegramId, phone, city, now, now)
      .run();

    // 2. Insert or update owner user record
    await this.db
      .prepare(
        `INSERT INTO users (gym_id, telegram_id, role, language, created_at, updated_at)
         VALUES (?, ?, 'gym_owner', 'en', ?, ?)
         ON CONFLICT(telegram_id) DO UPDATE SET
           gym_id = excluded.gym_id,
           role = 'gym_owner',
           updated_at = excluded.updated_at`
      )
      .bind(id, ownerTelegramId, now, now)
      .run();

    // 3. Create default settings
    await this.db
      .prepare(
        `INSERT OR IGNORE INTO settings (gym_id, currency, timezone, reminders_enabled, daily_report_enabled, created_at, updated_at)
         VALUES (?, 'INR', 'Asia/Kolkata', 1, 1, ?, ?)`
      )
      .bind(id, now, now)
      .run();

    // 4. Create default plans for this gym
    for (const plan of CONFIG.DEFAULT_PLANS) {
      await this.db
        .prepare(
          `INSERT INTO plans (gym_id, name, duration_months, price_paise, is_active, created_at)
           VALUES (?, ?, ?, ?, 1, ?)`
        )
        .bind(id, plan.name, plan.duration_months, inrToPaise(plan.price_inr), now)
        .run();
    }

    return this.getGymById(id);
  }

  /**
   * Get Gym by Gym ID
   */
  async getGymById(gymId) {
    return this.db
      .prepare(`SELECT * FROM gyms WHERE id = ?`)
      .bind(gymId)
      .first();
  }

  /**
   * Get all gyms (for super admin)
   */
  async getAllGyms() {
    const { results } = await this.db
      .prepare(
        `SELECT g.*, 
                (SELECT COUNT(*) FROM members m WHERE m.gym_id = g.id AND m.status = 'active') as active_members,
                (SELECT COUNT(*) FROM members m WHERE m.gym_id = g.id) as total_members
         FROM gyms g
         ORDER BY g.created_at DESC`
      )
      .all();
    return results || [];
  }

  /**
   * Update gym status (active / suspended)
   */
  async updateGymStatus(gymId, status) {
    const now = getNowIST();
    return this.db
      .prepare(`UPDATE gyms SET status = ?, updated_at = ? WHERE id = ?`)
      .bind(status, now, gymId)
      .run();
  }

  // ==========================================================================
  // 2. USER & AUTHENTICATION
  // ==========================================================================

  /**
   * Find user and their gym details by Telegram ID
   */
  async getUserByTelegramId(telegramId) {
    return this.db
      .prepare(
        `SELECT u.*, g.name as gym_name, g.status as gym_status
         FROM users u
         LEFT JOIN gyms g ON u.gym_id = g.id
         WHERE u.telegram_id = ?`
      )
      .bind(telegramId)
      .first();
  }

  /**
   * Update user language preference (supports both staff in users table and members in members table)
   */
  async updateUserLanguage(telegramId, language) {
    const now = getNowIST();
    await this.db
      .prepare(`UPDATE users SET language = ?, updated_at = ? WHERE telegram_id = ?`)
      .bind(language, now, telegramId)
      .run();

    await this.db
      .prepare(`UPDATE members SET language = ?, updated_at = ? WHERE telegram_id = ?`)
      .bind(language, now, telegramId)
      .run();
  }

  // ==========================================================================
  // 3. MEMBERSHIP PLANS
  // ==========================================================================

  /**
   * Get active plans for a gym
   */
  async getPlansByGym(gymId) {
    const { results } = await this.db
      .prepare(`SELECT * FROM plans WHERE gym_id = ? AND is_active = 1 ORDER BY duration_months ASC`)
      .bind(gymId)
      .all();
    return results || [];
  }

  /**
   * Get plan by ID with tenant check
   */
  async getPlanById(gymId, planId) {
    return this.db
      .prepare(`SELECT * FROM plans WHERE gym_id = ? AND id = ?`)
      .bind(gymId, planId)
      .first();
  }

  // ==========================================================================
  // 4. MEMBERS MANAGEMENT
  // ==========================================================================

  /**
   * Generate next sequential member code for gym (e.g. GM-1001, GM-1002)
   */
  async getNextMemberCode(gymId) {
    const result = await this.db
      .prepare(`SELECT COUNT(*) as count FROM members WHERE gym_id = ?`)
      .bind(gymId)
      .first();
    const count = (result ? result.count : 0) + 1;
    return `GM-${1000 + count}`;
  }

  /**
   * Check if mobile number is already registered in this gym
   */
  async checkDuplicateMobile(gymId, mobile) {
    const existing = await this.db
      .prepare(`SELECT id, full_name, member_code FROM members WHERE gym_id = ? AND mobile = ?`)
      .bind(gymId, mobile)
      .first();
    return existing || null;
  }

  /**
   * Add new member with initial subscription and payment
   */
  async createMemberWithSubscription({
    gymId,
    fullName,
    mobile,
    telegramId = null,
    joiningDate,
    planId,
    planName,
    durationMonths,
    endDate,
    totalFeePaise,
    paidFeePaise,
    paymentMode,
    recordedByTelegramId
  }) {
    const now = getNowIST();
    const memberCode = await this.getNextMemberCode(gymId);

    // 1. Insert Member
    const memberInsert = await this.db
      .prepare(
        `INSERT INTO members (gym_id, member_code, full_name, mobile, telegram_id, joining_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .bind(gymId, memberCode, fullName, mobile, telegramId || null, joiningDate, now, now)
      .run();

    const memberId = memberInsert.meta?.last_row_id;

    // 2. Insert Subscription
    const subInsert = await this.db
      .prepare(
        `INSERT INTO subscriptions (
          gym_id, member_id, plan_id, plan_name, duration_months,
          start_date, end_date, total_fee_paise, paid_fee_paise, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .bind(
        gymId,
        memberId,
        planId,
        planName,
        durationMonths,
        joiningDate,
        endDate,
        totalFeePaise,
        paidFeePaise,
        now,
        now
      )
      .run();

    const subscriptionId = subInsert.meta?.last_row_id;

    // 3. Insert Payment if paidFeePaise > 0
    if (paidFeePaise > 0) {
      await this.db
        .prepare(
          `INSERT INTO payments (
            gym_id, member_id, subscription_id, amount_paise, payment_mode, recorded_by_telegram_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(gymId, memberId, subscriptionId, paidFeePaise, paymentMode, recordedByTelegramId, now)
        .run();
    }

    // 4. Log activity
    await this.logActivity(gymId, recordedByTelegramId, 'MEMBER_ADD', {
      memberId,
      memberCode,
      fullName,
      totalFeePaise,
      paidFeePaise
    });

    return {
      memberId,
      memberCode,
      subscriptionId
    };
  }

  /**
   * Get member profile by member ID with active subscription details
   */
  async getMemberById(gymId, memberId) {
    return this.getMemberProfile(gymId, memberId);
  }

  async getMemberProfile(gymId, memberId) {
    return this.db
      .prepare(
        `SELECT m.*, 
                s.id as subscription_id,
                s.plan_name,
                s.duration_months,
                s.start_date,
                s.end_date,
                s.total_fee_paise,
                s.paid_fee_paise,
                s.status as subscription_status
         FROM members m
         LEFT JOIN subscriptions s ON m.id = s.member_id AND s.status IN ('active', 'expired')
         WHERE m.gym_id = ? AND m.id = ?
         ORDER BY s.id DESC
         LIMIT 1`
      )
      .bind(gymId, memberId)
      .first();
  }

  /**
   * Search members within a gym by name, mobile, or member code
   */
  async searchMembers(gymId, query, limit = 10) {
    const q = `%${query.trim()}%`;
    const { results } = await this.db
      .prepare(
        `SELECT m.id, m.member_code, m.full_name, m.mobile, m.status,
                s.plan_name, s.end_date, s.total_fee_paise, s.paid_fee_paise
         FROM members m
         LEFT JOIN subscriptions s ON m.id = s.member_id AND s.status IN ('active', 'expired')
         WHERE m.gym_id = ? 
           AND (m.full_name LIKE ? OR m.mobile LIKE ? OR m.member_code LIKE ?)
         ORDER BY m.id DESC
         LIMIT ?`
      )
      .bind(gymId, q, q, q, limit)
      .all();
    return results || [];
  }

  /**
   * List paginated members for a gym
   */
  async listMembers(gymId, { page = 1, limit = 5, status = null } = {}) {
    const offset = (page - 1) * limit;
    
    let countSql = `SELECT COUNT(*) as count FROM members WHERE gym_id = ?`;
    let countParams = [gymId];
    if (status) {
      countSql += ` AND status = ?`;
      countParams.push(status);
    }
    const countRes = await this.db.prepare(countSql).bind(...countParams).first();
    const total = countRes ? countRes.count : 0;

    let querySql = `
      SELECT m.id, m.member_code, m.full_name, m.mobile, m.status,
             s.plan_name, s.end_date, s.total_fee_paise, s.paid_fee_paise
      FROM members m
      LEFT JOIN subscriptions s ON m.id = s.member_id AND s.status IN ('active', 'expired')
      WHERE m.gym_id = ?
    `;
    const queryParams = [gymId];
    if (status) {
      querySql += ` AND m.status = ?`;
      queryParams.push(status);
    }
    querySql += ` ORDER BY m.id DESC LIMIT ? OFFSET ?`;
    queryParams.push(limit, offset);

    const { results } = await this.db.prepare(querySql).bind(...queryParams).all();

    return {
      members: results || [],
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1
    };
  }

  /**
   * Archive a member
   */
  async archiveMember(gymId, memberId, telegramId) {
    const now = getNowIST();
    await this.db
      .prepare(`UPDATE members SET status = 'archived', updated_at = ? WHERE gym_id = ? AND id = ?`)
      .bind(now, gymId, memberId)
      .run();

    await this.logActivity(gymId, telegramId, 'MEMBER_ARCHIVE', { memberId });
    return true;
  }

  // ==========================================================================
  // 5. MEMBERSHIP RENEWALS
  // ==========================================================================

  /**
   * Renew member subscription
   */
  async renewMemberSubscription({
    gymId,
    memberId,
    planId,
    planName,
    durationMonths,
    startDate,
    endDate,
    totalFeePaise,
    paidFeePaise,
    paymentMode,
    recordedByTelegramId
  }) {
    const now = getNowIST();

    // 1. Mark existing active subscriptions as renewed
    await this.db
      .prepare(
        `UPDATE subscriptions 
         SET status = 'renewed', updated_at = ? 
         WHERE gym_id = ? AND member_id = ? AND status = 'active'`
      )
      .bind(now, gymId, memberId)
      .run();

    // 2. Insert new subscription
    const subInsert = await this.db
      .prepare(
        `INSERT INTO subscriptions (
          gym_id, member_id, plan_id, plan_name, duration_months,
          start_date, end_date, total_fee_paise, paid_fee_paise, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
      )
      .bind(
        gymId,
        memberId,
        planId,
        planName,
        durationMonths,
        startDate,
        endDate,
        totalFeePaise,
        paidFeePaise,
        now,
        now
      )
      .run();

    const subscriptionId = subInsert.meta?.last_row_id;

    // 3. Mark member as active
    await this.db
      .prepare(`UPDATE members SET status = 'active', updated_at = ? WHERE gym_id = ? AND id = ?`)
      .bind(now, gymId, memberId)
      .run();

    // 4. Record payment if paidFeePaise > 0
    if (paidFeePaise > 0) {
      await this.db
        .prepare(
          `INSERT INTO payments (
            gym_id, member_id, subscription_id, amount_paise, payment_mode, recorded_by_telegram_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(gymId, memberId, subscriptionId, paidFeePaise, paymentMode, recordedByTelegramId, now)
        .run();
    }

    // 5. Log activity
    await this.logActivity(gymId, recordedByTelegramId, 'MEMBER_RENEW', {
      memberId,
      subscriptionId,
      startDate,
      endDate,
      totalFeePaise,
      paidFeePaise
    });

    return { subscriptionId, startDate, endDate };
  }

  // ==========================================================================
  // 6. PAYMENTS MANAGEMENT
  // ==========================================================================

  /**
   * Record fee collection / payment towards a member's pending dues
   */
  async recordPayment({
    gymId,
    memberId,
    subscriptionId,
    amountPaise,
    paymentMode,
    recordedByTelegramId,
    notes = ''
  }) {
    const now = getNowIST();

    // 1. Insert payment record
    await this.db
      .prepare(
        `INSERT INTO payments (
          gym_id, member_id, subscription_id, amount_paise, payment_mode, notes, recorded_by_telegram_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(gymId, memberId, subscriptionId, amountPaise, paymentMode, notes, recordedByTelegramId, now)
      .run();

    // 2. Update subscription paid_fee_paise
    if (subscriptionId) {
      await this.db
        .prepare(
          `UPDATE subscriptions 
           SET paid_fee_paise = paid_fee_paise + ?, updated_at = ? 
           WHERE gym_id = ? AND id = ?`
        )
        .bind(amountPaise, now, gymId, subscriptionId)
        .run();
    }

    // 3. Log activity
    await this.logActivity(gymId, recordedByTelegramId, 'PAYMENT_RECORD', {
      memberId,
      subscriptionId,
      amountPaise,
      paymentMode
    });

    return true;
  }

  /**
   * Get payments history for a member
   */
  async getPaymentsByMember(gymId, memberId) {
    const { results } = await this.db
      .prepare(
        `SELECT * FROM payments 
         WHERE gym_id = ? AND member_id = ? 
         ORDER BY id DESC`
      )
      .bind(gymId, memberId)
      .all();
    return results || [];
  }

  // ==========================================================================
  // 7. EXPIRING MEMBERSHIPS & AUTOMATED REMINDERS
  // ==========================================================================

  /**
   * Get subscriptions expiring between two dates (or already expired)
   */
  async getExpiringSubscriptions(gymId, fromDate, toDate) {
    const { results } = await this.db
      .prepare(
        `SELECT s.*, m.full_name, m.mobile, m.member_code, m.telegram_id as member_telegram_id
         FROM subscriptions s
         JOIN members m ON s.member_id = m.id
         WHERE s.gym_id = ? 
           AND s.status = 'active'
           AND s.end_date >= ? 
           AND s.end_date <= ?
         ORDER BY s.end_date ASC`
      )
      .bind(gymId, fromDate, toDate)
      .all();
    return results || [];
  }

  /**
   * Check if a reminder was already recorded/sent for this subscription & type
   */
  async hasReminderBeenSent(subscriptionId, reminderType, scheduledDate) {
    const row = await this.db
      .prepare(
        `SELECT id FROM reminders 
         WHERE subscription_id = ? AND reminder_type = ? AND scheduled_date = ?`
      )
      .bind(subscriptionId, reminderType, scheduledDate)
      .first();
    return !!row;
  }

  /**
   * Record that a reminder was sent
   */
  async recordReminderSent(gymId, memberId, subscriptionId, reminderType, scheduledDate) {
    const now = getNowIST();
    return this.db
      .prepare(
        `INSERT OR IGNORE INTO reminders (
          gym_id, member_id, subscription_id, reminder_type, scheduled_date, sent_at
        ) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(gymId, memberId, subscriptionId, reminderType, scheduledDate, now)
      .run();
  }

  // ==========================================================================
  // 8. REPORTS & ANALYTICS
  // ==========================================================================

  /**
   * Aggregate statistics for gym owner dashboard
   */
  async getGymDashboardStats(gymId) {
    const today = getTodayIST();
    const firstDayOfMonth = `${today.substring(0, 7)}-01`;

    // 1. Total & Active Members
    const totalMembersRow = await this.db
      .prepare(`SELECT COUNT(*) as count FROM members WHERE gym_id = ? AND status != 'archived'`)
      .bind(gymId)
      .first();

    const activeMembersRow = await this.db
      .prepare(`SELECT COUNT(*) as count FROM members WHERE gym_id = ? AND status = 'active'`)
      .bind(gymId)
      .first();

    // 2. Expiring in next 7 days
    const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const expiringSoonRow = await this.db
      .prepare(
        `SELECT COUNT(*) as count FROM subscriptions 
         WHERE gym_id = ? AND status = 'active' AND end_date >= ? AND end_date <= ?`
      )
      .bind(gymId, today, in7Days)
      .first();

    // 3. Expired memberships
    const expiredRow = await this.db
      .prepare(
        `SELECT COUNT(*) as count FROM subscriptions 
         WHERE gym_id = ? AND status = 'active' AND end_date < ?`
      )
      .bind(gymId, today)
      .first();

    // 4. Financials: Today's Collection
    const todayCollectionRow = await this.db
      .prepare(
        `SELECT COALESCE(SUM(amount_paise), 0) as total 
         FROM payments 
         WHERE gym_id = ? AND created_at LIKE ?`
      )
      .bind(gymId, `${today}%`)
      .first();

    // 5. This Month's Collection
    const monthCollectionRow = await this.db
      .prepare(
        `SELECT COALESCE(SUM(amount_paise), 0) as total 
         FROM payments 
         WHERE gym_id = ? AND created_at >= ?`
      )
      .bind(gymId, firstDayOfMonth)
      .first();

    // 6. Outstanding dues (Total fee - Paid fee for active subscriptions)
    const duesRow = await this.db
      .prepare(
        `SELECT COALESCE(SUM(total_fee_paise - paid_fee_paise), 0) as total_dues 
         FROM subscriptions 
         WHERE gym_id = ? AND status = 'active' AND total_fee_paise > paid_fee_paise`
      )
      .bind(gymId)
      .first();

    return {
      totalMembers: totalMembersRow ? totalMembersRow.count : 0,
      activeMembers: activeMembersRow ? activeMembersRow.count : 0,
      expiringMembers: expiringSoonRow ? expiringSoonRow.count : 0,
      expiredMembers: expiredRow ? expiredRow.count : 0,
      todayCollectionPaise: todayCollectionRow ? todayCollectionRow.total : 0,
      monthCollectionPaise: monthCollectionRow ? monthCollectionRow.total : 0,
      totalDuesPaise: duesRow ? duesRow.total_dues : 0
    };
  }

  /**
   * Export all members with subscription & financial data for CSV generation
   */
  async getGymMembersForCsv(gymId) {
    const { results } = await this.db
      .prepare(
        `SELECT m.member_code, m.full_name, m.mobile, m.joining_date, m.status as member_status,
                s.plan_name, s.start_date, s.end_date, s.total_fee_paise, s.paid_fee_paise
         FROM members m
         LEFT JOIN subscriptions s ON m.id = s.member_id AND s.status IN ('active', 'expired')
         WHERE m.gym_id = ?
         ORDER BY m.id ASC`
      )
      .bind(gymId)
      .all();
    return results || [];
  }

  // ==========================================================================
  // 9. CONVERSATIONAL STATE MACHINE
  // ==========================================================================

  /**
   * Get user's active wizard/conversation state
   */
  async getConversation(telegramId) {
    const row = await this.db
      .prepare(`SELECT * FROM conversations WHERE telegram_id = ?`)
      .bind(telegramId)
      .first();

    if (!row) return null;
    let data = {};
    try {
      data = JSON.parse(row.data_json || '{}');
    } catch (e) {
      data = {};
    }

    return {
      telegramId: row.telegram_id,
      gymId: row.gym_id,
      state: row.state,
      step: row.step,
      data
    };
  }

  /**
   * Save or update conversation state
   */
  async setConversation(telegramId, gymId, state, step, data = {}) {
    const now = getNowIST();
    const dataJson = JSON.stringify(data);

    return this.db
      .prepare(
        `INSERT INTO conversations (telegram_id, gym_id, state, step, data_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(telegram_id) DO UPDATE SET
           gym_id = excluded.gym_id,
           state = excluded.state,
           step = excluded.step,
           data_json = excluded.data_json,
           updated_at = excluded.updated_at`
      )
      .bind(telegramId, gymId, state, step, dataJson, now)
      .run();
  }

  /**
   * Clear conversation back to IDLE
   */
  async clearConversation(telegramId) {
    return this.db
      .prepare(`DELETE FROM conversations WHERE telegram_id = ?`)
      .bind(telegramId)
      .run();
  }

  // ==========================================================================
  // 10. AUDIT LOGGING
  // ==========================================================================

  async logActivity(gymId, telegramId, action, details = {}) {
    const now = getNowIST();
    return this.db
      .prepare(
        `INSERT INTO activity_logs (gym_id, telegram_id, action, details_json, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(gymId, telegramId, action, JSON.stringify(details), now)
      .run();
  }

  // ==========================================================================
  // 11. MEMBER PORTAL & SELF-SERVICE
  // ==========================================================================

  /**
   * Find member by linked Telegram ID (including gym info & active subscription)
   */
  async getMemberByTelegramId(telegramId) {
    return this.db
      .prepare(
        `SELECT m.*, 
                g.name as gym_name, g.phone as gym_phone, g.city as gym_city, g.status as gym_status,
                g.owner_telegram_id as gym_owner_telegram_id,
                s.id as subscription_id, s.plan_name, s.duration_months, s.start_date, s.end_date,
                s.total_fee_paise, s.paid_fee_paise, s.status as subscription_status
         FROM members m
         JOIN gyms g ON m.gym_id = g.id
         LEFT JOIN subscriptions s ON m.id = s.member_id AND s.status IN ('active', 'expired')
         WHERE m.telegram_id = ?
         ORDER BY s.id DESC
         LIMIT 1`
      )
      .bind(telegramId)
      .first();
  }

  /**
   * Find all gym memberships by 10-digit mobile number
   */
  async getMembersByMobile(mobile) {
    const { results } = await this.db
      .prepare(
        `SELECT m.*, g.name as gym_name, g.city as gym_city, g.status as gym_status
         FROM members m
         JOIN gyms g ON m.gym_id = g.id
         WHERE m.mobile = ? AND m.status != 'archived' AND g.status = 'active'
         ORDER BY m.id DESC`
      )
      .bind(mobile)
      .all();
    return results || [];
  }

  /**
   * Link a Telegram user ID to a member profile
   */
  async linkMemberTelegram(gymId, memberId, telegramId) {
    const now = getNowIST();
    await this.db
      .prepare(`UPDATE members SET telegram_id = ?, updated_at = ? WHERE id = ? AND gym_id = ?`)
      .bind(telegramId, now, memberId, gymId)
      .run();

    return this.getMemberProfile(gymId, memberId);
  }

  /**
   * Unlink a Telegram account from member record
   */
  async unlinkMemberTelegram(telegramId) {
    const now = getNowIST();
    return this.db
      .prepare(`UPDATE members SET telegram_id = NULL, updated_at = ? WHERE telegram_id = ?`)
      .bind(now, telegramId)
      .run();
  }

  /**
   * Get all payment records for a member
   */
  async getMemberPaymentHistory(gymId, memberId) {
    const { results } = await this.db
      .prepare(
        `SELECT p.*, s.plan_name
         FROM payments p
         LEFT JOIN subscriptions s ON p.subscription_id = s.id
         WHERE p.gym_id = ? AND p.member_id = ?
         ORDER BY p.id DESC`
      )
      .bind(gymId, memberId)
      .all();
    return results || [];
  }

  // ==========================================================================
  // 12. PENDING REGISTRATIONS (QR-Code Member Self-Registration Queue)
  // ==========================================================================

  /**
   * Create a new pending self-registration
   */
  async createPendingRegistration({
    gymId,
    telegramId,
    fullName,
    mobile,
    planId,
    planName,
    durationMonths,
    standardFeePaise
  }) {
    const now = getNowIST();
    const result = await this.db
      .prepare(
        `INSERT INTO pending_registrations (
          gym_id, telegram_id, full_name, mobile, plan_id, plan_name,
          duration_months, standard_fee_paise, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
      )
      .bind(
        gymId,
        telegramId,
        fullName,
        mobile,
        planId,
        planName,
        durationMonths,
        standardFeePaise,
        now,
        now
      )
      .run();

    return { id: result.meta?.last_row_id };
  }

  /**
   * Get all pending registrations for a gym
   */
  async getPendingRegistrationsByGym(gymId) {
    const { results } = await this.db
      .prepare(
        `SELECT * FROM pending_registrations
         WHERE gym_id = ? AND status = 'pending'
         ORDER BY id DESC`
      )
      .bind(gymId)
      .all();
    return results || [];
  }

  /**
   * Count pending registrations for a gym
   */
  async countPendingRegistrations(gymId) {
    const row = await this.db
      .prepare(`SELECT COUNT(*) as count FROM pending_registrations WHERE gym_id = ? AND status = 'pending'`)
      .bind(gymId)
      .first();
    return row ? row.count : 0;
  }

  /**
   * Get pending registration by ID (optional gym check)
   */
  async getPendingRegistrationById(id, gymId = null) {
    if (gymId) {
      return this.db
        .prepare(`SELECT * FROM pending_registrations WHERE id = ? AND gym_id = ?`)
        .bind(id, gymId)
        .first();
    }
    return this.db
      .prepare(`SELECT * FROM pending_registrations WHERE id = ?`)
      .bind(id)
      .first();
  }

  /**
   * Get pending registration by Telegram ID (optional gym check)
   */
  async getPendingRegistrationByTelegram(telegramId, gymId = null) {
    if (gymId) {
      return this.db
        .prepare(
          `SELECT pr.*, g.name as gym_name, g.phone as gym_phone, g.city as gym_city
           FROM pending_registrations pr
           JOIN gyms g ON pr.gym_id = g.id
           WHERE pr.telegram_id = ? AND pr.gym_id = ? AND pr.status = 'pending'
           ORDER BY pr.id DESC
           LIMIT 1`
        )
        .bind(telegramId, gymId)
        .first();
    }
    return this.db
      .prepare(
        `SELECT pr.*, g.name as gym_name, g.phone as gym_phone, g.city as gym_city
         FROM pending_registrations pr
         JOIN gyms g ON pr.gym_id = g.id
         WHERE pr.telegram_id = ? AND pr.status = 'pending'
         ORDER BY pr.id DESC
         LIMIT 1`
      )
      .bind(telegramId)
      .first();
  }

  /**
   * Update pending registration status ('approved' or 'rejected')
   */
  async updatePendingRegistrationStatus(id, status, gymId = null) {
    const now = getNowIST();
    if (gymId) {
      return this.db
        .prepare(`UPDATE pending_registrations SET status = ?, updated_at = ? WHERE id = ? AND gym_id = ?`)
        .bind(status, now, id, gymId)
        .run();
    }
    return this.db
      .prepare(`UPDATE pending_registrations SET status = ?, updated_at = ? WHERE id = ?`)
      .bind(status, now, id)
      .run();
  }
}
