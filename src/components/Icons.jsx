// Stroke icons drawn for Citelle. Decorative by default (aria-hidden).
import { useId } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
const I = ({ size = 20, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}><g {...P}>{children}</g></svg>
);

// The Citelle mark: a "C" whose opening holds a page chip, the same chip every answer uses
// to show its page. Gradient ids are unique per instance so several logos can share a page.
export const Logo = ({ size = 32, tile = true }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`t${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#301C2F" /><stop offset="1" stopColor="#040511" /></linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5CAC9" /><stop offset=".45" stopColor="#D26861" /><stop offset="1" stopColor="#6B354C" /></linearGradient>
      </defs>
      {tile && <rect width="64" height="64" rx="15" fill={`url(#t${id})`} stroke="rgba(245,202,201,.18)" />}
      <path d="M44.5 19.5A17 17 0 1 0 44.5 44.5" stroke={`url(#c${id})`} strokeWidth="8" strokeLinecap="round" />
      <rect x="38.5" y="25.5" width="16" height="13" rx="3.5" fill="#D26861" />
      <path d="M42.5 30H50.5M42.5 34H47.5" stroke="#F5CAC9" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};
export const Arrow = (p) => <I {...p}><path d="M4 12h15M13 6l6 6-6 6" /></I>;
export const ArrowUpRight = (p) => <I {...p}><path d="M7 17 17 7M8 7h9v9" /></I>;
export const Play = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l6-3.5z" fill="currentColor" /></I>;
export const Files = (p) => <I {...p}><path d="M6 3h7l4 4v11H6z" /><path d="M13 3v4h4M9 21h10V10" /></I>;
export const Quote = (p) => <I {...p}><path d="M4 6h16M4 11h10M4 16h7" /><circle cx="18" cy="16" r="3" /></I>;
export const Shield = (p) => <I {...p}><path d="M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" /><path d="M9 12l2.2 2.2L15.5 9.8" /></I>;
export const ShieldX = (p) => <I {...p}><path d="M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></I>;
export const Upload = (p) => <I {...p}><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></I>;
export const Scissors = (p) => <I {...p}><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M8 7.5 20 17M8 16.5 20 7" /></I>;
export const Compass = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></I>;
export const Sparkle = (p) => <I {...p}><path d="M12 3c.6 4.3 1.7 5.4 6 6-4.3.6-5.4 1.7-6 6-.6-4.3-1.7-5.4-6-6 4.3-.6 5.4-1.7 6-6z" /><path d="M19 15c.3 1.9.8 2.4 2.5 2.7-1.7.3-2.2.8-2.5 2.6-.3-1.8-.8-2.3-2.5-2.6 1.7-.3 2.2-.8 2.5-2.7z" /></I>;
export const Lock = (p) => <I {...p}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></I>;
export const Layers = (p) => <I {...p}><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></I>;
export const Wave = (p) => <I {...p}><path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0" /></I>;
export const Globe = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.3 3 14.7 0 18M12 3c-3 3.3-3 14.7 0 18" /></I>;
export const Code = (p) => <I {...p}><path d="m9 7-5 5 5 5M15 7l5 5-5 5" /></I>;
export const Book = (p) => <I {...p}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M8 7h7" /></I>;
export const Send = (p) => <I {...p}><path d="M12 19V5M6 11l6-6 6 6" /></I>;
export const Menu = (p) => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>;
export const Close = (p) => <I {...p}><path d="M6 6l12 12M18 6 6 18" /></I>;
export const Trash = (p) => <I {...p}><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" /></I>;
export const Download = (p) => <I {...p}><path d="M12 4v12M7 11l5 5 5-5M5 20h14" /></I>;
export const Chevron = (p) => <I {...p}><path d="m9 6 6 6-6 6" /></I>;
export const ChevronL = (p) => <I {...p}><path d="m15 6-6 6 6 6" /></I>;
export const Check = (p) => <I {...p}><path d="M5 12.5 10 17.5 19 7" /></I>;
export const Mail = (p) => <I {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></I>;
export const Gauge = (p) => <I {...p}><path d="M4 16a8 8 0 1 1 16 0" /><path d="m12 16 4-5" /></I>;
export const Refresh = (p) => <I {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" /></I>;
export const Terminal = (p) => <I {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m7 9 3 3-3 3M13 15h4" /></I>;
export const Plus = (p) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const XMark = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></I>;
export const CheckCircle = (p) => <I {...p}><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16.5 9.5" /></I>;
export const Pause = (p) => <I {...p}><path d="M9 6v12M15 6v12" /></I>;
export const Inbox = (p) => <I {...p}><path d="M4 13h4l1.5 2.5h5L16 13h4" /><path d="M5.5 5h13L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5z" /></I>;
export const Search = (p) => <I {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></I>;

// Clean line icons for the service tiles: one colour, rounded strokes, generous spacing.
const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
export const DocChat = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><g {...L}>
    <path d="M13 3H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" /><path d="M13 3l4 4h-3a1 1 0 0 1-1-1z" /><path d="M8 9h5M8 12.5h3" />
    <path d="M14 13h6a1.5 1.5 0 0 1 1.5 1.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-2.5L15 21.5v-2h-1a1.5 1.5 0 0 1-1.5-1.5v-3.5A1.5 1.5 0 0 1 14 13z" />
  </g></svg>
);
export const Bot = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><g {...L}>
    <path d="M12 3.5V6" /><circle cx="12" cy="3" r=".6" fill="currentColor" />
    <rect x="4.5" y="6" width="15" height="12" rx="4" /><path d="M9.5 11v1.5M14.5 11v1.5" /><path d="M9.5 15.2c1.4.9 3.6.9 5 0" />
    <path d="M2.5 11v3M21.5 11v3" />
  </g></svg>
);
export const ChartUp = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><g {...L}>
    <path d="M4 4v15a1 1 0 0 0 1 1h15" /><path d="M8 16v-3M12 16V9.5M16 16v-5" /><path d="M7.5 9.5 11 6.5l3 2 5-4.5" /><path d="M16.5 4H19v2.5" />
  </g></svg>
);
export const Package = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><g {...L}>
    <path d="M20 8.5v-1a1 1 0 0 0-.55-.9l-7-3.5a1 1 0 0 0-.9 0l-7 3.5a1 1 0 0 0-.55.9v9a1 1 0 0 0 .55.9l7 3.5a1 1 0 0 0 .9 0l1.6-.8" />
    <path d="M4.3 7 12 11l7.7-4M12 11v10M8 5l7.6 4" /><circle cx="18" cy="17" r="3.5" /><path d="m16.6 17 1 1 1.9-2" />
  </g></svg>
);
