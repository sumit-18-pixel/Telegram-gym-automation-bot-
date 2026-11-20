-- Migration 0003: Add Pending Registrations table for member self-registration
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
