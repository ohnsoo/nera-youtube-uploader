#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { spawnSync } from 'child_process';
import path from 'path';

const CHAT_ID = '8012801409';
const baseDir = '/home/alfonso/.npm-global/lib/node_modules/openclaw/skills/youtube-uploader/scripts';
const findLatestScript = path.join(baseDir, 'find-latest-video.js');
const uploadScript = path.join(baseDir, 'upload.js');
const configPath = '/home/alfonso/.openclaw/openclaw.json';

function runNode(script, args = []) {
  const result = spawnSync('node', [script, ...args], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024
  });

  const stdout = result.stdout || '';
  const stderr = result.stderr || '';

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    if (stdout) process.stdout.write(stdout);
    if (stderr) process.stderr.write(stderr);
    throw new Error(`${path.basename(script)} gagal dengan exit code ${result.status}`);
  }

  return stdout;
}

function findLatestThumbnail() {
  let entries = [];

  try {
    entries = readdirSync('/tmp');
  } catch (error) {
    console.error('Folder /tmp tidak bisa dibaca:', error.message);
    return null;
  }

  const candidates = entries
    .filter((entry) =>
      /^nera-template-.*\.jpg$/.test(entry) ||
      /^nera-bright-.*\.jpg$/.test(entry) ||
      entry === 'test-thumb-template.jpg'
    )
    .map((entry) => path.join('/tmp', entry))
    .filter((filePath) => {
      try {
        return statSync(filePath).isFile();
      } catch {
        return false;
      }
    })
    .map((filePath) => ({ filePath, mtimeMs: statSync(filePath).mtimeMs }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  return candidates[0]?.filePath || null;
}

function createMetadataFile() {
  const timestamp = Date.now();
  const metaPath = `/tmp/nera-upload-meta-${timestamp}.json`;
  const metadata = {
    title: 'Upload dari Nera Assistant',
    description: 'Video ini diupload otomatis oleh Nera Assistant melalui Telegram, OpenClaw, dan YouTube Data API.',
    tags: ['Nera Assistant', 'OpenClaw', 'Telegram Bot', 'YouTube Upload', 'Automation'],
    category_id: '22',
    default_language: 'id'
  };

  writeFileSync(metaPath, JSON.stringify(metadata, null, 2));
  return metaPath;
}

function extractYouTubeUrl(output) {
  const videoUrlMatch = output.match(/^VIDEO_URL:(https?:\/\/\S+)/m);
  if (videoUrlMatch) return videoUrlMatch[1];

  const doneMatch = output.match(/^DONE:(https?:\/\/\S+)/m);
  if (doneMatch) return doneMatch[1];

  return null;
}

async function sendTelegramMessage(url) {
  if (!existsSync(configPath)) {
    throw new Error(`Config OpenClaw tidak ditemukan: ${configPath}`);
  }

  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  const botToken =
    config?.channels?.telegram?.botToken ||
    config?.telegram?.botToken ||
    config?.providers?.telegram?.botToken;

  if (!botToken) {
    throw new Error('Bot token Telegram tidak ditemukan di openclaw.json');
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: `Video berhasil diupload ke YouTube:\n${url}`
    })
  });

  const json = await response.json();

  if (!json.ok) {
    throw new Error(`Gagal kirim pesan Telegram: ${JSON.stringify(json)}`);
  }
}

async function main() {
  const videoPath = runNode(findLatestScript).trim();

  if (!videoPath) {
    throw new Error('find-latest-video.js tidak mengembalikan path video.');
  }

  if (!existsSync(videoPath)) {
    throw new Error(`Video terbaru tidak ditemukan: ${videoPath}`);
  }

  const thumbnailPath = findLatestThumbnail();
  const metaPath = createMetadataFile();
  const uploadArgs = [
    '--user', CHAT_ID,
    '--video', videoPath,
    '--meta', metaPath
  ];

  if (thumbnailPath) {
    uploadArgs.push('--thumbnail', thumbnailPath);
  }

  console.log(`Video terbaru: ${videoPath}`);
  console.log(thumbnailPath ? `Thumbnail terbaru: ${thumbnailPath}` : 'Thumbnail terbaru tidak ditemukan. Upload tanpa thumbnail.');
  console.log(`Metadata sementara: ${metaPath}`);

  const uploadOutput = runNode(uploadScript, uploadArgs);
  process.stdout.write(uploadOutput);

  const videoUrl = extractYouTubeUrl(uploadOutput);

  if (!videoUrl) {
    throw new Error('Upload selesai tetapi VIDEO_URL/DONE tidak ditemukan di output upload.js.');
  }

  await sendTelegramMessage(videoUrl);

  console.log(`DONE:YouTube upload berhasil: ${videoUrl}`);
}

main().catch((error) => {
  console.error('ERROR:', error?.stack || error?.message || String(error));
  process.exit(1);
});
