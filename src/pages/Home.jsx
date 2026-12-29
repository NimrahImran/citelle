import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReveal, useTilt } from '../lib/useReveal.js';
import Book3D from '../components/Book3D.jsx';
import { Arrow, ArrowUpRight, CheckCircle, XMark, Logo, Files } from '../components/Icons.jsx';

const RoomScene = lazy(() => import('../components/RoomScene.jsx'));

// Real questions with their real answer pages in Neural Ink, plus one the book cannot answer.
const DEMO = [
  { q: 'Why do RAG systems overlap their chunks?', a: 'So an idea cut at a chunk boundary still appears whole in one chunk.', page: '51', sec: '7.3 Chunking and overlap' },
  { q: 'Overfitting kya hota hai?', a: 'Jab model training data ko ratta laga leta hai: purane data par behtareen, naye data par kamzor.', page: '24', sec: '3.6 Overfitting and regularization' },
  { q: 'Who won the 2022 football World Cup?', a: null },
];

function HeroChat() {
  const [i, setI] = useState(0);
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [phase, setPhase] = useState('q');
  const ref = useRef(null);
  useTilt(ref, { max: 9, base: { x: 4, y: -10 } });

  useEffect(() => {
    const item = DEMO[i];
    const answer = item.a || "Not in your documents. Citelle only answers from your files, so it won't guess.";
    let n = 0;
    let timer;
    setQ(''); setA(''); setPhase('q');
    const typeQ = () => {
      n += 1; setQ(item.q.slice(0, n));
      if (n < item.q.length) timer = setTimeout(typeQ, 38);
      else { setPhase('think'); timer = setTimeout(() => { n = 0; setPhase('a'); typeA(); }, 900); }
    };
    const typeA = () => {
      n += 2; setA(answer.slice(0, n));
      if (n < answer.length) timer = setTimeout(typeA, 24);
      else { setPhase('done'); timer = setTimeout(() => setI((x) => (x + 1) % DEMO.length), 3600); }
    };
    timer = setTimeout(typeQ, 700);
    return () => clearTimeout(timer);
  }, [i]);

  const item = DEMO[i];
  return (
    <div className="hero-chat" aria-hidden="true">
      <div className="tilt" ref={ref} style={{ transform: 'rotateX(var(--rx)) rotateY(var(--ry))' }}>
        <div className="mini">
          <div className="mini-head"><Logo size={20} />Citelle · Neural_Ink.pdf<span className="live">live</span></div>
          <div className="mini-q">{q}{phase === 'q' && <span className="caret" />}</div>
          {phase !== 'q' && (
            <div className={`mini-a${item.a ? '' : ' refuse'}`}>
              {phase === 'think' ? <span className="thinking"><i /><i /><i /> Reading the book</span> : <>{a}{phase === 'done' && item.a && <span className="cite">p. {item.page}</span>}{phase === 'a' && <span className="caret" />}</>}
            </div>
          )}
          <div className="mini-src"><Files size={13} />{phase === 'done' ? (item.a ? `Neural_Ink.pdf · page ${item.page} · ${item.sec}` : 'No passage was close enough: refused') : 'Searching 127 passages by meaning'}</div>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  const [ready, setReady] = useState(false);
  return (
    <section className="hero" aria-label="Citelle">
      <Suspense fallback={null}><RoomScene onReady={() => setReady(true)} /></Suspense>
      <div className="hero-ui" style={{ opacity: ready ? 1 : 0, transition: 'opacity 1.2s ease .5s' }}>
        <div className="hero-top">
          <span className="hero-tag">Retrieval-augmented generation</span>
          <span className="hero-tag" style={{ textAlign: 'right' }}>Live demo · 84-page book</span>
        </div>
        <div className="hero-card">
          <h1>Your documents, <em className="accent">ready to answer.</em></h1>
          <p>Ask in English, Urdu or Roman Urdu. Every answer shows the file and page it came from, and if your files don't say it, Citelle tells you so.</p>
          <div className="hero-actions">
            <Link to="/workspace" className="btn btn-primary">Ask the demo book <Arrow size={17} /></Link>
            <Link to="/why-rag" className="btn btn-ghost">Why not just Google?</Link>
          </div>
        </div>
        <HeroChat />
        <div className="hero-scroll"><span>Scroll</span><i /></div>
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section className="section" id="how">
      <div className="container">
        <div className="section-head" data-reveal>
          <span className="kicker">How an answer is made</span>
          <h2>Three steps between your question and <em className="accent">its proof.</em></h2>
          <p>This method is called RAG, retrieval-augmented generation. The AI is not retrained on your files. It looks up the right pages first and then writes only from them, like an open-book exam.</p>
        </div>
        <div className="steps">
          <article className="step" data-reveal>
            <div className="step-text">
              <span className="idx">/ 01</span>
              <h3>Your files become a searchable library.</h3>
              <p>Each PDF is read page by page and cut into short, overlapping passages. Every passage is turned into a list of numbers that captures its meaning, called an embedding.</p>
              <span className="term"><b>embedding</b> 768 numbers per passage</span>
            </div>
            <div className="step-visual">
              <div className="pages3d">{[0, 1, 2, 3].map((k) => <div key={k} className="pg">{[90, 70, 84, 60, 76, 88, 52].map((w, j) => <i key={j} className={k === 3 && j === 2 ? 'hl' : ''} style={{ width: `${w}%` }} />)}</div>)}</div>
              <div className="chunks">
                <span><b>#118</b> Overlap repeats a few sentences…</span>
                <span><b>#119</b> Chunks of a few hundred tokens…</span>
                <span><b>#120</b> Each chunk gets an embedding…</span>
                <span><b>#121</b> Never split across pages…</span>
              </div>
              <span className="label-line" style={{ left: 18, top: 18 }}>PDF pages</span>
              <span className="label-line" style={{ left: 18, bottom: 18 }}>passages + page numbers<i /></span>
            </div>
          </article>

          <article className="step" data-reveal>
            <div className="step-text">
              <span className="idx">/ 02</span>
              <h3>Your question finds its pages.</h3>
              <p>The question gets its own embedding and is compared with every passage by meaning, and by keywords too. The closest passages win. Urdu and Roman Urdu questions are searched in English and in their own words.</p>
              <span className="term"><b>hybrid search</b> meaning + BM25 keywords</span>
            </div>
            <div className="step-visual">
              <svg className="beams" viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
                <defs><linearGradient id="beam" x1="0" x2="1"><stop offset="0" stopColor="#F5CAC9" stopOpacity=".1" /><stop offset="1" stopColor="#D26861" /></linearGradient></defs>
                <path d="M250 170 C 300 170, 320 90, 370 92" />
                <path d="M250 170 C 310 170, 320 170, 370 170" />
                <path d="M250 170 C 300 170, 320 250, 370 248" />
              </svg>
              <div className="query-pill"><small>QUESTION</small>Why do RAG systems overlap chunks?</div>
              <div className="matches">
                <div className="match top">p. 51 · Chunking and overlap<div className="meter"><i style={{ '--w': '82%' }} />82%</div></div>
                <div className="match">p. 50 · Embeddings<div className="meter"><i style={{ '--w': '61%' }} />61%</div></div>
                <div className="match">p. 49 · RAG pipeline<div className="meter"><i style={{ '--w': '57%' }} />57%</div></div>
              </div>
            </div>
          </article>

          <article className="step" data-reveal>
            <div className="step-text">
              <span className="idx">/ 03</span>
              <h3>The answer carries its proof.</h3>
              <p>The AI writes only from the winning passages and puts a page chip on every claim. Tap a chip and the real page opens. If no passage is close enough, Citelle refuses instead of guessing.</p>
              <span className="term"><b>refusal</b> below a 50% meaning match</span>
            </div>
            <div className="step-visual">
              <div className="proof">
                <div className="proof-card">Overlap repeats a few sentences between neighbouring chunks, so an idea cut at a boundary is still found whole <span className="cite">p. 51</span></div>
                <div className="proof-page">{[80, 92, 70, 86].map((w, j) => <i key={j} style={{ width: `${w}%` }} />)}<i className="hl" style={{ width: '96%' }} />{[74, 88, 64].map((w, j) => <i key={`b${j}`} style={{ width: `${w}%` }} />)}<b>page 51</b></div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function Facts() {
  return (
    <section className="container" aria-label="Facts">
      <div className="facts" data-reveal>
        <div className="fact"><b>84</b><span>pages in the demo book, Neural Ink</span></div>
        <div className="fact"><b>127</b><span>passages searched by meaning for every question</span></div>
        <div className="fact"><b>3</b><span>languages: English, Urdu and Roman Urdu</span></div>
        <div className="fact"><b>8</b><span>PDFs at once, read in your browser</span></div>
      </div>
    </section>
  );
}

function BookFeature() {
  return (
    <section className="section">
      <div className="container book-feature">
        <div data-reveal>
          <span className="kicker">The demo library</span>
          <h2 className="serif" style={{ fontSize: 'clamp(48px, 6vw, 86px)', margin: '16px 0 14px' }}>Neural Ink</h2>
          <p className="muted" style={{ fontSize: 17.5, maxWidth: 520 }}>An 84-page illustrated guide to AI and data science, written for this project: Python, statistics, machine learning, deep learning, language models and RAG, with diagrams, code and review questions. It is the book Citelle answers from in the live demo.</p>
          <div className="hero-actions" style={{ marginTop: 26 }}>
            <Link to="/book" className="btn btn-primary">Read Neural Ink <Arrow size={17} /></Link>
            <Link to={`/workspace?q=${encodeURIComponent('What will I learn from Neural Ink?')}`} className="btn btn-ghost">Ask it a question</Link>
          </div>
        </div>
        <div data-reveal style={{ '--d': 2 }}><Book3D /></div>
      </div>
    </section>
  );
}

function Versus() {
  return (
    <section className="section" style={{ paddingTop: 20 }}>
      <div className="container">
        <div className="section-head" data-reveal>
          <span className="kicker">Why not just search the web?</span>
          <h2>Google reads the world. <em className="accent">Citelle reads your files.</em></h2>
        </div>
        <div className="versus">
          <div className="card" data-reveal>
            <span className="idx">WEB AND AI SEARCH</span>
            <h3>Great for public questions</h3>
            <ul>
              <li><XMark size={18} style={{ color: 'var(--dim)' }} />Answers from millions of public pages</li>
              <li><XMark size={18} style={{ color: 'var(--dim)' }} />Can mix your file with what the web says</li>
              <li><XMark size={18} style={{ color: 'var(--dim)' }} />Links to websites, not to the page in your document</li>
            </ul>
          </div>
          <div className="card ours" data-reveal style={{ '--d': 1 }}>
            <span className="idx">CITELLE</span>
            <h3>Built for your own documents</h3>
            <ul>
              <li><CheckCircle size={18} style={{ color: 'var(--coral-2)' }} />Answers only from the files you give it</li>
              <li><CheckCircle size={18} style={{ color: 'var(--coral-2)' }} />Shows the exact page behind every claim</li>
              <li><CheckCircle size={18} style={{ color: 'var(--coral-2)' }} />Says "not in your documents" instead of guessing</li>
            </ul>
          </div>
        </div>
        <p style={{ marginTop: 26 }} data-reveal><Link to="/why-rag" className="btn btn-ghost">See the difference in action <ArrowUpRight size={16} /></Link></p>
      </div>
    </section>
  );
}

export default function Home() {
  const root = useRef(null);
  useReveal(root);
  return (
    <div ref={root}>
      <Hero />
      <Steps />
      <Facts />
      <BookFeature />
      <Versus />
      <section className="container" style={{ paddingBottom: 40 }}>
        <div className="cta-band" data-reveal>
          <span className="kicker" style={{ justifyContent: 'center' }}>Try it with your own file</span>
          <h2 style={{ marginTop: 14 }}>Bring a PDF. <em className="accent">Ask it anything.</em></h2>
          <p>Policies, manuals, course notes, contracts. Files are read in your browser and never stored on a server.</p>
          <Link to="/workspace" className="btn btn-primary">Open the workspace <Arrow size={17} /></Link>
        </div>
      </section>
    </div>
  );
}
