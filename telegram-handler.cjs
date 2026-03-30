/**
 * TELEGRAM HANDLER SCRIPT (FIREBASE AUTOMATION)
 * Run this: node telegram-handler.js
 * 
 * This script handles Telegram buttons AND updates Firebase,
 * which automatically activates the user's VIP on the website.
 */

const TelegramBot = require('node-telegram-bot-api');
const { initializeApp } = require('firebase/app');
const { getDatabase, ref, update } = require('firebase/database');

// 1. YOUR FIREBASE CONFIG (SAME AS IN WEBSITE)
const firebaseConfig = {
  apiKey: "AIzaSyB002YB4mCrZuHmjZvdvzWhoMa8xSzGz_E",
  authDomain: "teamdl.firebaseapp.com",
  projectId: "teamdl",
  storageBucket: "teamdl.firebasestorage.app",
  messagingSenderId: "333398306911",
  appId: "1:333398306911:web:b499ed2c1c9c5c23732bea",
  measurementId: "G-9NW0ZEK75Q",
  databaseURL: "https://teamdl-default-rtdb.firebaseio.com"
};

const token = '8759433920:AAFxFiLY-qDSPzsWfc6yhO1c1KStV0xpUO8';

// Initialize
const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const bot = new TelegramBot(token, { polling: true });

console.log('--- Telegram Automation Handler Started ---');
console.log('Bot is listening and sync with Firebase...');

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;
  const data = query.data; // e.g., "acc_24_7" or "reject_24"

  let statusMessage = '';
  let finalStatus = '';
  let dbUpdate = {};

  if (data.startsWith('acc_')) {
    const parts = data.split('_');
    const transId = parts[1];
    const days = parts[2];
    
    finalStatus = '✅ BERHASIL (ACC)';
    dbUpdate = { status: 'approved' };
    
    // Update Firebase to notify the website
    await update(ref(database, `transactions/${transId}`), dbUpdate);
    
  } else if (data.startsWith('reject_')) {
    const transId = data.split('_')[1];
    
    finalStatus = '❌ DITOLAK';
    dbUpdate = { status: 'rejected' };
    
    // Update Firebase to notify the website
    await update(ref(database, `transactions/${transId}`), dbUpdate);
  }

  // Edit Original Message with Status
  bot.editMessageText(
    query.message.text + `\n\n--- STATUS: ${finalStatus} ---`,
    {
      chat_id: chatId,
      message_id: messageId,
      parse_mode: 'HTML'
    }
  );

  bot.answerCallbackQuery(query.id, { text: `Status Berhasil diperbarui ke: ${finalStatus}` });
  console.log(`Updated trans ${data} to ${finalStatus}`);
});
