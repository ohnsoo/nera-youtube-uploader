#!/usr/bin/env node

import { readFileSync, existsSync, mkdirSync, createWriteStream } from 'fs';
import { parseArgs } from 'util';
import path from 'path';

const { values } = parseArgs({
  options: {
    file_id: { type: 'string' },
    out: { type: 'string' }
  }
});

if (!values.file_id || !values.out) {
  console.error('Usage: download-telegram-file.js --file_id <telegram_file_id> --out <path>');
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

const outDir = path.dirname(values.out);
if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
}

console.log('Mencari file_path dari Telegram...');

const getFileUrl = `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(values.file_id)}`;
const getFileRes = await fetch(getFileUrl);
const getFileJson = await getFileRes.json();

if (!getFileJson.ok) {
  console.error('Gagal getFile:', JSON.stringify(getFileJson, null, 2));
  process.exit(1);
}

const filePath = getFileJson.result.file_path;

if (!filePath) {
  console.error('file_path tidak ditemukan dari Telegram.');
  process.exit(1);
}

console.log('file_path:', filePath);
console.log('Download file ke:', values.out);

const downloadUrl = `https://api.telegram.org/file/bot${botToken}/${filePath}`;
const downloadRes = await fetch(downloadUrl);

if (!downloadRes.ok) {
  console.error('Gagal download file:', downloadRes.status, downloadRes.statusText);
  process.exit(1);
}

const fileStream = createWriteStream(values.out);

await new Promise((resolve, reject) => {
  downloadRes.body
    .pipeTo(
      new WritableStream({
        write(chunk) {
          fileStream.write(Buffer.from(chunk));
        },
        close() {
          fileStream.end();
          resolve();
        },
        abort(err) {
          fileStream.destroy();
          reject(err);
        }
      })
    )
    .catch(reject);
});

console.log('DONE:' + values.out);
