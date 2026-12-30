import multer from 'multer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

[env.UPLOADS_DIR, env.PUBLIC_UPLOADS_DIR, env.PRIVATE_UPLOADS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

function makeStorage(targetDir, prefix) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
      const rand = crypto.randomBytes(10).toString('hex');
      cb(null, `${prefix}-${Date.now()}-${rand}${ext}`);
    },
  });
}

function fileFilter(allowPdf = false) {
  return (_req, file, cb) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return cb(new AppError('Unsupported file format. Upload JPG, PNG, WebP, or PDF.', 400));
    }
    if (!allowPdf && file.mimetype === 'application/pdf') {
      return cb(new AppError('Please upload an image file (JPG, PNG, or WebP).', 400));
    }
    cb(null, true);
  };
}

export const uploadPublicImage = multer({
  storage: makeStorage(env.PUBLIC_UPLOADS_DIR, 'img'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter(false),
});

export const uploadPrivateDoc = multer({
  storage: makeStorage(env.PRIVATE_UPLOADS_DIR, 'doc'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter(true),
});
