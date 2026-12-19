import { useEffect, useState } from 'react';
import { getCountdownParts } from '../shared/hackathonLogic';

interface CountdownTimerProps {
  targetIso: string;
}

export function CountdownTimer({ targetIso }: CountdownTimerProps) {
  const [parts, setParts] = useState(() => getCountdownParts(targetIso));

  useEffect(() => {
    setParts(getCountdownParts(targetIso));
    const timer = window.setInterval(() => {
      setParts(getCountdownParts(targetIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  const segments = [
    { label: 'Days', value: String(parts.days).padStart(2, '0') },
    { label: 'Hours', value: String(parts.hours).padStart(2, '0') },
    { label: 'Minutes', value: String(parts.minutes).padStart(2, '0') },
    { label: 'Seconds', value: String(parts.seconds).padStart(2, '0') },
  ];

  return (
    <div
      aria-label="Countdown to DRUNIX Hackathon 2026"
      className="grid grid-cols-4 gap-3 sm:gap-4 max-w-md"
    >
      {segments.map((seg) => (
        <div
          key={seg.label}
          className="glass-surface rounded-xl px-3 py-3 text-center sm:px-4 sm:py-3.5"
        >
          <div className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-white tabular-nums">
            {seg.value}
          </div>
          <div className="mt-1 text-xs text-slate-400">{seg.label}</div>
        </div>
      ))}
    </div>
  );
}
