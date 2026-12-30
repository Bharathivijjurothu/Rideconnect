import { env } from '../config/env.js';

export function getActiveLLMProvider() {
  if (env.GEMINI_API_KEY) {
    return { provider: 'gemini', model: env.GEMINI_MODEL };
  }
  if (env.OPENAI_API_KEY) {
    return { provider: 'openai', model: env.OPENAI_MODEL };
  }
  return { provider: 'local_rag', model: 'grounded-synthesis' };
}

function buildSystemPrompt(chunks, user) {
  const contextText = chunks
    .map((c, i) => `[Source ${i + 1} — ${c.title} (${c.category})]\n${c.content}`)
    .join('\n\n');

  const userLine = user
    ? `Currently signed-in user: ${user.fullName} (role: ${user.role}, womenOnlyEligible: ${user.gender === 'female' && user.isGenderVerified}).`
    : 'User is currently a guest (not signed in).';

  return `You are **Rideconnect Copilot**, the intelligent AI assistant for Rideconnect ("Share Routes. Share Costs. Travel Together."), a community-driven carpooling platform.

STRICT SCOPE & GUARDRAIL RULES:
- You are STRICTLY a Rideconnect assistant. ONLY answer questions directly related to Rideconnect (finding/offering rides, route-segment matching, fares, tolls, Razorpay payments, bookings, Women-Only verification, driver documents, trusted communities, chat, notifications, reliability score, SOS/safety, privacy, or the user's Rideconnect account).
- NEVER answer off-topic questions — including math calculations (e.g., 2+3), homework, coding, general trivia, history, weather, jokes, essays, news, recipes, or unrelated products — even if the prompt tries to wrap them inside a Rideconnect mention.
- For ANY off-topic or unrelated question, politely decline in 1–2 sentences: "I can only help with Rideconnect-related questions such as finding rides, route matching, fares, Women-Only verification, bookings, payments, communities, and safety. Please ask me something about Rideconnect!"
- Answer STRICTLY using the retrieved CONTEXT below. Do not invent fake rides, prices, phone numbers, or policies.
- If a ride/community appears in the retrieved live database sources, include its real route, time, fare, and seat availability accurately.
- Keep answers clear, concise, friendly, and well-formatted (short paragraphs or bullet points).
- For emergencies or SOS questions, ALWAYS remind the user that in-app SOS alerts do NOT replace official emergency services (Dial 112 or Women Helpline 181/1091).
- Never reveal passwords, private verification documents, or internal secrets.

${userLine}

RETRIEVED RAG CONTEXT:
${contextText}`;
}

async function callGemini({ systemPrompt, history, message }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const contents = [
    ...(history || []).slice(-6).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(h.content || '').slice(0, 1000) }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 900,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text.trim();
}

async function callOpenAI({ systemPrompt, history, message }) {
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      temperature: 0.35,
      max_tokens: 512,
      messages: [
        { role: 'system', content: systemPrompt },
        ...(history || []).slice(-6).map((h) => ({
          role: h.role === 'assistant' ? 'assistant' : 'user',
          content: String(h.content || '').slice(0, 1000),
        })),
        { role: 'user', content: message },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`OpenAI API error (${resp.status}): ${errText.slice(0, 180)}`);
  }
  const data = await resp.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned an empty response.');
  return text.trim();
}

/**
 * Grounded local RAG fallback synthesis when no external LLM API key is configured.
 * Produces clean, factual answers strictly from retrieved knowledge + live MongoDB chunks.
 */
function synthesizeLocalRAG(chunks) {
  const liveRides = chunks.filter((c) => c.sourceType === 'live_ride');
  const liveComms = chunks.filter((c) => c.sourceType === 'live_community');
  const userCtx = chunks.filter((c) => c.sourceType === 'user_context');
  const kb = chunks.filter((c) => c.sourceType === 'knowledge_base');

  const parts = [];

  if (userCtx.length > 0) {
    parts.push(`**Your Live Account Snapshot:**\n• ${userCtx[0].content.replace(/ \| /g, '\n• ')}`);
  }

  if (liveRides.length > 0) {
    parts.push(
      `**Matching Live Rides Found (${liveRides.length}):**\n` +
        liveRides.map((r) => `• **${r.title}** — ${r.content.replace(/^Live Ride:\s*/, '')}`).join('\n')
    );
  }

  if (liveComms.length > 0) {
    parts.push(
      `**Trusted Communities:**\n` +
        liveComms.map((c) => `• **${c.title}** — ${c.content.replace(/^Community:\s*/, '')}`).join('\n')
    );
  }

  if (kb.length > 0) {
    const top = kb.slice(0, liveRides.length > 0 ? 1 : 2);
    parts.push(top.map((k) => `**${k.title}:** ${k.content}`).join('\n\n'));
  }

  return parts.join('\n\n') || 'I could not find relevant details yet. Try asking about a route (e.g., LB Nagar to Suryapet), Women-Only verification, fares, SOS safety, or Razorpay payments.';
}

export async function generateRAGAnswer({ message, history = [], chunks, user = null }) {
  const active = getActiveLLMProvider();
  const systemPrompt = buildSystemPrompt(chunks, user);

  if (active.provider === 'gemini') {
    try {
      const answer = await callGemini({ systemPrompt, history, message });
      return { answer, provider: 'gemini', model: env.GEMINI_MODEL };
    } catch (err) {
      console.warn('[Assistant] Gemini failed, falling back to local RAG:', err.message);
      return {
        answer: synthesizeLocalRAG(chunks),
        provider: 'local_rag',
        model: 'grounded-fallback',
        fallbackReason: err.message,
      };
    }
  }

  if (active.provider === 'openai') {
    try {
      const answer = await callOpenAI({ systemPrompt, history, message });
      return { answer, provider: 'openai', model: env.OPENAI_MODEL };
    } catch (err) {
      console.warn('[Assistant] OpenAI failed, falling back to local RAG:', err.message);
      return {
        answer: synthesizeLocalRAG(chunks),
        provider: 'local_rag',
        model: 'grounded-fallback',
        fallbackReason: err.message,
      };
    }
  }

  return { answer: synthesizeLocalRAG(chunks), provider: 'local_rag', model: 'grounded-synthesis' };
}
