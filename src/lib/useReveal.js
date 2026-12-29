import { useEffect } from 'react';

// Adds the class "in" to every [data-reveal] element inside `ref` when it scrolls into view,
// which plays its entrance animation once. Set style={{ '--d': n }} to stagger siblings.
export function useReveal(ref, deps = []) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const els = root.querySelectorAll('[data-reveal]:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return undefined; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

// Tilts an element towards the pointer in 3D, setting --rx / --ry (degrees) on it.
export function useTilt(ref, { max = 10, base = { x: 0, y: 0 } } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(hover: none)').matches) return undefined;
    const set = (x, y) => { el.style.setProperty('--rx', `${base.x + y}deg`); el.style.setProperty('--ry', `${base.y + x}deg`); };
    set(0, 0);
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 2;
      const y = ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 2;
      set(Math.max(-1, Math.min(1, x)) * max, Math.max(-1, Math.min(1, y)) * -max * 0.6);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
