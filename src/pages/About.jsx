import { useRef, useState } from 'react';
import { SITE } from '../config.js';
import { useReveal } from '../lib/useReveal.js';
import { DocChat, Bot, ChartUp, Package, Check, Send, Logo } from '../components/Icons.jsx';

const SKILLS = ['Python', 'Pandas and NumPy', 'Statistics', 'Machine learning', 'Deep learning', 'NLP', 'Large language models', 'RAG systems', 'Agentic AI', 'MLOps', 'Data visualisation', 'React and Vite', 'Node.js APIs', 'Vercel deployment'];

const WORK = [
  ['Document assistant', 'Citelle: answers from PDFs with page citations and honest refusals.'],
  ['Fraud detection', 'Flags suspicious transactions and explains the risk.'],
  ['Customer churn', 'Predicts which customers may leave, so teams can act early.'],
  ['Sales forecasting', 'Three-month forecasts with interactive dashboards.'],
  ['Customer segmentation', 'Groups customers by behaviour for targeted offers.'],
  ['Urdu review analysis', 'Sentiment for English, Urdu and Roman Urdu reviews.'],
  ['Invoice extraction', 'Reads receipts and invoices into clean spreadsheets.'],
  ['AI agents', 'Agents that plan trips and analyse data step by step.'],
];

const SERVICES = [
  { icon: DocChat, title: 'Chat with your documents', text: 'A RAG assistant for your PDFs, policies or manuals, with page citations and honest refusals.' },
  { icon: Bot, title: 'AI chatbots and automation', text: 'Assistants that answer customers, sort messages and save your team hours each week.' },
  { icon: ChartUp, title: 'Machine learning projects', text: 'Prediction models, dashboards and APIs, from your raw data to a live web app.' },
];

const EMPTY = { name: '', email: '', service: 'Chat with your documents', message: '', website: '' };

function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [serverError, setServerError] = useState('');
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: null }); };

  function check() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.message.trim().length < 10) e.message = 'Write a message of at least 10 characters.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e) {
    e.preventDefault();
    if (!check()) return;
    setState('sending');
    setServerError('');
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Your message could not be sent.');
      setState('sent');
      setForm(EMPTY);
    } catch (err) {
      setServerError(err.message);
      setState('idle');
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {state === 'sent' ? (
        <div className="ok-box" role="status">
          <Check size={22} style={{ color: 'var(--green)', flex: 'none' }} />
          <div><b>Message sent</b><p className="muted" style={{ margin: '4px 0 0' }}>Thank you. I'll reply to your email soon.</p>
            <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => setState('idle')}>Send another message</button></div>
        </div>
      ) : (
        <>
          <div>
            <h3 className="serif" style={{ fontSize: 34 }}>Send a message</h3>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 15 }}>Tell me about your documents and what your team needs to find in them.</p>
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="name">Your name</label>
              <input id="name" className="input" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} placeholder="Ayesha Khan" />
              {errors.name && <span className="err">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} placeholder="ayesha@company.com" />
              {errors.email && <span className="err">{errors.email}</span>}
            </div>
          </div>
          <div className="field">
            <label htmlFor="service">What do you need?</label>
            <select id="service" className="select" value={form.service} onChange={set('service')}>
              {SERVICES.map((s) => <option key={s.title}>{s.title}</option>)}
              <option>Something else</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="message">Message</label>
            <textarea id="message" className="textarea" value={form.message} onChange={set('message')} aria-invalid={!!errors.message} maxLength={4000} placeholder="We have 200 policy PDFs and our staff keep asking HR the same questions…" />
            {errors.message && <span className="err">{errors.message}</span>}
          </div>
          <div className="hp" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></div>
          {serverError && <p className="err" role="alert" style={{ margin: 0 }}>{serverError}</p>}
          <button className="btn btn-primary" disabled={state === 'sending'} style={{ justifySelf: 'start' }}>{state === 'sending' ? 'Sending…' : <>Send message <Send size={16} style={{ transform: 'rotate(90deg)' }} /></>}</button>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--dim)' }}>Your email is used only to reply to you.</p>
        </>
      )}
    </form>
  );
}

export default function About() {
  const root = useRef(null);
  useReveal(root);
  return (
    <div ref={root}>
      <div className="container">
        <header className="about-hero">
          <div>
            <span className="kicker">About</span>
            <h1>Built by <em className="accent">{SITE.owner}</em></h1>
            <p>I'm an AI engineer. I completed a full course in artificial intelligence and data science, from Python and statistics to machine learning, deep learning, MLOps, generative AI and agentic AI.</p>
            <p>I build AI that people can actually use and trust: document assistants like Citelle, chatbots and automation that save real hours, and prediction models that turn data into decisions.</p>
          </div>
          <div className="portrait-card" data-reveal>
            <blockquote>“An answer is only as trustworthy as the source you can show for it.”</blockquote>
            <div className="sig"><Logo size={40} /><div><h3>{SITE.owner}</h3><span>{SITE.role} · RAG systems, chatbots and AI automation</span></div></div>
          </div>
        </header>
      </div>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="kicker">What I work with</span>
            <h2>From raw data <em className="accent">to a live product.</em></h2>
          </div>
          <div className="skills" data-reveal>{SKILLS.map((s) => <span key={s} className="chip">{s}</span>)}</div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="kicker">Projects I have built</span>
            <h2>Many projects, <em className="accent">one standard.</em></h2>
            <p>Each one is a complete product with its own design, backend and deployment, not a notebook.</p>
          </div>
          <div className="work-grid">
            {WORK.map(([t, d], i) => (
              <div key={t} className="work" data-reveal style={{ '--d': i % 4 }}>
                <span className="idx">/ {String(i + 1).padStart(2, '0')}</span>
                <b>{t}</b><span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="contact" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head" data-reveal>
            <span className="kicker">Contact</span>
            <h2>Let's build your <em className="accent">document assistant.</em></h2>
            <p>I'll reply by email, usually within one working day.</p>
          </div>
          <div className="contact">
            <div data-reveal>
              {SERVICES.map((s) => (
                <div key={s.title} className="service">
                  <span className="service-icon"><s.icon size={26} /></span>
                  <div><b>{s.title}</b><span>{s.text}</span></div>
                </div>
              ))}
              <div className="service">
                <span className="service-icon"><Package size={26} /></span>
                <div><b>What you get</b><span>Clean, documented code in your own GitHub repository, deployment, and a walkthrough of how it works.</span></div>
              </div>
              <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, marginTop: 18 }}><Logo size={26} /><span>Built by <b style={{ color: 'var(--text)' }}>{SITE.owner}</b>, {SITE.role}.</span></p>
            </div>
            <div data-reveal style={{ '--d': 1 }}><ContactForm /></div>
          </div>
        </div>
      </section>
    </div>
  );
}
