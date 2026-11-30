import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import ArcReactor from '@/components/ArcReactor';

interface Props {
  onContinue: () => void;
}

export default function Welcome({ onContinue }: Props) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 700);
    const t2 = setTimeout(() => setPhase(2), 1700);
    const t3 = setTimeout(() => setPhase(3), 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  return (
    <div
      className="min-h-screen bg-app bg-grid bg-radial-glow text-app flex flex-col items-center justify-center px-6 relative overflow-hidden safe-top safe-bottom"
      onClick={() => phase >= 2 && onContinue()}
    >
      <div className="flex flex-col items-center gap-7 z-10">
        {/* Arc Reactor */}
        <div className={`transition-all duration-700 ${phase >= 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}>
          <ArcReactor size={140} />
        </div>

        {/* Name */}
        <h1
          className={`text-5xl sm:text-6xl font-bold tracking-tight transition-all duration-700 ${
            phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <span className="zara-text-gradient">ZARA</span>
        </h1>

        {/* English greeting */}
        <p
          className={`text-base sm:text-lg text-muted transition-all duration-700 ${
            phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          Hello, I am ZARA
        </p>

        {/* Marathi greeting */}
        <p
          className={`text-lg sm:text-xl text-accent font-medium transition-all duration-700 ${
            phase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          नमस्कार, प्रथमेश
        </p>

        {/* Continue */}
        <button
          onClick={(e) => { e.stopPropagation(); onContinue(); }}
          className={`mt-4 inline-flex items-center gap-1.5 text-sm text-dim hover:text-accent transition-all duration-700 ${
            phase >= 3 ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Tap to continue <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom tag */}
      <div className={`absolute bottom-8 left-0 right-0 text-center transition-opacity duration-700 ${phase >= 3 ? 'opacity-100' : 'opacity-0'}`}>
        <p className="text-[11px] text-dim tracking-widest uppercase">Personal AI Assistant · v3.0</p>
      </div>
    </div>
  );
}
