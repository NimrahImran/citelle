import { useRef } from 'react';
import { Link } from 'react-router-dom';
import TableFilm from '../components/TableFilm.jsx';
import UnderTheHood from '../components/UnderTheHood.jsx';
import { useReveal } from '../lib/useReveal.js';
import { Arrow } from '../components/Icons.jsx';

// The honest comparison. Google's AI Mode can follow up and can read an uploaded PDF,
// so the difference is not "Google can't": it is where the answer comes from, the proof
// it carries, and what happens when the answer isn't in your file.
const ROWS = [
  ['Where answers come from', 'The public web, and your file if you upload one, mixed together', 'Only the documents in your library'],
  ['When the answer isn\'t there', 'It still answers from the web', 'It says so plainly and does not guess'],
  ['Proof', 'Links to websites', 'The exact page in your PDF, opened in one tap'],
  ['Who it serves', 'One person, one chat, one upload at a time', 'Your whole team or customers, with your library always ready'],
  ['Where it lives', 'On Google\'s website', 'Inside your own website or app'],
  ['Language', 'Many languages', 'English, Urdu and Roman Urdu, answered in the asker\'s language'],
];

const USES = [
  ['HR and policies', '"How many leave days do I get?" answered from your own handbook, with the page.'],
  ['Hospitals and clinics', 'Procedures and visiting rules answered from the hospital\'s own documents, never another hospital\'s.'],
  ['Law and contracts', 'Find the clause that answers a question across hundreds of pages, and open it.'],
  ['Students and teachers', 'Ask course notes and books questions, and check every answer against the page.'],
  ['Product support', 'Customers ask the manual instead of waiting for a support agent.'],
  ['Urdu documents', 'Scanned and Urdu PDFs are read page by page, so they can be questioned too.'],
];

export default function WhyRag() {
  const root = useRef(null);
  useReveal(root);
  return (
    <div ref={root}>
      <div className="container">
        <header className="page-head">
          <span className="kicker">Why RAG</span>
          <h1>Google reads the world. <em className="accent">Citelle reads your files.</em></h1>
          <p>Search engines are brilliant at public questions. But "what does <i>our</i> policy say?" has one right answer, and it lives in your own documents. Watch the same question asked both ways.</p>
        </header>
        <div data-reveal><TableFilm /></div>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="kicker">The honest comparison</span>
            <h2>Not "Google can't". <em className="accent">A different job.</em></h2>
            <p>Google's AI Mode can now follow up on a question and even read a PDF you upload, but it blends that file with what the web says. Citelle is built the other way round: your documents are the only source, and every claim has to point to its page.</p>
          </div>
          <div className="compare" data-reveal role="table" aria-label="Google search compared with Citelle">
            <div className="compare-row compare-head" role="row"><div role="columnheader" /><div role="columnheader">Google / AI Mode</div><div role="columnheader">Citelle</div></div>
            {ROWS.map(([k, g, c]) => (
              <div key={k} className="compare-row" role="row"><div role="rowheader">{k}</div><div role="cell">{g}</div><div role="cell">{c}</div></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="kicker">Where it helps</span>
            <h2>Anywhere the answer is <em className="accent">in your own pages.</em></h2>
          </div>
          <div className="uses">
            {USES.map(([t, d], i) => (
              <div key={t} className="card" data-reveal style={{ '--d': i % 3 }}>
                <span className="idx">/ {String(i + 1).padStart(2, '0')}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 30 }} data-reveal><Link to="/workspace" className="btn btn-primary">Try it on the demo book <Arrow size={17} /></Link></p>
        </div>
      </section>

      <UnderTheHood />
    </div>
  );
}
