// src/utils/validator.js

/**
 * Validate and sanitize Indian mobile number
 * Accepts formats: "9876543210", "+91 98765 43210", "09876543210", "919876543210"
 * Returns 10-digit normalized string or null if invalid
 * @param {string} input
 * @returns {string|null}
 */
export function validateMobile(input) {
  if (!input || typeof input !== 'string') return null;
  
  // Remove spaces, hyphens, parentheses, plus
  let cleaned = input.replace(/[\s\-\(\)\+]/g, '');

  // Strip leading 91 or 0 if 12 or 11 digits
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.length === 11 && cleaned.startsWith('0')) {
    cleaned = cleaned.slice(1);
  }

  // Must be exactly 10 digits starting with 6, 7, 8, or 9
  const indianMobileRegex = /^[6-9]\d{9}$/;
  if (indianMobileRegex.test(cleaned)) {
    return cleaned;
  }

  return null;
}

/**
 * Validate Member Full Name
 * @param {string} input
 * @returns {string|null} Sanitized name or null
 */
export function validateName(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return null;
  // Allow letters, numbers, spaces, dots, apostrophes
  if (/^[a-zA-Z0-9\s\.\'\u0900-\u097F]+$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Validate positive monetary amount string
 * @param {string|number} input
 * @returns {number|null} Valid amount in INR or null
 */
export function validateAmount(input) {
  if (input === null || input === undefined || input === '') return null;
  const num = typeof input === 'string' ? parseFloat(input.replace(/,/g, '').trim()) : Number(input);
  if (isNaN(num) || num < 0 || num > 500000) return null; // Reasonable upper cap per transaction
  return num;
}

/**
 * Validate date in YYYY-MM-DD format
 * @param {string} input
 * @returns {string|null}
 */
export function validateDate(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(trimmed)) return null;

  const [y, m, d] = trimmed.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }

  return trimmed;
}
