// test/integration/isolation.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';

test('Multi-tenant Gym Data Isolation & Security Test', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  // 1. Create two separate gyms
  const gym1 = await db.createGym({
    id: 'gym_power_101',
    name: 'Power Fitness',
    ownerTelegramId: 111111,
    phone: '9876543210',
    city: 'Delhi'
  });

  const gym2 = await db.createGym({
    id: 'gym_gold_202',
    name: 'Gold Gym',
    ownerTelegramId: 222222,
    phone: '9876543211',
    city: 'Mumbai'
  });

  assert.equal(gym1.name, 'Power Fitness');
  assert.equal(gym2.name, 'Gold Gym');

  // 2. Add Member to Gym 1
  const m1 = await db.createMemberWithSubscription({
    gymId: gym1.id,
    fullName: 'Rahul Sharma',
    mobile: '9811111111',
    joiningDate: '2026-01-01',
    planId: 1,
    planName: '1 Month',
    durationMonths: 1,
    endDate: '2026-02-01',
    totalFeePaise: 100000,
    paidFeePaise: 100000,
    paymentMode: 'cash',
    recordedByTelegramId: 111111
  });

  // 3. Add Member to Gym 2
  const m2 = await db.createMemberWithSubscription({
    gymId: gym2.id,
    fullName: 'Pooja Verma',
    mobile: '9822222222',
    joiningDate: '2026-01-01',
    planId: 5, // gym 2 plan
    planName: '3 Months',
    durationMonths: 3,
    endDate: '2026-04-01',
    totalFeePaise: 250000,
    paidFeePaise: 150000,
    paymentMode: 'upi',
    recordedByTelegramId: 222222
  });

  // 4. CROSS-GYM ACCESS VERIFICATION:
  // Gym 1 searches for "Pooja" (Member of Gym 2) -> MUST return empty
  const gym1SearchPooja = await db.searchMembers(gym1.id, 'Pooja');
  assert.equal(gym1SearchPooja.length, 0, 'Gym 1 must NOT see Gym 2 members in search');

  // Gym 2 searches for "Rahul" (Member of Gym 1) -> MUST return empty
  const gym2SearchRahul = await db.searchMembers(gym2.id, 'Rahul');
  assert.equal(gym2SearchRahul.length, 0, 'Gym 2 must NOT see Gym 1 members in search');

  // Gym 1 attempts to query Member 2 by ID -> MUST return null
  const gym1GetM2 = await db.getMemberProfile(gym1.id, m2.memberId);
  assert.equal(gym1GetM2, null, 'Gym 1 must NOT access Gym 2 member profile by ID');

  // 5. PER-GYM UNIQUE MOBILE CONSTRAINT TEST:
  // Same mobile in same gym MUST fail
  const duplicateInGym1 = await db.checkDuplicateMobile(gym1.id, '9811111111');
  assert.notEqual(duplicateInGym1, null, 'Duplicate mobile within same gym must be detected');

  // Same mobile in DIFFERENT gym MUST be allowed
  const duplicateInGym2 = await db.checkDuplicateMobile(gym2.id, '9811111111');
  assert.equal(duplicateInGym2, null, 'Same mobile in different gym must NOT conflict');

  // 6. FINANCIAL REVENUE ISOLATION:
  const statsGym1 = await db.getGymDashboardStats(gym1.id);
  const statsGym2 = await db.getGymDashboardStats(gym2.id);

  assert.equal(statsGym1.totalMembers, 1);
  assert.equal(statsGym1.todayCollectionPaise, 100000); // Gym 1 collection only
  assert.equal(statsGym1.totalDuesPaise, 0);

  assert.equal(statsGym2.totalMembers, 1);
  assert.equal(statsGym2.todayCollectionPaise, 150000); // Gym 2 collection only
  assert.equal(statsGym2.totalDuesPaise, 100000);       // Gym 2 dues only (2500 - 1500)
});
