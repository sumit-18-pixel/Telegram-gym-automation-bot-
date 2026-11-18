// test/helpers/mockTelegram.js

export class MockTelegramApi {
  constructor() {
    this.sentMessages = [];
    this.sentDocuments = [];
    this.answeredCallbacks = [];
  }

  reset() {
    this.sentMessages = [];
    this.sentDocuments = [];
    this.answeredCallbacks = [];
  }

  sendMessage(chatId, text, options = {}) {
    const record = { chatId, text, options, timestamp: new Date() };
    this.sentMessages.push(record);
    return Promise.resolve({ ok: true, result: { message_id: this.sentMessages.length, ...record } });
  }

  sendDocument(chatId, filename, content, caption = '') {
    const record = { chatId, filename, content, caption, timestamp: new Date() };
    this.sentDocuments.push(record);
    return Promise.resolve({ ok: true, result: { message_id: this.sentDocuments.length, ...record } });
  }

  answerCallbackQuery(callbackQueryId, text = '', showAlert = false) {
    const record = { callbackQueryId, text, showAlert };
    this.answeredCallbacks.push(record);
    return Promise.resolve({ ok: true });
  }
}
