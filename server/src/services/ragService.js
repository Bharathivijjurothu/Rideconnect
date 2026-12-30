import Ride from '../models/Ride.js';
import Community from '../models/Community.js';
import Booking from '../models/Booking.js';
import KnowledgeChunk from '../models/KnowledgeChunk.js';
import { cosineSimilarity, embedText } from './embeddingService.js';
import { env } from '../config/env.js';

// In-memory vector cache (refreshed every 60s or on PDF ingestion) for blazing-fast cosine search
let vectorCache = { items: [], loadedAt: 0 };

export function invalidateVectorCache() {
  vectorCache = { items: [], loadedAt: 0 };
}

export async function getVectorStoreStats() {
  const count = await KnowledgeChunk.countDocuments();
  const files = await KnowledgeChunk.distinct('sourceFile');
  return {
    vectorCount: count,
    vectorFiles: files,
    embeddingModel: env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
    vectorCollection: 'knowledgechunks',
  };
}

async function loadVectors() {
  const now = Date.now();
  if (vectorCache.items.length > 0 && now - vectorCache.loadedAt < 60_000) {
    return vectorCache.items;
  }
  const items = await KnowledgeChunk.find().lean();
  vectorCache = { items, loadedAt: now };
  return items;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'for', 'and', 'or',
  'with', 'by', 'at', 'from', 'it', 'this', 'that', 'can', 'do', 'does', 'how', 'what', 'which', 'where',
  'when', 'who', 'why', 'me', 'my', 'i', 'you', 'your', 'please', 'tell', 'show', 'give', 'about', 'want',
  'need', 'find', 'get', 'there', 'any', 'have', 'has',
]);

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

// Quick obvious off-topic check (pure arithmetic expressions etc.)
const PURE_MATH_RE = /^[\d\s+\-*/().=^%?]+$/;

/**
 * True Hybrid Vector RAG Retriever:
 * 1. Semantic Vector Search: embeds query via `gemini-embedding-001` (768 dims) and computes
 *    exact cosine similarity against MongoDB Atlas `knowledgechunks` PDF vectors.
 * 2. Live MongoDB Retrieval: pulls real matching Rides, Communities, and User Bookings.
 * 3. Domain-Strict Threshold: rejects unrelated queries cleanly with zero bogus citations.
 */
export async function retrieveRAGContext(query, user = null) {
  const queryText = String(query || '').trim();
  const queryLower = queryText.toLowerCase();
  const queryTokens = tokenize(queryLower);

  if (!queryText || PURE_MATH_RE.test(queryText)) {
    return [];
  }

  // 1. Live MongoDB Retrieval intents (strict word boundaries)
  const liveChunks = [];
  const wantsRides =
    /\b(ride|rides|trip|trips|carpool|carpooling|cab|bus|travel|travelling|traveling|drive|driver|passenger|route|routes|corridor|pickup|drop|dropoff|hyderabad|vijayawada|visakhapatnam|vizag|bengaluru|bangalore|suryapet|nandigama|warangal|kondapur|miyapur|gachibowli|lb nagar|hafeezpet|hitech|kodad|eluru|rajahmundry|kurnool|anantapur|secunderabad|uppal|madhapur|women|female|ladies|daily|intercity|commute|seat|seats|fare|fares|booking)\b/.test(
      queryLower
    );
  const wantsCommunities = /\b(community|communities|group|groups|circle|circles|sherides|hitec|aparna|nh-65|nh65|college|apartment|invite)\b/.test(queryLower);
  const wantsPersonal = /\b(my booking|my bookings|my ride|my rides|my score|my reliability|my status|my profile|my verification|my payment|my payments|my earning|my earnings|upcoming trip)\b/.test(queryLower);

  // 2. Semantic Vector Search against PDF chunks stored in MongoDB Atlas `knowledgechunks`
  const vectorHits = [];
  try {
    const vectors = await loadVectors();
    if (vectors.length > 0 && env.GEMINI_API_KEY) {
      const qEmbedding = await embedText(queryText, 'RETRIEVAL_QUERY');
      const scored = vectors
        .map((doc) => ({
          id: `vec-${doc._id}`,
          sourceType: 'pdf_vector',
          sourceFile: doc.sourceFile,
          title: doc.title,
          category: doc.category,
          link: doc.link || '/',
          content: doc.content,
          similarity: Number(cosineSimilarity(qEmbedding, doc.embedding).toFixed(3)),
        }))
        .sort((a, b) => b.similarity - a.similarity);

      // Strict semantic threshold so unrelated questions (coding, trivia, math) don't match!
      const SIMILARITY_THRESHOLD = 0.60;
      for (const hit of scored.slice(0, 4)) {
        if (hit.similarity >= SIMILARITY_THRESHOLD) {
          vectorHits.push(hit);
        }
      }
    }
  } catch (err) {
    console.warn('[Vector RAG] Semantic embedding search fallback:', err.message);
  }

  // 3. Live MongoDB dynamic retrieval
  try {
    if (wantsRides) {
      const rideFilter = { status: { $in: ['scheduled', 'in_progress'] } };
      if (/\b(women|female|ladies)\b/.test(queryLower)) rideFilter.womenOnly = true;
      if (/\b(daily|office|commute)\b/.test(queryLower)) rideFilter.category = 'daily';
      else if (/\b(intercity|highway)\b/.test(queryLower)) rideFilter.category = 'intercity';

      const rides = await Ride.find(rideFilter)
        .populate('driver', 'fullName isVerifiedDriver reliabilityScore stats')
        .sort({ departureDate: 1 })
        .limit(12)
        .lean();

      const matchedRides = rides
        .map((r) => {
          const stopNames = (r.stops || []).map((s) => s.name.toLowerCase()).join(' ');
          const meta = `${r.origin?.name} ${r.destination?.name} ${stopNames} ${r.category} ${r.womenOnly ? 'women only' : ''}`.toLowerCase();
          let hit = 0;
          for (const t of queryTokens) {
            if (meta.includes(t)) hit += 2;
          }
          if (queryLower.includes('vizag') && meta.includes('visakhapatnam')) hit += 3;
          if (queryLower.includes('bangalore') && meta.includes('bengaluru')) hit += 3;
          if (queryLower.includes('lb nagar') && stopNames.includes('lb nagar')) hit += 4;
          if (r.womenOnly && /\b(women|female|ladies)\b/.test(queryLower)) hit += 3;
          return { ride: r, hit };
        })
        .sort((a, b) => b.hit - a.hit)
        .slice(0, 4);

      const finalRides = matchedRides.some((m) => m.hit > 0)
        ? matchedRides.filter((m) => m.hit > 0)
        : matchedRides.slice(0, 3);

      for (const { ride: r } of finalRides) {
        const stopsList = (r.stops || []).map((s) => s.name).join(' → ');
        liveChunks.push({
          id: `ride-${r._id}`,
          sourceType: 'live_ride',
          title: `${r.origin?.name} → ${r.destination?.name}${r.womenOnly ? ' (Women-Only)' : ''}`,
          category: r.category === 'daily' ? 'Live Daily Ride' : 'Live Intercity Ride',
          link: `/rides/${r._id}`,
          content: `Live Ride: ${stopsList} | Date: ${formatDate(r.departureDate)} at ${r.departureTime} (ETA ${r.estimatedArrivalTime}) | Driver: ${r.driver?.fullName || 'Verified Host'}${r.driver?.isVerifiedDriver ? ' (Verified)' : ''} | Base fare: ₹${r.baseFarePerSeat}/seat (segment pricing available) | Available seats: ${r.availableSeats}/${r.totalSeats} | Vehicle: ${r.vehicleSnapshot?.make} ${r.vehicleSnapshot?.model} (${r.vehicleSnapshot?.fuelType?.toUpperCase()}) | Category: ${r.category}${r.womenOnly ? ' | Strictly Women-Only' : ''}.`,
        });
      }
    }

    if (wantsCommunities) {
      const comms = await Community.find({ isActive: true, visibility: 'public' }).limit(5).lean();
      for (const c of comms) {
        liveChunks.push({
          id: `comm-${c._id}`,
          sourceType: 'live_community',
          title: c.name,
          category: c.womenOnly ? 'Women Circle' : 'Community',
          link: `/communities/${c.slug}`,
          content: `Community: ${c.name} (${c.visibility}${c.womenOnly ? ', Women-Only' : ''}) | City: ${c.city} | Route: ${c.primaryRoute} | Members: ${c.members?.length || 0} | ${c.description}`,
        });
      }
    }

    if (user && wantsPersonal) {
      const bookings = await Booking.find({ passenger: user._id })
        .sort({ createdAt: -1 })
        .limit(4)
        .lean();

      const rel = user.reliabilityScore || { score: 85, tier: 'Trusted' };
      const bookingSummary = bookings.length
        ? bookings
            .map(
              (b) =>
                `${b.pickupStop?.name} → ${b.dropoffStop?.name} (${b.seatsBooked} seat, ₹${b.totalAmount}, status: ${b.status}, payment: ${b.paymentStatus})`
            )
            .join('; ')
        : 'No passenger bookings yet.';

      liveChunks.push({
        id: `user-${user._id}`,
        sourceType: 'user_context',
        title: 'Your Account & Bookings',
        category: 'Personal',
        link: '/my-rides',
        content: `Signed-in member: ${user.fullName} | Role: ${user.role} | Verified Driver: ${user.isVerifiedDriver ? 'Yes' : 'No'} (${user.driverVerificationStatus}) | Women-Only Eligible: ${user.gender === 'female' && user.isGenderVerified ? 'Yes' : 'No'} | Reliability Score: ${rel.score}/100 (${rel.tier}) | Recent bookings: ${bookingSummary}`,
      });
    }
  } catch (err) {
    console.warn('[RAG] Live DB retrieval partial error:', err.message);
  }

  return [...liveChunks, ...vectorHits];
}
