// src/locales/en.js

export default {
  // Common buttons & labels
  btn_cancel: '❌ Cancel',
  btn_back: '⬅️ Back',
  btn_confirm: '✅ Confirm & Save',
  btn_today: '📅 Today',
  btn_full_amount: '💰 Full Payment',
  btn_partial_amount: '💵 Partial / Custom',
  btn_zero_amount: '⏳ Pay Later (₹0)',
  btn_cash: '💵 Cash',
  btn_upi: '📱 UPI',
  btn_bank: '🏦 Bank Transfer',
  btn_other: '💳 Other',

  // Welcome & Dashboard
  welcome_title: '🏋️‍♂️ *Welcome to {gym_name}*',
  welcome_sub: 'Your complete gym management dashboard. Manage members, fees, and renewals with simple buttons.',
  select_language_prompt: '🌐 *Please choose your preferred language:*\nकृपया अपनी पसंदीदा भाषा चुनें:',
  dashboard_title: '🏋️‍♂️ *{gym_name} – Dashboard*',
  dashboard_desc: 'Select an option below to manage your gym:',
  
  // Dashboard Buttons
  btn_add_member: '➕ Add New Member',
  btn_all_members: '👥 All Members',
  btn_search_member: '🔍 Search Member',
  btn_expiring: '⚠️ Expiring Soon',
  btn_renew: '🔄 Renew Membership',
  btn_payments: '💳 Record Payment',
  btn_reports: '📊 Reports & Stats',
  btn_settings: '⚙️ Settings',

  // Wizard: Add Member
  wizard_add_title: '➕ *Add New Member*',
  step_name: '👤 *Step 1/6: Member Name*\n\nPlease enter the full name of the member:',
  step_mobile: '📱 *Step 2/6: Mobile Number*\n\nPlease enter the 10-digit mobile number:',
  step_plan: '📦 *Step 3/6: Select Membership Plan*\n\nChoose one of the available plans:',
  step_joining_date: '📅 *Step 4/6: Joining Date*\n\nClick *Today* or reply with date in `YYYY-MM-DD` format:',
  step_fee: '💰 *Step 5/6: Membership Fee*\n\nPlan standard fee is *{fee}*.\nReply with the agreed fee in ₹, or click *Keep Standard*:',
  btn_keep_fee: '✅ Keep {fee}',
  step_paid: '💵 *Step 6/6: Initial Payment Received*\n\nTotal fee: *{fee}*\nHow much did the member pay today?',
  step_payment_mode: '💳 *Select Payment Mode*\n\nReceived *{amount}*. Choose payment method:',
  
  confirm_member_title: '📋 *Please Confirm Member Details*',
  confirm_member_body: '👤 *Name:* {name}\n📱 *Mobile:* {mobile}\n📦 *Plan:* {plan} ({duration} Months)\n📅 *Joining Date:* {start_date}\n⏳ *Expiry Date:* {end_date}\n💰 *Total Fee:* {total_fee}\n💵 *Paid Today:* {paid_fee}\n⚠️ *Pending Balance:* {balance}\n💳 *Payment Mode:* {mode}',
  
  member_added_success: '🎉 *Member Registered Successfully!*\n\n🆔 *Member ID:* `{code}`\n👤 *Name:* {name}\n📱 *Mobile:* {mobile}\n📅 *Expiry Date:* {end_date}\n💰 *Balance Due:* {balance}',
  btn_view_profile: '👤 View Profile',
  btn_quick_renew: '🔄 Renew',
  btn_record_payment: '💵 Collect Fee',

  // Search & Member Profile
  search_prompt: '🔍 *Search Member*\n\nEnter Member Name, Mobile Number, or Member ID (e.g. `GM-1001`):',
  search_results_title: '🔍 *Search Results ({count})*',
  no_members_found: '❌ No members found matching `{query}`. Please try another search.',
  member_profile_title: '🏋️‍♂️ *Member Profile – {code}*',
  member_profile_body: '👤 *Name:* {name}\n📱 *Mobile:* {mobile}\n📊 *Status:* {status}\n📅 *Joined:* {joining_date}\n\n📦 *Active Plan:* {plan}\n⏳ *Valid Till:* {end_date} ({days_left})\n\n💰 *Total Fee:* {total_fee}\n💵 *Amount Paid:* {paid_fee}\n⚠️ *Pending Due:* {balance}',
  btn_archive: '📁 Archive Member',
  member_archived_success: '✅ Member `{code}` has been archived.',

  // Status Labels
  status_active: '🟢 Active',
  status_expired: '🔴 Expired',
  status_expiring: '🟡 Expiring Soon',
  status_archived: '⚪ Archived',
  days_left_positive: '{days} days remaining',
  days_left_today: 'Expires Today!',
  days_left_negative: 'Expired {days} days ago',

  // All Members List
  all_members_title: '👥 *All Members ({total})*',
  page_indicator: 'Page {page} of {totalPages}',
  btn_prev: '⬅️ Previous',
  btn_next: 'Next ➡️',

  // Expiring Memberships
  expiring_title: '⚠️ *Memberships Expiring Soon / Expired*',
  no_expiring_members: '🎉 Awesome! No memberships are expiring in the next 7 days.',

  // Renew Membership
  renew_wizard_title: '🔄 *Renew Membership*',
  renew_select_member: 'Search or select the member to renew:',
  renew_step_plan: '📦 *Select New Plan for {name}*:\n(Current Expiry: {current_expiry})',
  renew_step_fee: '💰 *Renewal Fee*\nStandard fee for *{plan}* is *{fee}*.\nReply with agreed fee or keep standard:',
  renew_step_paid: '💵 *Renewal Payment Received*\nTotal fee: *{fee}*\nHow much was paid today?',
  renew_confirm_body: '🔄 *Confirm Renewal for {name}*\n\n📦 *New Plan:* {plan}\n📅 *New Start Date:* {start_date}\n⏳ *New Expiry Date:* {end_date}\n💰 *Total Fee:* {total_fee}\n💵 *Paid Today:* {paid_fee}\n⚠️ *Pending Balance:* {balance}\n💳 *Payment Mode:* {mode}',
  renew_success: '🎉 *Membership Renewed Successfully!*\n\n👤 *Member:* {name}\n⏳ *New Expiry Date:* {end_date}\n⚠️ *Balance Due:* {balance}',

  // Record Payment
  payment_wizard_title: '💳 *Record Payment*',
  payment_select_member: 'Search or select the member to record payment for:',
  payment_no_dues: '✅ This member has NO pending dues (Balance: ₹0).',
  payment_step_amount: '💵 *Record Payment for {name}*\n\nTotal Pending Due: *{balance}*\nReply with amount received in ₹:',
  payment_confirm_body: '💳 *Confirm Payment*\n\n👤 *Member:* {name}\n💵 *Payment Amount:* {amount}\n💳 *Payment Mode:* {mode}\n⚠️ *Remaining Due after this:* {remaining}',
  payment_success: '✅ *Payment Recorded Successfully!*\n\n👤 *Member:* {name}\n💵 *Amount Received:* {amount} via {mode}\n⚠️ *Remaining Balance:* {balance}',

  // Reports
  reports_title: '📊 *{gym_name} – Business Reports*',
  reports_summary: '👥 *Total Members:* {total_members}\n🟢 *Active Members:* {active_members}\n🟡 *Expiring in 7 Days:* {expiring_members}\n🔴 *Expired Members:* {expired_members}\n\n💰 *Today\'s Collection:* {today_collection}\n📅 *This Month\'s Collection:* {month_collection}\n⚠️ *Total Dues / Outstanding:* {total_dues}',
  btn_download_csv: '📥 Download CSV Member List',
  csv_generating: '⏳ Generating CSV export for all members...',
  csv_caption: '📄 *Member List Export ({gym_name})*\nGenerated on {date}',

  // Settings
  settings_title: '⚙️ *Settings – {gym_name}*',
  settings_body: '🌐 *Current Language:* {language}\n🏢 *Gym Name:* {gym_name}\n🆔 *Gym ID:* `{gym_id}`',
  btn_change_language: '🌐 Change Language / भाषा बदलें',
  btn_plans_manage: '📋 View Plans & Pricing',
  language_updated: '✅ Language updated to *English* successfully!',

  // Admin Panel (Platform Admin)
  admin_title: '👑 *Platform Super Admin*',
  admin_body: 'Manage SaaS Gyms and onboarding.',
  btn_admin_register_gym: '🏢 Register New Gym',
  btn_admin_list_gyms: '📋 View All Gyms',
  admin_enter_gym_name: '🏢 Enter the *Gym Name* to register:',
  admin_enter_owner_telegram: '👤 Enter the Owner\'s *Telegram User ID* (Numeric, e.g. `12345678`):',
  admin_enter_phone: '📱 Enter the Gym / Owner Phone Number:',
  admin_enter_city: '📍 Enter the Gym City / Location:',
  admin_gym_created: '🎉 *New Gym Registered Successfully!*\n\n🆔 *Gym ID:* `{gym_id}`\n🏢 *Name:* {name}\n👤 *Owner Telegram ID:* `{owner_id}`\n📍 *City:* {city}',
  admin_unauthorized: '⛔ *Access Denied.* You do not have platform admin privileges.',
  owner_onboarded_notification: '🎉 *Congratulations!*\n\nYour gym *{gym_name}* has been successfully registered on Gym Manager Bot!\nYou are registered as the Gym Owner.\n\nTap the button below or send /start to launch your management dashboard:',
  btn_switch_to_member_pass: '🪪 View My Personal Member Pass',
  btn_switch_to_owner_dashboard: '🏋️‍♂️ Switch to Gym Dashboard',

  // Errors & Alerts
  error_invalid_mobile: '❌ Invalid phone number. Please enter a valid 10-digit Indian mobile number (e.g. 9876543210):',
  error_duplicate_mobile: '❌ A member with mobile number `{mobile}` is already registered in this gym.\nPlease enter a different mobile number:',
  error_invalid_name: '❌ Please enter a valid name (2 to 50 letters):',
  error_invalid_amount: '❌ Please enter a valid numeric amount (e.g. 1500):',
  error_generic: '⚠️ Something went wrong. Please try again or tap /start to refresh.',
  action_cancelled: '❌ Action cancelled. Returning to main menu.',
  unregistered_user: '👋 Welcome! You are not registered as a gym manager yet.\nPlease contact your platform administrator with your Telegram ID: `{telegram_id}`',
  gym_suspended: '⚠️ Your gym account has been suspended. Please contact platform support.',

  // Guest Onboarding & Role Selection
  btn_guest_member: '👤 I am a Gym Member / सदस्य लॉगिन',
  btn_guest_owner: '👔 Gym Owner / Manager Info',
  guest_welcome_title: '🏋️‍♂️ *Welcome to Gym Automation!*',
  guest_welcome_body: 'Manage your gym or access your personal gym membership card directly through Telegram.\n\nPlease select your role below to get started:',
  guest_owner_info_text: '👔 *Gym Owner & Manager Onboarding*\n\nTo onboard your gym onto this platform, please reach out to the platform admin with your Telegram ID: `{telegram_id}`\n\nOnce registered, you can manage your members, fees, renewals, and automatic reminders right here!',
  step_member_login_phone: '📱 *Member Login*\n\nPlease share your phone number using the button below or type your 10-digit registered mobile number (e.g. `9876543210`):',
  btn_share_contact: '📱 Share Phone Number',
  mem_not_found: '❌ No active gym membership found for mobile number *{mobile}*.\n\nPlease make sure your gym owner has added you with this exact phone number, or check with your gym front desk.',
  mem_multiple_gyms_found: '🏢 *Multiple Memberships Found*\n\nYou are registered with multiple gyms. Please select which gym you would like to view:',
  mem_login_success: '🎉 *Welcome, {name}!*\nYour Telegram account has been linked to *{gym_name}*.\nHere is your Digital Membership Pass:',

  // Member Portal & Digital Card
  btn_mem_card: '🪪 My Pass',
  btn_mem_payments: '🧾 Payment Receipts',
  btn_mem_renew: '🔄 Request Renewal',
  btn_mem_contact: '📞 Gym Info & Timings',
  btn_mem_unlink: '🚪 Disconnect Account',
  btn_back_to_pass: '⬅️ Back to Pass',
  mem_card_template: '🏋️‍♂️ *{gym_name} – Digital Pass*\n\n👤 *Member:* {name}\n🆔 *Member ID:* `{code}`\n📱 *Mobile:* {mobile}\n\n📦 *Plan:* {plan}\n📅 *Start Date:* {start_date}\n⏳ *Expiry Date:* {end_date}\n📊 *Status:* {status}\n\n💰 *Total Fee:* {total_fee}\n💵 *Paid Fee:* {paid_fee}{balance_notice}',
  mem_card_status_active: '🟢 Active (Expires in {days} days)',
  mem_card_status_today: '🚨 Expires TODAY',
  mem_card_status_expired: '🔴 Expired ({days} days ago)',
  mem_card_no_active_plan: '⚪ No active subscription',
  mem_card_due: 'Pending Due',
  mem_card_all_clear: 'Fees fully paid',
  mem_payments_title: '🧾 *Your Payment Receipts*',
  mem_no_payments: 'ℹ️ No payments recorded yet. Contact your gym manager for receipt information.',
  mem_renew_select_plan: '🔄 *Request Membership Renewal*\n\nPlease choose a plan below to send a renewal request to your gym manager:',
  mem_renew_success: '✅ *Renewal Request Sent!*\n\nYour request for *{plan_name}* ({price}) has been sent to *{gym_name}* management.\nThey will verify your payment and extend your pass shortly.',
  mem_contact_info: '🏢 *{gym_name} – Contact & Info*\n\n📍 *City:* {city}\n📱 *Phone:* {phone}\n\nFor questions about your membership, fees, or gym hours, feel free to contact gym staff!',
  mem_unlinked_success: '✅ Your Telegram account has been disconnected from your gym pass. Type /start anytime to log in again.',

  // QR Code & Self-Registration
  btn_gym_qr: '📲 Front Desk QR Code',
  btn_pending_reg: '🔔 Pending Registrations ({count})',
  qr_caption: '📲 *{gym_name} – Front Desk Registration QR Code*\n\nPrint this QR code and display it at your gym counter!\n\nNew members can scan this code with their phone to submit their registration in 30 seconds.\n\n🔗 *Direct Telegram Link:*\n{link}\n\n_Note: Customers cannot enter payment details. You collect fees and activate passes directly._',
  self_reg_welcome: '👋 *Welcome to {gym_name}!* 🏋️‍♂️\n\nRegister yourself in 30 seconds. Please enter your details below:\n\n👤 *Step 1/3: What is your Full Name?*',
  self_reg_mobile_prompt: '📱 *Step 2/3: Mobile Number*\n\nClick the button below to share your number or type your 10-digit mobile number (e.g. `9876543210`):',
  self_reg_plan_prompt: '📦 *Step 3/3: Choose Your Membership Plan*\n\nSelect the plan you wish to join:',
  self_reg_confirm_title: '📋 *Confirm Your Registration Details*',
  self_reg_confirm_body: '👤 *Name:* {name}\n📱 *Mobile:* {mobile}\n📦 *Plan:* {plan} ({duration} Months)\n💰 *Standard Fee:* {fee}\n🏢 *Gym:* {gym_name}\n\n_Please confirm to send your registration to the front desk:_',
  btn_submit_registration: '✅ Submit Registration',
  self_reg_submitted: '🎉 *Registration Submitted Successfully!*\n\nYour details have been received by *{gym_name}* management.\n\n⏳ *Next Step:* Please pay your membership fee at the gym front desk. Once staff confirms your payment, your **Digital Gym Pass** will be activated here automatically!',
  self_reg_pending_view: '⏳ *Registration Pending Activation*\n\n🏢 *Gym:* {gym_name}\n👤 *Name:* {name}\n📱 *Mobile:* {mobile}\n📦 *Requested Plan:* {plan}\n\nYour details are with the front desk. Please pay your fee at the counter to activate your pass!',
  owner_alert_new_self_reg: '🔔 *New Member Registration Request!*\n\n🏢 *Gym:* {gym_name}\n👤 *Name:* {name}\n📱 *Mobile:* `{mobile}`\n📦 *Requested Plan:* {plan} ({duration} Months)\n💵 *Standard Fee:* {fee}\n\n_Applicant is waiting for payment verification and pass activation:_',
  btn_collect_fee_activate: '💰 Collect Fee & Activate',
  btn_reject_registration: '❌ Reject / Cancel',
  pending_reg_title: '🔔 *Pending Self-Registrations ({count})*',
  no_pending_reg: 'ℹ️ No pending registrations right now.',
  owner_reg_rejected: '❌ Registration for *{name}* has been rejected.',
  member_reg_rejected: '❌ Your registration request at *{gym_name}* was declined. Please speak with the front desk staff.',
  member_reg_activated: '🎉 *Congratulations, {name}!*\n\nYour membership at *{gym_name}* has been approved and activated!\n\nHere is your Digital Membership Pass:'
};
