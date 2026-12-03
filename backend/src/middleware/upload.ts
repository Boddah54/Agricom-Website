import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { POPUP_UPLOADS_DIR, SUPPLIER_UPLOADS_DIR, UPLOADS_DIR } from '../db/database.js';

const SUPPLIER_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

const POPUP_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

function makeUploadMiddleware(targetDir: string, allowedMimes: Record<string, string>) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = allowedMimes[file.mimetype] || '.bin';
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, unique);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: 3 * 1024 * 1024, // 3 MB
    },
    fileFilter: (_req, file, cb) => {
      if (!allowedMimes[file.mimetype]) {
        cb(new Error('Formato de imagem não suportado. Use PNG, JPG, WEBP ou SVG.'));
        return;
      }
      cb(null, true);
    },
  });
}

export const uploadSupplierLogo = makeUploadMiddleware(SUPPLIER_UPLOADS_DIR, SUPPLIER_MIME_EXT);
export const uploadPopupImage = makeUploadMiddleware(POPUP_UPLOADS_DIR, POPUP_MIME_EXT);

export function removeUploadedFile(publicUrl: string | null | undefined): void {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const relativePath = publicUrl.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOADS_DIR, relativePath);
  if (!resolved.startsWith(path.resolve(UPLOADS_DIR))) {
    return;
  }
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}
