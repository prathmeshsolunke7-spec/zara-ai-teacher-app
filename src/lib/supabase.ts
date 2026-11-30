import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

export type KeyType = 'user' | 'admin' | 'owner';

export interface ZaraKey {
  id: string;
  key_value: string;
  key_type: KeyType;
  label: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  last_used_at: string | null;
}

export interface ZaraMessage {
  id: string;
  key_id: string;
  role: 'user' | 'assistant';
  content: string;
  image_url: string | null;
  created_at: string;
}

export interface ZaraSettings {
  id: string;
  key_id: string;
  theme: 'dark' | 'light';
  voice: 'male' | 'female';
}

export interface ZaraSession {
  id: string;
  key_id: string;
  label: string;
  last_seen_at: string;
  created_at: string;
}

export interface ZaraStat {
  id: string;
  amount: number;
  key_id: string | null;
  created_at: string;
}
