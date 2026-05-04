#!/usr/bin/env node

import { execFileSync } from 'child_process';
import { unlinkSync } from 'fs';
import { parseArgs } from 'util';
import sharp from 'sharp';

const { values } = parseArgs({
  options: {
    video: { type: 'string' },
    mode: { type: 'string' },
    genre: { type: 'string' },
    title: { type: 'string' },
    out: { type: 'string' }
  }
});

if (!values.video || !values.out) {
  console.error('Usage: thumbnail.js --video <path> --mode <frame|template|dark|bright> --out <path>');
  process.exit(1);
}

const mode = values.mode || 'frame';
const genre = values.genre || 'other';
const title = values.title || '';
const tmpFrame = `/tmp/yt_thumb_${Date.now()}_${Math.random().toString(16).slice(2)}.jpg`;

// Ambil frame terbaik dari video (di 30% durasi)
console.log('🎬 Mengambil frame dari video...');

try {
  // Dapatkan durasi video
  const durationOut = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'csv=p=0',
    values.video
  ]).toString().trim();
  
  const duration = parseFloat(durationOut) || 30;
  const timestamp = Math.floor(duration * 0.3);
  
  execFileSync('ffmpeg', [
    '-y',
    '-ss', String(timestamp),
    '-i', values.video,
    '-vframes', '1',
    '-q:v', '2',
    '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
    tmpFrame
  ], { stdio: 'ignore' });
} catch {
  // Fallback ke frame pertama
  execFileSync('ffmpeg', [
    '-y',
    '-i', values.video,
    '-vframes', '1',
    '-q:v', '2',
    '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2',
    tmpFrame
  ], { stdio: 'ignore' });
}

function escapeXml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildTitleSvg(text, subtitle) {
  const safeTitle = escapeXml((text || 'Thumbnail Nera').slice(0, 42));
  const safeSubtitle = escapeXml(subtitle);

  return Buffer.from(`
    <svg width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
      <style>
        .title { fill: #ffffff; stroke: #101010; stroke-width: 8px; paint-order: stroke; font-size: 74px; font-weight: 800; font-family: Arial, sans-serif; }
        .subtitle { fill: #f5f5f5; stroke: #101010; stroke-width: 5px; paint-order: stroke; font-size: 34px; font-weight: 700; font-family: Arial, sans-serif; letter-spacing: 2px; }
      </style>
      <text class="subtitle" x="70" y="548">${safeSubtitle}</text>
      <text class="title" x="70" y="635">${safeTitle}</text>
    </svg>
  `);
}

const titleOverlay = buildTitleSvg(title, genre.toUpperCase());

if (mode === 'frame') {
  // Mode frame: pakai frame langsung dengan sedikit enhancement
  console.log('🖼️ Mode frame — enhancing image...');
  
  await sharp(tmpFrame)
    .resize(1280, 720, { fit: 'cover' })
    .modulate({ brightness: 1.1, saturation: 1.3 })
    .sharpen()
    .jpeg({ quality: 95 })
    .toFile(values.out);

} else if (mode === 'template') {
  // Mode template: tambah overlay warna berdasarkan genre
  console.log('🎨 Mode template — applying genre overlay...');

  const genreStyles = {
    gaming:      { r: 0,   g: 255, b: 100, alpha: 0.35 },
    vlog:        { r: 255, g: 150, b: 0,   alpha: 0.30 },
    tutorial:    { r: 0,   g: 150, b: 255, alpha: 0.30 },
    music:       { r: 200, g: 0,   b: 255, alpha: 0.30 },
    cooking:     { r: 255, g: 80,  b: 0,   alpha: 0.30 },
    travel:      { r: 0,   g: 200, b: 200, alpha: 0.28 },
    tech:        { r: 50,  g: 50,  b: 255, alpha: 0.30 },
    fitness:     { r: 255, g: 50,  b: 50,  alpha: 0.30 },
    education:   { r: 30,  g: 120, b: 255, alpha: 0.28 },
    entertainment:{ r: 255, g: 200, b: 0,  alpha: 0.28 },
    other:       { r: 50,  g: 50,  b: 50,  alpha: 0.25 }
  };

  const style = genreStyles[genre] || genreStyles.other;

  // Buat overlay
  const overlayBuffer = await sharp({
    create: {
      width: 1280,
      height: 720,
      channels: 4,
      background: {
        r: style.r,
        g: style.g,
        b: style.b,
        alpha: style.alpha
      }
    }
  }).png().toBuffer();

  // Gradient gelap di bawah untuk teks
  const gradientBuffer = await sharp({
    create: {
      width: 1280,
      height: 200,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0.7 }
    }
  }).png().toBuffer();

  await sharp(tmpFrame)
    .resize(1280, 720, { fit: 'cover' })
    .modulate({ brightness: 1.05, saturation: 1.4 })
    .composite([
      { input: overlayBuffer, blend: 'over' },
      { input: gradientBuffer, top: 520, left: 0, blend: 'over' },
      { input: titleOverlay, blend: 'over' }
    ])
    .sharpen()
    .jpeg({ quality: 95 })
    .toFile(values.out);
} else if (mode === 'dark') {
  console.log('🌑 Mode dark — applying dark overlay...');

  const darkOverlay = await sharp({
    create: {
      width: 1280,
      height: 720,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0.48 }
    }
  }).png().toBuffer();

  await sharp(tmpFrame)
    .resize(1280, 720, { fit: 'cover' })
    .modulate({ brightness: 0.85, saturation: 1.25 })
    .composite([
      { input: darkOverlay, blend: 'over' },
      { input: titleOverlay, blend: 'over' }
    ])
    .sharpen()
    .jpeg({ quality: 95 })
    .toFile(values.out);
} else if (mode === 'bright') {
  console.log('☀️ Mode bright — applying high contrast...');

  const brightOverlay = await sharp({
    create: {
      width: 1280,
      height: 720,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 0.12 }
    }
  }).png().toBuffer();

  await sharp(tmpFrame)
    .resize(1280, 720, { fit: 'cover' })
    .modulate({ brightness: 1.22, saturation: 1.55 })
    .linear(1.12, -8)
    .composite([
      { input: brightOverlay, blend: 'screen' },
      { input: titleOverlay, blend: 'over' }
    ])
    .sharpen()
    .jpeg({ quality: 95 })
    .toFile(values.out);
} else {
  console.error(`Mode thumbnail tidak dikenal: ${mode}`);
  process.exit(1);
}

// Cleanup
try { unlinkSync(tmpFrame); } catch {}

console.log('✅ Thumbnail berhasil dibuat:', values.out);
