#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { parseArgs } from 'util';

const { values } = parseArgs({
  options: {
    chat_id: { type: 'string' },
    file: { type: 'string' },
    caption: { type: 'string' }
  }
});

if (!values.chat_id || !values.file) {
  console.error('Usage: send-telegram-file.js --chat_id <chat_id> --file <path> [--caption <text>]');
  process.exit(1);
}

if (!existsSync(values.file)) {
  console.error('File tidak ditemukan:', values.file);
  process.exit(1);
}

const configPath = '/home/alfonso/.openclaw/openclaw.json';

if (!existsSync(configPath)) {
  console.error('Config OpenClaw tidak ditemukan:', configPath);
  process.exit(1);
}

const config = JSON.parse(readFileSync(configPath, 'utf8'));
const botToken =
  config?.channels?.telegram?.botToken ||
  config?.telegram?.botToken ||
  config?.providers?.telegram?.botToken;

if (!botToken) {
  console.error('Bot token Telegram tidak ditemukan di openclaw.json');
  process.exit(1);
}

const form = new FormData();
form.append('chat_id', values.chat_id);
form.append('caption', values.caption || 'Thumbnail berhasil dibuat.');
form.append('photo', new Blob([readFileSync(values.file)], { type: 'image/jpeg' }), 'thumbnail.jpg');

const res = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
  method: 'POST',
  body: form
});

const json = await res.json();

if (!json.ok) {
  console.error('Gagal kirim foto:', JSON.stringify(json, null, 2));
  process.exit(1);
}

const messageId = json.result?.message_id;
console.log(`DONE:Foto berhasil dikirim ke Telegram${messageId ? ` (message_id: ${messageId})` : ''}`);
