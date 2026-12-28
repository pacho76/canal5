import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export type ImageFolder = 'articles' | 'ads' | 'programs' | 'about';

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function getEnv(name: string): string {
  const fromProcess = typeof process !== 'undefined' ? process.env[name] : undefined;
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name];
  return (fromProcess || fromMeta || '').trim();
}

export function getR2Config() {
  const accountId = getEnv('R2_ACCOUNT_ID');
  const accessKeyId = getEnv('R2_ACCESS_KEY_ID');
  const secretAccessKey = getEnv('R2_SECRET_ACCESS_KEY');
  const bucketName = getEnv('R2_BUCKET_NAME');
  const publicUrl = getEnv('R2_PUBLIC_URL').replace(/\/+$/, '');

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl,
  };
}

export function isR2Configured(): boolean {
  const cfg = getR2Config();
  return Boolean(
    cfg.accountId && cfg.accessKeyId && cfg.secretAccessKey && cfg.bucketName && cfg.publicUrl
  );
}

export function getStorageStatus() {
  const configured = isR2Configured();
  const cfg = getR2Config();
  return {
    provider: configured ? ('cloudflare_r2' as const) : ('local' as const),
    label: configured ? 'Cloudflare R2 · Conectado' : 'Almacenamiento Local (R2 pendiente)',
    bucket: cfg.bucketName || null,
    publicUrl: cfg.publicUrl || null,
  };
}

let cachedClient: S3Client | null = null;
let cachedEndpoint = '';

function getR2Client(): S3Client {
  const { accountId, accessKeyId, secretAccessKey } = getR2Config();
  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  if (!cachedClient || cachedEndpoint !== endpoint) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
    cachedEndpoint = endpoint;
  }
  return cachedClient;
}

async function optimizeImageBuffer(
  input: Buffer,
  mimeType: string,
  folder: ImageFolder
): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  // Keep animated GIFs intact
  if (mimeType === 'image/gif') {
    return { buffer: input, contentType: 'image/gif', ext: '.gif' };
  }

  const maxWidth = folder === 'ads' ? 1400 : 1600;

  try {
    const optimized = await sharp(input)
      .rotate() // Auto-orient phone photos and strip heavy EXIF metadata
      .resize({
        width: maxWidth,
        withoutEnlargement: true,
        fit: 'inside',
      })
      .webp({
        quality: 84,
        effort: 4,
        smartSubsample: true,
      })
      .toBuffer();

    return {
      buffer: optimized,
      contentType: 'image/webp',
      ext: '.webp',
    };
  } catch {
    return {
      buffer: input,
      contentType: mimeType,
      ext: ALLOWED_IMAGE_TYPES[mimeType] || '.jpg',
    };
  }
}

export async function uploadImageAsset(
  file: File,
  folder: ImageFolder = 'articles'
): Promise<string> {
  const fallbackExt = ALLOWED_IMAGE_TYPES[file.type];
  if (!fallbackExt) {
    throw new Error('Formato de imagen no válido. Usa JPG, PNG, WebP o GIF.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('La imagen supera el máximo permitido de 15 MB.');
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const { buffer, contentType, ext } = await optimizeImageBuffer(rawBuffer, file.type, folder);

  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  if (isR2Configured()) {
    const { bucketName, publicUrl } = getR2Config();
    const key = `${folder}/${year}/${month}/${filename}`;
    const client = getR2Client();

    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    return `${publicUrl}/${key}`;
  }

  // Fallback to local disk when R2 credentials are not set yet
  const targetDir = path.join(LOCAL_UPLOADS_DIR, folder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, filename), buffer);
  return `/uploads/${folder}/${filename}`;
}
