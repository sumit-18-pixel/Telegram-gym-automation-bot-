import fs from 'node:fs';

const code = fs.readFileSync('dist/index.min.js', 'utf8');

const script = `async () => {
  const code = ${JSON.stringify(code)};
  const metadata = {
    main_module: 'index.js',
    compatibility_date: '2024-11-01',
    compatibility_flags: ['nodejs_compat'],
    bindings: [
      { type: 'd1', name: 'DB', database_id: '451c9d79-5bda-4b22-880a-bb42000a2406' },
      { type: 'plain_text', name: 'TELEGRAM_BOT_TOKEN', text: '9186591810:AAEdDV2k65xQwMVfE_TaMHyUxxghapv8msA' },
      { type: 'plain_text', name: 'PLATFORM_ADMIN_TELEGRAM_ID', text: '8631464462' },
      { type: 'plain_text', name: 'TELEGRAM_WEBHOOK_SECRET', text: 'gym_mgr_sec_9186591810' },
      { type: 'plain_text', name: 'BOT_TIMEZONE', text: 'Asia/Kolkata' },
      { type: 'plain_text', name: 'DEFAULT_CURRENCY', text: 'INR' }
    ]
  };
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('index.js', new Blob([code], { type: 'application/javascript+module' }), 'index.js');
  return cloudflare.request({
    method: 'PUT',
    path: '/accounts/' + accountId + '/workers/scripts/gym-manager-bot',
    body: form
  });
}`;

fs.writeFileSync('dist/upload_payload.js', script, 'utf8');
console.log('Successfully generated dist/upload_payload.js, size:', script.length);
