import { useEffect, useState } from 'react';
import { Logo, Lock, Refresh, Trash, Inbox as InboxIcon } from '../components/Icons.jsx';

// The owner's private inbox for contact-form messages. The password is checked on the server;
// the browser only keeps it for this tab (sessionStorage) so a refresh doesn't ask again.
const KEY = 'citelle-inbox';
const read = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
const write = (v) => { try { if (v) sessionStorage.setItem(KEY, v); else sessionStorage.removeItem(KEY); } catch { /* private mode */ } };

async function call(body) {
  const r = await fetch('/api/inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { status: r.status });
  return j;
}

export default function Inbox() {
  const [password, setPassword] = useState(read);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState(null);

  async function load(pw = password) {
    setBusy(true);
    setError('');
    try {
      const j = await call({ password: pw, action: 'list' });
      setMessages(j.messages);
      setPassword(pw);
      write(pw);
    } catch (e) {
      setError(e.status === 401 ? 'That password is not right.' : e.message);
      if (e.status === 401) { setPassword(''); write(''); setMessages(null); }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { if (password) load(password); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove(id) {
    if (confirm !== id) { setConfirm(id); return; }
    setConfirm(null);
    try { await call({ password, action: 'delete', id }); setMessages((m) => m.filter((x) => x.id !== id)); } catch (e) { setError(e.message); }
  }

  const lock = () => { setPassword(''); write(''); setMessages(null); setInput(''); };

  if (!messages) {
    return (
      <div className="container">
        <div className="inbox-lock">
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (input.trim()) load(input.trim()); }}>
            <Logo size={52} />
            <div>
              <h1 className="serif" style={{ fontSize: 44 }}>Inbox</h1>
              <p className="muted" style={{ margin: '6px 0 0' }}>Messages from the contact form. Enter the inbox password to open them.</p>
            </div>
            <div className="field">
              <label htmlFor="pw">Password</label>
              <div className="pw-wrap">
                <input id="pw" className="input" type={show ? 'text' : 'password'} inputMode="numeric" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} value={input} onChange={(e) => { setInput(e.target.value); setError(''); }} autoFocus />
                <button type="button" className="pw-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            {error && <p className="err" role="alert" style={{ margin: 0 }}>{error}</p>}
            <button className="btn btn-primary" disabled={busy || !input.trim()} style={{ justifySelf: 'start' }}><Lock size={16} />{busy ? 'Opening…' : 'Open inbox'}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 'calc(var(--nav-h) + 40px)', paddingBottom: 80 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 26 }}>
        <div style={{ marginRight: 'auto' }}>
          <span className="kicker">Private</span>
          <h1 className="serif" style={{ fontSize: 'clamp(40px, 5vw, 60px)', marginTop: 10 }}>Inbox <span className="muted" style={{ fontSize: '0.5em' }}>· {messages.length} message{messages.length === 1 ? '' : 's'}</span></h1>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => load()} disabled={busy}><Refresh size={15} />{busy ? 'Loading…' : 'Refresh'}</button>
        <button className="btn btn-ghost btn-sm" onClick={lock}><Lock size={15} />Lock</button>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {!messages.length && (
        <div className="inbox-item" style={{ textAlign: 'center', padding: 50 }}>
          <InboxIcon size={34} style={{ color: 'var(--coral)', margin: '0 auto 12px' }} />
          <p>No messages yet. New messages from the contact form will appear here.</p>
        </div>
      )}
      <div className="inbox-list">
        {messages.map((m) => (
          <article key={m.id} className="inbox-item">
            <header>
              <b>{m.name}</b>
              <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: your message on Citelle')}`}>{m.email}</a>
              {m.service && <span className="chip">{m.service}</span>}
              <time dateTime={m.at}>{new Date(m.at).toLocaleString()}</time>
              <button className={`btn btn-sm ${confirm === m.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => remove(m.id)} aria-label={`Delete message from ${m.name}`}><Trash size={14} />{confirm === m.id ? 'Delete?' : ''}</button>
            </header>
            <p dir="auto">{m.message}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
