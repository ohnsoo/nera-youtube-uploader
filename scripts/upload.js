#!/usr/bin/env node

import { readFileSync, existsSync, writeFileSync, createReadStream } from 'fs';
import { parseArgs } from 'util';
import { google } from 'googleapis';

const { values } = parseArgs({
  options: {
    user: { type: 'string' },
    video: { type: 'string' },
    meta: { type: 'string' },
    thumbnail: { type: 'string' }
  }
});

if (!values.user || !values.video || !values.meta) {
  console.error('Usage: upload.js --user <id> --video <path> --meta <path> [--thumbnail <path>]');
  process.exit(1);
}

const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:3000/oauth2callback';
const TOKEN_FILE = `/home/alfonso/.youtube-tokens/user_${values.user}.json`;

if (!existsSync(TOKEN_FILE)) {
  console.error('NO_TOKEN:User belum setup YouTube. Jalankan setup-oauth.js terlebih dahulu.');
  process.exit(1);
}

const tokens = JSON.parse(readFileSync(TOKEN_FILE, 'utf8'));
const meta = JSON.parse(readFileSync(values.meta, 'utf8'));

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
oauth2Client.setCredentials(tokens);

// Auto-refresh token jika expired
oauth2Client.on('tokens', (newTokens) => {
  const updated = { ...tokens, ...newTokens };
  writeFileSync(TOKEN_FILE, JSON.stringify(updated, null, 2));
});

const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

console.log('⬆️ Mengupload video ke YouTube...');
console.log('📌 Judul:', meta.title);

const uploadResponse = await youtube.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags,
      categoryId: meta.category_id || '22',
      defaultLanguage: meta.default_language || 'id'
    },
    status: {
      privacyStatus: 'private'
    }
  },
  media: {
    body: createReadStream(values.video)
  }
});

const videoId = uploadResponse.data.id;
const videoUrl = `https://youtu.be/${videoId}`;

console.log('✅ Upload berhasil!');
console.log('VIDEO_ID:' + videoId);
console.log('VIDEO_URL:' + videoUrl);

// Upload thumbnail jika ada
if (values.thumbnail && existsSync(values.thumbnail)) {
  console.log('🖼️ Mengupload thumbnail...');
  try {
    await youtube.thumbnails.set({
      videoId,
      media: {
        mimeType: 'image/jpeg',
        body: createReadStream(values.thumbnail)
      }
    });
    console.log('✅ Thumbnail berhasil diupload!');
  } catch (err) {
    console.log('⚠️ Thumbnail gagal:', err.message);
  }
}

console.log('DONE:' + videoUrl);
