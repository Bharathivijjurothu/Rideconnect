import path from 'path';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { ingestPdfFile } from '../services/pdfIngestService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_PDF = path.resolve(__dirname, '../../data/rideconnect-guide.pdf');

async function main() {
  const target = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_PDF;
  await connectDB();
  console.log(`[Vector Ingest] Reading PDF: ${target}`);
  const result = await ingestPdfFile(target);
  console.log('[Vector Ingest] ✅ Indexed into MongoDB Vector DB (`knowledgechunks`):', result);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('[Vector Ingest] Failed:', err.message);
  process.exit(1);
});
