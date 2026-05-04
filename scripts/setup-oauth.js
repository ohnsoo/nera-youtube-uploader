#!/usr/bin/env node

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { parseArgs } from 'util';
import { google } from 'googleapis';

const { values } = parseArgs({
  options: {
    user: { type: 'string' },
    code: { type: 'string' }
  }
});

if (!values.user) {
  console.error('Usage: setup-oauth.js --user <telegram_user_id> [--code <auth_code>]');
  process.exit(1);
}

const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:3000/oauth2callback';
const TOKEN_DIR = '/home/alfonso/.youtube-tokens';
const TOKEN_FILE = `${TOKEN_DIR}/user_${values.user}.json`;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ YOUTUBE_CLIENT_ID dan YOUTUBE_CLIENT_SECRET harus diset!');
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

if (!existsSync(TOKEN_DIR)) {
  mkdirSync(TOKEN_DIR, { recursive: true });
}

if (!values.code) {
  // Step 1: Generate auth URL
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube'
    ],
    prompt: 'consent'
  });

  console.log('AUTH_URL:' + authUrl);
  console.log('Kirim URL ini ke user untuk authorize akses YouTube mereka.');

} else {
  // Step 2: Exchange code untuk token
  try {
    const { tokens } = await oauth2Client.getToken(values.code);
    oauth2Client.setCredentials(tokens);

    writeFileSync(TOKEN_FILE, JSON.stringify(tokens, null, 2));
    console.log('SUCCESS:Token YouTube berhasil disimpan untuk user ' + values.user);

  } catch (err) {
    console.error('ERROR:' + err.message);
    process.exit(1);
  }
}
