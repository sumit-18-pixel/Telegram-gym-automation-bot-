// test/integration/routerE2E.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockD1Database } from '../helpers/mockDb.js';
import { DbClient } from '../../src/db/client.js';
import { TelegramRouter } from '../../src/telegram/router.js';

test('Telegram Router End-to-End Webhook Simulation', async () => {
  const d1 = createMockD1Database();
  const db = new DbClient(d1);

  // Capture outgoing Telegram requests
  const outgoingMessages = [];
  globalThis.fetch = async (url, options) => {
    const body = options?.body ? JSON.parse(options.body) : {};
    outgoingMessages.push({ url, body });
    return {
      json: async () => ({ ok: true, result: { message_id: outgoingMessages.length } })
    };
  };

  const router = new TelegramRouter(db, 'MOCK_BOT_TOKEN', '999999');

  // 1. Super Admin registers a new gym via DB
  const gym = await db.createGym({
    id: 'gym_spartan_1',
    name: 'Spartan Gym',
    ownerTelegramId: 12345,
    phone: '9876543210',
    city: 'Jaipur'
  });

  // 2. Owner sends /start
  await router.handleUpdate({
    message: {
      chat: { id: 12345 },
      from: { id: 12345, first_name: 'Vikram', username: 'vikram_spartan' },
      text: '/start'
    }
  });

  const lastMsg = outgoingMessages[outgoingMessages.length - 1];
  assert.match(lastMsg.body.text, /Spartan Gym/);
  // Verify dashboard buttons are present
  const keyboard = lastMsg.body.reply_markup.inline_keyboard;
  assert.equal(keyboard.length, 5); // 4 rows of 2 buttons each + 1 row with QR code button
  assert.equal(keyboard[0][0].text, '➕ Add New Member');
  assert.equal(keyboard[0][1].text, '👥 All Members');

  // 3. User clicks "➕ Add New Member" button
  await router.handleUpdate({
    callback_query: {
      id: 'cb_1',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 100 },
      data: 'action:add_member'
    }
  });

  let conv = await db.getConversation(12345);
  assert.equal(conv.state, 'ADD_MEMBER');
  assert.equal(conv.step, 'NAME');

  // 4. User types member name "Kavita Singh"
  await router.handleUpdate({
    message: {
      chat: { id: 12345 },
      from: { id: 12345 },
      text: 'Kavita Singh'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'MOBILE');
  assert.equal(conv.data.fullName, 'Kavita Singh');

  // 5. User types invalid mobile "12345" -> Should prompt error and stay on MOBILE
  await router.handleUpdate({
    message: {
      chat: { id: 12345 },
      from: { id: 12345 },
      text: '12345'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'MOBILE', 'Should stay on MOBILE step when input is invalid');

  // 6. User enters valid mobile "9876501234"
  await router.handleUpdate({
    message: {
      chat: { id: 12345 },
      from: { id: 12345 },
      text: '9876501234'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'PLAN');
  assert.equal(conv.data.mobile, '9876501234');

  // 7. User selects 1 Month plan (plan id: 1)
  await router.handleUpdate({
    callback_query: {
      id: 'cb_2',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 101 },
      data: 'plan_select:1'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'START_DATE');

  // 8. User clicks "Today"
  await router.handleUpdate({
    callback_query: {
      id: 'cb_3',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 102 },
      data: 'date_select:today'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'FEE');

  // 9. User clicks "Keep Standard Fee"
  await router.handleUpdate({
    callback_query: {
      id: 'cb_4',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 103 },
      data: `fee_select:${conv.data.standardFeePaise}`
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'PAID');

  // 10. User selects Full Payment
  await router.handleUpdate({
    callback_query: {
      id: 'cb_5',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 104 },
      data: `paid_select:${conv.data.totalFeePaise}`
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'PAYMENT_MODE');

  // 11. User chooses UPI
  await router.handleUpdate({
    callback_query: {
      id: 'cb_6',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 105 },
      data: 'mode_select:upi'
    }
  });

  conv = await db.getConversation(12345);
  assert.equal(conv.step, 'CONFIRM');

  // 12. User clicks "✅ Confirm & Save"
  await router.handleUpdate({
    callback_query: {
      id: 'cb_7',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 106 },
      data: 'confirm:save_member'
    }
  });

  // Verify conversation is cleared
  conv = await db.getConversation(12345);
  assert.equal(conv, null);

  // Verify member is in DB
  const member = await db.checkDuplicateMobile(gym.id, '9876501234');
  assert.ok(member);
  assert.equal(member.full_name, 'Kavita Singh');
  assert.equal(member.member_code, 'GM-1001');

  // 13. Test Language Switching to Hindi
  await router.handleUpdate({
    callback_query: {
      id: 'cb_8',
      from: { id: 12345 },
      message: { chat: { id: 12345 }, message_id: 107 },
      data: 'lang:hi'
    }
  });

  const user = await db.getUserByTelegramId(12345);
  assert.equal(user.language, 'hi');

  // Now sending /start should render dashboard in Hindi
  await router.handleUpdate({
    message: {
      chat: { id: 12345 },
      from: { id: 12345 },
      text: '/start'
    }
  });

  const hindiDashboard = outgoingMessages[outgoingMessages.length - 1];
  assert.match(hindiDashboard.body.text, /में आपका स्वागत है/);
  assert.equal(hindiDashboard.body.reply_markup.inline_keyboard[0][0].text, '➕ नया सदस्य जोड़ें');
});
