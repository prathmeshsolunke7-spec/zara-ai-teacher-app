import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { supabase, ZaraKey } from '@/lib/supabase';

const ADMIN_EMAIL = 'prathmesh@gmail.com';
const ADMIN_PASSWORD = 'zara123';
const ADMIN_KEY_VALUE = 'ZARA-ADMIN-PRATHMESH';

const SESSION_KIND = 'zara_session_kind'; // 'key' | 'admin'
const SESSION_KEY_ID = 'zara_session_key_id';
const SESSION_VAL = 'zara_session_key_value';
const SETTINGS_VOICE = 'zara_voice';

type Voice = 'male' | 'female';

export interface Session {
  kind: 'key' | 'admin';
  key: ZaraKey;
}

interface ZaraContextValue {
  session: Session | null;
  voice: Voice;
  loading: boolean;
  loginWithKey: (keyValue: string) => Promise<{ ok: boolean; error?: string }>;
  loginAsAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  setVoice: (v: Voice) => void;
  refreshKey: () => Promise<void>;
}

const ZaraContext = createContext<ZaraContextValue | null>(null);

export function useZara() {
  const ctx = useContext(ZaraContext);
  if (!ctx) throw new Error('useZara must be used within ZaraProvider');
  return ctx;
}

function loadLocalVoice(): Voice {
  return (localStorage.getItem(SETTINGS_VOICE) as Voice) || 'female';
}

export function ZaraProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [voice, setVoiceState] = useState<Voice>(loadLocalVoice);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.setItem(SETTINGS_VOICE, voice);
  }, [voice]);

  // Restore session on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const kind = localStorage.getItem(SESSION_KIND) as 'key' | 'admin' | null;
      const storedKeyId = localStorage.getItem(SESSION_KEY_ID);
      const storedKeyValue = localStorage.getItem(SESSION_VAL);
      if (kind && storedKeyId && storedKeyValue) {
        const { data } = await supabase
          .from('zara_keys')
          .select('*')
          .eq('id', storedKeyId)
          .eq('key_value', storedKeyValue)
          .maybeSingle();
        if (!cancelled && data) {
          if (!data.is_active) {
            // key disabled -> force logout
            clearSessionStorage();
          } else {
            setSession({ kind, key: data as ZaraKey });
            await touchSession(data.id);
          }
        } else if (!cancelled) {
          clearSessionStorage();
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  function clearSessionStorage() {
    localStorage.removeItem(SESSION_KIND);
    localStorage.removeItem(SESSION_KEY_ID);
    localStorage.removeItem(SESSION_VAL);
  }

  async function touchSession(keyId: string) {
    const { data: existing } = await supabase
      .from('zara_sessions')
      .select('id')
      .eq('key_id', keyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    const now = new Date().toISOString();
    if (existing) {
      await supabase.from('zara_sessions').update({ last_seen_at: now }).eq('id', existing.id);
    } else {
      await supabase.from('zara_sessions').insert({ key_id: keyId, last_seen_at: now, label: 'web' });
    }
  }

  // periodic heartbeat
  useEffect(() => {
    if (!session) return;
    const id = setInterval(() => { touchSession(session.key.id); }, 120000);
    return () => clearInterval(id);
  }, [session]);

  const loginWithKey = useCallback(async (keyValue: string): Promise<{ ok: boolean; error?: string }> => {
    const value = keyValue.trim();
    if (!value) return { ok: false, error: 'Please enter Key' };
    const { data, error } = await supabase
      .from('zara_keys')
      .select('*')
      .eq('key_value', value)
      .maybeSingle();
    if (error) return { ok: false, error: 'Something went wrong. Try again.' };
    if (!data) return { ok: false, error: 'Invalid Key. Please enter a valid Key.' };
    if (!data.is_active) return { ok: false, error: 'Key is OFF, Contact Admin' };
    const k = data as ZaraKey;
    setSession({ kind: 'key', key: k });
    localStorage.setItem(SESSION_KIND, 'key');
    localStorage.setItem(SESSION_KEY_ID, k.id);
    localStorage.setItem(SESSION_VAL, k.key_value);
    await supabase.from('zara_keys').update({ last_used_at: new Date().toISOString() }).eq('id', k.id);
    await touchSession(k.id);
    return { ok: true };
  }, []);

  const loginAsAdmin = useCallback(async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
    const e = email.trim().toLowerCase();
    if (!e || !password) return { ok: false, error: 'Enter email and password' };
    if (e !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return { ok: false, error: 'Wrong admin email or password' };
    }
    // look up the admin key row
    const { data, error } = await supabase
      .from('zara_keys')
      .select('*')
      .eq('key_value', ADMIN_KEY_VALUE)
      .maybeSingle();
    if (error || !data) return { ok: false, error: 'Admin key not configured.' };
    if (!data.is_active) return { ok: false, error: 'Admin access disabled.' };
    const k = data as ZaraKey;
    setSession({ kind: 'admin', key: k });
    localStorage.setItem(SESSION_KIND, 'admin');
    localStorage.setItem(SESSION_KEY_ID, k.id);
    localStorage.setItem(SESSION_VAL, k.key_value);
    await supabase.from('zara_keys').update({ last_used_at: new Date().toISOString() }).eq('id', k.id);
    await touchSession(k.id);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    if (session) {
      supabase
        .from('zara_sessions')
        .update({ last_seen_at: '2000-01-01T00:00:00Z' })
        .eq('key_id', session.key.id)
        .then(() => {});
    }
    setSession(null);
    clearSessionStorage();
  }, [session]);

  const setVoice = useCallback((v: Voice) => { setVoiceState(v); }, []);

  const refreshKey = useCallback(async () => {
    if (!session) return;
    const { data } = await supabase.from('zara_keys').select('*').eq('id', session.key.id).maybeSingle();
    if (data) setSession({ kind: session.kind, key: data as ZaraKey });
  }, [session]);

  return (
    <ZaraContext.Provider value={{ session, voice, loading, loginWithKey, loginAsAdmin, logout, setVoice, refreshKey }}>
      {children}
    </ZaraContext.Provider>
  );
}
