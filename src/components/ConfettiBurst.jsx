import React, { useMemo } from 'react';

const COLORS = ['#E86F3A', '#FBBF24', '#2A8565', '#FB7185', '#38BDF8', '#A78BFA'];

/**
 * Lightweight pure-CSS celebratory confetti burst overlay.
 * Triggered cleanly by bumping `burstId` (> 0).
 */
export default function ConfettiBurst({ burstId }) {
  const pieces = useMemo(() => {
    if (!burstId) return [];
    return Array.from({ length: 30 }, (_, idx) => {
      // Deterministic spread per burstId so React stays pure
      const seed = (burstId * 9301 + idx * 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + idx * 131) % 233280) / 233280;
      const r3 = ((seed * 13 + idx * 59) % 233280) / 233280;
      return {
        id: `${burstId}_${idx}`,
        left: `${6 + r1 * 88}%`,
        color: COLORS[idx % COLORS.length],
        delay: `${(r2 * 0.35).toFixed(2)}s`,
        duration: `${(1.45 + r3 * 0.75).toFixed(2)}s`,
        drift: `${Math.round((r2 - 0.5) * 90)}px`,
        size: `${7 + Math.round(r3 * 5)}px`,
        round: idx % 3 === 0
      };
    });
  }, [burstId]);

  if (!burstId || pieces.length === 0) return null;

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className={`confetti-piece ${p.round ? 'is-round' : ''}`}
          style={{
            left: p.left,
            width: p.size,
            height: p.round ? p.size : `calc(${p.size} * 0.58)`,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            '--drift': p.drift
          }}
        />
      ))}
    </div>
  );
}
