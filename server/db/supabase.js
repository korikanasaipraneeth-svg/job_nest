import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPABASE_STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'resumes';

let supabaseClient = null;

/**
 * Selective Supabase integration:
 * - Managed PostgreSQL is connected via DATABASE_URL + PGSSL=true in postgres.js.
 * - Optional Storage client here for resume PDFs/attachments.
 * - Supabase Auth is intentionally NOT used to avoid a competing auth system.
 */
export function getSupabaseClient() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseClient;
}

export function checkSupabaseHealth() {
  const configured = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
  return {
    configured,
    storageBucket: configured ? SUPABASE_STORAGE_BUCKET : null,
    authDisabledByDesign: true,
  };
}

export async function uploadResumeToSupabaseStorage(fileName, buffer, contentType = 'application/pdf') {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const filePath = `uploads/${Date.now()}-${fileName}`;
    const { data, error } = await client.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, buffer, { contentType, upsert: false });
    if (error) return null;
    return data?.path || filePath;
  } catch {
    return null;
  }
}
