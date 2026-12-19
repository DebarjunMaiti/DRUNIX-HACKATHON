import type { HackathonTheme } from '../shared/types';

export function ThemeArtwork({ variant }: { variant: NonNullable<HackathonTheme['svgVariant']> }) {
  switch (variant) {
    case 'web':
      return (
        <svg viewBox="0 0 280 120" className="w-full h-24 opacity-80" fill="none" aria-hidden="true">
          <rect x="18" y="18" width="244" height="84" rx="8" stroke="rgba(96,165,250,0.35)" strokeWidth="1" />
          <line x1="18" y1="38" x2="262" y2="38" stroke="rgba(148,163,184,0.2)" />
          <rect x="34" y="52" width="88" height="34" rx="4" fill="rgba(59,130,246,0.14)" stroke="rgba(59,130,246,0.35)" />
          <rect x="136" y="52" width="110" height="12" rx="3" fill="rgba(139,92,246,0.22)" />
          <rect x="136" y="72" width="76" height="12" rx="3" fill="rgba(148,163,184,0.16)" />
        </svg>
      );
    case 'fintech':
      return (
        <svg viewBox="0 0 280 120" className="w-full h-24 opacity-80" fill="none" aria-hidden="true">
          <path d="M24 92L76 68L124 76L176 38L252 24" stroke="#60A5FA" strokeWidth="2" />
          <path d="M24 92L76 68L124 76L176 38L252 24V104H24V92Z" fill="url(#fin_grad)" />
          <circle cx="176" cy="38" r="4" fill="#A78BFA" />
          <defs>
            <linearGradient id="fin_grad" x1="138" y1="24" x2="138" y2="104" gradientUnits="userSpaceOnUse">
              <stop stopColor="rgba(59,130,246,0.26)" />
              <stop offset="1" stopColor="rgba(59,130,246,0)" />
            </linearGradient>
          </defs>
        </svg>
      );
    case 'health':
      return (
        <svg viewBox="0 0 280 120" className="w-full h-24 opacity-80" fill="none" aria-hidden="true">
          <path
            d="M16 62H78L94 34L114 90L134 22L152 78L166 62H264"
            stroke="#8B5CF6"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="16" y1="62" x2="264" y2="62" stroke="rgba(148,163,184,0.12)" strokeDasharray="4 6" />
        </svg>
      );
    case 'iot':
      return (
        <svg viewBox="0 0 280 120" className="w-full h-24 opacity-80" fill="none" aria-hidden="true">
          <circle cx="140" cy="60" r="14" stroke="#60A5FA" strokeWidth="1.5" fill="rgba(59,130,246,0.16)" />
          <circle cx="140" cy="60" r="34" stroke="rgba(96,165,250,0.3)" strokeDasharray="5 5" />
          <circle cx="140" cy="60" r="52" stroke="rgba(139,92,246,0.22)" />
          <circle cx="62" cy="40" r="5" fill="#60A5FA" />
          <circle cx="218" cy="44" r="5" fill="#A78BFA" />
          <circle cx="206" cy="92" r="4" fill="#60A5FA" />
          <line x1="67" y1="42" x2="127" y2="56" stroke="rgba(96,165,250,0.35)" />
          <line x1="213" y1="46" x2="153" y2="58" stroke="rgba(139,92,246,0.35)" />
        </svg>
      );
    case 'open':
      return (
        <svg viewBox="0 0 280 120" className="w-full h-24 opacity-80" fill="none" aria-hidden="true">
          <polygon points="140,16 184,42 184,88 140,108 96,88 96,42" stroke="rgba(139,92,246,0.45)" strokeWidth="1.5" fill="rgba(124,58,237,0.1)" />
          <polygon points="140,34 168,50 168,78 140,92 112,78 112,50" stroke="rgba(96,165,250,0.5)" strokeWidth="1.2" />
        </svg>
      );
  }
}
