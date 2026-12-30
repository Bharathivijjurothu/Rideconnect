import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import KnowledgeChunk from '../models/KnowledgeChunk.js';
import { EMBEDDING_DIMENSIONS, embedText } from './embeddingService.js';
import { env } from '../config/env.js';

// pdf-parse is CommonJS; load safely from ESM
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

function inferCategoryAndLink(title = '') {
  const t = title.toLowerCase();
  if (t.includes('women')) return { category: 'Safety', link: '/women-only' };
  if (t.includes('sos') || t.includes('safety')) return { category: 'Safety', link: '/safety' };
  if (t.includes('fare') || t.includes('cost')) return { category: 'Pricing', link: '/how-it-works' };
  if (t.includes('payment') || t.includes('razorpay')) return { category: 'Payments', link: '/my-rides' };
  if (t.includes('communit')) return { category: 'Communities', link: '/communities' };
  if (t.includes('driver') || t.includes('verification')) return { category: 'Verification', link: '/profile' };
  if (t.includes('reliability')) return { category: 'Trust', link: '/profile' };
  if (t.includes('publish') || t.includes('offer')) return { category: 'Driver', link: '/offer-ride' };
  if (t.includes('chat') || t.includes('socket')) return { category: 'Communication', link: '/chat' };
  if (t.includes('demo') || t.includes('account')) return { category: 'Guide', link: '/auth?mode=login' };
  if (t.includes('security') || t.includes('database')) return { category: 'Security', link: '/safety' };
  if (t.includes('matching') || t.includes('alternative')) return { category: 'Matching', link: '/how-it-works' };
  if (t.includes('daily') || t.includes('intercity')) return { category: 'Trips', link: '/find-rides' };
  return { category: 'Platform', link: '/about' };
}

/**
 * Split extracted PDF text into semantic section-aware chunks.
 * Preserves numbered section headings (e.g. "5. Women-Only Rides & Backend Verification")
 * and falls back to overlapping sliding windows for long sections.
 */
export function chunkPdfText(rawText, sourceFile = 'document.pdf', maxChars = 750, overlap = 120) {
  const clean = String(rawText || '')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Attempt split by numbered headings like "\n1. Title" .. "\n15. Title"
  const headingRegex = /\n(?=\d{1,2}\.\s+[A-Z])/g;
  const rawSections = clean.split(headingRegex).map((s) => s.trim()).filter((s) => s.length > 40);

  const chunks = [];
  for (const section of rawSections) {
    const lines = section.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0] || sourceFile;
    const isNumbered = /^\d{1,2}\.\s+/.test(firstLine);
    const title = isNumbered ? firstLine.replace(/^\d{1,2}\.\s+/, '').trim() : sourceFile.replace(/\.pdf$/i, '');
    const body = (isNumbered ? lines.slice(1).join(' ') : lines.join(' ')).replace(/\s+/g, ' ').trim();

    if (!body || body.length < 30) continue;
    const { category, link } = inferCategoryAndLink(title);

    if (body.length <= maxChars) {
      chunks.push({ sourceFile, title, category, link, content: body });
    } else {
      let start = 0;
      let part = 1;
      while (start < body.length) {
        const slice = body.slice(start, start + maxChars).trim();
        if (slice.length > 40) {
          chunks.push({
            sourceFile,
            title: `${title} (Part ${part})`,
            category,
            link,
            content: slice,
          });
          part++;
        }
        if (start + maxChars >= body.length) break;
        start += maxChars - overlap;
      }
    }
  }

  return chunks;
}

/**
 * Extract text from a PDF file, generate dense Gemini embeddings for each chunk,
 * and upsert them into the MongoDB Atlas `knowledgechunks` Vector DB collection.
 */
export async function ingestPdfFile(filePath, originalName = null) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`PDF file not found: ${filePath}`);
  }
  const sourceFile = originalName || path.basename(filePath);
  const buffer = fs.readFileSync(filePath);
  const parsed = await pdfParse(buffer);

  if (!parsed?.text || parsed.text.trim().length < 40) {
    throw new Error(`Could not extract readable text from ${sourceFile}.`);
  }

  const chunks = chunkPdfText(parsed.text, sourceFile);
  if (chunks.length === 0) {
    throw new Error(`No usable text chunks extracted from ${sourceFile}.`);
  }

  // Replace previous vectors for this exact source file cleanly
  await KnowledgeChunk.deleteMany({ sourceFile });

  const docs = [];
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    const embedding = await embedText(`${ch.title}\n${ch.content}`, 'RETRIEVAL_DOCUMENT');
    docs.push({
      sourceFile,
      chunkIndex: i,
      title: ch.title,
      category: ch.category,
      link: ch.link,
      content: ch.content,
      embedding,
      embeddingModel: env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
      dimensions: embedding.length || EMBEDDING_DIMENSIONS,
      charCount: ch.content.length,
    });
  }

  await KnowledgeChunk.insertMany(docs);

  return {
    sourceFile,
    pages: parsed.numpages || 1,
    chunksIndexed: docs.length,
    dimensions: docs[0]?.dimensions || EMBEDDING_DIMENSIONS,
    embeddingModel: docs[0]?.embeddingModel,
  };
}
