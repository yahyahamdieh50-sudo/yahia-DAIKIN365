import { createClient } from '@supabase/supabase-js';

// Replace these with your Supabase Project URL and Anon/Publishable Key
export const SUPABASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  'https://avecypuftbyphnvydgxf.supabase.co';

export const SUPABASE_ANON_KEY =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  'SUPABASE_PUsb_publishable_HEDfkIbdid1WOpBeN-X-Bg_FSMISx_-';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export default supabase;
