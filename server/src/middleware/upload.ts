import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/http';

/** True when running as a Vercel serverless function (read-only filesystem). */
export const isServerless = !!process.env.VERCEL;

/** Local upload folder (only used when not on Vercel). */
export const uploadRoot = isServerless ? path.join('/tmp', 'uploads') : path.resolve(process.cwd(), env.UPLOAD_DIR);

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
  ['image/gif', '.gif'],
]);

/** Files are kept in memory, then stored by `storeImage` (disk locally, Vercel Blob in production). */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(AppError.badRequest('Only JPEG, PNG, WEBP, AVIF or GIF images are allowed'));
  },
});

export interface StoredImage {
  url: string;
  filename: string;
  size: number;
}

/**
 * Saves an uploaded image.
 * - If BLOB_READ_WRITE_TOKEN is set (Vercel Blob store connected): uploads to Vercel Blob.
 * - Otherwise, on a normal server: writes to the local uploads/products folder.
 */
export async function storeImage(file: Express.Multer.File): Promise<StoredImage> {
  const ext = ALLOWED.get(file.mimetype) ?? '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`products/${filename}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
    });
    return { url: blob.url, filename, size: file.size };
  }

  if (isServerless) {
    throw new AppError(
      500,
      'Image uploads need a Vercel Blob store. In Vercel open Storage → Create → Blob and connect it to this project, then redeploy.',
    );
  }

  const dir = path.join(uploadRoot, 'products');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), file.buffer);
  const base = env.API_PUBLIC_URL.replace(/\/$/, '');
  return { url: `${base}/uploads/products/${filename}`, filename, size: file.size };
}

/** Removes a locally stored image (no-op for Blob URLs). */
export async function removeLocalImage(filename: string) {
  const name = path.basename(filename); // prevent path traversal
  await fs.unlink(path.join(uploadRoot, 'products', name)).catch(() => undefined);
}
