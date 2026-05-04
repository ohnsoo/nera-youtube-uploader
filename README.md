# Nera YouTube Uploader

Nera YouTube Uploader adalah skill OpenClaw untuk bot Telegram Nera Assistant. Skill ini membantu user memproses video dari Telegram, membuat beberapa opsi thumbnail otomatis, mengirim thumbnail kembali ke Telegram, dan mengupload video ke YouTube menggunakan YouTube Data API.

## Fitur Utama

- Menerima video dari Telegram
- Membaca video yang tersimpan di VPS
- Membuat beberapa opsi thumbnail otomatis
- Mengirim thumbnail ke Telegram
- Upload video ke YouTube
- Mengirim link video YouTube kembali ke Telegram
- Menggunakan OAuth YouTube untuk autentikasi user

## Teknologi

- OpenClaw
- Telegram Bot
- Node.js
- FFmpeg
- Sharp
- Google APIs
- YouTube Data API v3
- VPS Ubuntu

## Struktur Project

- SKILL.md
- README.md
- .gitignore
- scripts/analyze-video.js
- scripts/download-telegram-file.js
- scripts/find-latest-video.js
- scripts/generate-meta.js
- scripts/process-telegram-video.js
- scripts/run-latest-thumbnail.js
- scripts/run-latest-youtube-upload.js
- scripts/send-telegram-file.js
- scripts/setup-oauth.js
- scripts/thumbnail.js
- scripts/upload.js

## Alur Sistem

1. User mengirim video ke Telegram Nera.
2. OpenClaw menyimpan video ke folder media inbound pada VPS.
3. Nera membuat beberapa opsi thumbnail.
4. Thumbnail dikirim kembali ke Telegram.
5. Nera mengupload video ke YouTube.
6. Link video YouTube dikirim kembali ke Telegram.

## Command Thumbnail

node scripts/run-latest-thumbnail.js --chat_id 8012801409 --genre entertainment --title "Thumbnail Nera"

## Command Upload YouTube

node scripts/run-latest-youtube-upload.js

## Catatan Keamanan

File rahasia seperti bot token, client secret, OAuth token, dan file konfigurasi lokal tidak disertakan di repository.

## Status Pengujian

Project berhasil diuji untuk:

- Generate 4 opsi thumbnail dari video Telegram
- Kirim thumbnail ke Telegram
- Upload video ke YouTube
- Upload custom thumbnail ke YouTube
- Kirim link YouTube ke Telegram

## Author

Resilooy, Alfonso Alexandro Artini
