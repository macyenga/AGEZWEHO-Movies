import { createClient } from '@supabase/supabase-js';
import { createMockSupabaseClient } from '../memory-store';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client;
let isReal = false;
const isValidHttpUrl = (str) => {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

if (supabaseUrl && supabaseServiceKey && isValidHttpUrl(supabaseUrl)) {
  try {
    client = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    isReal = true;
  } catch (err) {
    console.warn('[AI Studio] Supabase admin client init failed, falling back to mock:', err?.message);
    client = createMockSupabaseClient();
    isReal = false;
  }
} else {
  client = createMockSupabaseClient();
}

export const supabaseAdmin = client;
export const isRealSupabaseActive = isReal;
