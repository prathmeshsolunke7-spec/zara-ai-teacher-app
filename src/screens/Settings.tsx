import { ArrowLeft, Mic, Mic2, LogOut, Trash2, ShieldCheck, User, Volume2, VolumeX } from 'lucide-react';
import { useZara } from '@/context/ZaraContext';
import { supabase } from '@/lib/supabase';

interface Props {
  onBack: () => void;
}

export default function Settings({ onBack }: Props) {
  const { session, voice, setVoice, logout } = useZara();
  const key = session?.key ?? null;
  if (!key) return null;

  async function deleteChat() {
    if (!key) return;
    if (!confirm('Delete all chat history permanently?')) return;
    await supabase.from('zara_messages').delete().eq('key_id', key.id);
    alert('Chat history deleted.');
  }

  return (
    <div className="min-h-screen bg-app bg-grid text-app">
      <header className="sticky top-0 z-20 bg-soft/85 backdrop-blur-xl border-b border-app safe-top">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 rounded-lg hover:bg-accent-soft text-muted hover:text-accent transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-lg">Settings</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* Account */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up">
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">Account</h2>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-soft">
            <div className="w-11 h-11 rounded-xl zara-gradient flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-app truncate">{key.label || 'User'}</p>
              <p className="text-xs text-muted capitalize">
                {session?.kind === 'admin' ? 'Admin access' : key.key_type + ' access'}
              </p>
            </div>
          </div>
        </section>

        {/* Voice */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up" style={{ animationDelay: '0.05s' }}>
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">ZARA Voice</h2>
          <div className="grid grid-cols-2 gap-3">
            <Choice active={voice === 'female'} onClick={() => setVoice('female')} icon={<Mic2 className="w-5 h-5" />} label="Female" />
            <Choice active={voice === 'male'} onClick={() => setVoice('male')} icon={<Mic className="w-5 h-5" />} label="Male" />
          </div>
          <p className="text-xs text-dim mt-3">ZARA speaks in a Marathi-Hindi-English mix using this voice.</p>
        </section>

        {/* Chat */}
        <section className="bg-card border border-app rounded-2xl p-5 animate-fade-up" style={{ animationDelay: '0.1s' }}>
          <h2 className="text-xs font-semibold text-dim uppercase tracking-wider mb-4">Chat</h2>
          <button
            onClick={deleteChat}
            className="w-full flex items-center justify-between p-3.5 rounded-xl bg-soft hover:bg-danger/10 text-app hover:text-danger transition-colors group"
          >
            <span className="flex items-center gap-3 font-medium">
              <Trash2 className="w-5 h-5" /> Delete Chat History
            </span>
            <span className="text-xs text-dim group-hover:text-danger">Permanent</span>
          </button>
        </section>

        {/* Logout */}
        <section className="animate-fade-up" style={{ animationDelay: '0.15s' }}>
          <button
            onClick={() => { logout(); onBack(); }}
            className="w-full flex items-center justify-center gap-2 bg-card border border-app rounded-2xl py-4 font-semibold text-danger hover:bg-danger/10 transition-colors"
          >
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </section>

        <p className="text-center text-xs text-dim flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> ZARA v3.0 · made by Prathmesh
        </p>
      </div>
    </div>
  );
}

function Choice({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
        active ? 'border-accent bg-accent-soft text-accent' : 'border-app bg-soft text-app hover:border-accent/50'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}
