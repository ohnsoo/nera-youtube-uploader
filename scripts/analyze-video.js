#!/usr/bin/env node

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'fs';
import { parseArgs } from 'util';
import path from 'path';
import OpenAI from 'openai';

const { values } = parseArgs({
  options: {
    video: { type: 'string' },
    out: { type: 'string' }
  }
});

if (!values.video || !values.out) {
  console.error('Usage: analyze-video.js --video <path> --out <path>');
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Extract 3 frames dari video
const frameDir = '/tmp/yt_frames_' + Date.now();
execSync(`mkdir -p ${frameDir}`);

console.log('📹 Extracting frames dari video...');
execSync(`ffmpeg -i "${values.video}" -vf "select='eq(n,0)+eq(n,30)+eq(n,60)'" -vsync 0 -q:v 2 ${frameDir}/frame%d.jpg 2>/dev/null`);

// Convert frames ke base64
const frames = [];
for (let i = 1; i <= 3; i++) {
  const framePath = `${frameDir}/frame${i}.jpg`;
  try {
    const data = readFileSync(framePath);
    frames.push(data.toString('base64'));
  } catch {}
}

if (frames.length === 0) {
  // Fallback: ambil frame pertama saja
  execSync(`ffmpeg -i "${values.video}" -vframes 1 -q:v 2 ${frameDir}/fallback.jpg 2>/dev/null`);
  const data = readFileSync(`${frameDir}/fallback.jpg`);
  frames.push(data.toString('base64'));
}

console.log('🤖 Menganalisa konten video dengan AI...');

const messages = [
  {
    role: 'user',
    content: [
      {
        type: 'text',
        text: `Analisa frame-frame dari video ini dan tentukan:
1. genre: pilih salah satu (gaming, vlog, tutorial, music, cooking, travel, tech, fitness, education, entertainment, other)
2. topics: array of string, topik utama yang terlihat (maks 5)
3. mood: pilih salah satu (energetic, calm, funny, serious, inspirational, dramatic)
4. suggested_title: judul YouTube yang menarik dalam Bahasa Indonesia atau Inggris (sesuai konten)
5. language: bahasa yang kemungkinan digunakan (id/en/other)

Jawab HANYA dalam format JSON valid tanpa markdown atau penjelasan tambahan.`
      },
      ...frames.map(f => ({
        type: 'image_url',
        image_url: { url: `data:image/jpeg;base64,${f}`, detail: 'low' }
      }))
    ]
  }
];

const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages,
  max_tokens: 500
});

let analysis;
try {
  const text = response.choices[0].message.content;
  const clean = text.replace(/```json|```/g, '').trim();
  analysis = JSON.parse(clean);
} catch {
  analysis = {
    genre: 'other',
    topics: ['video'],
    mood: 'calm',
    suggested_title: 'Video Upload',
    language: 'id'
  };
}

writeFileSync(values.out, JSON.stringify(analysis, null, 2));

// Cleanup
execSync(`rm -rf ${frameDir}`);

console.log('✅ Analisa selesai:', JSON.stringify(analysis, null, 2));
