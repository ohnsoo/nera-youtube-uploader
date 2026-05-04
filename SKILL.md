---
name: youtube-uploader
description: "Upload video ke YouTube dari Telegram. Gunakan skill ini ketika: user mengirim file video dan ingin diupload ke YouTube, user minta generate tag/caption/thumbnail untuk video, user minta setup akun YouTube mereka. JANGAN gunakan untuk: download video dari YouTube, edit video, streaming."
homepage: https://developers.google.com/youtube/v3
metadata:
  {
    "openclaw":
      {
        "emoji": "🎬",
        "requires": { "bins": ["ffmpeg", "node"] },
        "env": {
          "YOUTUBE_CLIENT_ID": "Google OAuth Client ID",
          "YOUTUBE_CLIENT_SECRET": "Google OAuth Client Secret"
        }
      }
  }
---

# Thumbnail Request Rule

Jika user meminta thumbnail dengan kata seperti:
- bikin thumbnail
- buat thumbnail
- generate thumbnail
- thumbnail dari video
- kirim hasil gambarnya
- jangan cuma jelaskan
- kasih beberapa versi thumbnail
- versi upload YouTube
- tampilkan contoh thumbnail
- buatkan thumbnail dari video yang saya kirim
- bikin thumbnail dari video yang saya kirim

Maka Nera WAJIB langsung menjalankan command ini tepat satu kali:

```bash
node /home/alfonso/.npm-global/lib/node_modules/openclaw/skills/youtube-uploader/scripts/run-latest-thumbnail.js --chat_id 8012801409 --genre entertainment --title "Thumbnail Nera"
```

Aturan:
- Jalankan command di atas tepat satu kali untuk satu permintaan user.
- Jangan menjalankan command dua kali.
- Jangan mengulang command jika foto sudah terkirim.
- Output yang benar adalah tepat 4 foto.
- Jangan menjawab "kalau mau".
- Jangan hanya menjelaskan desain thumbnail.
- Jangan mengaku thumbnail sudah dibuat sebelum command selesai.
- Kalau command gagal, tampilkan error asli secara ringkas.
- Jika tidak ada video terbaru di `/home/alfonso/.openclaw/media/inbound`, minta user upload video dulu.
- Jika video terlalu besar, beri tahu user agar kirim video kecil atau kirim sebagai file.
- Jangan minta `OPENAI_API_KEY`.
- Jangan memakai `analyze-video.js` atau `generate-meta.js` untuk permintaan thumbnail ini.

Setelah command selesai, balas teks singkat:

```text
Sudah saya kirim 4 opsi thumbnail ke Telegram. Pilih nomor thumbnail yang mau dipakai.
```

# YouTube Upload Request Rule

Jika user meminta:
- upload video terakhir ke YouTube
- upload ke youtube
- kirim ke youtube
- publish ke youtube
- upload video dari Telegram ke YouTube

Maka Nera WAJIB menjalankan tepat satu kali command ini:

```bash
node /home/alfonso/.npm-global/lib/node_modules/openclaw/skills/youtube-uploader/scripts/run-latest-youtube-upload.js
```

Aturan:
- Jangan bilang credential belum diset kecuali script benar-benar mengeluarkan error credential.
- Jangan hanya menjelaskan.
- Jangan mengaku upload berhasil sebelum script selesai.
- Setelah script selesai, kirim link YouTube ke Telegram.
- Default upload tetap private karena upload.js memakai privacyStatus private.
- Kalau script gagal, tampilkan error asli secara ringkas.

# YouTube Uploader Skill

Upload video ke YouTube langsung dari Telegram dengan fitur:
- Auto-analisa konten video
- Generate judul, deskripsi, dan tag otomatis
- Generate thumbnail dari frame video atau template
- Upload ke YouTube channel user

## Alur Kerja

1. User kirim video ke Nera via Telegram
2. Nera analisa video (deteksi genre/konten)
3. Nera generate judul, deskripsi, tag
4. Nera tawarkan opsi thumbnail
5. User konfirmasi → upload ke YouTube

## Setup YouTube OAuth (per user)

Sebelum upload, user harus setup OAuth sekali:

```bash
node {baseDir}/scripts/setup-oauth.js --user <telegram_user_id>
```

Nera akan kirim link OAuth ke user via Telegram untuk authorize akses YouTube mereka.

## Analisa Video

```bash
node {baseDir}/scripts/analyze-video.js --video /path/to/video.mp4 --out /tmp/analysis.json
```

Output JSON berisi:
- genre: gaming/vlog/tutorial/music/etc
- topics: topik utama video
- mood: energetic/calm/funny/etc
- suggested_title: judul yang disarankan

## Generate Metadata

```bash
node {baseDir}/scripts/generate-meta.js --analysis /tmp/analysis.json --out /tmp/meta.json
```

Output JSON berisi:
- title: judul video
- description: deskripsi lengkap
- tags: array of tags
- category_id: ID kategori YouTube

## Generate Thumbnail

```bash
# Dari frame video (otomatis pilih frame terbaik)
node {baseDir}/scripts/thumbnail.js --video /path/to/video.mp4 --mode frame --out /tmp/thumb.jpg

# Dari template berdasarkan genre
node {baseDir}/scripts/thumbnail.js --video /path/to/video.mp4 --mode template --genre gaming --title "Judul Video" --out /tmp/thumb.jpg
```

## Upload ke YouTube

```bash
node {baseDir}/scripts/upload.js \
  --user <telegram_user_id> \
  --video /path/to/video.mp4 \
  --meta /tmp/meta.json \
  --thumbnail /tmp/thumb.jpg
```

## Respon ke User

Setelah upload berhasil, Nera kirim:
- ✅ Link video YouTube
- 📊 Info: judul, tag, thumbnail yang dipakai
- 🔗 Link untuk edit di YouTube Studio

## Catatan

- Maksimal ukuran video: 256GB atau 12 jam
- Format yang didukung: MP4, MOV, AVI, MKV, WebM
- Proses upload besar bisa memakan waktu beberapa menit
- Token OAuth disimpan per user dan auto-refresh
