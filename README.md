# 🏋️‍♂️ Gym Manager – Telegram Automation Bot

> A multi-tenant, cloud-native Gym Management SaaS operated entirely through Telegram inline buttons. Built specifically for gym owners and managers in India.

---

## 🌟 Highlights

- **100% Free-Tier Architecture**: Built on Cloudflare Workers (serverless compute) + Cloudflare D1 (serverless SQLite database) + Telegram Bot API.
- **Zero Heavy Software**: Managers manage their gym entirely inside Telegram with simple buttons (no apps or complex dashboards required).
- **Multi-Tenant SaaS**: One shared Telegram bot securely serves hundreds of gyms with strict tenant data isolation.
- **Bilingual (English & हिन्दी)**: Native support for English and everyday conversational Hindi.
- **Indian Financials**: Currency in INR (₹) formatted with Indian numbering system (`₹1,25,000`), money stored in integer paise (zero floating-point rounding bugs).
- **Timezone**: Automatic date and expiry tracking in `Asia/Kolkata` (IST).
- **Automated Reminders**: Cloudflare Cron Triggers send automated renewal reminders (7 days, 3 days, today, expired) and a daily morning business digest with duplicate prevention.
- **CSV Member Export**: 1-click download of all member records sent directly as a CSV file in Telegram.

---

## 🛠️ Technology Stack

| Component | Technology | Free-Tier Allowance |
| :--- | :--- | :--- |
| **Backend Runtime** | Cloudflare Workers (JavaScript ES Modules) | 100,000 requests / day (Free) |
| **Database** | Cloudflare D1 (SQLite) | 5M read rows/day, 100k write rows/day, 5 GB storage (Free) |
| **Automation & Cron** | Cloudflare Cron Triggers (`0 4 * * *`) | Unlimited triggers (Free) |
| **Messaging & UI** | Telegram Bot API (Webhook + Inline Keyboards) | 100% Free |
| **Testing** | Node.js Test Runner (`node --test`) + `node:sqlite` | Built-in |

---

## 🚀 Features

### 1. Main Dashboard
Gym managers access 8 core modules via inline buttons:
1. **➕ Add New Member**: 6-step conversational wizard (Name → Mobile → Plan → Joining Date → Fee → Initial Payment → Confirm).
2. **👥 All Members**: Paginated list with real-time status badges (🟢 Active, 🟡 Expiring Soon, 🔴 Expired).
3. **🔍 Search Member**: Instant lookup by Name, Mobile Number, or Member Code (`GM-1001`).
4. **⚠️ Expiring Memberships**: Lists all members expiring within 7 days or already lapsed.
5. **🔄 Renew Membership**: Extends subscription from current expiry date (if active) or today (if expired).
6. **💳 Payment Management**: Record cash, UPI, or bank payments towards pending dues.
7. **📊 Reports & Stats**: Real-time stats (Active, Expiring, Collections, Outstanding) + CSV Export.
8. **⚙️ Settings**: Change language, view gym details, inspect membership plans.

### 2. Multi-Tenant Security
- Every database query strictly filters by `gym_id`.
- Duplicate mobile numbers are prevented within the same gym, while allowing different gyms to register the same number independently.
- Platform Administrator Panel (`/admin`) allows registering new gyms, assigning owners, and activating/suspending accounts.

### 3. Automated Reminders & Daily Summary
- Reminders triggered at:
  - 7 days before expiry
  - 3 days before expiry
  - On the day of expiry
  - 1 day after expiry
- **Deduplication Engine**: Reminders table records every notification, guaranteeing no member or manager receives duplicate alerts.
- **Morning Digest**: Daily 9:30 AM IST message to the gym owner summarizing active members, collections, and dues.

---

## 📁 Project Structure

```
gym-manager-bot/
├── .env.example                # Template for environment variables
├── .gitignore
├── package.json                # Dependencies and test scripts
├── wrangler.jsonc              # Cloudflare Workers & D1 configuration
├── database/
│   ├── schema.sql              # Master D1 database schema
│   └── migrations/
│       └── 0001_initial.sql    # D1 initial migration
├── src/
│   ├── index.js                # Cloudflare Worker entry (fetch & scheduled cron)
│   ├── config.js               # Global configurations & constants
│   ├── db/
│   │   └── client.js           # Multi-tenant D1 database query client
│   ├── telegram/
│   │   ├── api.js              # Telegram Bot API client (fetch, multipart CSV)
│   │   ├── router.js           # Central update & callback router
│   │   └── keyboards.js        # Reusable inline keyboard builders
│   ├── locales/
│   │   ├── en.js               # English dictionary
│   │   ├── hi.js               # Hindi dictionary
│   │   └── index.js            # Translation helper t(key, lang, params)
│   ├── services/
│   │   ├── authService.js      # Auth & role verification
│   │   ├── memberService.js    # Member profiles & status
│   │   ├── reminderService.js  # Scheduled reminders & daily digest
│   │   └── reportService.js    # CSV generation & dashboard statistics
│   ├── handlers/
│   │   ├── startHandler.js     # /start, /help, dashboard
│   │   ├── memberHandler.js    # Add member wizard, list, search, profile
│   │   ├── renewHandler.js     # Renewal wizard
│   │   ├── paymentHandler.js   # Payment wizard
│   │   ├── reportHandler.js    # Reports & CSV download
│   │   ├── settingsHandler.js  # Language toggle & plan list
│   │   └── adminHandler.js     # Super admin /admin panel & gym registration
│   └── utils/
│       ├── currency.js         # Paise <-> INR & Indian comma formatting
│       ├── date.js             # Asia/Kolkata date & renewal math
│       └── validator.js        # Mobile, name, and monetary validators
└── test/
    ├── helpers/
    │   ├── mockDb.js           # In-memory SQLite D1 mock
    │   └── mockTelegram.js     # Telegram API spy
    ├── unit/
    │   ├── date.test.js        # Expiry & leap-year tests
    │   ├── currency.test.js    # Currency & balance tests
    │   ├── validator.test.js   # Phone & name validation tests
    │   └── locales.test.js     # Translation parity tests
    └── integration/
        ├── isolation.test.js   # Cross-gym data isolation tests
        ├── memberFlow.test.js  # Full member lifecycle tests
        ├── reminder.test.js    # Deduplication & reminder tests
        ├── report.test.js      # CSV format & stats tests
        └── routerE2E.test.js   # End-to-end webhook router simulation
```

---

## ⚡ Step-by-Step Deployment Guide

### Step 1: Create a Telegram Bot
1. Open Telegram and search for [@BotFather](https://t.me/BotFather).
2. Send `/newbot`.
3. Choose a name (e.g. `My Gym Manager`) and a username (e.g. `MyGymManagerBot`).
4. Copy the generated **HTTP API Token** (e.g. `123456789:ABCdefGhIJKlmNo...`).
5. Also get your personal Telegram Numeric ID by messaging [@userinfobot](https://t.me/userinfobot) to set as `PLATFORM_ADMIN_TELEGRAM_ID`.

---

### Step 2: Set Up Cloudflare D1 Database
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) or install Wrangler:
   ```bash
   npm install
   ```
2. Create your D1 Database:
   ```bash
   npx wrangler d1 create gym-manager-db
   ```
3. Copy the output `database_id` into `wrangler.jsonc`:
   ```jsonc
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "gym-manager-db",
       "database_id": "<PASTE_YOUR_DATABASE_ID_HERE>",
       "migrations_dir": "database/migrations"
     }
   ]
   ```
4. Run the database migration to create the tables:
   ```bash
   npx wrangler d1 migrations apply gym-manager-db --remote
   ```

---

### Step 3: Configure Secrets on Cloudflare
Run these commands to securely store your credentials (never committed to Git):

```bash
# Set Telegram Bot Token
npx wrangler secret put TELEGRAM_BOT_TOKEN

# Set a random secret token for webhook verification
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET

# Set your personal Telegram numeric ID as Platform Super Admin
npx wrangler secret put PLATFORM_ADMIN_TELEGRAM_ID
```

---

### Step 4: Deploy the Worker
Deploy the Cloudflare Worker:
```bash
npm run deploy
```
Wrangler will print your live worker URL, e.g.:
`https://gym-manager-bot.<your-subdomain>.workers.dev`

---

### Step 5: Register the Telegram Webhook
Open your browser or run `curl`:
```bash
https://gym-manager-bot.<your-subdomain>.workers.dev/set-webhook
```
Telegram will respond with:
```json
{
  "ok": true,
  "result": true,
  "description": "Webhook was set"
}
```

---

### Step 6: Onboard Your First Gym
1. Open your Telegram bot and send `/start`.
2. As the Platform Admin, send `/admin`.
3. Tap **🏢 Register New Gym**.
4. Follow the prompt to enter:
   - Gym Name (e.g. `Spartan Fitness`)
   - Owner Telegram User ID (numeric ID of the gym owner)
   - Phone Number
   - City
5. The gym owner can now open the bot, send `/start`, and immediately access their dedicated Gym Manager dashboard!

---

## 🧪 Running Automated Tests

Run the test suite locally with Node.js built-in test runner:
```bash
npm test
```
Outputs:
```
✔ Multi-tenant Gym Data Isolation & Security Test
✔ Full Member Lifecycle Integration: Add -> View -> Pay -> Renew
✔ Automated Reminders & Deduplication Test
✔ Business Reports & CSV Generation Test
✔ Telegram Router End-to-End Webhook Simulation
✔ Currency, Date, and Validator Unit Tests
ℹ pass 24
ℹ fail 0
```

---

## 📄 License
MIT License. Free for commercial and personal gym management.
