import { useEffect, useMemo, useRef, useState } from 'react';
import { checkForUpdate, useUpdateAvailable } from '../lib/version.js';
import { useSearchParams, Link } from 'react-router-dom';
import PageLightbox from '../components/PageLightbox.jsx';
import { useLibrary } from '../useLibrary.js';
import { ask, addFiles, removeDoc, toggleDoc } from '../lib/library.js';
import { SETTINGS, terms, TEXTS } from '../lib/rag.js';
import Answer from '../components/Answer.jsx';
import { Upload, Trash, Send, ShieldX, Files, Quote, Refresh, Code, Logo, ArrowUpRight } from '../components/Icons.jsx';

const SUGGESTED = [
  { tag: 'RAG', q: 'Why do RAG systems overlap their chunks?' },
  { tag: 'Machine learning', q: 'What is the difference between precision and recall?' },
  { tag: 'Roman Urdu', q: 'Overfitting kya hota hai aur isay kaise rokte hain?' },
  { tag: 'Refusal test', q: 'How many moons does Jupiter have?' },
];

function highlight(text, query) {
  const q = new Set(terms(query));
  if (!q.size) return text;
  return text.split(/(\s+)/).map((w, i) => {
    const t = terms(w);
    return t.length && t.every((x) => q.has(x)) ? <mark key={i}>{w}</mark> : w;
  });
}

function LibraryPanel({ lib, onPick, show }) {
  const [drag, setDrag] = useState(false);
  const [msg, setMsg] = useState([]);
  const input = useRef(null);
  const outdated = useUpdateAvailable();
  const take = async (fileList) => {
    // Copy the chosen files right away: the file input is cleared straight after this call,
    // which would empty the browser's live FileList while we wait below.
    const files = Array.from(fileList || []);
    if (!files.length) return;
    // A tab opened before the latest update would read the file with old code, so ask for a refresh first.
    if (await checkForUpdate(true)) return setMsg(['Citelle was just updated. Refresh the page, then add your file again.']);
    setMsg(await addFiles(files));
  };
  const book = lib.book;
  return (
    <section className={`panel${show ? ' show' : ''}`} aria-label="Library">
      <div className="panel-head"><h2>LIBRARY</h2><span className="badge badge-blue">{lib.docs.filter((d) => d.active).length} active</span></div>
      <div className="panel-body">
        {outdated && (
          <div className="update-note" role="status">
            <span>A newer version of Citelle is live.</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>Refresh</button>
          </div>
        )}
        <label
          className={`dropzone${drag ? ' drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files); }}
        >
          <Upload size={24} />
          <b>Add your PDFs</b>
          <span>Drop files or click to browse · up to {SETTINGS.maxFiles} PDFs, {SETTINGS.maxFileMB} MB each</span>
          <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
        </label>
        {msg.map((m) => <p key={m} className="err" style={{ margin: '8px 2px 0' }}>{m}</p>)}
        <p className="panel-note">Files are read in your browser and never stored on a server. Switch a file off to leave it out of answers.</p>

        {lib.docs.map((d) => (
          <div key={d.id} className={`doc${d.active ? '' : ' off'}`}>
            <span className={`doc-icon${d.kind === 'demo' ? ' demo' : ''}`}>PDF</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="doc-name">{d.file}</div>
              <div className="doc-meta">
                {d.status === 'ready' && `${d.numPages} pages${d.kind === 'demo' ? ' · demo book' : ''}`}
                {d.status === 'reading' && 'Reading pages…'}
                {d.status === 'ocr' && `Reading ${d.ocrKind === 'Urdu' ? 'Urdu ' : 'scanned '}pages with AI · ${Math.round((d.progress || 0) * (d.ocrPages || 0))} of ${d.ocrPages}`}
                {d.status === 'indexing' && `Embedding ${Math.round((d.progress || 0) * 100)}%`}
                {d.status === 'error' && <span className="err">{d.error}</span>}
              </div>
              {d.note && <div className="doc-meta" style={{ color: 'var(--coral)' }}>{d.note}</div>}
              {(d.status === 'reading' || d.status === 'ocr' || d.status === 'indexing') && <div className="progress"><i style={{ width: `${Math.max(8, (d.progress || 0) * 100)}%` }} /></div>}
              {d.status === 'ready' && (
                <label className="doc-toggle">
                  <button type="button" className="switch" role="switch" aria-checked={d.active} onClick={() => toggleDoc(d.id)} aria-label={`Use ${d.file} in answers`} />
                  {d.active ? 'Used in answers' : 'Left out of answers'}
                </label>
              )}
            </div>

            {d.kind === 'upload' && (
              <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label={`Remove ${d.file}`} onClick={() => removeDoc(d.id)}><Trash size={15} /></button>
            )}
          </div>
        ))}
        {!lib.docs.length && <p className="muted" style={{ fontSize: 13 }}>Loading the demo library…</p>}

        {book && (
          <>
            <div className="kicker" style={{ margin: '22px 2px 8px' }}>Neural Ink topics</div>
            {book.chapters.filter((c) => c.num !== '◇').map((c) => (
              <button key={c.anchor} className="topic-btn" onClick={() => onPick(`Summarise the key ideas of "${c.title}".`)}>
                <span className="tn">{c.num}</span><span>{c.title}</span><span className="pg">p. {c.page}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

function SourcesPanel({ turn, active, setActive, lib, show, openPage }) {
  const docById = useMemo(() => Object.fromEntries(lib.docs.map((d) => [d.id, d])), [lib.docs]);
  const list = turn?.final?.sources || [];
  const hits = turn?.retrieval?.hits || [];
  const scoreOf = (chunk) => hits.find((h) => h.chunk?.id === chunk.id);
  const sel = active ? list[active - 1] : null;
  const selDoc = sel ? docById[sel.docId] : null;
  return (
    <section className={`panel${show ? ' show' : ''}`} aria-label="Sources">
      <div className="panel-head">
        <h2>SOURCES</h2>
        {turn?.retrieval && <span className={`badge ${turn.retrieval.mode === 'semantic' ? 'badge-mint' : 'badge-coral'}`}><span className="dot" />{turn.retrieval.mode === 'semantic' ? 'Semantic + keyword' : 'Keyword mode'}</span>}
      </div>
      <div className="panel-body">
        {!turn && (
          <div className="sources-empty">
            <Quote size={28} />
            <p style={{ margin: 0 }}>Ask a question and the passages behind the answer appear here, with their file, page and how closely each one matched.</p>
            <p style={{ margin: '12px 0 0' }}>Tap a coral page chip in the answer to open the real page.</p>
          </div>
        )}
        {turn && turn.final?.refused && (
          <div className="refusal">
            <ShieldX size={20} style={{ color: 'var(--coral)', flex: 'none' }} />
            <div><b>No page matched this question</b><span>None of the pages in your active files talk about this, so there is nothing to show here.</span></div>
          </div>
        )}
        {list.map((c, i) => {
          const h = scoreOf(c);
          const on = active === i + 1;
          return (
            <article key={c.id} className={`source${on ? ' on' : ''}`}>
              <button type="button" onClick={() => setActive(on ? null : i + 1)} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }} aria-expanded={on}>
                <div className="source-top">
                  <span className="num">{i + 1}</span>
                  <span className="source-file" dir="auto">{c.file}</span>
                  <span className="source-page">p. {c.page}</span>
                </div>
                {c.section && <div className="source-sec">{c.section}</div>}
                <p className="source-text" dir="auto">{highlight(c.text, turn.q)}</p>
                {h && (
                  <div className="score">
                    {h.semantic != null && <><span>meaning</span><span className="bar" style={{ maxWidth: 90 }}><i style={{ width: `${Math.max(0, h.semantic) * 100}%` }} /></span><b style={{ color: 'var(--coral-2)' }}>{Math.round(h.semantic * 100)}%</b></>}
                    {h.keyword ? <span style={{ marginLeft: 'auto' }}>keyword {h.keyword.toFixed(1)}</span> : null}
                  </div>
                )}
              </button>
              {docById[c.docId] && <button type="button" className="open-page" onClick={(e) => openPage(i + 1, e)}>Open page {c.page} <ArrowUpRight size={14} /></button>}
            </article>
          );
        })}
        {sel && !selDoc && <p className="muted" style={{ fontSize: 12 }}>This file was removed from the library.</p>}
      </div>
    </section>
  );
}

export default function Workspace() {
  const lib = useLibrary();
  const [params, setParams] = useSearchParams();
  const [turns, setTurns] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(null);
  const [tab, setTab] = useState('chat');
  const [lightbox, setLightbox] = useState(null);
  const scroller = useRef(null);
  const box = useRef(null);
  const last = turns[turns.length - 1];

  useEffect(() => {
    const q = params.get('q');
    if (q) { setParams({}, { replace: true }); run(q); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (turns.length) scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [turns]);

  async function run(q) {
    const question = q.trim().slice(0, 1000);
    if (!question || busy) return;
    setBusy(true);
    setText('');
    setActive(null);
    setTab('chat');
    const history = turns.filter((t) => t.final && !t.final.refused && t.final.text && t.final.mode !== 'chat').slice(-2)
      .flatMap((t) => [{ role: 'user', text: t.q }, { role: 'assistant', text: t.final.text.replace(/\[\d+(?:,\s*\d+)*\]/g, '') }]);
    const turn = { id: Date.now(), q: question, status: 'search', text: '', retrieval: null, final: null };
    setTurns((ts) => [...ts, turn]);
    const patch = (p) => setTurns((ts) => ts.map((t) => (t.id === turn.id ? { ...t, ...p } : t)));
    try {
      for await (const ev of ask(question, history)) {
        if (ev.type === 'status') patch({ status: ev.step });
        if (ev.type === 'retrieval') patch({ retrieval: ev });
        if (ev.type === 'delta') patch({ text: ev.text, general: ev.general, status: 'stream' });
        if (ev.type === 'final') patch({ final: ev, status: 'done' });
      }
    } catch {
      patch({ final: { refused: false, error: true, text: '', sources: [] }, status: 'done' });
    }
    setBusy(false);
    box.current?.focus();
  }

  const pick = (q) => { setText(q); setTab('chat'); box.current?.focus(); };
  // A page chip opens the cited page out of the chip itself, and marks the source in the panel.
  const cite = (n, e) => {
    setActive(n);
    const r = e?.currentTarget?.getBoundingClientRect?.();
    setLightbox({ n, origin: r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null });
  };
  const statusLabel = { search: 'Searching your documents', write: 'Writing a cited answer', stream: '' };

  return (
    <div className="app-shell"><div className="container">
      <div className="space-tabs" role="tablist" aria-label="Workspace panels">
        {[['library', 'Library'], ['chat', 'Chat'], ['sources', 'Sources']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div className="space">
        <LibraryPanel lib={lib} onPick={pick} show={tab === 'library'} />

        <section className={`panel${tab === 'chat' ? ' show' : ''}`} aria-label="Chat">
          <div className="panel-head">
            <h2>ASK YOUR DOCUMENTS</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {lib.server.checked && <span className={`badge ${lib.server.semantic ? 'badge-mint' : 'badge-coral'}`} title={lib.server.semantic ? 'Embeddings and the language model are connected' : 'AI service not configured: keyword search with direct quotes'}><span className="dot" />{lib.server.semantic ? 'AI connected' : 'Keyword mode'}</span>}
              {turns.length > 0 && <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="New conversation" onClick={() => { setTurns([]); setActive(null); }}><Refresh size={16} /></button>}
            </div>
          </div>
          <div className="chat" ref={scroller} aria-live="polite">
            {!turns.length && (
              <div className="empty">
                <span className="kicker">Demo library loaded</span>
                <h2>What would you like <em className="accent">to know?</em></h2>
                <p className="muted" style={{ margin: 0, maxWidth: 560 }}>Ask Neural Ink anything, or add your own PDFs in the library. Every answer cites its file and page, and if your documents don't cover a question, Citelle says so instead of guessing.</p>
                <div className="suggest">
                  {SUGGESTED.map((s) => <button key={s.q} onClick={() => run(s.q)} disabled={!lib.ready}><span>{s.tag.toUpperCase()}</span>{s.q}</button>)}
                </div>
              </div>
            )}
            {turns.map((t) => (
              <div key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="msg-user" dir="auto">{t.q}</div>
                <div className="msg-ai">
                  <span className="ai-mark"><Logo size={22} tile={false} /></span>
                  <div className="ai-body">
                    {!t.final && !t.text && (t.status === 'search'
                      ? <span className="scan"><span className="pages"><i /><i /><i /><i /></span>Searching your documents…</span>
                      : <span className="thinking"><i /><i /><i /> {statusLabel[t.status] || 'Working'}…</span>)}
                    {!t.final && t.text && <div className="answer-card streaming"><Answer text={t.text} onCite={cite} active={null} streaming sources={t.retrieval?.hits?.map((h) => h.chunk)} /></div>}
                    {t.final?.error && <div className="refusal"><ShieldX size={20} style={{ color: 'var(--coral)', flex: 'none' }} /><div><b>Something went wrong</b><span>Please try again in a moment.</span></div></div>}
                    {t.final?.refused && (
                      <div className="refusal" dir="auto">
                        <ShieldX size={20} style={{ color: 'var(--coral)', flex: 'none' }} />
                        <div><b>{TEXTS[t.final.lang || 'english'].refusalTitle}</b><span>{t.final.reason === 'no-documents' ? TEXTS[t.final.lang || 'english'].noDocs : TEXTS[t.final.lang || 'english'].refusalBody}</span></div>
                      </div>
                    )}
                    {t.final && !t.final.refused && t.final.text && (
                      <div className="answer-card"><Answer text={t.final.text} onCite={(n, e) => { if (t === last) cite(n, e); }} active={t === last ? active : null} sources={t.final.sources} /></div>
                    )}
                    {t.final?.general && <p className="general-note" dir="auto">{TEXTS[t.final.lang || 'english'].general}</p>}
                    {t.final?.quotes && (
                      <>
                        <p className="note-line">{t.final.note || 'The AI writer is offline, so here are the exact passages from your documents that match your question.'}</p>
                        {t.final.quotes.map((qt, i) => {
                          const src = t.final.sources[qt.source - 1];
                          return (
                            <div key={i} className="passage">
                              <div className="passage-top"><Files size={14} />{src?.file}<button className="cite" style={{ marginLeft: 'auto' }} onClick={(e) => { if (t === last) cite(qt.source, e); }}>p. {src?.page}</button></div>
                              <p dir="auto">{qt.quote}</p>
                            </div>
                          );
                        })}
                      </>
                    )}
                    {t.final && !t.final.refused && t.final.used?.length > 0 && !t.final.quotes && (
                      <div className="src-row">
                        <span className="lbl">Sources</span>
                        {t.final.sources.map((c, i) => (t.final.used.includes(i + 1) || t.final.quotes) && (
                          <button key={c.id} className="src-chip" onClick={(e) => { if (t === last) cite(i + 1, e); }} disabled={t !== last} title={t !== last ? 'Sources of the latest answer can be opened' : undefined}>
                            <Files size={13} /><span>{c.file}</span> · page {c.page}
                          </button>
                        ))}
                      </div>
                    )}
                    {t.final && !t.final.refused && (t.retrieval?.translated || t.final.model) && (
                      <details className="tech">
                        <summary>Details</summary>
                        {t.retrieval?.translated && <span>Searched your files in English as: <b>{t.retrieval.translated}</b></span>}
                        {t.final.model && <span>Written by {t.final.model} from {t.final.used?.length || 0} of {t.final.sources.length} passages</span>}
                      </details>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <form className="composer" onSubmit={(e) => { e.preventDefault(); run(text); }}>
            <div className="composer-box">
              <label htmlFor="ask" className="sr-only">Ask a question about your documents</label>
              <textarea
                id="ask" ref={box} rows={1} value={text} maxLength={1000}
                placeholder="Ask anything about your files"
                onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px`; }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(text); } }}
              />
              <button className="send" type="submit" disabled={busy || !text.trim() || !lib.ready} aria-label="Send question"><Send size={18} /></button>
            </div>
            <div className="hint"><span className="langs"><span>English</span><span>اردو</span><span>Roman Urdu</span></span><Link to="/why-rag#under-the-hood"><Code size={13} style={{ display: 'inline', verticalAlign: -2 }} /> How retrieval works</Link></div>
          </form>
        </section>

        <SourcesPanel turn={last} active={active} setActive={setActive} lib={lib} show={tab === 'sources'} openPage={cite} />
      </div>
      {lightbox && last?.final?.sources?.[lightbox.n - 1] && (
        <PageLightbox
          source={last.final.sources[lightbox.n - 1]}
          doc={lib.docs.find((d) => d.id === last.final.sources[lightbox.n - 1].docId)}
          origin={lightbox.origin}
          onClose={() => setLightbox(null)}
        />
      )}
    </div></div>
  );
}
