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

    // Check if user is a linked gym member
    let member = await this.db.getMemberByTelegramId(telegramId);

    if (!user && !member) {
      return {
        isAuthenticated: false,
        isPlatformAdmin: false,
        role: 'guest',
        language: 'en',
        user: null,
        gym: null,
        member: null
      };
    }

    // Check if platform admin override applies
    const hasAdminRole = (user && user.role === 'platform_admin') || isPlatformAdmin;
    const isStaff = user && (user.role === 'gym_owner' || user.role === 'gym_manager');
    const isMember = (user && user.role === 'member') || (!isStaff && !hasAdminRole && !!member);

    const resolvedRole = hasAdminRole
      ? 'platform_admin'
      : isStaff
      ? user.role
      : isMember
      ? 'member'
      : 'guest';

    let gymId = null;
    let gymName = 'My Gym';
    let gymStatus = 'active';

    if (isStaff || hasAdminRole) {
      gymId = user?.gym_id || null;
      gymName = user?.gym_name || (hasAdminRole ? 'Platform Admin' : 'My Gym');
      gymStatus = user?.gym_status || 'active';
    } else if (member) {
      gymId = member.gym_id;
      gymName = member.gym_name || 'My Gym';
      gymStatus = member.gym_status || 'active';
    }

    const preferredLanguage = (isStaff || hasAdminRole)
      ? ((user && user.language) || (member && member.language) || 'en')
      : ((member && member.language) || (user && user.language) || 'en');

    return {
      isAuthenticated: true,
      isPlatformAdmin: hasAdminRole,
      role: resolvedRole,
      language: preferredLanguage,
      gymId,
      gymName: gymName || 'My Gym',
      isGymActive: gymStatus !== 'suspended',
      user,
      member
    };
  }
}
