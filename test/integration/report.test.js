// test/integration/report.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { ReportService } from '../../src/services/reportService.js';

test('Business Reports & CSV Generation Test', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  const gym = await db.createGym({
    id: 'gym_metro_fit',
    name: 'Metro Fitness',
    ownerTelegramId: 999999,
    phone: '9876543210',
    city: 'Hyderabad'
  });

  // Member 1: Paid in full
  await db.createMemberWithSubscription({
    gymId: gym.id,
    fullName: 'Ananya Roy',
    mobile: '9111111111',
    joiningDate: '2026-01-10',
    planId: 1,
    planName: '1 Month',
    durationMonths: 1,
    endDate: '2026-02-10',
    totalFeePaise: 100000,
    paidFeePaise: 100000,
    paymentMode: 'cash',
    recordedByTelegramId: 999999
  });

  // Member 2: Partial payment with pending due
  await db.createMemberWithSubscription({
    gymId: gym.id,
    fullName: 'Karan Mehra',
    mobile: '9222222222',
    joiningDate: '2026-01-15',
    planId: 2,
    planName: '3 Months',
    durationMonths: 3,
    endDate: '2026-04-15',
    totalFeePaise: 250000,
    paidFeePaise: 100000, // ₹1,500 due
    paymentMode: 'upi',
    recordedByTelegramId: 999999
  });

  // Check Dashboard Stats
  const stats = await db.getGymDashboardStats(gym.id);
  assert.equal(stats.totalMembers, 2);
  assert.equal(stats.activeMembers, 2);
  assert.equal(stats.todayCollectionPaise, 200000); // 1000 + 1000 = ₹2,000
  assert.equal(stats.totalDuesPaise, 150000);       // ₹1,500 pending

  // Check CSV generation
  const reportService = new ReportService(db);
  const csv = await reportService.generateMembersCsv(gym.id);

  assert.ok(csv.startsWith('"Member Code","Full Name","Mobile Number"'));
  assert.match(csv, /"Ananya Roy","9111111111"/);
  assert.match(csv, /"Karan Mehra","9222222222"/);
  assert.match(csv, /"1000"/); // ₹1,000
  assert.match(csv, /"1500"/); // ₹1,500 balance
});
