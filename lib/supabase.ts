import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kyzpcxawbnmztichlwrl.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_1dvXRJuFbOiSai6LlFoiqg_6b1UGww6';

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
