-- Migration: 0001_initial.sql
-- Initializes Gym Manager Multi-Tenant Database Schema

PRAGMA foreign_keys = ON;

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

CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_code TEXT NOT NULL,
    full_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    joining_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'archived')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    UNIQUE(gym_id, mobile)
);

CREATE INDEX IF NOT EXISTS idx_members_gym ON members(gym_id);
CREATE INDEX IF NOT EXISTS idx_members_gym_status ON members(gym_id, status);
CREATE INDEX IF NOT EXISTS idx_members_gym_code ON members(gym_id, member_code);
CREATE INDEX IF NOT EXISTS idx_members_gym_mobile ON members(gym_id, mobile);

CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_id INTEGER NOT NULL,
    plan_id INTEGER,
    plan_name TEXT NOT NULL,
    duration_months INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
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

CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gym_id TEXT NOT NULL,
    member_id INTEGER NOT NULL,
    subscription_id INTEGER NOT NULL,
    reminder_type TEXT NOT NULL CHECK (reminder_type IN ('7_days', '3_days', 'today', 'expired')),
    scheduled_date TEXT NOT NULL,
    sent_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
    UNIQUE(subscription_id, reminder_type, scheduled_date)
);

CREATE INDEX IF NOT EXISTS idx_reminders_gym ON reminders(gym_id);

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

CREATE TABLE IF NOT EXISTS conversations (
    telegram_id INTEGER PRIMARY KEY,
    gym_id TEXT,
    state TEXT NOT NULL DEFAULT 'IDLE',
    step TEXT,
    data_json TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_conv_telegram ON conversations(telegram_id);
