-- ============================================================================
-- GYM MANAGER TELEGRAM BOT - D1 DATABASE SCHEMA
-- Multi-tenant SQLite Schema with Strict Gym Isolation
-- All financial values are stored in integer PAISE (1 INR = 100 paise)
-- Timezone: Asia/Kolkata (stored as ISO / YYYY-MM-DD strings)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. GYMS (Multi-tenant isolation root)
CREATE TABLE IF NOT EXISTS gyms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    owner_telegram_id INTEGER NOT NULL,
    phone TEXT,
    city TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gyms_owner ON gyms(owner_telegram_id);
CREATE INDEX IF NOT EXISTS idx_gyms_status ON gyms(status);

-- 2. USERS (Platform admins, Gym owners, Gym staff/managers)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT,
    telegram_id INTEGER NOT NULL UNIQUE,
    username TEXT,
    first_name TEXT,
    role TEXT NOT NULL DEFAULT 'gym_manager' CHECK (role IN ('platform_admin', 'gym_owner', 'gym_manager')),
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_telegram ON users(telegram_id);
CREATE INDEX IF NOT EXISTS idx_users_gym ON users(gym_id);

-- 3. PLANS (Configurable membership packages per gym)
CREATE TABLE IF NOT EXISTS plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    name TEXT NOT NULL,
    duration_months INTEGER NOT NULL CHECK (duration_months > 0),
    price_paise INTEGER NOT NULL CHECK (price_paise >= 0),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_plans_gym ON plans(gym_id);

-- 4. MEMBERS (Gym customer records)
CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_code TEXT NOT NULL,
    full_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    telegram_id INTEGER,
    language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
    joining_date TEXT NOT NULL, -- YYYY-MM-DD
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    UNIQUE(gym_id, mobile) -- Strict unique constraint per gym
);

CREATE INDEX IF NOT EXISTS idx_members_gym ON members(gym_id);
CREATE INDEX IF NOT EXISTS idx_members_gym_status ON members(gym_id, status);
CREATE INDEX IF NOT EXISTS idx_members_gym_code ON members(gym_id, member_code);
CREATE INDEX IF NOT EXISTS idx_members_gym_mobile ON members(gym_id, mobile);
CREATE INDEX IF NOT EXISTS idx_members_telegram ON members(telegram_id);
CREATE INDEX IF NOT EXISTS idx_members_mobile_lookup ON members(mobile);

-- 5. SUBSCRIPTIONS (Membership terms & lifecycle)
CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_id INTEGER NOT NULL,
    plan_id INTEGER,
    plan_name TEXT NOT NULL,
    duration_months INTEGER NOT NULL,
    start_date TEXT NOT NULL, -- YYYY-MM-DD
    end_date TEXT NOT NULL,   -- YYYY-MM-DD (calculated expiry)
    total_fee_paise INTEGER NOT NULL CHECK (total_fee_paise >= 0),
    paid_fee_paise INTEGER NOT NULL DEFAULT 0 CHECK (paid_fee_paise >= 0),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'renewed', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_subs_gym_dates ON subscriptions(gym_id, end_date);
CREATE INDEX IF NOT EXISTS idx_subs_gym_status ON subscriptions(gym_id, status);
CREATE INDEX IF NOT EXISTS idx_subs_member ON subscriptions(member_id);

-- 6. PAYMENTS (Audit log of all financial transactions)
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_id INTEGER NOT NULL,
    subscription_id INTEGER,
    amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
    payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'bank_transfer', 'other')),
    notes TEXT,
    recorded_by_telegram_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_gym ON payments(gym_id);
CREATE INDEX IF NOT EXISTS idx_payments_gym_created ON payments(gym_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments(member_id);

-- 7. REMINDERS (Deduplication record for scheduled notifications)
CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_id INTEGER NOT NULL,
    subscription_id INTEGER NOT NULL,
    reminder_type TEXT NOT NULL CHECK (reminder_type IN ('7_days', '3_days', 'today', 'expired')),
    scheduled_date TEXT NOT NULL, -- YYYY-MM-DD
    sent_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
    UNIQUE(subscription_id, reminder_type, scheduled_date) -- Prevents duplicate sends
);

CREATE INDEX IF NOT EXISTS idx_reminders_gym ON reminders(gym_id);

-- 8. SETTINGS (Gym-specific preferences)
CREATE TABLE IF NOT EXISTS settings (
    gym_id TEXT PRIMARY KEY,
    currency TEXT NOT NULL DEFAULT 'INR',
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
    daily_report_enabled INTEGER NOT NULL DEFAULT 1 CHECK (daily_report_enabled IN (0, 1)),
    daily_report_time TEXT NOT NULL DEFAULT '09:00',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

-- 9. ACTIVITY LOGS (Auditing changes)
CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT,
    telegram_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    details_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_logs_gym ON activity_logs(gym_id);

-- 10. CONVERSATIONS (State machine for Telegram multi-step interactive wizard)
CREATE TABLE IF NOT EXISTS conversations (
    telegram_id INTEGER PRIMARY KEY,
    gym_id TEXT,
    state TEXT NOT NULL DEFAULT 'IDLE',
    step TEXT,
    data_json TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_conv_telegram ON conversations(telegram_id);

-- 11. PENDING REGISTRATIONS (Self-service member applicant queue from QR code)
CREATE TABLE IF NOT EXISTS pending_registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    telegram_id INTEGER NOT NULL,
    full_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    plan_id INTEGER,
    plan_name TEXT NOT NULL,
    duration_months INTEGER NOT NULL,
    standard_fee_paise INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pending_reg_gym ON pending_registrations(gym_id, status);
CREATE INDEX IF NOT EXISTS idx_pending_reg_tg ON pending_registrations(telegram_id);
