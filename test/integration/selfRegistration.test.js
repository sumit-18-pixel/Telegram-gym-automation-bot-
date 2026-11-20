// test/integration/selfRegistration.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { TelegramRouter } from '../../src/telegram/router.js';
import { inrToPaise, formatINR } from '../../src/utils/currency.js';

test('QR Member Self-Registration & Owner Fee Activation E2E Flow', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  const outgoingRequests = [];
  globalThis.fetch = async (url, options) => {
    let body = {};
    if (typeof options?.body === 'string') {
      try { body = JSON.parse(options.body); } catch {}
    }
    const record = { url, body, method: options?.method || 'POST' };
    outgoingRequests.push(record);
    return {
      json: async () => ({ ok: true, result: { message_id: outgoingRequests.length, ...body } })
    };
  };

  const router = new TelegramRouter(db, 'TEST_BOT_TOKEN', '999999');

  // 1. Setup Gym and Owner
  const gym = await db.createGym({
    id: 'gym_iron',
    name: 'Iron Temple Gym',
    ownerTelegramId: 44444,
    phone: '9876543210',
    city: 'Mumbai'
  });

  const ownerTelegramId = 44444;
  const customerTelegramId = 77777;

  // Verify Gym Plans were seeded
  const plans = await db.getPlansByGym(gym.id);
  assert.ok(plans.length >= 4, 'Gym should have standard seeded plans');
  const threeMonthPlan = plans.find(p => p.duration_months === 3);
  assert.ok(threeMonthPlan, 'Should have 3-month plan');

  // ==========================================================================
  // STEP 1: Owner requests Front Desk QR Code
  // ==========================================================================
  await router.handleUpdate({
    callback_query: {
      id: 'cb_qr_1',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 101 },
      data: 'action:gym_qr'
    }
  });

  const qrReq = outgoingRequests.find(r => r.url.includes('/sendPhoto'));
  assert.ok(qrReq, 'sendPhoto should have been called for QR Code');
  assert.match(qrReq.body.photo, /api\.qrserver\.com/i);
  assert.match(qrReq.body.photo, /join_gym_iron/i);
  assert.match(qrReq.body.caption, /Iron Temple Gym – Front Desk Registration QR Code/i);

  // ==========================================================================
  // STEP 2: Customer Scans QR Code (Deep Link /start join_gym_iron)
  // ==========================================================================
  await router.handleUpdate({
    message: {
      chat: { id: customerTelegramId },
      from: { id: customerTelegramId, first_name: 'Amit', last_name: 'Verma' },
      text: `/start join_${gym.id}`
    }
  });

  let lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Welcome to Iron Temple Gym/i);
  assert.match(lastReq.body.text, /What is your Full Name\?/i);

  // Verify conversation state
  let conv = await db.getConversation(customerTelegramId);
  assert.equal(conv.state, 'SELF_REG_NAME');
  assert.equal(conv.gymId, gym.id);

  // ==========================================================================
  // STEP 3: Customer Enters Name
  // ==========================================================================
  await router.handleUpdate({
    message: {
      chat: { id: customerTelegramId },
      from: { id: customerTelegramId },
      text: 'Amit Verma'
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Mobile Number/i);
  assert.ok(lastReq.body.reply_markup.keyboard, 'Should show share contact keyboard');

  conv = await db.getConversation(customerTelegramId);
  assert.equal(conv.state, 'SELF_REG_MOBILE');
  assert.equal(conv.data.fullName, 'Amit Verma');

  // ==========================================================================
  // STEP 4: Customer Shares/Enters Mobile Number
  // ==========================================================================
  await router.handleUpdate({
    message: {
      chat: { id: customerTelegramId },
      from: { id: customerTelegramId },
      text: '9811223344'
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Choose Your Membership Plan/i);
  assert.ok(lastReq.body.reply_markup.inline_keyboard.length >= 4, 'Should show plans keyboard');

  conv = await db.getConversation(customerTelegramId);
  assert.equal(conv.state, 'SELF_REG_PLAN');
  assert.equal(conv.data.mobile, '9811223344');

  // ==========================================================================
  // STEP 5: Customer Selects 3-Month Plan
  // ==========================================================================
  await router.handleUpdate({
    callback_query: {
      id: 'cb_plan_select',
      from: { id: customerTelegramId },
      message: { chat: { id: customerTelegramId }, message_id: 105 },
      data: `reg_plan:${threeMonthPlan.id}`
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Confirm Your Registration Details/i);
  assert.match(lastReq.body.text, /Amit Verma/i);
  assert.match(lastReq.body.text, /9811223344/i);
  assert.match(lastReq.body.text, /3 Months/i);

  conv = await db.getConversation(customerTelegramId);
  assert.equal(conv.state, 'SELF_REG_CONFIRM');

  // ==========================================================================
  // STEP 6: Customer Confirms and Submits Registration
  // ==========================================================================
  const reqCountBeforeSubmit = outgoingRequests.length;
  await router.handleUpdate({
    callback_query: {
      id: 'cb_submit_reg',
      from: { id: customerTelegramId },
      message: { chat: { id: customerTelegramId }, message_id: 106 },
      data: 'self_reg:submit'
    }
  });

  // Verify Applicant Received Confirmation
  const customerConfirmation = outgoingRequests.find(
    (r, idx) => idx >= reqCountBeforeSubmit && r.body.chat_id === customerTelegramId
  );
  assert.ok(customerConfirmation, 'Applicant should receive submission confirmation');
  assert.match(customerConfirmation.body.text, /Registration Submitted Successfully/i);
  assert.match(customerConfirmation.body.text, /Please pay your membership fee at the gym front desk/i);

  // Verify Gym Owner Received Alert Notification
  const ownerAlert = outgoingRequests.find(
    (r, idx) => idx >= reqCountBeforeSubmit && r.body.chat_id === ownerTelegramId
  );
  assert.ok(ownerAlert, 'Gym Owner should receive instant new registration alert');
  assert.match(ownerAlert.body.text, /New Member Registration Request/i);
  assert.match(ownerAlert.body.text, /Amit Verma/i);
  assert.match(ownerAlert.body.text, /9811223344/i);

  // Verify Pending Registration Table in D1 Database
  const pendingList = await db.getPendingRegistrationsByGym(gym.id);
  assert.equal(pendingList.length, 1);
  const pendingReg = pendingList[0];
  assert.equal(pendingReg.full_name, 'Amit Verma');
  assert.equal(pendingReg.mobile, '9811223344');
  assert.equal(pendingReg.plan_id, threeMonthPlan.id);
  assert.equal(pendingReg.status, 'pending');

  // Check Dashboard Pending Badge
  const pendingCount = await db.countPendingRegistrations(gym.id);
  assert.equal(pendingCount, 1);

  // ==========================================================================
  // STEP 7: Owner Clicks [ 💰 Collect Fee & Activate ]
  // ==========================================================================
  await router.handleUpdate({
    callback_query: {
      id: 'cb_owner_approve',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 107 },
      data: `appr_reg:start:${pendingReg.id}`
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Membership Fee/i);
  assert.ok(lastReq.body.reply_markup.inline_keyboard, 'Should show fee options');

  // Owner keeps standard fee
  await router.handleUpdate({
    callback_query: {
      id: 'cb_fee_standard',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 108 },
      data: `fee_select:${threeMonthPlan.price_paise}`
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Payment Received/i);

  // Owner selects full payment
  await router.handleUpdate({
    callback_query: {
      id: 'cb_paid_full',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 109 },
      data: `paid_select:${threeMonthPlan.price_paise}`
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Payment Mode/i);

  // Owner selects UPI
  await router.handleUpdate({
    callback_query: {
      id: 'cb_mode_upi',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 110 },
      data: 'mode_select:upi'
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Confirm Member Details/i);
  assert.match(lastReq.body.text, /Amit Verma/i);
  assert.match(lastReq.body.text, /UPI/i);

  // Owner confirms activation
  const reqCountBeforeActivation = outgoingRequests.length;
  await router.handleUpdate({
    callback_query: {
      id: 'cb_confirm_activation',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 111 },
      data: 'confirm:activate_self_reg'
    }
  });

  // Verify Owner Received Member Profile Screen
  const ownerSuccess = outgoingRequests.find(
    (r, idx) => idx >= reqCountBeforeActivation && r.body.chat_id === ownerTelegramId
  );
  assert.ok(ownerSuccess, 'Owner should receive creation success');
  assert.match(ownerSuccess.body.text, /Member Registered Successfully/i);

  // Verify Member Received Digital Pass Activation Message
  const memberPassMsg = outgoingRequests.find(
    (r, idx) => idx >= reqCountBeforeActivation && r.body.chat_id === customerTelegramId
  );
  assert.ok(memberPassMsg, 'Member should receive congratulatory pass message');
  assert.match(memberPassMsg.body.text, /Congratulations, Amit Verma/i);
  assert.match(memberPassMsg.body.text, /Iron Temple Gym/i);

  // Verify Member Record in Database
  const createdMember = await db.getMemberByTelegramId(customerTelegramId);
  assert.ok(createdMember, 'Member should now exist and be linked to telegram_id');
  assert.equal(createdMember.full_name, 'Amit Verma');
  assert.equal(createdMember.mobile, '9811223344');
  assert.equal(createdMember.status, 'active');

  // Verify Pending Record is marked as Approved
  const resolvedPending = await db.getPendingRegistrationById(pendingReg.id);
  assert.equal(resolvedPending.status, 'approved');

  // Verify Pending Count is now 0
  const countAfter = await db.countPendingRegistrations(gym.id);
  assert.equal(countAfter, 0);

  // ==========================================================================
  // STEP 8: Member accesses their digital pass via /start
  // ==========================================================================
  await router.handleUpdate({
    message: {
      chat: { id: customerTelegramId },
      from: { id: customerTelegramId },
      text: '/start'
    }
  });

  lastReq = outgoingRequests[outgoingRequests.length - 1];
  assert.match(lastReq.body.text, /Digital Pass/i);
  assert.match(lastReq.body.text, /Amit Verma/i);
  assert.match(lastReq.body.text, /Iron Temple Gym/i);

  // ==========================================================================
  // STEP 9: Rejection Flow Verification
  // ==========================================================================
  const secondCustomer = 88882;
  // Second applicant submits
  await db.createPendingRegistration({
    gymId: gym.id,
    telegramId: secondCustomer,
    fullName: 'Ravi Kumar',
    mobile: '9822334455',
    planId: threeMonthPlan.id,
    planName: threeMonthPlan.name,
    durationMonths: threeMonthPlan.duration_months,
    standardFeePaise: threeMonthPlan.price_paise
  });

  const secondPendingList = await db.getPendingRegistrationsByGym(gym.id);
  assert.equal(secondPendingList.length, 1);
  const rejectTarget = secondPendingList[0];

  const reqCountBeforeReject = outgoingRequests.length;
  await router.handleUpdate({
    callback_query: {
      id: 'cb_reject',
      from: { id: ownerTelegramId },
      message: { chat: { id: ownerTelegramId }, message_id: 115 },
      data: `appr_reg:reject:${rejectTarget.id}`
    }
  });

  const rejectRecord = await db.getPendingRegistrationById(rejectTarget.id);
  assert.equal(rejectRecord.status, 'rejected');

  const customerRejectNotice = outgoingRequests.find(
    (r, idx) => idx >= reqCountBeforeReject && r.body.chat_id === secondCustomer
  );
  assert.ok(customerRejectNotice, 'Customer should be notified of rejection');
  assert.match(customerRejectNotice.body.text, /declined/i);

  console.log('✔ All QR Member Self-Registration & Owner Fee Activation tests passed successfully!');
});
