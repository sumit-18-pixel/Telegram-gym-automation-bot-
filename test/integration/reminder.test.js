// test/integration/reminder.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { ReminderService } from '../../src/services/reminderService.js';
import { getTodayIST } from '../../src/utils/date.js';

test('Automated Reminders & Deduplication Test', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  const gym = await db.createGym({
    id: 'gym_titan_500',
    name: 'Titan Gym',
    ownerTelegramId: 777777,
    phone: '9876543210',
    city: 'Pune'
  });

  const today = getTodayIST();
  // Member 1: Expiring in 7 days
  const in7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  await db.createMemberWithSubscription({
    gymId: gym.id,
    fullName: 'Suresh Raina',
    mobile: '9870000001',
    joiningDate: '2026-01-01',
    planId: 1,
    planName: '1 Month',
    durationMonths: 1,
    endDate: in7Days,
    totalFeePaise: 100000,
    paidFeePaise: 100000,
    paymentMode: 'cash',
    recordedByTelegramId: 777777
  });

  // Member 2: Expiring in 3 days
  const in3Days = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  await db.createMemberWithSubscription({
    gymId: gym.id,
    fullName: 'Rohit Sharma',
    mobile: '9870000002',
    joiningDate: '2026-01-01',
    planId: 1,
    planName: '1 Month',
    durationMonths: 1,
    endDate: in3Days,
    totalFeePaise: 100000,
    paidFeePaise: 100000,
    paymentMode: 'upi',
    recordedByTelegramId: 777777
  });

  // Mock global fetch for Telegram sendMessage calls
  const sentTelegramCalls = [];
  globalThis.fetch = async (url, options) => {
    sentTelegramCalls.push({ url, body: JSON.parse(options.body) });
    return {
      json: async () => ({ ok: true, result: { message_id: sentTelegramCalls.length } })
    };
  };

  const reminderService = new ReminderService(db, 'TEST_BOT_TOKEN');

  // FIRST RUN: Should send 2 reminders (one for 7 days, one for 3 days)
  const sentCount1 = await reminderService.sendGymReminders(gym);
  assert.equal(sentCount1, 2, 'Must send 2 reminders on first run');
  assert.equal(sentTelegramCalls.length, 2);

  // SECOND RUN (Simulating cron re-running on same day): Must send 0 reminders due to deduplication!
  const sentCount2 = await reminderService.sendGymReminders(gym);
  assert.equal(sentCount2, 0, 'Deduplication must prevent sending duplicate reminders on the same day');
  assert.equal(sentTelegramCalls.length, 2, 'No new Telegram calls should be made');

  // Test Daily Digest
  const digestSent = await reminderService.sendGymDailyDigest(gym);
  assert.equal(digestSent, true);
  assert.equal(sentTelegramCalls.length, 3, 'Digest message must be sent');
  assert.match(sentTelegramCalls[2].body.text, /GYM DAILY MORNING DIGEST/);
});
