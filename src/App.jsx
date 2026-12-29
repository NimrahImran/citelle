import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, NavLink, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Logo, Menu, Close, Arrow } from './components/Icons.jsx';
import { SITE } from './config.js';
import Home from './pages/Home.jsx';

const Workspace = lazy(() => import('./pages/Workspace.jsx'));
const WhyRag = lazy(() => import('./pages/WhyRag.jsx'));
const BookPage = lazy(() => import('./pages/Book.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Inbox = lazy(() => import('./pages/Inbox.jsx'));
const TableFilm = lazy(() => import('./components/TableFilm.jsx'));

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/workspace', label: 'Workspace' },
  { to: '/why-rag', label: 'Why RAG' },
  { to: '/book', label: 'Neural Ink' },
  { to: '/about', label: 'About' },
];

const TITLES = {
  '/': 'Citelle — Ask your documents. Every answer shows its page.',
  '/workspace': 'Workspace · Citelle',
  '/why-rag': 'Why RAG · Citelle',
  '/book': 'Neural Ink · Citelle',
  '/about': 'About · Citelle',
  '/inbox': 'Inbox · Citelle',
};

function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  return (
    <>
      <header className={`nav${scrolled || pathname !== '/' ? ' scrolled' : ''}`}>
        <div className="container nav-inner">
          <Link to="/" className="brand" aria-label="Citelle home"><Logo size={36} /><span className="brand-name">Citelle</span></Link>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
          </nav>
          <div className="nav-cta">
            <Link to="/workspace" className="btn btn-primary btn-sm">Ask a document <Arrow size={15} /></Link>
            <button className="icon-btn menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div className={`mobile-menu${open ? ' open' : ''}`} aria-hidden={!open}>
        {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} tabIndex={open ? 0 : -1}>{l.label}</NavLink>)}
        <Link to="/workspace" className="btn btn-primary" tabIndex={open ? 0 : -1}>Ask a document <Arrow size={16} /></Link>
      </div>
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div style={{ maxWidth: 380 }}>
            <Link to="/" className="brand"><Logo size={34} /><span className="brand-name">Citelle</span></Link>
            <p style={{ margin: '14px 0 0' }}>Answers only from your documents, with the exact page for every claim, and an honest "not found" when the answer isn't there.</p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            {LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
            <Link to="/why-rag#under-the-hood">Technical view</Link>
            <a href="/neural-ink.pdf" download>Download Neural Ink</a>
            <Link to="/about#contact">Contact</Link>
          </nav>
        </div>
        <div className="footer-word" aria-hidden="true">CITELLE</div>
        <div className="footer-bottom">
          <span>Built by <b style={{ color: 'var(--text)' }}>{SITE.owner}</b>, {SITE.role}</span>
          <span>Answers from your files, with the page for every claim</span>
        </div>
      </div>
    </footer>
  );
}

function Loading() {
  return <div className="container" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}><span className="thinking"><i /><i /><i /> Loading</span></div>;
}

function NotFound() {
  return (
    <div className="container page-head" style={{ minHeight: '70vh' }}>
      <span className="kicker">404</span>
      <h1>This page isn't in the library.</h1>
      <p>Like a good RAG system, we'd rather say so than guess.</p>
      <p><Link className="btn btn-primary" to="/">Back to home</Link></p>
    </div>
  );
}

export default function App() {
  const { pathname, hash, search } = useLocation();
  const navigate = useNavigate();
  const filmExport = pathname === '/why-rag' && new URLSearchParams(search).get('film') === 'export';

  // "/#/inbox" (hash style) opens the same inbox as "/inbox"
  useEffect(() => {
    if (window.location.hash.replace(/\/$/, '') === '#/inbox') navigate('/inbox', { replace: true });
  }, [navigate]);

  useEffect(() => {
    document.title = TITLES[pathname] || 'Citelle';
    window.scrollTo(0, 0);
    if (!hash) return undefined;
    // Pages load lazily, so wait (up to 3 s) for the target to exist, then scroll to it.
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(hash.slice(1));
      if (el || ++tries > 30) {
        clearInterval(timer);
        if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 250);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [pathname, hash]);

  // A bare page with only the film, used to export it frame by frame as a video.
  if (filmExport) return <Suspense fallback={null}><div style={{ position: 'fixed', inset: 0, background: '#040511' }}><TableFilm exportMode /></div></Suspense>;

  const full = pathname === '/workspace';
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <Nav />
      <main id="main">
        <Suspense fallback={<Loading />}>
          <div className="route" key={pathname}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/workspace" element={<Workspace />} />
              <Route path="/why-rag" element={<WhyRag />} />
              <Route path="/book" element={<BookPage />} />
              <Route path="/about" element={<About />} />
              <Route path="/inbox" element={<Inbox />} />
              <Route path="/technical" element={<Navigate to="/why-rag#under-the-hood" replace />} />
              <Route path="/contact" element={<Navigate to="/about#contact" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </Suspense>
      </main>
      {!full && pathname !== '/inbox' && <Footer />}
    </>
  );
}
