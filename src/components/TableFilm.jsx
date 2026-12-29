import { useCallback, useEffect, useRef, useState } from 'react';
import { Logo, Play, Pause, Refresh, ShieldX, Files } from './Icons.jsx';

// A short film on a glass screen lying on a café table: the same question asked to web search
// and to Citelle. Every frame is computed from the time t (seconds), so it plays the same in the
// browser and when exported frame by frame to MP4 (window.__film.seek in export mode).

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
const win = (t, s, e, f = 0.18) => clamp((t - s) / f) * clamp((e - t) / f);
const typed = (text, t, s, e) => text.slice(0, Math.round(text.length * clamp((t - s) / (e - s))));
const enter = (p, dy = 1.2) => ({ opacity: p, transform: `translateY(${(1 - p) * dy}cqw)` });

const TYPING = [[0.8, 3.4], [9.2, 11.6], [21.8, 23.8]];
const TAP = [[3.4, 3.95], [11.6, 12.15], [23.8, 24.35]];
const poseAlpha = (t, segs) => Math.max(0, ...segs.map(([s, e]) => win(t, s, e)));

function Frame({ t, compact = false }) {
  const web = t < 8.9;
  const modeSwap = win(t, 8.6, 9.3, 0.3);
  const glassFade = 1 - modeSwap * 0.85;
  const kb = 1.015 + 0.015 * Math.sin((t / FILM_LENGTH) * Math.PI * 2);
  const zoom = prog(t, 17, 0.8) - prog(t, 20.9, 0.7);
  // on small screens the camera stays closer to the glass so its text is readable
  const scale = kb * (compact ? 1.62 + 0.25 * zoom : 1 + 0.42 * zoom);
  const endIn = prog(t, 27, 0.9);
  const pressed = TAP.some(([s, e]) => t > s + 0.12 && t < e - 0.15);

  // what the input shows
  let input = '';
  let placeholder = web ? 'Search the web' : `Ask ${FILE}`;
  if (t >= 0.8 && t < 4) input = typed(Q1, t, 0.8, 3.3);
  else if (t >= 9.2 && t < 12.2) input = typed(Q1, t, 9.2, 11.5);
  else if (t >= 21.8 && t < 24.4) input = typed(Q2, t, 21.8, 23.7);

  const links = [
    ['hr-insights.example', 'Annual leave: what most companies offer in 2026', 4.0],
    ['careers-forum.example', '“My office gives 25 days, is that normal?”', 4.3],
    ['labour-guide.example', 'Minimum paid leave by country', 4.6],
  ];

  return (
    <div className="film-cam" style={{ transform: `scale(${scale})`, transformOrigin: '51.2% 47.2%' }}>
      <img src="/media/table-empty.webp" alt="" draggable="false" />
      <img src="/media/table-typing.webp" alt="" draggable="false" style={{ opacity: poseAlpha(t, TYPING) }} />
      <img src="/media/table-tap.webp" alt="" draggable="false" style={{ opacity: poseAlpha(t, TAP) }} />

      <div className="film-glass" style={{ opacity: 0.25 + 0.75 * glassFade * prog(t, 0, 0.6) }}>
        <div className="bar">
          <span className={`mode${web ? '' : ' ours'}`}>{web ? 'Web search' : 'Citelle'}</span>
          <span className="lib">{web ? 'Public web' : <><Files size={12} />{FILE}</>}</span>
        </div>

        <div className="film-feed">
          {web && links.map(([d, title, s]) => t >= s && (
            <div key={d} className="film-link" style={enter(prog(t, s, 0.4))}><b>{d}</b>{title}</div>
          ))}
          {web && t >= 5.4 && (
            <div className="film-ai" style={enter(prog(t, 5.4, 0.6))}>
              <small>AI OVERVIEW · FROM THE WEB</small>
              Most companies offer 20 to 30 days of paid annual leave, depending on country and seniority.
              {t >= 6.6 && <br />}{t >= 6.6 && <span className="film-warn" style={{ opacity: prog(t, 6.6, 0.3), transform: `scale(${1.8 - 0.8 * prog(t, 6.6, 0.4)}) rotate(${-6 + 6 * prog(t, 6.6, 0.4)}deg)` }}>Not your company's policy</span>}
            </div>
          )}

          {!web && t < 21.6 && t >= 12.15 && <div className="film-link" style={{ ...enter(prog(t, 12.15, 0.35)), marginLeft: 'auto', background: 'rgba(210,104,97,0.14)' }}>{Q1}</div>}
          {!web && t >= 12.3 && t < 13.2 && <span className="film-reading"><i style={{ opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 6)) }} /><i style={{ opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 6 + 1)) }} /><i style={{ opacity: 0.4 + 0.6 * Math.abs(Math.sin(t * 6 + 2)) }} />Reading {FILE}…</span>}
          {!web && t >= 13.2 && t < 21.6 && (
            <div className="film-answer" style={{ opacity: prog(t, 13.2, 0.7), transform: `translateY(${(1 - prog(t, 13.2, 0.9)) * 3}cqw) scale(${0.9 + 0.1 * prog(t, 13.2, 0.9)})`, filter: `blur(${(1 - prog(t, 13.2, 0.7)) * 0.6}cqw)` }}>
              Full-time staff get 18 days of paid annual leave a year, plus public holidays.
              <span className="chip-p" style={t > 15 ? { transform: `scale(${1 + 0.08 * Math.max(0, Math.sin(t * 6))})`, boxShadow: `0 0 0 ${0.7 * Math.max(0, Math.sin(t * 6))}cqw rgba(210,104,97,0.3)` } : undefined}>p. 12</span>
              <small><Files size={11} />{FILE} · page 12 · 4. Leave</small>
            </div>
          )}

          {t >= 24.35 && t < 27.4 && <div className="film-link" style={{ ...enter(prog(t, 24.35, 0.35)), marginLeft: 'auto', background: 'rgba(210,104,97,0.14)' }}>{Q2}</div>}
          {t >= 24.5 && t < 25 && <span className="film-reading"><i /><i /><i />Reading {FILE}…</span>}
          {t >= 25 && (
            <div className="film-answer refuse" style={{ opacity: prog(t, 25, 0.6), transform: `translateY(${(1 - prog(t, 25, 0.8)) * 3}cqw)` }}>
              <span style={{ display: 'flex', gap: '0.7cqw', alignItems: 'center' }}><ShieldX size={18} />I couldn't find this in your documents.</span>
              <small>Citelle answers only from {FILE}, so it won't guess.</small>
            </div>
          )}
        </div>

        <div className="film-input">{input ? <span>{input}{Math.floor(t * 2) % 2 === 0 && <span className="caret" />}</span> : <span className="ph">{placeholder}</span>}</div>
        <div className={`film-btn${web ? '' : ' ours'}${pressed ? ' press' : ''}`}>{web ? 'Search' : 'Ask'}</div>

        {t >= 17.2 && t < 21.4 && (
          <div className="film-page" style={{ opacity: prog(t, 17.2, 0.4) * (1 - prog(t, 21, 0.4)), transform: `scale(${0.2 + 0.8 * prog(t, 17.2, 0.8)})` }}>
            <h4>4. Leave</h4>
            <i style={{ width: '92%' }} /><i style={{ width: '84%' }} /><i style={{ width: '70%' }} />
            <div className="hl" style={{ backgroundSize: `${prog(t, 18, 0.8) * 100}% 100%` }}>Full-time employees receive 18 days of paid annual leave each calendar year.</div>
            <i style={{ width: '88%' }} /><i style={{ width: '76%' }} /><i style={{ width: '58%' }} />
            <span className="pno">{FILE} · page 12</span>
          </div>
        )}
      </div>

      <div className="film-vignette" />
      <div className="film-end" style={{ opacity: endIn, pointerEvents: 'none' }}>
        <span className="brand" style={{ transform: `translateY(${(1 - endIn) * 2}cqw)` }}><Logo size={64} /><span className="brand-name">Citelle</span></span>
        <p style={{ opacity: prog(t, 27.6, 0.8) }}>Answers only from your files. Every claim shows its page.</p>
      </div>
    </div>
  );
}

export default function TableFilm({ exportMode = false }) {
  const [t, setT] = useState(exportMode ? 0 : 0);
  const [playing, setPlaying] = useState(!exportMode);
  const [inView, setInView] = useState(false);
  const [compact, setCompact] = useState(false);
  const stage = useRef(null);
  const clock = useRef({ base: 0, startAt: 0 });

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

  if (exportMode) {
    return <div className="film-stage" style={{ borderRadius: 0, border: 0 }}><Frame t={t} /></div>;
  }
  return (
    <div className="film">
      <div className={`film-stage${compact ? ' compact' : ''}`} ref={stage} role="img" aria-label="A short film comparing web search and Citelle on the same question">
        <Frame t={t} compact={compact} />
        <span className="film-title">{chapter.label}</span>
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
