import { useEffect, useRef, useState, FormEvent, useCallback } from 'react';
import {
  Send, Volume2, Settings as SettingsIcon, LayoutDashboard, Trash2, Mic, MicOff, X, ImageIcon, Sparkles,
} from 'lucide-react';
import { useZara } from '@/context/ZaraContext';
import { supabase, ZaraMessage } from '@/lib/supabase';
import { zaraRespond, zaraGreeting, ChatTurn } from '@/lib/zaraBrain';
import ArcReactor from '@/components/ArcReactor';

interface Props {
  onOpenSettings: () => void;
  onOpenDashboard: () => void;
}

// ---- Web Speech Recognition types ----
interface SRResult { 0: { transcript: string }; isFinal: boolean; }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult }; }
interface SRLike {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: SREvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onstart: (() => void) | null;
}

type MicState = 'idle' | 'listening' | 'denied' | 'unsupported';

export default function Chat({ onOpenSettings, onOpenDashboard }: Props) {
  const { session, voice } = useZara();
  const key = session?.key ?? null;
  const [messages, setMessages] = useState<ZaraMessage[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [loadingImg, setLoadingImg] = useState<string | null>(null);
  const [micState, setMicState] = useState<MicState>('idle');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SRLike | null>(null);
  const finalTextRef = useRef('');

  // Load voices early
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
  }, []);

  // Detect mic support once
  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    if (!W.SpeechRecognition && !W.webkitSpeechRecognition) setMicState('unsupported');
  }, []);

  // Load history
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('zara_messages')
        .select('*')
        .eq('key_id', key.id)
        .order('created_at', { ascending: true });
      if (cancelled) return;
      if (data && data.length) {
        setMessages(data as ZaraMessage[]);
      } else {
        const greeting: ZaraMessage = {
          id: 'local-greet', key_id: key.id, role: 'assistant',
          content: zaraGreeting(), image_url: null, created_at: new Date().toISOString(),
        };
        setMessages([greeting]);
      }
    })();
    return () => { cancelled = true; };
  }, [key]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, typing]);

  function pickVoice(): SpeechSynthesisVoice | null {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    // Marathi-Hindi-English mix preference
    const marathi = voices.find((v) => /mr-IN|mr_IN|मराठी|marathi/i.test(v.lang + ' ' + v.name));
    const hindi = voices.find((v) => /hi-IN|hi_IN|हिन्दी|hindi/i.test(v.lang + ' ' + v.name));
    const enIn = voices.find((v) => /en-IN|en_IN/i.test(v.lang));
    const enUs = voices.find((v) => /en-US|en_US/i.test(v.lang));
    const pool = [marathi, hindi, enIn, enUs].filter(Boolean) as SpeechSynthesisVoice[];
    const femaleNames = /(female|woman|samantha|zira|veena|kalpana|swara|tara|aditi|google|aria)/i;
    const maleNames = /(male|man|david|ravi|hemanth|hemant|fred|alex|jorge|google)/i;
    const wantFemale = voice === 'female';
    const byGender = pool.find((v) => (wantFemale ? femaleNames : maleNames).test(v.name));
    return byGender || pool[0] || voices[0];
  }

  const speak = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    const clean = text
      .replace(/👇|📸|🔥|✨/g, '')
      .replace(/[*_`#>]/g, '')
      .replace(/[^\u0900-\u097F\u0600-\u06FFa-zA-Z0-9 ,.!?-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.rate = 0.95;
    u.pitch = voice === 'female' ? 1.1 : 0.85;
    const v = pickVoice();
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  }, [voice]);

  const lastSpokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (!autoSpeak) return;
    const last = messages[messages.length - 1];
    if (last && last.role === 'assistant' && last.id !== lastSpokenRef.current) {
      lastSpokenRef.current = last.id;
      speak(last.content);
    }
  }, [messages, autoSpeak, speak]);

  async function persist(role: 'user' | 'assistant', content: string, imageUrl: string | null) {
    if (!key) return null;
    const { data } = await supabase
      .from('zara_messages')
      .insert({ key_id: key.id, role, content, image_url: imageUrl })
      .select('*')
      .maybeSingle();
    return data as ZaraMessage | null;
  }

  function historyForBrain(): ChatTurn[] {
    return messages
      .filter((m) => m.id !== 'local-greet' || messages.length === 1)
      .map((m) => ({ role: m.role, content: m.content }));
  }

  const onSend = useCallback(async (e?: FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || typing || !key) return;
    stopListening();
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';

    const tempUser: ZaraMessage = {
      id: 'temp-' + Date.now(), key_id: key.id, role: 'user',
      content: text, image_url: null, created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, tempUser]);
    setTyping(true);

    const persistedUser = await persist('user', text, null);
    if (persistedUser) setMessages((m) => m.map((msg) => (msg.id === tempUser.id ? persistedUser : msg)));

    const reply = await zaraRespond(historyForBrain(), text);
    await new Promise((r) => setTimeout(r, 300));

    let imageUrl = reply.imageUrl || null;
    if (reply.imageUrl) setLoadingImg(reply.imageUrl);

    const persistedAssistant = await persist('assistant', reply.text, imageUrl);
    setTyping(false);
    if (persistedAssistant) {
      setMessages((m) => [...m, persistedAssistant]);
    } else {
      setMessages((m) => [...m, {
        id: 'temp-a-' + Date.now(), key_id: key.id, role: 'assistant',
        content: reply.text, image_url: imageUrl, created_at: new Date().toISOString(),
      }]);
    }
  }, [input, typing, key, messages]);

  async function clearChat() {
    if (!key) return;
    stopListening();
    if (!confirm('Delete all chat history? This cannot be undone.')) return;
    await supabase.from('zara_messages').delete().eq('key_id', key.id);
    setMessages([{ id: 'local-greet', key_id: key.id, role: 'assistant', content: zaraGreeting(), image_url: null, created_at: new Date().toISOString() }]);
    lastSpokenRef.current = null;
  }

  function autoGrow() {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  // ---- Mic / Speech Recognition ----
  function getRecognition(): SRLike | null {
    if (recognitionRef.current) return recognitionRef.current;
    const W = window as unknown as { SpeechRecognition?: new () => SRLike; webkitSpeechRecognition?: new () => SRLike };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    recognitionRef.current = rec;
    return rec;
  }

  function startListening() {
    const rec = getRecognition();
    if (!rec) { setMicState('unsupported'); return; }
    // stop ZARA talking while user speaks
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    finalTextRef.current = '';
    rec.onstart = () => { setMicState('listening'); };
    rec.onresult = (ev: SREvent) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) finalTextRef.current += r[0].transcript;
        else interim += r[0].transcript;
      }
      setInput((finalTextRef.current + ' ' + interim).trim());
      autoGrow();
    };
    rec.onerror = (e: { error: string }) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setMicState('denied');
      } else {
        setMicState('idle');
      }
    };
    rec.onend = () => {
      setMicState((s) => (s === 'listening' ? 'idle' : s));
      // auto-send if we captured something
      const finalInput = (finalTextRef.current || '').trim();
      if (finalInput) {
        setInput(finalInput);
        setTimeout(() => {
          if (inputRef.current) inputRef.current.value = finalInput;
          onSend();
        }, 80);
      }
    };
    try {
      rec.start();
    } catch {
      // already started; restart
      try { rec.abort(); rec.start(); } catch { setMicState('idle'); }
    }
  }

  function stopListening() {
    const rec = recognitionRef.current;
    if (rec) { try { rec.stop(); } catch { /* ignore */ } }
    setMicState((s) => (s === 'listening' ? 'idle' : s));
  }

  function toggleMic() {
    if (micState === 'listening') stopListening();
    else if (micState === 'denied') {
      // guide user to re-enable via settings link
      window.open('https://support.google.com/chrome/answer/2693767', '_blank', 'noopener');
    }
    else if (micState === 'unsupported') {
      alert('Voice input needs Chrome on Android or desktop. Your browser does not support it.');
    }
    else startListening();
  }

  const isAdmin = key && (key.key_type === 'admin' || key.key_type === 'owner');
  const listening = micState === 'listening';

  return (
    <div className="min-h-screen bg-app bg-grid text-app flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-soft/85 backdrop-blur-xl border-b border-app safe-top">
        <div className="max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ArcReactor size={36} pulse={false} />
            <div>
              <h1 className="font-bold text-app leading-tight">ZARA</h1>
              <p className="text-[11px] text-muted leading-tight">
                {typing ? 'thinking...' : 'Personal AI · v3.0'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setAutoSpeak((v) => !v)}
              title={autoSpeak ? 'Auto-voice ON' : 'Auto-voice OFF'}
              className={`p-2 rounded-lg transition-colors ${autoSpeak ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft hover:text-accent'}`}
            >
              <Volume2 className="w-[18px] h-[18px]" />
            </button>
            {isAdmin && (
              <button onClick={onOpenDashboard} title="Dashboard" className="p-2 rounded-lg text-muted hover:bg-accent-soft hover:text-accent transition-colors">
                <LayoutDashboard className="w-[18px] h-[18px]" />
              </button>
            )}
            <button onClick={clearChat} title="Delete chat" className="p-2 rounded-lg text-muted hover:bg-danger/10 hover:text-danger transition-colors">
              <Trash2 className="w-[18px] h-[18px]" />
            </button>
            <button onClick={onOpenSettings} title="Settings" className="p-2 rounded-lg text-muted hover:bg-accent-soft hover:text-accent transition-colors">
              <SettingsIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 py-5 space-y-4">
          {messages.map((m) => (
            <Bubble key={m.id} msg={m} onSpeak={speak} loadingImg={loadingImg} setLoadingImg={setLoadingImg} />
          ))}
          {typing && (
            <div className="flex gap-3 animate-fade-up">
              <div className="w-8 h-8 rounded-xl zara-gradient flex items-center justify-center shrink-0 glow-sm">
                <Sparkles className="w-4 h-4 text-white" strokeWidth={2.4} />
              </div>
              <div className="bg-card border border-app rounded-2xl rounded-tl-sm px-4 py-3.5 dot-typing flex gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mic denied banner */}
      {micState === 'denied' && (
        <div className="max-w-3xl mx-auto w-full px-4">
          <div className="flex items-center justify-between gap-3 bg-danger/10 border border-danger/40 rounded-xl px-4 py-2.5 mb-2 animate-fade-up">
            <span className="text-sm text-danger flex items-center gap-2">
              <MicOff className="w-4 h-4" /> Mic blocked. Allow microphone to talk to ZARA.
            </span>
            <button onClick={() => window.open('https://support.google.com/chrome/answer/2693767', '_blank', 'noopener')} className="text-xs font-semibold text-danger underline shrink-0">
              Allow Mic
            </button>
          </div>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={onSend} className="sticky bottom-0 bg-soft/85 backdrop-blur-xl border-t border-app safe-bottom">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex items-end gap-2 bg-card border border-app rounded-2xl p-1.5 focus-within:border-accent transition-colors">
            {/* Mic button */}
            <button
              type="button"
              onClick={toggleMic}
              title={listening ? 'Stop listening' : micState === 'denied' ? 'Mic blocked — tap to allow' : 'Speak to ZARA'}
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all relative ${
                listening
                  ? 'bg-danger text-white animate-mic-pulse'
                  : micState === 'denied'
                    ? 'bg-danger/15 text-danger'
                    : 'bg-soft text-muted hover:text-accent hover:bg-accent-soft'
              }`}
            >
              {listening ? <X className="w-5 h-5" /> : micState === 'denied' ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => { setInput(e.target.value); autoGrow(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
              rows={1}
              placeholder={listening ? 'Listening... speak now' : 'Ask ZARA — "How is chocolate made?" or "Make a photo of Bike"'}
              className="flex-1 bg-transparent resize-none outline-none text-app placeholder:text-dim py-2.5 max-h-[120px] leading-relaxed text-[15px]"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="w-10 h-10 rounded-xl zara-gradient text-white flex items-center justify-center shrink-0 disabled:opacity-40 hover:opacity-95 active:scale-95 transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[11px] text-dim text-center mt-2">
            {listening
              ? 'Listening... tap the red mic to stop.'
              : micState === 'unsupported'
                ? 'Voice input needs Chrome. You can still type.'
                : 'ZARA speaks Marathi · Hindi · English. Tap the mic to talk.'}
          </p>
        </div>
      </form>
    </div>
  );
}

function Bubble({ msg, onSpeak, loadingImg, setLoadingImg }: {
  msg: ZaraMessage;
  onSpeak: (t: string) => void;
  loadingImg: string | null;
  setLoadingImg: (v: string | null) => void;
}) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex gap-3 animate-fade-up ${isUser ? 'flex-row-reverse' : ''}`}>
      {isUser ? (
        <div className="w-8 h-8 rounded-xl bg-accent-soft flex items-center justify-center shrink-0 text-accent font-semibold text-xs">
          You
        </div>
      ) : (
        <div className="w-8 h-8 rounded-xl zara-gradient flex items-center justify-center shrink-0 glow-sm">
          <Sparkles className="w-4 h-4 text-white" strokeWidth={2.4} />
        </div>
      )}
      <div className={`max-w-[85%] ${isUser ? 'items-end' : ''}`}>
        <div className={`rounded-2xl px-4 py-3 ${isUser ? 'bg-accent text-white rounded-tr-sm' : 'bg-card border border-app text-app rounded-tl-sm'}`}>
          <p className="whitespace-pre-wrap leading-relaxed text-[15px]">{msg.content}</p>
          {msg.image_url && (
            <div className="mt-3">
              {loadingImg === msg.image_url ? (
                <div className="w-full aspect-square rounded-xl bg-soft flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2 text-muted">
                    <div className="w-9 h-9 border-2 border-accent border-t-transparent rounded-full animate-spin-slow" />
                    <span className="text-xs flex items-center gap-1.5"><ImageIcon className="w-3.5 h-3.5" /> Generating photo...</span>
                  </div>
                </div>
              ) : null}
              <img
                src={msg.image_url}
                alt="ZARA generated"
                onLoad={() => { if (loadingImg === msg.image_url) setLoadingImg(null); }}
                onError={() => { if (loadingImg === msg.image_url) setLoadingImg(null); }}
                className="w-full rounded-xl mt-1 transition-opacity duration-500"
                style={{ display: loadingImg === msg.image_url ? 'none' : 'block', opacity: loadingImg === msg.image_url ? 0 : 1 }}
              />
            </div>
          )}
        </div>
        {!isUser && (
          <button onClick={() => onSpeak(msg.content)} className="mt-1.5 ml-1 inline-flex items-center gap-1 text-xs text-dim hover:text-accent transition-colors">
            <Volume2 className="w-3.5 h-3.5" /> Listen
          </button>
        )}
      </div>
    </div>
  );
}
