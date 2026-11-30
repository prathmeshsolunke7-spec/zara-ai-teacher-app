import { useEffect, useState, useCallback } from 'react';
import {
  ArrowLeft, Users, Wifi, KeyRound, IndianRupee, Plus, Power, Trash2, ShieldCheck, Copy, Check, X,
} from 'lucide-react';
import { useZara } from '@/context/ZaraContext';
import { supabase, ZaraKey } from '@/lib/supabase';

interface Props {
  onBack: () => void;
}

interface Stats {
  totalUsers: number;
  onlineUsers: number;
  totalKeysSold: number;
  totalEarnings: number;
}

export default function Dashboard({ onBack }: Props) {
  const { session, logout, refreshKey } = useZara();
  const key = session?.key ?? null;
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, onlineUsers: 0, totalKeysSold: 0, totalEarnings: 0 });
  const [userKeys, setUserKeys] = useState<ZaraKey[]>([]);
  const [adminKeys, setAdminKeys] = useState<ZaraKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sellAmount, setSellAmount] = useState('');
  const [sellMsg, setSellMsg] = useState('');

  const isOwner = key?.key_type === 'owner';

  const refresh = useCallback(async () => {
    const { count: userCount } = await supabase.from('zara_keys').select('*', { count: 'exact', head: true }).eq('key_type', 'user');
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: onlineCount } = await supabase.from('zara_sessions').select('*', { count: 'exact', head: true }).gt('last_seen_at', fiveMinAgo);
    const { data: statRows } = await supabase.from('zara_stats').select('amount');
    const earnings = (statRows || []).reduce((s, r) => s + Number(r.amount), 0);

    setStats({
      totalUsers: userCount || 0,
      onlineUsers: onlineCount || 0,
      totalKeysSold: statRows?.length || 0,
      totalEarnings: earnings,
    });

    const { data: uks } = await supabase.from('zara_keys').select('*').eq('key_type', 'user').order('created_at', { ascending: false });
    setUserKeys((uks as ZaraKey[]) || []);
    const { data: aks } = await supabase.from('zara_keys').select('*').in('key_type', ['admin']).order('created_at', { ascending: false });
    setAdminKeys((aks as ZaraKey[]) || []);

    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, [refresh]);

  function genKeyValue(type: 'user' | 'admin'): string {
    const part = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    return type === 'admin' ? `ZARA-ADMIN-${part()}-${part()}` : `ZARA-${part()}-${part()}`;
  }

  async function createKey(type: 'user' | 'admin') {
    if (!key) return;
    if (type === 'admin' && !isOwner) return;
    const kv = genKeyValue(type);
    const { error } = await supabase
      .from('zara_keys')
      .insert({ key_value: kv, key_type: type, label: newLabel.trim() || (type === 'admin' ? 'Admin' : 'User'), created_by: key.id });
    if (!error) {
      setCreatedKey(kv);
      setNewLabel('');
      refresh();
    }
  }

  async function toggleKey(k: ZaraKey) {
    await supabase.from('zara_keys').update({ is_active: !k.is_active }).eq('id', k.id);
    refresh();
  }

  async function deleteKey(k: ZaraKey) {
    if (!confirm(`Delete key "${k.label}"? This permanently removes access.`)) return;
    await supabase.from('zara_keys').delete().eq('id', k.id);
    refresh();
  }

  async function logSale() {
    const amt = Number(sellAmount);
    if (!amt || amt <= 0) { setSellMsg('Enter a valid amount'); return; }
    const { error } = await supabase.from('zara_stats').insert({ amount: amt, key_id: key?.id });
    if (error) { setSellMsg('Failed to log sale'); return; }
    setSellAmount('');
    setSellMsg('Sale logged!');
    setTimeout(() => setSellMsg(''), 2000);
    refresh();
  }

  function copyKey() {
    if (!createdKey) return;
    navigator.clipboard.writeText(createdKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-app bg-grid text-app">
      <header className="sticky top-0 z-20 bg-soft/85 backdrop-blur-xl border-b border-app safe-top">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => { refreshKey(); onBack(); }} className="p-2 rounded-lg hover:bg-accent-soft text-muted hover:text-accent transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-bold text-lg leading-tight">Admin Dashboard</h1>
              <p className="text-xs text-muted leading-tight">{isOwner ? 'Owner access' : 'Admin access'}</p>
            </div>
          </div>
          <button onClick={() => { logout(); onBack(); }} className="text-sm text-danger hover:underline">Logout</button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard icon={<Users className="w-5 h-5" />} label="Total Users" value={stats.totalUsers} />
          <StatCard icon={<Wifi className="w-5 h-5" />} label="Online Now" value={stats.onlineUsers} accent />
          <StatCard icon={<KeyRound className="w-5 h-5" />} label="Keys Sold" value={stats.totalKeysSold} />
          <StatCard icon={<IndianRupee className="w-5 h-5" />} label="Earnings" value={`₹${stats.totalEarnings.toLocaleString('en-IN')}`} />
        </div>

        {/* Log a sale */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up">
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">Log a Key Sale</h2>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="number"
                value={sellAmount}
                onChange={(e) => { setSellAmount(e.target.value); setSellMsg(''); }}
                placeholder="Amount in INR"
                className="w-full bg-soft border border-app rounded-xl pl-9 pr-3 py-2.5 text-app placeholder:text-dim focus:outline-none focus:border-accent"
              />
            </div>
            <button onClick={logSale} className="zara-gradient text-white font-medium rounded-xl px-5 hover:opacity-95 transition-opacity">
              Add
            </button>
          </div>
          {sellMsg && <p className={`text-xs mt-2 ${sellMsg.includes('Failed') || sellMsg.includes('valid') ? 'text-danger' : 'text-success'}`}>{sellMsg}</p>}
        </section>

        {/* Create key */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up">
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">Create New Key</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (e.g. Ravi's key)"
              className="flex-1 bg-soft border border-app rounded-xl px-3 py-2.5 text-app placeholder:text-dim focus:outline-none focus:border-accent"
            />
            <button onClick={() => createKey('user')} className="flex items-center justify-center gap-2 bg-accent-soft text-accent font-medium rounded-xl px-4 py-2.5 hover:bg-accent/20 transition-colors">
              <Plus className="w-4 h-4" /> User Key
            </button>
            {isOwner && (
              <button onClick={() => createKey('admin')} className="flex items-center justify-center gap-2 zara-gradient text-white font-medium rounded-xl px-4 py-2.5 hover:opacity-95 transition-opacity">
                <Plus className="w-4 h-4" /> Admin Key
              </button>
            )}
          </div>
          {!isOwner && (
            <p className="text-xs text-dim mt-3 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Only the Owner can create Admin keys.
            </p>
          )}

          {createdKey && (
            <div className="mt-4 p-4 rounded-xl bg-soft border border-accent/40 animate-fade-up">
              <p className="text-xs text-muted mb-1.5">New key created — share it securely:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm text-accent font-mono break-all">{createdKey}</code>
                <button onClick={copyKey} className="p-2 rounded-lg bg-accent-soft text-accent hover:bg-accent/20 transition-colors shrink-0">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <button onClick={() => setCreatedKey(null)} className="mt-3 text-xs text-muted hover:text-app flex items-center gap-1">
                <X className="w-3.5 h-3.5" /> Dismiss
              </button>
            </div>
          )}
        </section>

        {/* User keys */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up">
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">User Keys</h2>
          {loading ? <p className="text-sm text-muted">Loading...</p> :
            userKeys.length === 0 ? <p className="text-sm text-muted">No user keys yet.</p> :
            <div className="space-y-2">
              {userKeys.map((k) => <KeyRow key={k.id} k={k} onToggle={() => toggleKey(k)} onDelete={() => deleteKey(k)} />)}
            </div>}
        </section>

        {/* Admin keys (owner only) */}
        {isOwner && (
          <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up">
            <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">Admin Keys</h2>
            {adminKeys.length === 0 ? <p className="text-sm text-muted">No admin keys yet.</p> :
              <div className="space-y-2">
                {adminKeys.map((k) => <KeyRow key={k.id} k={k} onToggle={() => toggleKey(k)} onDelete={() => deleteKey(k)} />)}
              </div>}
          </section>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number | string; accent?: boolean }) {
  return (
    <div className={`bg-card border rounded-2xl p-4 ${accent ? 'border-accent/40' : 'border-app'}`}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${accent ? 'bg-accent-soft text-accent' : 'bg-soft text-muted'}`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-app leading-none">{value}</p>
      <p className="text-xs text-muted mt-1.5">{label}</p>
    </div>
  );
}

function KeyRow({ k, onToggle, onDelete }: { k: ZaraKey; onToggle: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-soft">
      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${k.is_active ? 'bg-success' : 'bg-danger'}`} />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-app truncate">{k.label}</p>
        <p className="text-xs text-muted font-mono truncate">{k.key_value}</p>
      </div>
      <button onClick={onToggle} title={k.is_active ? 'Disable' : 'Enable'}
        className={`p-2 rounded-lg transition-colors ${k.is_active ? 'text-muted hover:bg-danger/10 hover:text-danger' : 'text-muted hover:bg-success/10 hover:text-success'}`}>
        <Power className="w-4 h-4" />
      </button>
      <button onClick={onDelete} title="Delete" className="p-2 rounded-lg text-muted hover:bg-danger/10 hover:text-danger transition-colors">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
