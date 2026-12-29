import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PdfPage from './PdfPage.jsx';
import { Close, Files } from './Icons.jsx';

// Opens a cited page full screen. The panel grows out of the chip that was clicked
// (origin = the chip's position), so the source visibly "comes out of" the answer.
export default function PageLightbox({ source, doc, origin, onClose }) {
  const box = useRef(null);
  const closeBtn = useRef(null);
  const [width, setWidth] = useState(520);

  useEffect(() => {
    closeBtn.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const measure = () => {
      const narrow = window.innerWidth <= 1060;
      setWidth(Math.round(Math.min(620, narrow ? window.innerWidth - 60 : (Math.min(1040, window.innerWidth - 48) - 66) * 0.55)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', measure); document.body.style.overflow = prev; };
  }, [onClose]);

  // transform-origin relative to the panel, so the scale-up starts at the chip
  useEffect(() => {
    const el = box.current;
    if (!el || !origin) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ox', `${origin.x - r.left}px`);
    el.style.setProperty('--oy', `${origin.y - r.top}px`);
  }, [origin]);

  if (!source) return null;
  // Rendered straight into <body>, above the navigation bar, so the close button is always visible.
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${source.file}, page ${source.page}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lightbox-inner" ref={box}>
        <button ref={closeBtn} className="lightbox-close" onClick={onClose} aria-label="Close page"><Close size={18} /><span>Close</span></button>
        <div className="lightbox-page">
          {doc ? <PdfPage docKey={source.docId} src={doc.url || doc.data} pageIndex={source.pageIndex} width={width} label={`${source.file}, page ${source.page}`} />
            : <p className="muted" style={{ padding: 20, color: '#555' }}>This file was removed from the library.</p>}
        </div>
        <div className="lightbox-side">
          <span className="kicker">The source</span>
          <h3>Page {source.page}</h3>
          <span className="chip" style={{ width: 'fit-content', maxWidth: '100%' }}><Files size={14} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{source.file}</span></span>
          {source.section && <p className="muted" style={{ margin: 0, fontSize: 14 }}>{source.section}</p>}
          <blockquote dir="auto">{source.text}</blockquote>
          <p className="muted" style={{ fontSize: 13, margin: 0 }}>This is the passage the answer was written from. The full page is shown exactly as it appears in the PDF.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
