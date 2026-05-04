#!/usr/bin/env node

import { existsSync, readFileSync } from 'fs';
import { parseArgs } from 'util';
import { execFileSync } from 'child_process';
import path from 'path';
import crypto from 'crypto';

const { values } = parseArgs({
  options: {
    video: { type: 'string' },
    chat_id: { type: 'string' },
    genre: { type: 'string' },
    title: { type: 'string' }
  }
});

if (!values.video || !values.chat_id) {
  console.error('Usage: process-telegram-video.js --video <path> --chat_id <chat_id> [--genre <genre>] [--title <title>]');
  process.exit(1);
}

if (!existsSync(values.video)) {
  console.error('File video tidak ditemukan:', values.video);
  process.exit(1);
}

const baseDir = '/home/alfonso/.npm-global/lib/node_modules/openclaw/skills/youtube-uploader/scripts';
const thumbnailScript = path.join(baseDir, 'thumbnail.js');
const sendScript = path.join(baseDir, 'send-telegram-file.js');
const configPath = '/home/alfonso/.openclaw/openclaw.json';

const genre = values.genre || 'entertainment';
const title = values.title || 'Thumbnail Nera';

async function sendTelegramMessage(chatId, text) {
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

  const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text })
  });
  const json = await res.json();

  if (!json.ok) {
    console.error('Gagal kirim pesan:', JSON.stringify(json, null, 2));
    process.exit(1);
  }
}

const stamp = `${Date.now()}-${crypto.randomUUID()}`;
const thumbnails = [
  {
    mode: 'frame',
    out: `/tmp/nera-thumb-1-frame-${stamp}.jpg`,
    caption: 'Thumbnail 1 - Frame Original',
    args: []
  },
  {
    mode: 'template',
    out: `/tmp/nera-thumb-2-template-${stamp}.jpg`,
    caption: `Thumbnail 2 - Template Genre: ${genre}`,
    args: ['--genre', genre, '--title', title]
  },
  {
    mode: 'dark',
    out: `/tmp/nera-thumb-3-dark-${stamp}.jpg`,
    caption: 'Thumbnail 3 - Dark Overlay',
    args: ['--genre', genre, '--title', title]
  },
  {
    mode: 'bright',
    out: `/tmp/nera-thumb-4-bright-${stamp}.jpg`,
    caption: 'Thumbnail 4 - Bright Contrast',
    args: ['--genre', genre, '--title', title]
  }
];

for (const thumbnail of thumbnails) {
  console.log(`Membuat ${thumbnail.caption}...`);
  execFileSync('node', [
    thumbnailScript,
    '--video', values.video,
    '--mode', thumbnail.mode,
    '--out', thumbnail.out,
    ...thumbnail.args
  ], { stdio: 'inherit' });
}

for (const thumbnail of thumbnails) {
  if (!existsSync(thumbnail.out)) {
    console.error('Thumbnail gagal dibuat:', thumbnail.out);
    process.exit(1);
  }

  console.log(`Mengirim ${thumbnail.caption} ke Telegram...`);
  execFileSync('node', [
    sendScript,
    '--chat_id', values.chat_id,
    '--file', thumbnail.out,
    '--caption', thumbnail.caption
  ], { stdio: 'inherit' });
}

await sendTelegramMessage(
  values.chat_id,
  [
    'Thumbnail 1: frame original',
    `Thumbnail 2: template ${genre}`,
    'Thumbnail 3: template dark',
    'Thumbnail 4: template bright',
    'Silakan pilih thumbnail yang mau dipakai.'
  ].join('\n')
);

console.log('DONE:Video berhasil diproses dan semua thumbnail sudah dikirim.');
