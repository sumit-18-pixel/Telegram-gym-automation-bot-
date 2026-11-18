// src/services/authService.js

export class AuthService {
  /**
   * @param {import('../db/client.js').DbClient} db
   * @param {string|number} platformAdminId
   */
  constructor(db, platformAdminId) {
    this.db = db;
    this.platformAdminId = platformAdminId ? String(platformAdminId) : null;
  }

  /**
   * Resolve user context from incoming Telegram message / callback
   */
  async resolveUser(telegramId, fromObj = {}) {
    const strTgId = String(telegramId);
    const isPlatformAdmin = this.platformAdminId && strTgId === this.platformAdminId;

    let user = await this.db.getUserByTelegramId(telegramId);

    // If user is Platform Admin but not in DB yet, create admin record
    if (!user && isPlatformAdmin) {
      await this.db.db
        .prepare(
          `INSERT INTO users (telegram_id, username, first_name, role, language)
           VALUES (?, ?, ?, 'platform_admin', 'en')
           ON CONFLICT(telegram_id) DO NOTHING`
        )
        .bind(telegramId, fromObj.username || '', fromObj.first_name || 'Admin')
        .run();

      user = await this.db.getUserByTelegramId(telegramId);
    }

    if (!user) {
      return {
        isAuthenticated: false,
        isPlatformAdmin: false,
        language: 'en',
        user: null,
        gym: null
      };
    }

    // Check if platform admin override applies
    const hasAdminRole = user.role === 'platform_admin' || isPlatformAdmin;

    return {
      isAuthenticated: true,
      isPlatformAdmin: hasAdminRole,
      role: hasAdminRole ? 'platform_admin' : user.role,
      language: user.language || 'en',
      gymId: user.gym_id,
      gymName: user.gym_name || 'My Gym',
      isGymActive: user.gym_status !== 'suspended',
      user
    };
  }
}
