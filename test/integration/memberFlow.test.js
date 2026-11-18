// test/integration/memberFlow.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { TelegramRouter } from '../../src/telegram/router.js';

test('Full Member Lifecycle Integration: Add -> View -> Pay -> Renew', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  // Setup test gym
  const gym = await db.createGym({
    id: 'gym_fitness_club',
    name: 'Fitness Club',
    ownerTelegramId: 555555,
    phone: '9998887776',
    city: 'Bengaluru'
  });

  const plans = await db.getPlansByGym(gym.id);
  const plan1Month = plans.find(p => p.duration_months === 1);
  assert.ok(plan1Month, 'Default 1 month plan must exist');

  // STEP 1: Add New Member
  const newMember = await db.createMemberWithSubscription({
    gymId: gym.id,
    fullName: 'Vikas Patel',
    mobile: '9876543210',
    joiningDate: '2026-02-01',
    planId: plan1Month.id,
    planName: plan1Month.name,
    durationMonths: plan1Month.duration_months,
    endDate: '2026-03-01',
    totalFeePaise: 100000,
    paidFeePaise: 60000, // ₹600 paid, ₹400 pending
    paymentMode: 'upi',
    recordedByTelegramId: 555555
  });

  assert.equal(newMember.memberCode, 'GM-1001');

  // Verify member profile
  const profile = await db.getMemberProfile(gym.id, newMember.memberId);
  assert.equal(profile.full_name, 'Vikas Patel');
  assert.equal(profile.mobile, '9876543210');
  assert.equal(profile.status, 'active');
  assert.equal(profile.total_fee_paise, 100000);
  assert.equal(profile.paid_fee_paise, 60000);

  // STEP 2: Record Payment towards pending balance
  await db.recordPayment({
    gymId: gym.id,
    memberId: newMember.memberId,
    subscriptionId: profile.subscription_id,
    amountPaise: 40000, // Pay remaining ₹400
    paymentMode: 'cash',
    recordedByTelegramId: 555555
  });

  const updatedProfile = await db.getMemberProfile(gym.id, newMember.memberId);
  assert.equal(updatedProfile.paid_fee_paise, 100000, 'Fee paid must now be ₹1,000');

  // Check payment history
  const payments = await db.getPaymentsByMember(gym.id, newMember.memberId);
  assert.equal(payments.length, 2, 'Must have 2 payment records');
  assert.equal(payments[0].amount_paise, 40000);
  assert.equal(payments[1].amount_paise, 60000);

  // STEP 3: Renew Membership
  const renewal = await db.renewMemberSubscription({
    gymId: gym.id,
    memberId: newMember.memberId,
    planId: plan1Month.id,
    planName: plan1Month.name,
    durationMonths: plan1Month.duration_months,
    startDate: '2026-03-01', // Extends from current expiry!
    endDate: '2026-04-01',
    totalFeePaise: 100000,
    paidFeePaise: 100000,
    paymentMode: 'upi',
    recordedByTelegramId: 555555
  });

  assert.equal(renewal.startDate, '2026-03-01');
  assert.equal(renewal.endDate, '2026-04-01');

  const renewedProfile = await db.getMemberProfile(gym.id, newMember.memberId);
  assert.equal(renewedProfile.end_date, '2026-04-01', 'End date must be extended to 2026-04-01');
  assert.equal(renewedProfile.status, 'active');

  // Verify old subscription is marked 'renewed'
  const oldSub = await db.db
    .prepare('SELECT status FROM subscriptions WHERE id = ?')
    .bind(profile.subscription_id)
    .first();
  assert.equal(oldSub.status, 'renewed');
});
