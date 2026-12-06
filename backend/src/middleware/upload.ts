import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import multer from 'multer';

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

let supabaseClient: SupabaseClient | null = null;
let bucketReadyPromise: Promise<void> | null = null;

export function getStorageBucketName(): string {
  return (process.env.SUPABASE_STORAGE_BUCKET || 'agricom-uploads').trim() || 'agricom-uploads';
}

function getSupabaseAdmin(): SupabaseClient {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente para enviar ou remover imagens.'
    );
  }

  supabaseClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return supabaseClient;
}

async function ensureBucketExists(): Promise<void> {
  if (!bucketReadyPromise) {
    bucketReadyPromise = (async () => {
      const client = getSupabaseAdmin();
      const bucket = getStorageBucketName();
      const { data, error } = await client.storage.getBucket(bucket);

      if (data) {
        return;
      }

      if (error && !String(error.message || '').toLowerCase().includes('not found')) {
        // Ainda tenta criar caso o erro seja genérico de ausência, mas propaga erros de permissão reais
        const { error: createErr } = await client.storage.createBucket(bucket, {
          public: true,
          fileSizeLimit: 3 * 1024 * 1024,
        });
        if (createErr && !String(createErr.message || '').toLowerCase().includes('already exists')) {
          throw new Error(`Falha ao preparar bucket "${bucket}" no Supabase Storage: ${createErr.message}`);
        }
        return;
      }

      const { error: createErr } = await client.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: 3 * 1024 * 1024,
      });
      if (createErr && !String(createErr.message || '').toLowerCase().includes('already exists')) {
        throw new Error(`Falha ao criar bucket "${bucket}" no Supabase Storage: ${createErr.message}`);
      }
    })().catch((err) => {
      bucketReadyPromise = null;
      throw err;
    });
  }

  return bucketReadyPromise;
}

function makeUploadMiddleware(allowedMimes: Record<string, string>) {
  return multer({
    storage: multer.memoryStorage(),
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

export const uploadSupplierLogo = makeUploadMiddleware(SUPPLIER_MIME_EXT);
export const uploadPopupImage = makeUploadMiddleware(POPUP_MIME_EXT);
export const uploadStoreImage = makeUploadMiddleware(POPUP_MIME_EXT);

export async function uploadFileToStorage(
  file: Express.Multer.File,
  folder: 'suppliers' | 'popups' | 'stores'
): Promise<string> {
  await ensureBucketExists();
  const client = getSupabaseAdmin();
  const bucket = getStorageBucketName();

  const extMap = folder === 'suppliers' ? SUPPLIER_MIME_EXT : POPUP_MIME_EXT;
  const ext = extMap[file.mimetype] || '.bin';
  const fileName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const storagePath = `${folder}/${fileName}`;

  const { error } = await client.storage.from(bucket).upload(storagePath, file.buffer, {
    contentType: file.mimetype,
    cacheControl: '604800',
    upsert: false,
  });

  if (error) {
    throw new Error(`Erro ao enviar imagem para o Supabase Storage: ${error.message}`);
  }

  const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function removeUploadedFile(publicUrl: string | null | undefined): Promise<void> {
  if (!publicUrl || typeof publicUrl !== 'string') return;
  const bucket = getStorageBucketName();
  const marker = `/storage/v1/object/public/${bucket}/`;

  let objectPath = '';
  try {
    const parsed = new URL(publicUrl);
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return;
    objectPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length));
  } catch {
    return;
  }

  if (!objectPath) return;

  try {
    const client = getSupabaseAdmin();
    await client.storage.from(bucket).remove([objectPath]);
  } catch (err) {
    console.warn('[Supabase Storage] Não foi possível remover arquivo antigo:', err);
  }
}
