// src/utils/date.js

/**
 * Return current date formatted as YYYY-MM-DD in Asia/Kolkata (IST)
 * @returns {string}
 */
export function getTodayIST() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(new Date()); // Returns "YYYY-MM-DD"
}

/**
 * Return current ISO timestamp in Asia/Kolkata
 * @returns {string}
 */
export function getNowIST() {
  const now = new Date();
  return now.toISOString();
}

/**
 * Parse YYYY-MM-DD into a Date object at UTC midnight
 * @param {string} dateStr
 * @returns {Date}
 */
export function parseDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const parts = dateStr.split('-');
  if (parts.length !== 3) return new Date();
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return new Date(Date.UTC(year, month, day));
}

/**
 * Format a Date object to YYYY-MM-DD string in UTC
 * @param {Date} date
 * @returns {string}
 */
export function formatDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Format YYYY-MM-DD to human friendly Indian display format DD MMM YYYY (e.g. 15 Jan 2026)
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const date = parseDate(dateStr);
  const options = { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-IN', options).format(date);
}

/**
 * Add given number of months to a YYYY-MM-DD date.
 * Accurately handles variable month lengths (e.g. 31 Jan + 1 month = 28/29 Feb).
 * @param {string} startDateStr
 * @param {number} months
 * @returns {string} end date in YYYY-MM-DD
 */
export function addMonths(startDateStr, months) {
  const date = parseDate(startDateStr);
  const originalDay = date.getUTCDate();
  
  // Set month
  date.setUTCMonth(date.getUTCMonth() + Number(months));
  
  // If the day changed, it means the target month has fewer days than originalDay
  // (e.g., adding 1 month to Jan 31 gives March 2 or 3 in non-leap year).
  // In that case, roll back to the last day of the previous month.
  if (date.getUTCDate() !== originalDay) {
    date.setUTCDate(0);
  }
  
  return formatDate(date);
}

/**
 * Calculate renewal expiry date.
 * If current expiry is in the future, extend from current expiry date.
 * If already expired, start fresh from today.
 * @param {string} currentExpiryStr
 * @param {number} durationMonths
 * @returns {{ startDate: string, endDate: string }}
 */
export function calculateRenewalDates(currentExpiryStr, durationMonths) {
  const today = getTodayIST();
  let startDate = today;

  if (currentExpiryStr && currentExpiryStr >= today) {
    // Member is renewing before or on expiry: extend from current expiry
    startDate = currentExpiryStr;
  }

  const endDate = addMonths(startDate, durationMonths);
  return { startDate, endDate };
}

/**
 * Calculate difference in days between two YYYY-MM-DD dates (date1 - date2)
 * Positive if date1 > date2, 0 if equal, Negative if date1 < date2
 * @param {string} date1Str
 * @param {string} date2Str
 * @returns {number}
 */
export function diffInDays(date1Str, date2Str) {
  const d1 = parseDate(date1Str);
  const d2 = parseDate(date2Str);
  const diffTime = d1.getTime() - d2.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}
