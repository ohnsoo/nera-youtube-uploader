#!/usr/bin/env node

import { readdirSync, statSync } from 'fs';
import path from 'path';

const inboundDir = '/home/alfonso/.openclaw/media/inbound';
const videoExtensions = new Set(['.mp4', '.mov', '.mkv', '.webm']);

let entries;

try {
  entries = readdirSync(inboundDir);
} catch (error) {
  console.error(`Folder inbound tidak bisa dibaca: ${inboundDir}`);
  console.error(error.message);
  process.exit(1);
}

const videos = entries
  .map((entry) => path.join(inboundDir, entry))
  .filter((filePath) => videoExtensions.has(path.extname(filePath).toLowerCase()))
  .map((filePath) => {
    const stat = statSync(filePath);
    return { filePath, mtimeMs: stat.mtimeMs, isFile: stat.isFile() };
  })
  .filter((entry) => entry.isFile)
  .sort((a, b) => b.mtimeMs - a.mtimeMs);

if (videos.length === 0) {
  console.error(`Tidak ada video di ${inboundDir}. Extension yang didukung: .mp4, .mov, .mkv, .webm`);
  process.exit(1);
}

console.log(videos[0].filePath);
