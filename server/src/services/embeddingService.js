import { env } from '../config/env.js';

export const EMBEDDING_DIMENSIONS = 768;

/**
 * Generate a dense semantic embedding vector for text using Gemini `gemini-embedding-001`.
 * Defaults to 768 dimensions for compact MongoDB storage & fast cosine similarity search.
 */
export async function embedText(text, taskType = 'RETRIEVAL_DOCUMENT') {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is required to generate semantic embeddings.');
  }
  const clean = String(text || '').trim().slice(0, 6000);
  if (!clean) throw new Error('Cannot embed empty text.');

  const model = env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:embedContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      model: `models/${model}`,
      content: { parts: [{ text: clean }] },
      taskType,
      outputDimensionality: EMBEDDING_DIMENSIONS,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Embedding API error (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const data = await resp.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Embedding API returned empty vector.');
  }
  return values;
}

/**
 * Exact Cosine Similarity between two equal-length vectors.
 * Returns a score in [-1, 1] (typically 0.40–0.90 for natural language queries).
 */
export function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
