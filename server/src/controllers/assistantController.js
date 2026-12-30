import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import {
  getVectorStoreStats,
  invalidateVectorCache,
  retrieveRAGContext,
} from '../services/ragService.js';
import { generateRAGAnswer, getActiveLLMProvider } from '../services/llmService.js';
import { ingestPdfFile } from '../services/pdfIngestService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GUIDE_PDF_PATH = path.resolve(__dirname, '../../data/rideconnect-guide.pdf');

const GREETING_RE = /^(hi|hii|hey|hello|good morning|good afternoon|good evening|namaste|help|menu|what can you do)\b[!.,?\s]*$/i;
const THANKS_RE = /^(thanks|thank you|thx|ok thanks|got it|cool|bye|goodbye)\b[!.,?\s]*$/i;
const OFF_TOPIC_MSG =
  'I can only answer **Rideconnect-related questions** — such as finding or offering rides, route-segment matching, fares, Razorpay payments, bookings, Women-Only verification, communities, reliability score, or SOS safety.\n\nTry asking:\n• *Rides from LB Nagar to Suryapet?*\n• *Show me women-only rides*\n• *How is fare calculated?*';

export const getAssistantStatus = asyncHandler(async (_req, res) => {
  const active = getActiveLLMProvider();
  const vectorStats = await getVectorStoreStats();
  res.json({
    success: true,
    provider: active.provider,
    model: active.model,
    ragMode: 'hybrid_vector_pdf_and_live_db',
    ...vectorStats,
    liveSources: ['rides', 'communities', 'bookings'],
  });
});

export const downloadGuidePdf = asyncHandler(async (_req, res) => {
  if (!fs.existsSync(GUIDE_PDF_PATH)) {
    throw new AppError('Knowledge manual PDF not generated yet.', 404);
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="rideconnect-guide.pdf"');
  fs.createReadStream(GUIDE_PDF_PATH).pipe(res);
});

export const uploadAndIngestPdf = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload a PDF file.', 400);
  }
  if (req.file.mimetype !== 'application/pdf') {
    fs.unlink(req.file.path, () => {});
    throw new AppError('Only PDF documents (.pdf) are supported for Vector DB ingestion.', 400);
  }
  try {
    const result = await ingestPdfFile(req.file.path, req.file.originalname);
    invalidateVectorCache();
    res.status(201).json({
      success: true,
      message: `Indexed ${result.chunksIndexed} vector chunks from ${result.sourceFile} into MongoDB Vector DB!`,
      ingestion: result,
    });
  } finally {
    fs.unlink(req.file.path, () => {});
  }
});

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  if (!message || !String(message).trim()) {
    throw new AppError('Please enter a question for Rideconnect Copilot.', 400);
  }

  const trimmed = String(message).trim().slice(0, 600);
  const active = getActiveLLMProvider();

  if (GREETING_RE.test(trimmed)) {
    return res.json({
      success: true,
      answer:
        'Hi! I’m **Rideconnect Copilot**. Ask me anything about Rideconnect:\n• Live rides & routes (e.g., *LB Nagar to Suryapet*)\n• Transparent fare & fuel splits\n• Women-Only & driver verification\n• Your bookings, payments & reliability score\n• Trusted communities & SOS safety',
      provider: active.provider,
      model: active.model,
      sources: [],
      retrievedCount: 0,
      offTopic: false,
    });
  }

  if (THANKS_RE.test(trimmed)) {
    return res.json({
      success: true,
      answer: 'Happy to help! Have a safe shared journey with Rideconnect.',
      provider: active.provider,
      model: active.model,
      sources: [],
      retrievedCount: 0,
      offTopic: false,
    });
  }

  const chunks = await retrieveRAGContext(trimmed, req.user || null);

  if (chunks.length === 0) {
    return res.json({
      success: true,
      answer: OFF_TOPIC_MSG,
      provider: active.provider,
      model: active.model,
      sources: [],
      retrievedCount: 0,
      offTopic: true,
    });
  }

  const result = await generateRAGAnswer({
    message: trimmed,
    history: Array.isArray(history) ? history : [],
    chunks,
    user: req.user || null,
  });

  const isRefusal = /i can only (help|answer) (with )?(\*\*)?rideconnect/i.test(result.answer || '');

  const seen = new Set();
  const sources = [];
  if (!isRefusal) {
    for (const c of chunks) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      sources.push({
        id: c.id,
        title: c.title,
        category: c.category,
        sourceType: c.sourceType,
        sourceFile: c.sourceFile || null,
        similarity: c.similarity ?? null,
        link: c.link || '/',
      });
    }
  }

  res.json({
    success: true,
    answer: result.answer,
    provider: result.provider,
    model: result.model,
    sources: sources.slice(0, 5),
    retrievedCount: isRefusal ? 0 : chunks.length,
    offTopic: isRefusal,
  });
});
