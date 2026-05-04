#!/usr/bin/env node

import { parseArgs } from 'util';
import { execFileSync } from 'child_process';
import path from 'path';

const { values } = parseArgs({
  options: {
    chat_id: { type: 'string' },
    genre: { type: 'string' },
    title: { type: 'string' }
  }
});

if (!values.chat_id) {
  console.error('Usage: run-latest-thumbnail.js --chat_id <chat_id> [--genre <genre>] [--title <title>]');
  process.exit(1);
}

const baseDir = '/home/alfonso/.npm-global/lib/node_modules/openclaw/skills/youtube-uploader/scripts';
const findLatestScript = path.join(baseDir, 'find-latest-video.js');
const processScript = path.join(baseDir, 'process-telegram-video.js');
const genre = values.genre || 'entertainment';
const title = values.title || 'Thumbnail Nera';

let videoPath;

try {
  videoPath = execFileSync('node', [findLatestScript], { encoding: 'utf8' }).trim();
} catch (error) {
  if (error.stdout) process.stdout.write(error.stdout);
  if (error.stderr) process.stderr.write(error.stderr);
  process.exit(error.status || 1);
}

if (!videoPath) {
  console.error('find-latest-video.js tidak mengembalikan path video.');
  process.exit(1);
}

console.log(`Video terbaru: ${videoPath}`);

execFileSync('node', [
  processScript,
  '--video', videoPath,
  '--chat_id', values.chat_id,
  '--genre', genre,
  '--title', title
], { stdio: 'inherit' });

console.log('DONE:Runner selesai. Thumbnail dibuat dari video terbaru dan dikirim ke Telegram.');
