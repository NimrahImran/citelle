import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// The home hero: a reading room floating on a dusk lake, drawn with Three.js (WebGL).
//
// Layers, back to front, at real depths so the camera's movement gives true parallax:
//   lake + mountains (z -30)  water ripples and drifting mist are added in a shader
//   the word CITELLE (z -10)  partly hidden behind the room, like a magazine cover
//   the room (z 0)            floats up and down and turns slightly towards the pointer
//   its reflection (z 0)      the same picture mirrored under the waterline, rippled and tinted;
//                             it moves opposite to the room, as a real reflection does
//   warm glow + light motes   light from the room on the water, and specks of light in the air
//
// The reflection is the idea of the product: every answer is mirrored by the source it came from.

const BG_HORIZON = 0.69; // where the water starts in hero-background.webp, measured from the top
const ROOM_ASPECT = 1336 / 886;

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
`;

const BG_FRAG = /* glsl */ `
  uniform sampler2D map; uniform float uTime; uniform float uHorizon; uniform float uMotion;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    vec2 uv = vUv;
    float below = uHorizon - vUv.y;            // > 0 on the water
    float k = clamp(below / uHorizon, 0.0, 1.0);
    if (below > 0.0) {
      float t = uTime * uMotion;
      uv.x += (sin(vUv.y * 260.0 + t * 1.3) * 0.0011 + sin(vUv.y * 95.0 - t * 0.7) * 0.0008) * (0.25 + k);
      uv.y += sin(vUv.x * 36.0 + t * 0.9) * 0.0005 * k;
    }
    vec3 col = texture2D(map, uv).rgb;
    if (below > 0.0) {
      float t = uTime * uMotion;
      float glint = pow(max(0.0, sin(vUv.x * 700.0 + vUv.y * 2600.0 + t * 2.4)), 40.0) * noise(vec2(vUv.x * 40.0, vUv.y * 260.0 + t * 0.4));
      col += vec3(1.0, 0.78, 0.74) * glint * 0.22 * k;
    }
    // mist rolling along the far shore
    float d = vUv.y - uHorizon;
    float band = smoothstep(-0.02, 0.05, d) * (1.0 - smoothstep(0.08, 0.26, d));
    float m = fbm(vec2(vUv.x * 3.2 + uTime * 0.015 * uMotion, vUv.y * 9.0 - uTime * 0.01 * uMotion));
    col = mix(col, vec3(0.97, 0.74, 0.78), band * smoothstep(0.35, 0.85, m) * 0.32);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const ROOM_FRAG = /* glsl */ `
  uniform sampler2D map; uniform float uReveal; uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(map, vUv);
    // rises out of the water on load: revealed from the bottom up with a soft edge
    float edge = smoothstep(vUv.y - 0.08, vUv.y, uReveal * 1.1);
    float breathe = 1.0 + 0.035 * sin(uTime * 1.3);   // the lamp light breathes very slightly
    gl_FragColor = vec4(c.rgb * breathe, c.a * edge);
    #include <colorspace_fragment>
  }
`;

const REFL_FRAG = /* glsl */ `
  uniform sampler2D map; uniform float uTime; uniform float uReveal; uniform float uMotion;
  varying vec2 vUv;
  void main() {
    float d = 1.0 - vUv.y;                     // 0 at the waterline, 1 at the far end
    float t = uTime * uMotion;
    vec2 uv = vec2(vUv.x, d);                  // mirrored: the room's bottom touches the waterline
    uv.x += (sin(d * 46.0 - t * 2.0) * 0.0032 + sin(d * 17.0 + t * 1.1) * 0.0024) * (0.2 + d * 1.3);
    uv.y += sin(vUv.x * 30.0 + t * 1.5) * 0.004 * d;
    vec4 c = texture2D(map, uv);
    vec4 c2 = texture2D(map, uv + vec2(0.0, 0.012 + d * 0.02));   // cheap vertical smear
    c = mix(c, c2, 0.5);
    float streaks = 0.82 + 0.18 * sin(vUv.y * 420.0 + t * 3.0 + sin(vUv.x * 12.0) * 2.0);
    vec3 water = vec3(0.36, 0.2, 0.33);
    vec3 col = mix(c.rgb * 1.08, water, 0.12 + d * 0.38) * streaks;
    float a = c.a * (1.0 - smoothstep(0.05, 0.95, d)) * 0.86 * uReveal;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const GLOW_FRAG = /* glsl */ `
  uniform float uTime; uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5; p.y *= 3.2;
    float g = exp(-dot(p, p) * 9.0);
    float pulse = 0.85 + 0.15 * sin(uTime * 0.9);
    gl_FragColor = vec4(vec3(1.0, 0.66, 0.48) * g * pulse * uAlpha, g * pulse * uAlpha);
  }
`;

const DUST_VERT = /* glsl */ `
  uniform float uTime; uniform float uH; uniform float uMotion; uniform float uScale;
  attribute float aSize; attribute float aSpeed; attribute float aPhase;
  varying float vFade;
  void main() {
    vec3 p = position;
    float t = uTime * uMotion;
    p.y = mod(p.y + t * aSpeed + uH * 0.5, uH) - uH * 0.5;
    p.x += sin(t * 0.3 + aPhase) * 0.35;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale / -mv.z;
    vFade = 0.55 + 0.45 * sin(t * 1.7 + aPhase * 3.0);
  }
`;
const DUST_FRAG = /* glsl */ `
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vec3(1.0, 0.78, 0.72) * a, a * vFade * 0.8);
  }
`;

function makeWordTexture(THREE, word) {
  // Tall, solid letters with a soft metallic fade (light at the top, dusk-pink lower down), like
  // lettering cut from brushed metal. Drawn once to a canvas and used as a texture.
  const fs = 520;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `400 ${fs}px Anton`;
  const spacing = fs * 0.045;
  const widths = [...word].map((ch) => ctx.measureText(ch).width);
  const textW = widths.reduce((a, b) => a + b, 0) + spacing * (word.length - 1);
  const pad = 30;
  c.width = Math.ceil(textW + pad * 2);
  c.height = Math.ceil(fs * 1.16);
  ctx.font = `400 ${fs}px Anton`;
  ctx.textBaseline = 'alphabetic';
  const base = fs * 1.06;
  const top = base - fs * 0.86;
  const g = ctx.createLinearGradient(0, top, 0, base);
  // dusk colours from the palette: mist pink at the top, coral, then wine
  g.addColorStop(0, '#FBE3E0');
  g.addColorStop(0.32, '#F0B9B4');
  g.addColorStop(0.68, '#D9837C');
  g.addColorStop(1, '#9C4D5E');
  // a faint dark edge keeps the letters crisp against a bright sky
  ctx.shadowColor = 'rgba(48, 28, 47, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = g;
  let x = pad;
  [...word].forEach((ch, i) => { ctx.fillText(ch, x, base); x += widths[i] + spacing; });
  // a thin highlight along the top of each letter
  ctx.shadowColor = 'transparent';
  ctx.globalCompositeOperation = 'source-atop';
  const shine = ctx.createLinearGradient(0, top, 0, top + fs * 0.08);
  shine.addColorStop(0, 'rgba(255,240,236,0.7)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, top - 4, c.width, fs * 0.08 + 4);
  ctx.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, aspect: c.width / c.height };
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

async function start(THREE, host, { reduced, onReady }) {
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x040511, 1);
  host.appendChild(renderer.domElement);
  renderer.domElement.style.opacity = '0';
  renderer.domElement.style.transition = 'opacity 1.2s ease';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  const D = 20;
  const vh = (dist) => 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;

  const loader = new THREE.TextureLoader();
  const load = (url) => loader.loadAsync(url).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const [bgTex, roomTex] = await Promise.all([load('/media/hero-background.webp'), load('/media/hero-room.webp')]);
  try { await document.fonts.load('400 200px Anton'); } catch { /* falls back to Impact */ }
  const word = makeWordTexture(THREE, 'CITELLE');

  const plane = new THREE.PlaneGeometry(1, 1);
  const motion = reduced ? 0 : 1;
  const uTime = { value: 0 };

  const bg = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: BG_FRAG,
    uniforms: { map: { value: bgTex }, uTime, uHorizon: { value: 1 - BG_HORIZON }, uMotion: { value: motion } },
  }));
  bg.position.z = -30;
  scene.add(bg);

  const wordMat = new THREE.MeshBasicMaterial({ map: word.tex, transparent: true, depthWrite: false, opacity: 0 });
  const wordMesh = new THREE.Mesh(plane, wordMat);
  wordMesh.position.z = -10;
  scene.add(wordMesh);

  const uReveal = { value: reduced ? 1 : 0 };
  const glow = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uAlpha: { value: 0 } },
  }));
  glow.position.z = -0.2;
  scene.add(glow);

  const refl = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: REFL_FRAG, transparent: true, depthWrite: false,
    uniforms: { map: { value: roomTex }, uTime, uReveal, uMotion: { value: motion } },
  }));
  refl.position.z = -0.1;
  scene.add(refl);

  const room = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: ROOM_FRAG, transparent: true, depthWrite: false,
    uniforms: { map: { value: roomTex }, uReveal, uTime },
  }));
  scene.add(room);

  // light motes drifting up through the scene
  const N = reduced ? 0 : mobile ? 60 : 150;
  const dustGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), size = new Float32Array(N), speed = new Float32Array(N), phase = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 16;
    pos[i * 3 + 2] = -12 + Math.random() * 20;
    size[i] = 0.025 + Math.random() * 0.085; // world units
    speed[i] = 0.08 + Math.random() * 0.28;
    phase[i] = Math.random() * 6.28;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  dustGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const uScale = { value: 1 };
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime, uH: { value: 16 }, uMotion: { value: motion }, uScale },
  }));
  scene.add(dust);

  // ---------------------------------------------------------------- layout
  const L = { roomX: 0, roomY: 0, roomH: 1, waterY: 0, H0: 1, lookY: 0, portrait: false };
  function layout() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const portrait = w / h < 0.95;
    L.portrait = portrait;
    uScale.value = (h * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360)); // world units to pixels

    // background: cover the view (with margin for parallax) and put the horizon where we want it
    const Hb = vh(D + 30), Wb = Hb * camera.aspect;
    const ia = 1536 / 1024, m = 1.12;
    let pw, ph;
    if (Wb / Hb > ia) { pw = Wb * m; ph = pw / ia; } else { ph = Hb * m; pw = ph * ia; }
    bg.scale.set(pw, ph, 1);
    const targetHorizon = portrait ? 0.5 : 0.62;
    let y = (0.5 - targetHorizon) * Hb - (0.5 - BG_HORIZON) * ph;
    const slack = (ph - Hb) / 2;
    bg.position.y = Math.max(-slack, Math.min(slack, y));

    // room on the water
    const H0 = vh(D), W0 = H0 * camera.aspect;
    L.H0 = H0;
    const rw = portrait ? Math.min(W0 * 0.86, H0 * 0.44) : Math.min(W0 * 0.4, H0 * 0.76);
    const rh = rw / ROOM_ASPECT;
    const bottomFromTop = portrait ? 0.56 : 0.78;
    const by = (0.5 - bottomFromTop) * H0;
    L.roomH = rh;
    // On wide screens the room sits a little right of centre, so the text card on the left never covers it.
    const cardRight = -W0 / 2 + W0 * (Math.min(410, w * 0.42) / w);
    L.roomX = portrait ? 0 : Math.min(W0 * 0.12, Math.max(0, cardRight + rw / 2 + W0 * 0.012));
    L.roomY = by + rh / 2;
    L.waterY = by - H0 * 0.006;
    room.scale.set(rw, rh, 1);
    refl.scale.set(rw, rh, 1);
    glow.scale.set(rw * 1.9, rh * 0.75, 1);

    // the word, behind the room: as large as fits, but the room may cover at most the lower 18% of
    // the letters, and the top stays clear of the navigation bar, so CITELLE always reads clearly
    const Ht = vh(D + 10), Wt = Ht * camera.aspect;
    const roomTop = 0.5 - (by + rh) / H0;            // fraction of the screen height, from the top
    const minTop = (portrait ? 96 : 84) / h;
    const wordAspect = word.aspect;
    let wh = Math.min((0.86 * Wt) / wordAspect / Ht, (roomTop - minTop) / 0.82);
    if (portrait) wh = Math.min((0.9 * Wt) / wordAspect / Ht, Math.max(0.08, roomTop - minTop - 0.02));
    wh = Math.max(0.08, wh);
    const ww = wh * Ht * wordAspect;
    wordMesh.scale.set(ww, ww / wordAspect, 1);
    const wordCenterFromTop = portrait ? minTop + wh / 2 : Math.max(minTop + wh / 2, roomTop + 0.18 * wh - wh / 2);
    wordMesh.position.y = (0.5 - wordCenterFromTop) * Ht;
    wordMesh.position.x = L.roomX * (Ht / H0); // centred over the room
  }

  // ---------------------------------------------------------------- interaction
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { threshold: 0 });
  io.observe(host);
  const ro = new ResizeObserver(() => { layout(); if (reduced) render(0); });
  ro.observe(host);
  layout();

  const t0 = performance.now();
  let raf = 0;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function render(time) {
    const intro = reduced ? 1 : ease((time - 0.25) / 2.2);
    uTime.value = time;
    uReveal.value = intro;
    wordMat.opacity = ease((time - 0.6) / 1.8);
    glow.material.uniforms.uAlpha.value = 0.75 * intro;

    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    const sway = L.portrait ? Math.sin(time * 0.35) * 0.35 : 0;
    const scroll = Math.min(1, Math.max(0, window.scrollY / (host.clientHeight || 1)));

    // camera: arrives from further back, follows the pointer, moves in as the page scrolls
    const arrive = (1 - intro) * 3;
    camera.position.set(pointer.x * 0.9 + sway, -pointer.y * 0.45 + 0.2, D + arrive - scroll * 7);
    camera.lookAt(0, -scroll * 1.2, -10);

    // floating: the room rises and falls, its reflection does the opposite
    const float = motion * (Math.sin(time * 0.62) * 0.012 + Math.sin(time * 0.27) * 0.006) * L.H0;
    const rise = (1 - intro) * -0.05 * L.H0;
    room.position.x = L.roomX;
    refl.position.x = L.roomX;
    glow.position.x = L.roomX;
    room.position.y = L.roomY + float + rise;
    room.rotation.z = motion * Math.sin(time * 0.45) * 0.006;
    room.rotation.y = pointer.x * 0.07;
    const gap = room.position.y - L.roomH / 2 - L.waterY;
    refl.position.y = L.waterY - gap - L.roomH / 2;
    refl.rotation.y = room.rotation.y;
    refl.rotation.z = -room.rotation.z;
    glow.position.y = L.waterY;

    renderer.render(scene, camera);
  }

  let first = true;
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (!visible || document.hidden) return;
      render((performance.now() - t0) / 1000);
      if (first) { first = false; renderer.domElement.style.opacity = '1'; onReady?.(); }
      if (!reduced) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  const onVis = () => { if (!document.hidden) loop(); };
  document.addEventListener('visibilitychange', onVis);
  loop();

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('visibilitychange', onVis);
    [bgTex, roomTex, word.tex].forEach((t) => t.dispose());
    scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    renderer.dispose();
    renderer.domElement.remove();
  };
}

export default function RoomScene({ onReady }) {
  const host = useRef(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    let cleanup = () => {};
    let gone = false;
    if (!webglAvailable()) { setFallback(true); onReady?.(); return undefined; }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    Promise.resolve()
      .then(() => (gone ? null : start(THREE, host.current, { reduced, onReady })))
      .then((stop) => { if (stop) { if (gone) stop(); else cleanup = stop; } })
      .catch(() => { if (!gone) { setFallback(true); onReady?.(); } });
    return () => { gone = true; cleanup(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (fallback) return <div className="hero-fallback" role="img" aria-label="A glass reading room floating on a lake at dusk" />;
  return <div className="hero-canvas" ref={host} role="img" aria-label="A glass reading room floating on a lake at dusk, with its reflection in the water" />;
}
