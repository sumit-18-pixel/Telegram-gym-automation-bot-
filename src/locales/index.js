// src/locales/index.js
import en from './en.js';
import hi from './hi.js';
import { CONFIG } from '../config.js';

const dictionaries = { en, hi };

/**
 * Translate a key into the specified language with parameter interpolation
 * @param {string} key
 * @param {string} [lang='en']
 * @param {Record<string, any>} [params={}]
 * @returns {string}
 */
export function t(key, lang = 'en', params = {}) {
  const selectedLang = CONFIG.SUPPORTED_LANGUAGES.includes(lang) ? lang : CONFIG.DEFAULT_LANGUAGE;
  const dict = dictionaries[selectedLang] || dictionaries.en;
  
  // Lookup key in chosen language, fallback to English
  let template = dict[key] !== undefined ? dict[key] : (dictionaries.en[key] || key);

  if (typeof template !== 'string') return key;

  // Replace {paramName}
  for (const [paramKey, paramVal] of Object.entries(params)) {
    const regex = new RegExp(`\\{${paramKey}\\}`, 'g');
    template = template.replace(regex, paramVal !== undefined && paramVal !== null ? String(paramVal) : '');
  }

  return template;
}

export { en, hi };
