// src/config.js

export const CONFIG = {
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_LANGUAGE: 'en',
  SUPPORTED_LANGUAGES: ['en', 'hi'],
  
  // Financial
  PAISE_PER_RUPEE: 100,

  // Default gym membership plans created for newly registered gyms
  DEFAULT_PLANS: [
    { name: '1 Month', duration_months: 1, price_inr: 1000 },
    { name: '3 Months', duration_months: 3, price_inr: 2500 },
    { name: '6 Months', duration_months: 6, price_inr: 4500 },
    { name: '12 Months', duration_months: 12, price_inr: 8000 }
  ],

  // Reminder alert offsets in days relative to expiry date
  // Positive = after expiry, 0 = on expiry, Negative = before expiry
  REMINDER_OFFSETS: [
    { type: '7_days', daysBefore: 7 },
    { type: '3_days', daysBefore: 3 },
    { type: 'today', daysBefore: 0 },
    { type: 'expired', daysBefore: -1 } // 1 day after expiry
  ],

  // Pagination limit
  ITEMS_PER_PAGE: 5
};
