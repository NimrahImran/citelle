import { useCallback, useEffect, useRef, useState } from 'react';
import { Logo, Play, Pause, Refresh, ShieldX, Files, Search } from './Icons.jsx';

// A short film on the glass slab lying on a café table, like a tablet built into the glass.
// The top of the glass is the screen, the bottom is a glass keyboard under the hands. The same
// question goes to web search and to Citelle. The hands are a cut-out layer above the keyboard, so
// the keys sit under the fingers, and each key lights up as its letter is typed.
// Every frame is computed from the time t (seconds), so it plays the same in the browser and when
// exported frame by frame to MP4 (window.__film.seek in export mode).

export const FILM_LENGTH = 30;
const Q1 = "What is our company's leave policy?";
const Q2 = 'How many moons does Jupiter have?';
const FILE = 'HR_Policy_2026.pdf';

export const CHAPTERS = [
  { id: 'web', label: 'Web search', start: 0, end: 8.6, text: <><b>Web search</b> reads millions of public pages, so it answers with what most companies do, not what yours does.</> },
  { id: 'ours', label: 'Citelle', start: 8.6, end: 17, text: <><b>Citelle</b> reads only your file. The answer arrives with a page chip that points to its proof.</> },
  { id: 'page', label: 'The page', start: 17, end: 21.6, text: <><b>Tap the chip</b> and the real page opens, with the exact line highlighted.</> },
  { id: 'refuse', label: 'Honest refusal', start: 21.6, end: FILM_LENGTH, text: <><b>Not in your file?</b> Citelle says so plainly instead of guessing.</> },
];

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { const v = clamp(x); return 1 - Math.pow(1 - v, 3); };
const prog = (t, s, d) => ease((t - s) / d);
const typedCount = (text, t, s, e) => Math.round(text.length * clamp((t - s) / (e - s)));
const rise = (p, dy = 18) => ({ opacity: p, transform: `translateY(${(1 - p) * dy}px)` });

// ---------------------------------------------------------------- geometry (image pixels, 1536 x 1024)
// Corners of the glass slab in the photo: top-left, top-right, bottom-right, bottom-left.
const SLAB = [394.7, 262.1, 1178.2, 262.1, 1222.6, 703.5, 350.2, 703.5];
const GW = 1000; // the glass is laid out as a 1000 x 500 surface, then mapped onto the slab
const GH = 500;

// CSS matrix3d that maps the GW x GH surface onto the four corners (a projective transform).
function quadMatrix(w, h, [x0, y0, x1, y1, x2, y2, x3, y3]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const k = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, f = y0;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
}
const GLASS_MATRIX = quadMatrix(GW, GH, SLAB);

// The glass keyboard, in glass units. The Enter key sits under the right hand's ring and little fingers.
const KW = 58, KG = 8, P = KW + KG;
const ROWS = [
  { y: 286, x: 110, keys: 'QWERTYUIOP' },
  { y: 338, x: 143, keys: 'ASDFGHJKL' },
  { y: 390, x: 209, keys: 'ZXCVBNM' },
];
const KEYS = [];
ROWS.forEach((r) => [...r.keys].forEach((ch, i) => KEYS.push({ id: ch, label: ch, x: r.x + i * P, y: r.y, w: KW })));
KEYS.push({ id: 'ENTER', label: 'enter', x: 737, y: 338, w: 93, wide: true });
KEYS.push({ id: 'BACK', label: '⌫', x: 671, y: 390, w: 91, wide: true });
KEYS.push({ id: '123', label: '123', x: 110, y: 442, w: 90, wide: true });
KEYS.push({ id: ' ', label: 'space', x: 209, y: 442, w: 421, wide: true });
KEYS.push({ id: '.', label: '.', x: 638, y: 442, w: 58 });
KEYS.push({ id: 'ENTER2', label: '', x: 704, y: 442, w: 58, hidden: true });

// Typing sessions: [text, start, end]. Each letter lights its key for a moment.
const SESSIONS = [[Q1, 0.8, 3.3], [Q1, 9.2, 11.5], [Q2, 21.8, 23.7]];
const ENTER_AT = [3.45, 11.65, 23.85];

function litKeys(t) {
  const lit = new Map();
  for (const [text, s, e] of SESSIONS) {
    if (t < s || t > e + 0.2) continue;
    const per = (e - s) / text.length;
    const i = Math.floor((t - s) / per);
    for (let j = Math.max(0, i - 1); j <= Math.min(text.length - 1, i); j++) {
      const age = t - (s + j * per);
      if (age < 0 || age > 0.22) continue;
      const ch = text[j].toUpperCase();
      const id = ch === ' ' ? ' ' : /[A-Z.]/.test(ch) ? ch : null;
      if (id) lit.set(id, Math.max(lit.get(id) || 0, 1 - age / 0.22));
    }
  }
  for (const at of ENTER_AT) {
    const age = t - at;
    if (age >= 0 && age < 0.5) lit.set('ENTER', 1 - age / 0.5);
  }
  return lit;
}

function Keyboard({ t, mode }) {
  const lit = litKeys(t);
  return (
    <div className="kb">
      {KEYS.filter((k) => !k.hidden).map((k) => {
        const on = lit.get(k.id) || 0;
        const enter = k.id === 'ENTER';
        return (
          <span
            key={k.id}
            className={`key${k.wide ? ' wide' : ''}${enter ? ` enter ${mode}` : ''}`}
            style={{ left: k.x, top: k.y, width: k.w, '--on': on.toFixed(3) }}
          >
            {enter ? (mode === 'web' ? 'search' : 'ask') : k.label}
          </span>
        );
      })}
    </div>
  );
}

function SearchBar({ t, web }) {
  let text = '';
  let typing = false;
  if (t >= 0.8 && t < 8.6) { text = Q1.slice(0, typedCount(Q1, t, 0.8, 3.3)); typing = t < 3.45; }
  else if (t >= 9.2 && t < 12) { text = Q1.slice(0, typedCount(Q1, t, 9.2, 11.5)); typing = t < 11.65; }
  else if (t >= 21.8 && t < 24.2) { text = Q2.slice(0, typedCount(Q2, t, 21.8, 23.7)); typing = t < 23.85; }
  const ph = web ? 'Search the web' : `Ask ${FILE}`;
  const blink = Math.floor(t * 2.2) % 2 === 0;
  return (
    <div className={`gs-bar${web ? '' : ' ours'}`}>
      <Search size={22} />
      <span className={text ? 'q' : 'ph'}>{text || ph}{typing && blink && <i className="caret" />}</span>
    </div>
  );
}

function Screen({ t, compact }) {
  const web = t < 8.85;
  const swap = prog(t, 8.6, 0.5);
  const pageOpen = t >= 17 && t < 21.4 ? prog(t, 17.05, 0.7) * (1 - prog(t, 20.9, 0.45)) : 0;
  const reading = (s, e) => t >= s && t < e;
  const dots = [0, 1, 2].map((k) => 0.35 + 0.65 * Math.abs(Math.sin(t * 6 + k)));

  return (
    <div className="screen" style={{ opacity: prog(t, 0, 0.7) }}>
      <div className="screen-top" style={{ opacity: web ? 1 - swap * 2 : clamp(swap * 2 - 1) }}>
        {web
          ? <span className="brand-web">Search</span>
          : <span className="brand-ours"><Logo size={26} tile={false} />Citelle</span>}
        <span className="file">{web ? 'Public web' : <><Files size={18} />{FILE}</>}</span>
      </div>
      <SearchBar t={t} web={web} />

      <div className="screen-body" style={{ opacity: 1 - pageOpen * 0.85, filter: pageOpen ? `blur(${pageOpen * 3}px)` : undefined }}>
        {/* web: suggestions while typing, then the results */}
        {web && t >= 1.6 && t < 3.6 && (
          <div className="suggest-list" style={rise(prog(t, 1.6, 0.3), 8)}>
            {['leave policy template', 'how many leave days is normal', 'annual leave by country'].slice(0, 2).map((s) => (
              <span key={s}><Search size={16} />{s}</span>
            ))}
          </div>
        )}
        {web && t >= 3.9 && (
          <>
            <div className="ai-card" style={rise(prog(t, 3.9, 0.6))}>
              {!compact && <small>AI overview · from the web</small>}
              {compact ? 'Most companies give 20 to 30 days of leave.' : 'Most companies offer 20 to 30 days of paid annual leave.'}
              {t >= 6.3 && (
                <span className="stamp" style={{ opacity: prog(t, 6.3, 0.25), transform: `rotate(-4deg) scale(${1.6 - 0.6 * prog(t, 6.3, 0.35)})` }}>
                  Not your company's policy
                </span>
              )}
            </div>
          </>
        )}

        {/* Citelle: the question, reading the file, then the cited answer */}
        {!web && t < (compact ? 13.2 : 21.6) && t >= 11.9 && <div className="bubble" style={rise(prog(t, 11.9, 0.35), 10)}>{Q1}</div>}
        {!web && reading(12.2, 13.2) && <span className="reading"><i style={{ opacity: dots[0] }} /><i style={{ opacity: dots[1] }} /><i style={{ opacity: dots[2] }} />Reading {FILE}</span>}
        {!web && t >= 13.2 && t < 21.6 && (
          <div className="answer" style={{ opacity: prog(t, 13.2, 0.6), transform: `translateY(${(1 - prog(t, 13.2, 0.8)) * 26}px) scale(${0.94 + 0.06 * prog(t, 13.2, 0.8)})` }}>
            {compact ? 'Staff get 18 days of paid leave a year.' : 'Full-time staff get 18 days of paid annual leave a year.'}
            <span className={`chip${t > 16.6 && t < 17.3 ? ' tap' : ''}`} style={t > 14.6 && t < 16.6 ? { boxShadow: `0 0 0 ${7 * Math.max(0, Math.sin(t * 5))}px rgba(210,104,97,0.32)` } : undefined}>p. 12</span>
          </div>
        )}

        {t >= 24.2 && t < (compact ? 25 : 27.2) && <div className="bubble" style={rise(prog(t, 24.2, 0.35), 10)}>{Q2}</div>}
        {reading(24.45, 25) && <span className="reading"><i style={{ opacity: dots[0] }} /><i style={{ opacity: dots[1] }} /><i style={{ opacity: dots[2] }} />Reading {FILE}</span>}
        {t >= 25 && (
          <div className="answer refuse" style={rise(prog(t, 25, 0.6), 20)}>
            <span className="refuse-head"><ShieldX size={24} />{compact ? 'Not in your documents.' : "I couldn't find this in your documents."}</span>
            {!compact && <small>Citelle answers only from {FILE}, so it won't guess.</small>}
          </div>
        )}
      </div>

      {pageOpen > 0 && (
        <div className="gpage" style={{ opacity: clamp(pageOpen * 1.6), transform: `translate(-50%, 0) scale(${0.35 + 0.65 * pageOpen})` }}>
          <div className="gpage-head"><b>4. Leave</b><span>{FILE} · page 12</span></div>
          <p className="hl" style={{ backgroundSize: `${prog(t, 18.1, 0.9) * 100}% 100%` }}>4.1 Full-time employees receive 18 days of paid annual leave each calendar year.</p>
          {!compact && <p>4.2 Leave requests go to your manager at least two weeks ahead.</p>}
          {!compact && <p>4.3 Up to five unused days can be carried into the next year.</p>}
        </div>
      )}
    </div>
  );
}

function Frame({ t, compact = false }) {
  const web = t < 8.85;
  // A slow drift, and a gentle move in while the page is open. Small screens stay close to the glass.
  const drift = 1 + 0.012 * Math.sin((t / FILM_LENGTH) * Math.PI * 2);
  const zoom = prog(t, 17, 0.8) - prog(t, 20.9, 0.7);
  const scale = drift * (compact ? 1.68 : 1.02 + 0.13 * zoom);
  const oy = compact ? 46.5 : 47.2 - 9 * zoom;
  return (
    <div className="film-cam" style={{ transform: `translateX(-50%) scale(${scale})`, transformOrigin: `51.2% ${oy}%` }}>
      <img src="/media/table-typing.webp" alt="" draggable="false" />
      <div className="film-space">
        <div className={`glass${compact ? ' compact' : ''}`} style={{ transform: GLASS_MATRIX }}>
          <div className="glass-sheen" style={{ opacity: 0.35 + 0.25 * Math.sin(t * 0.6) }} />
          <Screen t={t} compact={compact} />
          <Keyboard t={t} mode={web ? 'web' : 'ours'} />
        </div>
        <img className="hands" src="/media/table-hands.webp" alt="" draggable="false" />
      </div>
    </div>
  );
}

function EndCard({ t }) {
  const endIn = prog(t, 27, 0.9);
  if (endIn <= 0) return null;
  return (
    <div className="film-end" style={{ opacity: endIn }}>
      <span className="brand" style={{ transform: `translateY(${(1 - endIn) * 14}px)` }}><Logo size={64} /><span className="brand-name">Citelle</span></span>
      <p style={{ opacity: prog(t, 27.6, 0.8) }}>Answers only from your files. Every claim shows its page.</p>
    </div>
  );
}

// The film is laid out in the photo's own pixels (1536 x 1024) and scaled to the stage width.
function useStageSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function Stage({ t, stageRef, compact, children }) {
  const { w, h } = useStageSize(stageRef);
  const camW = Math.max(w, h * 1.5);
  return (
    <div className={`film-stage${compact ? ' compact' : ''}`} ref={stageRef} style={{ '--k': camW ? camW / 1536 : 0 }}>
      {camW > 0 && <Frame t={t} compact={compact} />}
      <div className="film-vignette" />
      <EndCard t={t} />
      {children}
    </div>
  );
}

export default function TableFilm({ exportMode = false }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(!exportMode);
  const [inView, setInView] = useState(false);
  const [compact, setCompact] = useState(false);
  const stage = useRef(null);
  const clock = useRef({ startAt: 0 });

  useEffect(() => {
    if (exportMode) {
      window.__film = { seek: (s) => setT(Math.min(FILM_LENGTH - 0.001, s)), length: FILM_LENGTH };
      return () => { delete window.__film; };
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPlaying(false); setT(15.5); }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    const ro = new ResizeObserver(([e]) => setCompact(e.contentRect.width < 640));
    if (stage.current) { io.observe(stage.current); ro.observe(stage.current); }
    return () => { io.disconnect(); ro.disconnect(); };
  }, [exportMode]);

  useEffect(() => {
    if (exportMode || !playing || !inView) return undefined;
    let raf;
    let last = 0;
    clock.current.startAt = performance.now();
    const from = t;
    const tick = (now) => {
      if (now - last > 30) {
        last = now;
        setT((from + (now - clock.current.startAt) / 1000) % FILM_LENGTH);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView, exportMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const jump = useCallback((s) => { setT(s); if (!playing) setPlaying(true); else { setPlaying(false); requestAnimationFrame(() => setPlaying(true)); } }, [playing]);
  const chapter = CHAPTERS.find((c) => t >= c.start && t < c.end) || CHAPTERS[0];

  if (exportMode) return <Stage t={t} stageRef={stage} compact={false} />;
  return (
    <div className="film">
      <div role="img" aria-label="A short film comparing web search and Citelle on the same question">
        <Stage t={t} stageRef={stage} compact={compact} />
      </div>
      <div className="film-bar">
        <button className="icon-btn" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the film' : 'Play the film'}>{playing ? <Pause /> : <Play />}</button>
        <button className="icon-btn" onClick={() => jump(0)} aria-label="Play from the start"><Refresh size={18} /></button>
        <div className="film-chapters" role="tablist" aria-label="Chapters">
          {CHAPTERS.map((c) => {
            const p = clamp((t - c.start) / (c.end - c.start));
            return (
              <button key={c.id} role="tab" aria-selected={chapter.id === c.id} className={chapter.id === c.id ? 'on' : ''} onClick={() => jump(c.start + 0.01)}>
                {c.label}<i style={{ width: `${p * 100}%` }} />
              </button>
            );
          })}
        </div>
      </div>
      <p className="film-caption" aria-live="polite">{chapter.text}</p>
    </div>
  );
}
