// src/index.js
import { DbClient } from './db/client.js';
import { TelegramRouter } from './telegram/router.js';
import { ReminderService } from './services/reminderService.js';

export default {
  /**
   * HTTP Handler for Cloudflare Workers
   */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Health check endpoint
    if (url.pathname === '/healthz' || url.pathname === '/') {
      return new Response(JSON.stringify({
        status: 'healthy',
        service: 'gym-manager-bot',
        timestamp: new Date().toISOString()
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 2. Telegram Webhook endpoint
    if (url.pathname === '/webhook') {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }

      // Security Check: Verify Telegram Secret Token
      if (env.TELEGRAM_WEBHOOK_SECRET) {
        const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
        if (secretHeader !== env.TELEGRAM_WEBHOOK_SECRET) {
          console.warn('Unauthorized webhook request: invalid secret token');
          return new Response('Unauthorized', { status: 401 });
        }
      }

      try {
        const update = await request.json();
        const dbClient = new DbClient(env.DB);
        const router = new TelegramRouter(
          dbClient,
          env.TELEGRAM_BOT_TOKEN,
          env.PLATFORM_ADMIN_TELEGRAM_ID
        );

        // Process update in context or synchronously
        ctx.waitUntil(router.handleUpdate(update));

        return new Response(JSON.stringify({ ok: true }), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (err) {
        console.error('Webhook processing error:', err);
        return new Response(JSON.stringify({ ok: false, error: err.message }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // 3. Convenience endpoint: /set-webhook (helps user easily register webhook)
    if (url.pathname === '/set-webhook') {
      const botToken = env.TELEGRAM_BOT_TOKEN;
      const secret = env.TELEGRAM_WEBHOOK_SECRET || '';
      const webhookUrl = `${url.origin}/webhook`;

      const tgUrl = `https://api.telegram.org/bot${botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}&secret_token=${encodeURIComponent(secret)}`;
      const tgRes = await fetch(tgUrl);
      const tgData = await tgRes.json();

      return new Response(JSON.stringify(tgData), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response('Not Found', { status: 404 });
  },

  /**
   * Cloudflare Cron Trigger Handler: Automated reminders & daily reports
   */
  async scheduled(controller, env, ctx) {
    console.log(`Running scheduled automation cron trigger at ${new Date().toISOString()}`);

    try {
      const dbClient = new DbClient(env.DB);
      const reminderService = new ReminderService(dbClient, env.TELEGRAM_BOT_TOKEN);

      const results = await reminderService.runDailyAutomation();
      console.log('Daily automation completed successfully:', JSON.stringify(results));
    } catch (err) {
      console.error('Scheduled automation failed:', err);
    }
  }
};
