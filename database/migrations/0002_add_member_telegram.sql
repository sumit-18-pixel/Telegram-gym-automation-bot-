-- Migration: 0002_add_member_telegram.sql
-- Enables gym members to authenticate via Telegram and access member portal

-- 1. Add telegram_id column to members table
ALTER TABLE members ADD COLUMN telegram_id INTEGER;

-- 2. Add language column to members table
ALTER TABLE members ADD COLUMN language TEXT NOT NULL DEFAULT 'en';

-- 3. Create index on telegram_id for fast member lookup
CREATE INDEX IF NOT EXISTS idx_members_telegram ON members(telegram_id);

-- 4. Create index on mobile for cross-gym member phone login
CREATE INDEX IF NOT EXISTS idx_members_mobile_lookup ON members(mobile);
