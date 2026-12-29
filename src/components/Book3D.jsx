import { useRef } from 'react';
import { useTilt } from '../lib/useReveal.js';

// The Neural Ink cover: the same artwork as page 1 of the PDF.
export function Cover() {
  return <img className="cover-img" src="/media/cover.webp" alt="Neural Ink by Nimra Imran: cover" width="768" height="960" draggable="false" />;
}

// A real 3D book: front cover, spine, page edges and back, turning towards the pointer.
export default function Book3D() {
  const ref = useRef(null);
  useTilt(ref, { max: 12, base: { x: 5, y: -20 } });
  return (
    <div className="book3d-stage">
      <div className="book3d" ref={ref} role="img" aria-label="The Neural Ink book">
        <div className="front"><Cover /><i className="gloss" /></div>
        <div className="spine"><span>Neural Ink · Nimra Imran</span></div>
        <div className="edge" />
        <div className="top" />
        <div className="back" />
      </div>
    </div>
  );
}
