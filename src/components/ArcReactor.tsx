// Animated Blue Arc Reactor — ZARA's visual identity (JARVIS-style).
interface Props {
  size?: number;
  pulse?: boolean;
}

export default function ArcReactor({ size = 120, pulse = true }: Props) {
  return (
    <div
      className={`relative shrink-0 ${pulse ? 'animate-pulse-glow' : ''}`}
      style={{ width: size, height: size }}
    >
      {/* Outer rotating ring with segments */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-arc">
        <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(10,132,255,0.25)" strokeWidth="1" />
        {/* 8 segment arcs */}
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45) * (Math.PI / 180);
          const x1 = 50 + 46 * Math.cos(a);
          const y1 = 50 + 46 * Math.sin(a);
          const x2 = 50 + 46 * Math.cos(a + 0.5);
          const y2 = 50 + 46 * Math.sin(a + 0.5);
          return (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
              stroke="#3da5ff" strokeWidth="3" strokeLinecap="round" opacity={i % 2 === 0 ? 1 : 0.5} />
          );
        })}
      </svg>

      {/* Inner reverse ring */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-arc-rev">
        <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(10,132,255,0.4)" strokeWidth="0.8" strokeDasharray="3 6" />
      </svg>

      {/* Core */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="rounded-full zara-gradient flex items-center justify-center"
          style={{
            width: size * 0.32,
            height: size * 0.32,
            boxShadow: '0 0 24px -2px #0a84ff, inset 0 0 12px rgba(255,255,255,0.3)',
          }}
        >
          <div className="w-1/3 h-1/3 rounded-full bg-white/80 blur-[1px]" />
        </div>
      </div>

      {/* Static outer ring border */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(10,132,255,0.15)" strokeWidth="0.5" />
      </svg>
    </div>
  );
}
