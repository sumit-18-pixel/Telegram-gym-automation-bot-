// src/locales/hi.js

export default {
  // Common buttons & labels
  btn_cancel: '❌ रद्द करें (Cancel)',
  btn_back: '⬅️ पीछे जाएँ (Back)',
  btn_confirm: '✅ सुरक्षित करें (Confirm & Save)',
  btn_today: '📅 आज (Today)',
  btn_full_amount: '💰 पूरा भुगतान (Full Payment)',
  btn_partial_amount: '💵 आंशिक / अन्य (Partial)',
  btn_zero_amount: '⏳ बाद में दें (₹0)',
  btn_cash: '💵 नकद (Cash)',
  btn_upi: '📱 UPI',
  btn_bank: '🏦 बैंक ट्रांसफर',
  btn_other: '💳 अन्य',

  // Welcome & Dashboard
  welcome_title: '🏋️‍♂️ *{gym_name} में आपका स्वागत है*',
  welcome_sub: 'आपका कम्प्लीट जिम मैनेजमेंट बॉट। सदस्यों, फीस और रिन्यूअल को आसान बटनों से मैनेज करें।',
  select_language_prompt: '🌐 *कृपया अपनी पसंदीदा भाषा चुनें:*\nPlease choose your preferred language:',
  dashboard_title: '🏋️‍♂️ *{gym_name} – मुख्य डैशबोर्ड*',
  dashboard_desc: 'आगे बढ़ने के लिए नीचे दिए गए बटन पर क्लिक करें:',
  
  // Dashboard Buttons
  btn_add_member: '➕ नया सदस्य जोड़ें',
  btn_all_members: '👥 सभी सदस्य',
  btn_search_member: '🔍 सदस्य खोजें',
  btn_expiring: '⚠️ समाप्त हो रही सदस्यताएँ',
  btn_renew: '🔄 सदस्यता रिन्यू करें',
  btn_payments: '💳 भुगतान दर्ज करें',
  btn_reports: '📊 रिपोर्ट्स और हिसाब',
  btn_settings: '⚙️ सेटिंग्स',

  // Wizard: Add Member
  wizard_add_title: '➕ *नया सदस्य जोड़ें*',
  step_name: '👤 *स्टेप 1/6: सदस्य का नाम*\n\nकृपया सदस्य का पूरा नाम लिखें:',
  step_mobile: '📱 *स्टेप 2/6: मोबाइल नंबर*\n\nकृपया 10 अंकों का मोबाइल नंबर लिखें:',
  step_plan: '📦 *स्टेप 3/6: प्लान चुनें*\n\nउपलब्ध प्लान्स में से एक चुनें:',
  step_joining_date: '📅 *स्टेप 4/6: जुड़ने की तारीख*\n\n*आज* पर क्लिक करें या `YYYY-MM-DD` फॉर्मेट में तारीख लिखें:',
  step_fee: '💰 *स्टेप 5/6: सदस्यता फीस*\n\nप्लान की निर्धारित फीस *{fee}* है।\nतय की गई फीस ₹ में लिखें, या नीचे बटन दबाएं:',
  btn_keep_fee: '✅ फीस {fee} रखें',
  step_paid: '💵 *स्टेप 6/6: आज जमा की गई राशि*\n\nकुल फीस: *{fee}*\nआज सदस्य ने कितने रुपये जमा किए?',
  step_payment_mode: '💳 *भुगतान का माध्यम चुनें*\n\nप्राप्त राशि: *{amount}*। भुगतान का तरीका चुनें:',
  
  confirm_member_title: '📋 *सदस्य विवरण की पुष्टि करें*',
  confirm_member_body: '👤 *नाम:* {name}\n📱 *मोबाइल:* {mobile}\n📦 *प्लान:* {plan} ({duration} महीने)\n📅 *जुड़ने की तारीख:* {start_date}\n⏳ *समाप्ति तारीख:* {end_date}\n💰 *कुल फीस:* {total_fee}\n💵 *आज जमा:* {paid_fee}\n⚠️ *बाकी बकाया:* {balance}\n💳 *माध्यम:* {mode}',
  
  member_added_success: '🎉 *सदस्य सफलतापूर्वक जुड़ गया!*\n\n🆔 *सदस्य आईडी:* `{code}`\n👤 *नाम:* {name}\n📱 *मोबाइल:* {mobile}\n📅 *समाप्ति तारीख:* {end_date}\n💰 *बाकी फीस:* {balance}',
  btn_view_profile: '👤 प्रोफाइल देखें',
  btn_quick_renew: '🔄 रिन्यू करें',
  btn_record_payment: '💵 फीस जमा करें',

  // Search & Member Profile
  search_prompt: '🔍 *सदस्य खोजें*\n\nसदस्य का नाम, मोबाइल नंबर, या आईडी (उदा. `GM-1001`) लिखें:',
  search_results_title: '🔍 *खोज परिणाम ({count})*',
  no_members_found: '❌ `{query}` से कोई सदस्य नहीं मिला। कृपया दोबारा प्रयास करें।',
  member_profile_title: '🏋️‍♂️ *सदस्य प्रोफाइल – {code}*',
  member_profile_body: '👤 *नाम:* {name}\n📱 *मोबाइल:* {mobile}\n📊 *स्थिति:* {status}\n📅 *शुरुआत:* {joining_date}\n\n📦 *सक्रिय प्लान:* {plan}\n⏳ *वैधता तक:* {end_date} ({days_left})\n\n💰 *कुल फीस:* {total_fee}\n💵 *जमा राशि:* {paid_fee}\n⚠️ *बाकी बकाया:* {balance}',
  btn_archive: '📁 सदस्य को आर्काइव करें',
  member_archived_success: '✅ सदस्य `{code}` को आर्काइव कर दिया गया है।',

  // Status Labels
  status_active: '🟢 सक्रिय (Active)',
  status_expired: '🔴 समाप्त (Expired)',
  status_expiring: '🟡 जल्द समाप्त (Expiring)',
  status_archived: '⚪ आर्काइव (Archived)',
  days_left_positive: '{days} दिन बाकी',
  days_left_today: 'आज समाप्त हो रहा है!',
  days_left_negative: '{days} दिन पहले समाप्त',

  // All Members List
  all_members_title: '👥 *सभी सदस्य ({total})*',
  page_indicator: 'पेज {page} / {totalPages}',
  btn_prev: '⬅️ पिछला',
  btn_next: 'अगला ➡️',

  // Expiring Memberships
  expiring_title: '⚠️ *समाप्त हो रही या समाप्त सदस्यताएँ*',
  no_expiring_members: '🎉 बहुत बढ़िया! अगले 7 दिनों में कोई सदस्यता समाप्त नहीं हो रही है।',

  // Renew Membership
  renew_wizard_title: '🔄 *सदस्यता रिन्यू करें*',
  renew_select_member: 'रिन्यू करने के लिए सदस्य खोजें या चुनें:',
  renew_step_plan: '📦 *{name} के लिए नया प्लान चुनें*:\n(मौजूदा समाप्ति: {current_expiry})',
  renew_step_fee: '💰 *रिन्यूअल फीस*\n*{plan}* की तय फीस *{fee}* है।\nफीस दर्ज करें या बटन दबाएं:',
  renew_step_paid: '💵 *रिन्यूअल पर जमा राशि*\nकुल फीस: *{fee}*\nआज कितना भुगतान प्राप्त हुआ?',
  renew_confirm_body: '🔄 *{name} के रिन्यूअल की पुष्टि करें*\n\n📦 *नया प्लान:* {plan}\n📅 *नई शुरुआत तारीख:* {start_date}\n⏳ *नई समाप्ति तारीख:* {end_date}\n💰 *कुल फीस:* {total_fee}\n💵 *आज जमा:* {paid_fee}\n⚠️ *बाकी बकाया:* {balance}\n💳 *माध्यम:* {mode}',
  renew_success: '🎉 *सदस्यता सफलतापूर्वक रिन्यू हो गई!*\n\n👤 *सदस्य:* {name}\n⏳ *नई समाप्ति तारीख:* {end_date}\n⚠️ *बाकी बकाया:* {balance}',

  // Record Payment
  payment_wizard_title: '💳 *भुगतान दर्ज करें*',
  payment_select_member: 'भुगतान दर्ज करने के लिए सदस्य चुनें:',
  payment_no_dues: '✅ इस सदस्य पर कोई बकाया फीस नहीं है (बैलेंस: ₹0)।',
  payment_step_amount: '💵 *{name} के लिए फीस दर्ज करें*\n\nकुल बकाया राशि: *{balance}*\nप्राप्त हुई राशि ₹ में लिखें:',
  payment_confirm_body: '💳 *भुगतान की पुष्टि करें*\n\n👤 *सदस्य:* {name}\n💵 *जमा राशि:* {amount}\n💳 *माध्यम:* {mode}\n⚠️ *इसके बाद बाकी बकाया:* {remaining}',
  payment_success: '✅ *भुगतान सफलतापूर्वक दर्ज किया गया!*\n\n👤 *सदस्य:* {name}\n💵 *प्राप्त राशि:* {amount} ({mode})\n⚠️ *बाकी बकाया:* {balance}',

  // Reports
  reports_title: '📊 *{gym_name} – व्यावसायिक रिपोर्ट*',
  reports_summary: '👥 *कुल सदस्य:* {total_members}\n🟢 *सक्रिय सदस्य:* {active_members}\n🟡 *7 दिन में समाप्त:* {expiring_members}\n🔴 *समाप्त सदस्य:* {expired_members}\n\n💰 *आज की कुल वसूली:* {today_collection}\n📅 *इस महीने की वसूली:* {month_collection}\n⚠️ *कुल बाकी बकाया (Dues):* {total_dues}',
  btn_download_csv: '📥 सदस्यों की CSV लिस्ट डाउनलोड करें',
  csv_generating: '⏳ सभी सदस्यों की CSV रिपोर्ट तैयार की जा रही है...',
  csv_caption: '📄 *सदस्य सूची रिपोर्ट ({gym_name})*\nतारीख: {date}',

  // Settings
  settings_title: '⚙️ *सेटिंग्स – {gym_name}*',
  settings_body: '🌐 *वर्तमान भाषा:* {language}\n🏢 *जिम का नाम:* {gym_name}\n🆔 *जिम आईडी:* `{gym_id}`',
  btn_change_language: '🌐 भाषा बदलें / Change Language',
  btn_plans_manage: '📋 प्लान्स और कीमतें देखें',
  language_updated: '✅ भाषा बदलकर *हिन्दी* कर दी गई है!',

  // Admin Panel (Platform Admin)
  admin_title: '👑 *प्लेटफ़ॉर्म सुपर एडमिन*',
  admin_body: 'जिम जोड़ें और प्रबंधित करें।',
  btn_admin_register_gym: '🏢 नया जिम रजिस्टर करें',
  btn_admin_list_gyms: '📋 सभी रजिस्टर्ड जिम देखें',
  admin_enter_gym_name: '🏢 रजिस्टर करने के लिए *जिम का नाम* लिखें:',
  admin_enter_owner_telegram: '👤 मालिक का *टेलीग्राम आईडी* (अंकों में, उदा. `12345678`) लिखें:',
  admin_enter_phone: '📱 जिम या मालिक का फोन नंबर लिखें:',
  admin_enter_city: '📍 जिम का शहर / लोकेशन लिखें:',
  admin_gym_created: '🎉 *नया जिम सफलतापूर्वक रजिस्टर हो गया!*\n\n🆔 *जिम आईडी:* `{gym_id}`\n🏢 *नाम:* {name}\n👤 *मालिक टेलीग्राम आईडी:* `{owner_id}`\n📍 *शहर:* {city}',
  admin_unauthorized: '⛔ *पहुँच अस्वीकृत।* आपके पास सुपर एडमिन अनुमति नहीं है।',
  owner_onboarded_notification: '🎉 *बधाई हो!*\n\nआपका जिम *{gym_name}* सफलतापूर्वक Gym Manager Bot पर रजिस्टर हो चुका है!\nआप इस जिम के ओनर (Owner) के रूप में सेट हैं।\n\nनीचे दिए गए बटन पर टैप करें या /start भेजकर अपना डैशबोर्ड शुरू करें:',
  btn_switch_to_member_pass: '🪪 मेरा पर्सनल मेंबर पास देखें',
  btn_switch_to_owner_dashboard: '🏋️‍♂️ जिम डैशबोर्ड पर जाएं',

  // Errors & Alerts
  error_invalid_mobile: '❌ अमान्य मोबाइल नंबर। कृपया 10 अंकों का सही भारतीय मोबाइल नंबर दर्ज करें (उदा. 9876543210):',
  error_duplicate_mobile: '❌ मोबाइल नंबर `{mobile}` वाला सदस्य इस जिम में पहले से रजिस्टर्ड है।\nकृपया दूसरा मोबाइल नंबर दर्ज करें:',
  error_invalid_name: '❌ कृपया एक मान्य नाम दर्ज करें (2 से 50 अक्षर):',
  error_invalid_amount: '❌ कृपया अंकों में सही राशि दर्ज करें (उदा. 1500):',
  error_generic: '⚠️ कुछ गड़बड़ हुई। कृपया दोबारा प्रयास करें या /start दबाएं।',
  action_cancelled: '❌ प्रक्रिया रद्द कर दी गई। मुख्य मेनू पर लौट रहे हैं।',
  unregistered_user: '👋 नमस्कार! आप अभी तक जिम मैनेजर के रूप में रजिस्टर्ड नहीं हैं।\nकृपया अपने टेलीग्राम आईडी `{telegram_id}` के साथ एडमिन से संपर्क करें।',
  gym_suspended: '⚠️ आपका जिम खाता निलंबित कर दिया गया है। कृपया प्लेटफ़ॉर्म सपोर्ट से संपर्क करें।',

  // Guest Onboarding & Role Selection
  btn_guest_member: '👤 I am a Gym Member / सदस्य लॉगिन',
  btn_guest_owner: '👔 Gym Owner / Manager Info',
  guest_welcome_title: '🏋️‍♂️ *जिम ऑटोमेशन बॉट में आपका स्वागत है!*',
  guest_welcome_body: 'अपने जिम का प्रबंधन करें या सीधे टेलीग्राम पर अपना डिजिटल जिम पास देखें।\n\nशुरू करने के लिए नीचे अपना विकल्प चुनें:',
  guest_owner_info_text: '👔 *जिम मालिक एवं मैनेजर ऑनबोर्डिंग*\n\nअपने जिम को इस बॉट से जोड़ने के लिए कृपया अपने टेलीग्राम आईडी `{telegram_id}` के साथ एडमिन से संपर्क करें।\n\nरजिस्टर होते ही आप अपने सदस्यों, फीस, रिन्यूअल और ऑटोमैटिक रिमाइंडर का प्रबंधन कर सकेंगे!',
  step_member_login_phone: '📱 *सदस्य लॉगिन*\n\nकृपया नीचे दिए गए बटन पर क्लिक करके अपना फोन नंबर शेयर करें या अपना 10 अंकों का रजिस्टर्ड मोबाइल नंबर टाइप करें (उदा. `9876543210`):',
  btn_share_contact: '📱 फोन नंबर शेयर करें',
  mem_not_found: '❌ मोबाइल नंबर *{mobile}* से कोई सक्रिय जिम सदस्यता नहीं मिली।\n\nकृपया सुनिश्चित करें कि आपके जिम मालिक ने इसी नंबर से आपको रजिस्टर किया है, या जिम काउंटर पर संपर्क करें।',
  mem_multiple_gyms_found: '🏢 *एक से अधिक जिम पाए गए*\n\nआप एक से अधिक जिम में रजिस्टर्ड हैं। कृपया वह जिम चुनें जिसका पास आप देखना चाहते हैं:',
  mem_login_success: '🎉 *स्वागत है, {name}!* \nआपका टेलीग्राम खाता *{gym_name}* से जुड़ चुका है।\nयहाँ आपका डिजिटल मेंबरशिप पास है:',

  // Member Portal & Digital Card
  btn_mem_card: '🪪 मेरा पास',
  btn_mem_payments: '🧾 भुगतान रसीदें',
  btn_mem_renew: '🔄 रिन्यूअल अनुरोध',
  btn_mem_contact: '📞 जिम जानकारी एवं समय',
  btn_mem_unlink: '🚪 खाता अलग करें (Disconnect)',
  btn_back_to_pass: '⬅️ पास पर लौटें',
  mem_card_template: '🏋️‍♂️ *{gym_name} – डिजिटल पास*\n\n👤 *सदस्य:* {name}\n🆔 *सदस्य कोड:* `{code}`\n📱 *मोबाइल:* {mobile}\n\n📦 *प्लान:* {plan}\n📅 *शुरुआत तारीख:* {start_date}\n⏳ *समाप्ति तारीख:* {end_date}\n📊 *स्थिति:* {status}\n\n💰 *कुल फीस:* {total_fee}\n💵 *जमा फीस:* {paid_fee}{balance_notice}',
  mem_card_status_active: '🟢 सक्रिय ({days} दिन शेष)',
  mem_card_status_today: '🚨 आज समाप्त हो रहा है!',
  mem_card_status_expired: '🔴 समाप्त ({days} दिन पहले)',
  mem_card_no_active_plan: '⚪ कोई सक्रिय प्लान नहीं है',
  mem_card_due: 'बाकी बकाया',
  mem_card_all_clear: 'पूरी फीस जमा है',
  mem_payments_title: '🧾 *आपकी भुगतान रसीदें*',
  mem_no_payments: 'ℹ️ अभी तक कोई भुगतान रिकॉर्ड नहीं मिला। अधिक जानकारी के लिए जिम मैनेजर से संपर्क करें।',
  mem_renew_select_plan: '🔄 *मेंबरशिप रिन्यूअल अनुरोध*\n\nजिम मैनेजर को रिन्यूअल अनुरोध भेजने के लिए नीचे से एक प्लान चुनें:',
  mem_renew_success: '✅ *रिन्यूअल अनुरोध भेज दिया गया!*\n\n*{plan_name}* ({price}) का आपका अनुरोध *{gym_name}* प्रबंधन को भेज दिया गया है।\nवे जल्द ही आपका पास आगे बढ़ा देंगे।',
  mem_contact_info: '🏢 *{gym_name} – संपर्क जानकारी*\n\n📍 *शहर:* {city}\n📱 *फोन:* {phone}\n\nकिसी भी सवाल के लिए जिम स्टाफ से बेझिझक संपर्क करें!',
  mem_unlinked_success: '✅ आपका टेलीग्राम खाता आपके जिम पास से हटा दिया गया है। दोबारा लॉगिन करने के लिए कभी भी /start दबाएं।',

  // QR Code & Self-Registration
  btn_gym_qr: '📲 काउंटर QR कोड',
  btn_pending_reg: '🔔 नई सदस्य अर्जियां ({count})',
  qr_caption: '📲 *{gym_name} – काउंटर रजिस्ट्रेशन QR कोड*\n\nइस QR कोड को प्रिंट करके अपने जिम काउंटर पर लगाएं!\n\nनया सदस्य अपने फोन से इसे स्कैन करके 30 सेकंड में अपना रजिस्ट्रेशन सबमिट कर सकता है।\n\n🔗 *डायरेक्ट टेलीग्राम लिंक:*\n{link}\n\n_नोट: ग्राहक फीस दर्ज नहीं कर सकता। आप फीस कलेक्ट करके ही पास एक्टिवेट करेंगे।_',
  self_reg_welcome: '👋 *{gym_name} में आपका स्वागत है!* 🏋️‍♂️\n\n30 सेकंड में अपना रजिस्ट्रेशन पूरा करें। नीचे अपना विवरण दर्ज करें:\n\n👤 *स्टेप 1/3: आपका पूरा नाम क्या है?*',
  self_reg_mobile_prompt: '📱 *स्टेप 2/3: मोबाइल नंबर*\n\nनीचे दिए गए बटन पर क्लिक करके नंबर शेयर करें या अपना 10 अंकों का मोबाइल नंबर टाइप करें (उदा. `9876543210`):',
  self_reg_plan_prompt: '📦 *स्टेप 3/3: सदस्यता प्लान चुनें*\n\nवह प्लान चुनें जिससे आप जुड़ना चाहते हैं:',
  self_reg_confirm_title: '📋 *अपने रजिस्ट्रेशन विवरण की पुष्टि करें*',
  self_reg_confirm_body: '👤 *नाम:* {name}\n📱 *मोबाइल:* {mobile}\n📦 *प्लान:* {plan} ({duration} महीने)\n💰 *तय फीस:* {fee}\n🏢 *जिम:* {gym_name}\n\n_काउंटर पर विवरण भेजने के लिए कृपया पुष्टि करें:_',
  btn_submit_registration: '✅ रजिस्ट्रेशन सबमिट करें',
  self_reg_submitted: '🎉 *रजिस्ट्रेशन सफलतापूर्वक सबमिट हो गया!*\n\nआपका विवरण *{gym_name}* प्रबंधन को प्राप्त हो गया है।\n\n⏳ *अगला कदम:* कृपया जिम काउंटर पर अपनी फीस जमा करें। जैसे ही स्टाफ फीस कन्फर्म करेगा, आपका **डिजिटल जिम पास** यहाँ अपने आप एक्टिवेट हो जाएगा!',
  self_reg_pending_view: '⏳ *रजिस्ट्रेशन एक्टिवेशन बाकी है*\n\n🏢 *जिम:* {gym_name}\n👤 *नाम:* {name}\n📱 *मोबाइल:* {mobile}\n📦 *चुना गया प्लान:* {plan}\n\nआपका विवरण काउंटर पर पहुँच चुका है। पास एक्टिवेट कराने के लिए कृपया काउंटर पर फीस जमा करें!',
  owner_alert_new_self_reg: '🔔 *नए सदस्य का रजिस्ट्रेशन अनुरोध!*\n\n🏢 *जिम:* {gym_name}\n👤 *नाम:* {name}\n📱 *मोबाइल:* `{mobile}`\n📦 *चुना गया प्लान:* {plan} ({duration} महीने)\n💵 *तय फीस:* {fee}\n\n_आवेदक फीस वेरिफिकेशन और पास एक्टिवेशन का इंतज़ार कर रहा है:_',
  btn_collect_fee_activate: '💰 फीस लें और एक्टिवेट करें',
  btn_reject_registration: '❌ रद्द करें (Reject)',
  pending_reg_title: '🔔 *पेंडिंग रजिस्ट्रेशन अर्जियां ({count})*',
  no_pending_reg: 'ℹ️ अभी कोई पेंडिंग अर्जी नहीं है।',
  owner_reg_rejected: '❌ *{name}* का रजिस्ट्रेशन रद्द कर दिया गया है।',
  member_reg_rejected: '❌ *{gym_name}* में आपका रजिस्ट्रेशन अनुरोध स्वीकार नहीं किया गया। कृपया काउंटर पर संपर्क करें।',
  member_reg_activated: '🎉 *बधाई हो, {name}!*\n\n*{gym_name}* में आपकी सदस्यता मंज़ूर और एक्टिवेट हो गई है!\n\nयहाँ आपका डिजिटल जिम पास है:'
};
