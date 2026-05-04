#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';
import { parseArgs } from 'util';
import OpenAI from 'openai';

const { values } = parseArgs({
  options: {
    analysis: { type: 'string' },
    out: { type: 'string' }
  }
});

if (!values.analysis || !values.out) {
  console.error('Usage: generate-meta.js --analysis <path> --out <path>');
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const analysis = JSON.parse(readFileSync(values.analysis, 'utf8'));

console.log('✍️ Generating metadata untuk video...');

const prompt = `Kamu adalah ahli YouTube SEO. Berdasarkan analisa video berikut, buat metadata YouTube yang optimal:

Genre: ${analysis.genre}
Topik: ${analysis.topics.join(', ')}
Mood: ${analysis.mood}
Judul yang disarankan: ${analysis.suggested_title}
Bahasa: ${analysis.language}

Buat metadata dalam format JSON dengan field berikut:
- title: judul menarik dan SEO friendly (maks 100 karakter)
- description: deskripsi lengkap dengan keyword (maks 5000 karakter), sertakan hashtag di akhir
- tags: array of 15-30 tags yang relevan
- category_id: ID kategori YouTube yang sesuai (1=Film, 2=Autos, 10=Music, 17=Sports, 20=Gaming, 22=People/Blogs, 23=Comedy, 24=Entertainment, 25=News, 26=HowTo, 27=Education, 28=Science, 29=NonProfits)
- default_language: kode bahasa (id/en)

Jawab HANYA dalam format JSON valid tanpa markdown.`;

const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: prompt }],
  max_tokens: 2000
});

let meta;
try {
  const text = response.choices[0].message.content;
  const clean = text.replace(/```json|```/g, '').trim();
  meta = JSON.parse(clean);
} catch {
  meta = {
    title: analysis.suggested_title || 'Video Upload',
    description: `Video ${analysis.genre} tentang ${analysis.topics.join(', ')}.\n\n#${analysis.genre} #video #upload`,
    tags: analysis.topics,
    category_id: '22',
    default_language: analysis.language || 'id'
  };
}

writeFileSync(values.out, JSON.stringify(meta, null, 2));
console.log('✅ Metadata berhasil digenerate!');
console.log('📌 Judul:', meta.title);
console.log('🏷️ Tags:', meta.tags.slice(0, 5).join(', '), '...');
