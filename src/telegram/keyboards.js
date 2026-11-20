// src/telegram/keyboards.js
import { t } from '../locales/index.js';
import { formatINR } from '../utils/currency.js';

/**
 * Language selection inline keyboard
 */
export function getLanguageKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: '🇬🇧 English', callback_data: 'lang:en' },
        { text: '🇮🇳 हिन्दी (Hindi)', callback_data: 'lang:hi' }
      ]
    ]
  };
}

/**
 * Main Gym Manager Dashboard Keyboard
 */
export function getMainDashboardKeyboard(lang, isPlatformAdmin = false, hasMemberPass = false, pendingCount = 0) {
  const keyboard = [];

  if (pendingCount > 0) {
    keyboard.push([
      { text: t('btn_pending_reg', lang, { count: pendingCount }), callback_data: 'action:pending_reg' }
    ]);
  }

  keyboard.push(
    [
      { text: t('btn_add_member', lang), callback_data: 'action:add_member' },
      { text: t('btn_all_members', lang), callback_data: 'action:all_members' }
    ],
    [
      { text: t('btn_search_member', lang), callback_data: 'action:search_member' },
      { text: t('btn_expiring', lang), callback_data: 'action:expiring' }
    ],
    [
      { text: t('btn_renew', lang), callback_data: 'action:renew' },
      { text: t('btn_payments', lang), callback_data: 'action:payments' }
    ],
    [
      { text: t('btn_reports', lang), callback_data: 'action:reports' },
      { text: t('btn_settings', lang), callback_data: 'action:settings' }
    ],
    [
      { text: t('btn_gym_qr', lang), callback_data: 'action:gym_qr' }
    ]
  );

  if (hasMemberPass) {
    keyboard.push([
      { text: t('btn_switch_to_member_pass', lang), callback_data: 'mem:card' }
    ]);
  }

  if (isPlatformAdmin) {
    keyboard.push([
      { text: '👑 Platform Admin Panel', callback_data: 'action:admin_menu' }
    ]);
  }

  return { inline_keyboard: keyboard };
}

/**
 * Plan selection keyboard
 */
export function getPlanSelectionKeyboard(plans, lang) {
  const keyboard = plans.map(p => [
    {
      text: `${p.name} - ${formatINR(p.price_paise)} (${p.duration_months} M)`,
      callback_data: `plan_select:${p.id}`
    }
  ]);

  keyboard.push([{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]);
  return { inline_keyboard: keyboard };
}

/**
 * Joining date selection keyboard (quick "Today" button)
 */
export function getJoiningDateKeyboard(lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_today', lang), callback_data: 'date_select:today' }],
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ]
  };
}

/**
 * Membership Fee confirmation keyboard
 */
export function getFeeKeyboard(feePaise, lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_keep_fee', lang, { fee: formatINR(feePaise) }), callback_data: `fee_select:${feePaise}` }],
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ]
  };
}

/**
 * Payment amount options keyboard
 */
export function getPaymentAmountKeyboard(totalFeePaise, lang) {
  return {
    inline_keyboard: [
      [
        { text: `${t('btn_full_amount', lang)} (${formatINR(totalFeePaise)})`, callback_data: `paid_select:${totalFeePaise}` }
      ],
      [
        { text: t('btn_partial_amount', lang), callback_data: 'paid_select:custom' },
        { text: t('btn_zero_amount', lang), callback_data: 'paid_select:0' }
      ],
      [
        { text: t('btn_cancel', lang), callback_data: 'action:cancel' }
      ]
    ]
  };
}

/**
 * Payment Mode selection keyboard
 */
export function getPaymentModeKeyboard(lang) {
  return {
    inline_keyboard: [
      [
        { text: t('btn_cash', lang), callback_data: 'mode_select:cash' },
        { text: t('btn_upi', lang), callback_data: 'mode_select:upi' }
      ],
      [
        { text: t('btn_bank', lang), callback_data: 'mode_select:bank_transfer' },
        { text: t('btn_other', lang), callback_data: 'mode_select:other' }
      ],
      [
        { text: t('btn_cancel', lang), callback_data: 'action:cancel' }
      ]
    ]
  };
}

/**
 * Confirmation Keyboard (Confirm & Save / Cancel)
 */
export function getConfirmKeyboard(confirmAction, lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_confirm', lang), callback_data: `confirm:${confirmAction}` }],
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ]
  };
}

/**
 * Member profile action buttons
 */
export function getMemberProfileKeyboard(memberId, lang) {
  return {
    inline_keyboard: [
      [
        { text: t('btn_quick_renew', lang), callback_data: `member_renew:${memberId}` },
        { text: t('btn_record_payment', lang), callback_data: `member_pay:${memberId}` }
      ],
      [
        { text: t('btn_archive', lang), callback_data: `member_archive:${memberId}` },
        { text: t('btn_back', lang), callback_data: 'action:dashboard' }
      ]
    ]
  };
}

/**
 * Simple Cancel Button Keyboard
 */
export function getCancelKeyboard(lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ]
  };
}

/**
 * Reports screen keyboard
 */
export function getReportsKeyboard(lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_download_csv', lang), callback_data: 'action:download_csv' }],
      [{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]
    ]
  };
}

/**
 * Settings screen keyboard
 */
export function getSettingsKeyboard(lang) {
  return {
    inline_keyboard: [
      [{ text: t('btn_gym_qr', lang), callback_data: 'action:gym_qr' }],
      [{ text: t('btn_change_language', lang), callback_data: 'action:change_language' }],
      [{ text: t('btn_plans_manage', lang), callback_data: 'action:view_plans' }],
      [{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]
    ]
  };
}

/**
 * Super Admin Menu keyboard
 */
export function getAdminMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '🏢 Register New Gym', callback_data: 'admin:register_gym' }],
      [{ text: '📋 View All Gyms', callback_data: 'admin:list_gyms' }],
      [{ text: '⬅️ Back to Dashboard', callback_data: 'action:dashboard' }]
    ]
  };
}

/**
 * Pagination Keyboard
 */
export function getPaginationKeyboard(page, totalPages, prefix, lang) {
  const row = [];
  if (page > 1) {
    row.push({ text: t('btn_prev', lang), callback_data: `${prefix}:${page - 1}` });
  }
  if (page < totalPages) {
    row.push({ text: t('btn_next', lang), callback_data: `${prefix}:${page + 1}` });
  }

  const keyboard = [];
  if (row.length > 0) keyboard.push(row);
  keyboard.push([{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]);

  return { inline_keyboard: keyboard };
}

/**
 * Guest Welcome Gateway Keyboard
 */
export function getGuestWelcomeKeyboard(lang = 'en') {
  return {
    inline_keyboard: [
      [{ text: t('btn_guest_member', lang), callback_data: 'guest:member_login' }],
      [{ text: t('btn_guest_owner', lang), callback_data: 'guest:owner_info' }],
      [{ text: t('btn_change_language', lang), callback_data: 'guest:lang' }]
    ]
  };
}

/**
 * Member Login - Reply Keyboard for Native Phone Sharing
 */
export function getMemberShareContactKeyboard(lang = 'en') {
  return {
    keyboard: [
      [{ text: t('btn_share_contact', lang), request_contact: true }],
      [{ text: t('btn_cancel', lang) }]
    ],
    resize_keyboard: true,
    one_time_keyboard: true
  };
}

/**
 * Member Portal Dashboard Keyboard
 */
export function getMemberDashboardKeyboard(lang = 'en', isStaff = false) {
  const keyboard = [
    [
      { text: t('btn_mem_card', lang), callback_data: 'mem:card' },
      { text: t('btn_mem_payments', lang), callback_data: 'mem:payments' }
    ],
    [
      { text: t('btn_mem_renew', lang), callback_data: 'mem:renew' },
      { text: t('btn_mem_contact', lang), callback_data: 'mem:contact' }
    ],
    [
      { text: t('btn_change_language', lang), callback_data: 'mem:lang' },
      { text: t('btn_mem_unlink', lang), callback_data: 'mem:unlink' }
    ]
  ];

  if (isStaff) {
    keyboard.push([
      { text: t('btn_switch_to_owner_dashboard', lang), callback_data: 'action:dashboard' }
    ]);
  }

  return { inline_keyboard: keyboard };
}

/**
 * Member Renewal Plan Selector Keyboard
 */
export function getMemberRenewKeyboard(plans, lang = 'en') {
  const keyboard = plans.map(p => [
    {
      text: `📦 ${p.name} - ${formatINR(p.price_paise)} (${p.duration_months} M)`,
      callback_data: `mem_plan:${p.id}`
    }
  ]);

  keyboard.push([{ text: t('btn_back_to_pass', lang), callback_data: 'mem:card' }]);
  return { inline_keyboard: keyboard };
}

/**
 * Multiple Gym Selector Keyboard for Member Phone Match
 */
export function getGymSelectionKeyboard(memberships, lang = 'en') {
  const keyboard = memberships.map(m => [
    {
      text: `🏢 ${m.gym_name} (${m.member_code})`,
      callback_data: `mem_select_gym:${m.id}`
    }
  ]);

  keyboard.push([{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]);
  return { inline_keyboard: keyboard };
}

/**
 * Self-Registration: Plan Selection Keyboard
 */
export function getSelfRegPlanKeyboard(plans, lang = 'en') {
  const keyboard = plans.map(p => [
    {
      text: `📦 ${p.name} - ${formatINR(p.price_paise)} (${p.duration_months} M)`,
      callback_data: `reg_plan:${p.id}`
    }
  ]);

  keyboard.push([{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]);
  return { inline_keyboard: keyboard };
}

/**
 * Self-Registration: Confirmation Keyboard
 */
export function getSelfRegConfirmKeyboard(lang = 'en') {
  return {
    inline_keyboard: [
      [{ text: t('btn_submit_registration', lang), callback_data: 'self_reg:submit' }],
      [{ text: t('btn_cancel', lang), callback_data: 'action:cancel' }]
    ]
  };
}

/**
 * Owner Action on New Self-Registration
 */
export function getPendingRegOwnerActionKeyboard(regId, lang = 'en') {
  return {
    inline_keyboard: [
      [{ text: t('btn_collect_fee_activate', lang), callback_data: `appr_reg:start:${regId}` }],
      [{ text: t('btn_reject_registration', lang), callback_data: `appr_reg:reject:${regId}` }]
    ]
  };
}

/**
 * List of Pending Registrations
 */
export function getPendingRegistrationsListKeyboard(registrations, lang = 'en') {
  const keyboard = registrations.map(r => [
    {
      text: `👤 ${r.full_name} (${r.requested_plan_name || 'Plan'}) - ${r.mobile}`,
      callback_data: `appr_reg:start:${r.id}`
    }
  ]);

  keyboard.push([{ text: t('btn_back', lang), callback_data: 'action:dashboard' }]);
  return { inline_keyboard: keyboard };
}
