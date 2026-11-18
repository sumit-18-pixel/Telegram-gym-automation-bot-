// src/utils/currency.js
import { CONFIG } from '../config.js';

/**
 * Convert Rupees (INR) to integer Paise (1 INR = 100 Paise)
 * @param {number|string} inr
 * @returns {number} integer paise
 */
export function inrToPaise(inr) {
  if (inr === null || inr === undefined || inr === '') return 0;
  const num = typeof inr === 'string' ? parseFloat(inr.replace(/,/g, '').trim()) : Number(inr);
  if (isNaN(num) || num < 0) return 0;
  return Math.round(num * CONFIG.PAISE_PER_RUPEE);
}

/**
 * Convert integer Paise to Rupees (INR)
 * @param {number} paise
 * @returns {number} INR decimal
 */
export function paiseToInr(paise) {
  if (!paise || isNaN(paise)) return 0;
  return Number((paise / CONFIG.PAISE_PER_RUPEE).toFixed(2));
}

/**
 * Format Paise into Indian Rupee currency string, e.g. ₹1,500 or ₹1,25,000
 * @param {number} paise
 * @param {boolean} [includeSymbol=true]
 * @returns {string}
 */
export function formatINR(paise, includeSymbol = true) {
  const inr = paiseToInr(paise);
  // Indian currency formatting: 1,00,000
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: inr % 1 === 0 ? 0 : 2
  }).format(inr);

  return includeSymbol ? `₹${formatted}` : formatted;
}

/**
 * Calculate balance remaining in paise
 * @param {number} totalFeePaise
 * @param {number} paidFeePaise
 * @returns {number} balance in paise (non-negative)
 */
export function calculateBalance(totalFeePaise, paidFeePaise) {
  const total = Number(totalFeePaise) || 0;
  const paid = Number(paidFeePaise) || 0;
  const balance = total - paid;
  return balance > 0 ? balance : 0;
}
