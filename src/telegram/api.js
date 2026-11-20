// src/telegram/api.js

const TELEGRAM_API_BASE = 'https://api.telegram.org/bot';

/**
 * Send a message via Telegram Bot API
 */
export async function sendMessage(token, chatId, text, options = {}) {
  const url = `${TELEGRAM_API_BASE}${token}/sendMessage`;
  const body = {
    chat_id: chatId,
    text,
    parse_mode: options.parse_mode !== undefined ? options.parse_mode : 'Markdown',
    reply_markup: options.reply_markup || undefined,
    disable_web_page_preview: true
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const resJson = await response.json();
  if (!resJson.ok) {
    console.error('Telegram sendMessage error:', resJson);
  }
  return resJson;
}

/**
 * Edit an existing message's text and markup
 */
export async function editMessageText(token, chatId, messageId, text, options = {}) {
  const url = `${TELEGRAM_API_BASE}${token}/editMessageText`;
  const body = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: options.parse_mode !== undefined ? options.parse_mode : 'Markdown',
    reply_markup: options.reply_markup || undefined,
    disable_web_page_preview: true
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  return response.json();
}

/**
 * Acknowledge an incoming callback query to stop the loading spinner in Telegram
 */
export async function answerCallbackQuery(token, callbackQueryId, text = '', showAlert = false) {
  const url = `${TELEGRAM_API_BASE}${token}/answerCallbackQuery`;
  const body = {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  return response.json();
}

/**
 * Send a document (e.g. CSV file) to a Telegram chat using multipart/form-data
 */
export async function sendDocument(token, chatId, filename, contentString, caption = '') {
  const url = `${TELEGRAM_API_BASE}${token}/sendDocument`;

  // Build FormData for multipart upload
  const formData = new FormData();
  formData.append('chat_id', String(chatId));
  if (caption) {
    formData.append('caption', caption);
    formData.append('parse_mode', 'Markdown');
  }

  // Create a Blob from the content
  const blob = new Blob([contentString], { type: 'text/csv;charset=utf-8' });
  formData.append('document', blob, filename);

  const response = await fetch(url, {
    method: 'POST',
    body: formData
  });

  return response.json();
}

/**
 * Delete a message from chat
 */
export async function deleteMessage(token, chatId, messageId) {
  const url = `${TELEGRAM_API_BASE}${token}/deleteMessage`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId })
  });
  return response.json();
}

/**
 * Send a photo (e.g. QR code) to a chat via URL
 */
export async function sendPhoto(token, chatId, photoUrl, caption = '', options = {}) {
  const url = `${TELEGRAM_API_BASE}${token}/sendPhoto`;
  const body = {
    chat_id: chatId,
    photo: photoUrl,
    caption,
    parse_mode: options.parse_mode !== undefined ? options.parse_mode : 'Markdown',
    reply_markup: options.reply_markup || undefined
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const resJson = await response.json();
  if (!resJson.ok) {
    console.error('Telegram sendPhoto error:', resJson);
  }
  return resJson;
}
