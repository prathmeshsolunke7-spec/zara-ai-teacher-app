import { useState, FormEvent } from 'react';
import {
  KeyRound, ArrowRight, AlertCircle, ShieldCheck, Mail, Lock, Instagram, User, Eye, EyeOff,
} from 'lucide-react';
import { useZara } from '@/context/ZaraContext';
import ArcReactor from '@/components/ArcReactor';

type Mode = 'key' | 'admin';

export default function Login() {
  const { loginWithKey, loginAsAdmin } = useZara();
  const [mode, setMode] = useState<Mode>('key');
  const [keyValue, setKeyValue] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onKeySubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const v = keyValue.trim();
    if (!v) { setError('Please enter Key'); return; }
    setBusy(true);
    const res = await loginWithKey(v);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Invalid Key');
  }

  async function onAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await loginAsAdmin(email, password);
    setBusy(false);
    if (!res.ok) setError(res.error || 'Admin login failed');
  }

  return (
    <div className="min-h-screen bg-app bg-grid bg-radial-glow text-app flex items-center justify-center px-5 safe-top safe-bottom">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex flex-col items-center mb-8 animate-fade-up">
          <ArcReactor size={84} />
          <h1 className="text-4xl font-bold tracking-tight mt-5">
            <span className="zara-text-gradient">ZARA</span>
          </h1>
          <p className="text-muted mt-1.5 text-sm">Personal AI Assistant · v3.0</p>
        </div>

        {/* Mode switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-card border border-app rounded-xl mb-5 animate-fade-up" style={{ animationDelay: '0.05s' }}>
          <button
            onClick={() => { setMode('key'); setError(''); }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              mode === 'key' ? 'zara-gradient text-white' : 'text-muted hover:text-app'
            }`}
          >
            <User className="w-4 h-4" /> User Key
          </button>
          <button
            onClick={() => { setMode('admin'); setError(''); }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all ${
              mode === 'admin' ? 'zara-gradient text-white' : 'text-muted hover:text-app'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> Admin
          </button>
        </div>

        {mode === 'key' ? (
          <form onSubmit={onKeySubmit} className="bg-card border border-app rounded-2xl p-6 shadow-xl animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <label className="block text-sm font-medium text-app mb-2">Access Key</label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
              <input
                type="text"
                value={keyValue}
                onChange={(e) => { setKeyValue(e.target.value); setError(''); }}
                placeholder="e.g. ZARA-100"
                autoFocus
                className="w-full bg-soft border border-app rounded-xl pl-11 pr-4 py-3.5 text-app placeholder:text-dim focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            {error && <ErrorBox text={error} />}

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-5 zara-gradient text-white font-semibold rounded-xl py-3.5 flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {busy ? 'Checking...' : (<>Enter ZARA <ArrowRight className="w-5 h-5" /></>)}
            </button>

            <div className="mt-5 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
              <span>Your Key unlocks ZARA's AI assistant.</span>
            </div>
          </form>
        ) : (
          <form onSubmit={onAdminSubmit} className="bg-card border border-app rounded-2xl p-6 shadow-xl animate-fade-up" style={{ animationDelay: '0.1s' }}>
            <label className="block text-sm font-medium text-app mb-2">Admin Email</label>
            <div className="relative mb-4">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                placeholder="admin@email.com"
                autoFocus
                className="w-full bg-soft border border-app rounded-xl pl-11 pr-4 py-3.5 text-app placeholder:text-dim focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            <label className="block text-sm font-medium text-app mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••"
                className="w-full bg-soft border border-app rounded-xl pl-11 pr-11 py-3.5 text-app placeholder:text-dim focus:outline-none focus:border-accent transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-app"
              >
                {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {error && <ErrorBox text={error} />}

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-5 zara-gradient text-white font-semibold rounded-xl py-3.5 flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {busy ? 'Checking...' : (<>Admin Login <ArrowRight className="w-5 h-5" /></>)}
            </button>

            <p className="text-xs text-dim mt-4 text-center">
              Admin gets dashboard access + free ZARA usage.
            </p>
          </form>
        )}

        {/* Instagram DM button */}
        <a
          href="https://instagram.com/prathmesh_solunke"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 w-full flex items-center justify-center gap-2.5 bg-card border border-app rounded-2xl py-4 font-medium text-app hover:border-[#E1306c]/50 hover:text-[#E1306c] transition-colors animate-fade-up"
          style={{ animationDelay: '0.15s' }}
        >
          <Instagram className="w-5 h-5" />
          Key sathi Insta var DM kara — 49 Rs Only
        </a>

        <p className="text-center text-xs text-dim mt-5">
          Demo keys: <span className="text-muted font-mono">ZARA-100</span> · <span className="text-muted font-mono">ZARA-VIP-200</span>
        </p>
      </div>
    </div>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 mt-3 text-sm text-danger bg-danger/10 border border-danger/30 rounded-lg p-3 animate-fade-up">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{text}</span>
    </div>
  );
}
