// test/integration/memberPortal.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { TelegramRouter } from '../../src/telegram/router.js';
import { ReminderService } from '../../src/services/reminderService.js';
import { inrToPaise } from '../../src/utils/currency.js';
import { getTodayIST, addMonths } from '../../src/utils/date.js';

test('Production Member Portal & Multi-Role Verification', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  const outgoingMessages = [];
  globalThis.fetch = async (url, options) => {
    let body = {};
    if (typeof options?.body === 'string') {
      try { body = JSON.parse(options.body); } catch {}
    }
    outgoingMessages.push({ url, body });
    return {
      json: async () => ({ ok: true, result: { message_id: outgoingMessages.length } })
    };
  };

  const router = new TelegramRouter(db, 'TEST_BOT_TOKEN', '999999');

  // 1. Setup Gym and Owner
  const gym = await db.createGym({
    id: 'gym_titan',
    name: 'Titan Fitness',
    ownerTelegramId: 55555,
    phone: '9988776655',
    city: 'Bangalore'
  });

  const memberTelegramId = 77777;

  // 2. Guest User (Member not logged in yet) sends /start
  await router.handleUpdate({
    message: {
      chat: { id: memberTelegramId },
      from: { id: memberTelegramId, first_name: 'Rahul' },
      text: '/start'
    }
  });

  let lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Welcome to Gym Automation/i);
  const guestKeyboard = lastMsg.body.reply_markup.inline_keyboard;
  assert.equal(guestKeyboard[0][0].callback_data, 'guest:member_login');
  assert.equal(guestKeyboard[1][0].callback_data, 'guest:owner_info');

  // 3. User taps "I am a Gym Member"
  await router.handleUpdate({
    callback_query: {
      id: 'cb_guest_login',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 10 },
      data: 'guest:member_login'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Member Login/i);

  // 4. User enters an unknown phone number
  await router.handleUpdate({
    message: {
      chat: { id: memberTelegramId },
      from: { id: memberTelegramId },
      text: '9999999999'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /No active gym membership found/i);

  // 5. Gym Manager registers this member in Titan Fitness
  const today = getTodayIST();
  const expiryDate = addMonths(today, 3);
  const created = await db.createMemberWithSubscription({
    gymId: 'gym_titan',
    fullName: 'Rahul Verma',
    mobile: '9876543210',
    joiningDate: today,
    planId: 1,
    planName: '3 Months Plan',
    durationMonths: 3,
    endDate: expiryDate,
    totalFeePaise: inrToPaise(3500),
    paidFeePaise: inrToPaise(3500),
    paymentMode: 'upi',
    recordedByTelegramId: 55555
  });

  assert.ok(created.memberId);

  // 6. User re-attempts login with correct 10-digit number
  await router.handleUpdate({
    callback_query: {
      id: 'cb_guest_login_2',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 11 },
      data: 'guest:member_login'
    }
  });

  await router.handleUpdate({
    message: {
      chat: { id: memberTelegramId },
      from: { id: memberTelegramId },
      text: '9876543210'
    }
  });

  // Verify successful linking and digital pass display
  const linkSuccessMsg = outgoingMessages[outgoingMessages.length - 2];
  assert.match(linkSuccessMsg.body.text, /linked to \*Titan Fitness\*/i);

  const passMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(passMsg.body.text, /Titan Fitness – Digital Pass/i);
  assert.match(passMsg.body.text, /Rahul Verma/i);
  assert.match(passMsg.body.text, /GM-1001/);
  assert.match(passMsg.body.text, /3 Months Plan/);

  // Verify member record has telegram_id linked in DB
  const linkedMember = await db.getMemberByTelegramId(memberTelegramId);
  assert.equal(linkedMember.full_name, 'Rahul Verma');
  assert.equal(linkedMember.telegram_id, memberTelegramId);

  // 7. Subsequent /start automatically loads Digital Member Pass
  await router.handleUpdate({
    message: {
      chat: { id: memberTelegramId },
      from: { id: memberTelegramId },
      text: '/start'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Titan Fitness – Digital Pass/i);

  // 8. Member checks Payment Receipts
  await router.handleUpdate({
    callback_query: {
      id: 'cb_mem_pay',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 20 },
      data: 'mem:payments'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Your Payment Receipts/i);
  assert.match(lastMsg.body.text, /Receipt #1/);
  assert.match(lastMsg.body.text, /3,500/);

  // 9. Member Requests Renewal
  await router.handleUpdate({
    callback_query: {
      id: 'cb_mem_renew',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 21 },
      data: 'mem:renew'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Request Membership Renewal/i);

  // Select a plan (e.g. plan 1)
  const plans = await db.getPlansByGym('gym_titan');
  await router.handleUpdate({
    callback_query: {
      id: 'cb_mem_plan_1',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 22 },
      data: `mem_plan:${plans[0].id}`
    }
  });

  // Verify owner (55555) received the renewal alert
  const ownerAlert = outgoingMessages.find(
    m => m.body.chat_id === 55555 && m.body.text?.includes('New Membership Renewal Request')
  );
  assert.ok(ownerAlert, 'Gym owner must receive renewal notification');
  assert.match(ownerAlert.body.text, /Rahul Verma/);

  // 10. Security / RBAC check: Member tries to click owner/manager callback
  await router.handleUpdate({
    callback_query: {
      id: 'cb_malicious',
      from: { id: memberTelegramId },
      message: { chat: { id: memberTelegramId }, message_id: 23 },
      data: 'action:reports'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  // Must NOT show reports, must render member pass
  assert.doesNotMatch(lastMsg.body.text, /Total Members/);
  assert.match(lastMsg.body.text, /Digital Pass/);

  // 11. Automated Reminders sent to both Owner AND Member directly
  // Create a subscription expiring today
  const expMember = await db.createMemberWithSubscription({
    gymId: 'gym_titan',
    fullName: 'Suresh Kumar',
    mobile: '9123456789',
    joiningDate: '2026-08-19',
    planId: plans[0].id,
    planName: plans[0].name,
    durationMonths: 1,
    endDate: today, // Expires TODAY
    totalFeePaise: inrToPaise(1000),
    paidFeePaise: inrToPaise(1000),
    paymentMode: 'cash',
    recordedByTelegramId: 55555
  });

  const sureshTelegramId = 88888;
  await db.linkMemberTelegram('gym_titan', expMember.memberId, sureshTelegramId);

  const reminderService = new ReminderService(db, 'TEST_BOT_TOKEN');
  await reminderService.sendGymReminders(gym);

  // Check if Suresh (member) received personal reminder
  const memberReminder = outgoingMessages.find(
    m => m.body.chat_id === sureshTelegramId && m.body.text?.includes('Expires Today')
  );
  assert.ok(memberReminder, 'Expiring member must receive direct reminder on Telegram');
  assert.match(memberReminder.body.text, /Suresh Kumar/);
  assert.match(memberReminder.body.text, /Titan Fitness/);

  // 12. Dual-Role Resolution Test: User is Owner of Gym B, but also Member of Gym A (which is suspended)
  const dualOwnerId = 6056306399;
  // Create Gym B where dualOwnerId is owner
  await db.createGym({
    id: 'gym_sparta',
    name: 'Sparta Gym',
    ownerTelegramId: dualOwnerId,
    phone: '7766554433',
    city: 'Pauri'
  });

  // Link dualOwnerId as a member of Gym A
  await db.linkMemberTelegram('gym_titan', expMember.memberId, dualOwnerId);

  // Suspend Gym A
  await db.updateGymStatus('gym_titan', 'suspended');

  // dualOwnerId sends /start
  await router.handleUpdate({
    message: {
      chat: { id: dualOwnerId },
      from: { id: dualOwnerId, first_name: 'SpartaOwner' },
      text: '/start'
    }
  });

  lastMsg = outgoingMessages[outgoingMessages.length - 1];
  // Must render Sparta Gym dashboard, NOT suspended Titan Fitness!
  assert.match(lastMsg.body.text, /Sparta Gym/);
  assert.doesNotMatch(lastMsg.body.text, /suspended/i);
  // Must include button to switch to their personal member pass
  const hasMemberPassBtn = lastMsg.body.reply_markup?.inline_keyboard?.some(row =>
    row.some(btn => btn.callback_data === 'mem:card')
  );
  assert.ok(hasMemberPassBtn, 'Owner with linked member record must see Member Pass switch button');
});
