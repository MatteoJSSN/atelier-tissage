// Pelote de laine en 3D : brins enroulés, aiguilles en bois, duvet qui flotte dans la lumière.
// On la fait tourner à la souris ou au doigt ; elle se déroule doucement au défilement.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const host = document.querySelector('[data-pelote3d]');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fail() { document.documentElement.classList.add('no-webgl'); }

try {
  const probe = document.createElement('canvas');
  if (!host || !(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
  start();
} catch (e) { fail(); }

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.15, 6.4);

  // Lumière de lampe : une clé miel, un contre-jour rose, un fond chocolat
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x2b1d18, 0.6));
  const key = new THREE.DirectionalLight(0xfff0e4, 2.4); key.position.set(-3, 3.5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xf6c2cc, 1.6); rim.position.set(3.5, 1.2, -3); scene.add(rim);
  const fill = new THREE.PointLight(0xffd9a8, 4, 12); fill.position.set(2, -2, 3); scene.add(fill);

  const ball = new THREE.Group();
  scene.add(ball);

  // ---- la pelote : un cœur et des dizaines de brins enroulés ----
  const R = 1.05;
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.97, 64, 64),
    new THREE.MeshPhysicalMaterial({ color: 0x7c3242, roughness: 1, sheen: 1, sheenColor: 0xffc0c4, sheenRoughness: 0.7 })
  );
  ball.add(core);

  // laine vieux rose : des écheveaux de brins parallèles, enroulés dans tous les sens
  const palettes = [
    { color: 0xb8606f, sheen: 0xffd6dc },
    { color: 0xcf8590, sheen: 0xffe4e6 },
    { color: 0x9c4757, sheen: 0xffc8d0 },
  ];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const buckets = [[], [], []];
  const BUNDLES = 26, PER = 11;
  for (let b = 0; b < BUNDLES; b++) {
    const axis = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(axis.x) > 0.9) u.set(0, 1, 0);
    u.cross(axis).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u);
    const layer = R + 0.012 + (b / BUNDLES) * 0.06;
    const tone = b % 7 === 3 ? 2 : (b % 2);
    for (let k = 0; k < PER; k++) {
      const off = (k - PER / 2) * 0.052;           // brins côte à côte
      const pts = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const r = Math.sqrt(Math.max(0.05, layer * layer - off * off));
        const p = u.clone().multiplyScalar(Math.cos(a) * r).add(v.clone().multiplyScalar(Math.sin(a) * r)).add(axis.clone().multiplyScalar(off));
        pts.push(p.setLength(layer + Math.sin(a * 5 + k) * 0.004));
      }
      buckets[tone].push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 128, 0.024, 5, true));
    }
  }
  buckets.forEach((geos, i) => {
    const { color, sheen } = palettes[i];
    const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 1, sheenColor: sheen, sheenRoughness: 0.5 }));
    geos.forEach(g => g.dispose());
    ball.add(mesh);
  });

  // le fil libre qui s'échappe de la pelote
  const looseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, -0.98, 0.35), new THREE.Vector3(0.7, -1.35, 0.6),
    new THREE.Vector3(0.4, -1.75, 0.9), new THREE.Vector3(-0.2, -2.1, 0.7), new THREE.Vector3(-0.6, -2.8, 0.4),
  ]);
  const loose = new THREE.Mesh(new THREE.TubeGeometry(looseCurve, 80, 0.026, 6), new THREE.MeshPhysicalMaterial({ color: 0xb8606f, roughness: 0.92, sheen: 1, sheenColor: 0xffd6dc }));
  scene.add(loose);

  // ---- deux aiguilles à tricoter en bois piquées dans la pelote ----
  const wood = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.55, metalness: 0.05 });
  const knob = new THREE.MeshStandardMaterial({ color: 0x6b3b2a, roughness: 0.5 });
  function needle(rotZ, rotX, offset) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 24), wood);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 24), wood);
    tip.position.y = -1.64; tip.rotation.x = Math.PI;
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 24), knob);
    end.position.y = 1.6;
    g.add(shaft, tip, end);
    g.rotation.set(rotX, 0, rotZ);
    g.position.set(offset, 0.35, 0.1);
    return g;
  }
  ball.add(needle(-0.55, 0.25, 0.25), needle(-0.85, -0.35, 0.05));

  // ---- duvet de laine qui flotte dans la lumière ----
  const fluffTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,236,210,1)'); g.addColorStop(0.35, 'rgba(255,220,180,.45)'); g.addColorStop(1, 'rgba(255,220,180,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const N = 140, fp = new Float32Array(N * 3), fs = new Float32Array(N);
  for (let i = 0; i < N; i++) { fp[i * 3] = (rnd() - 0.5) * 7; fp[i * 3 + 1] = (rnd() - 0.5) * 5; fp[i * 3 + 2] = (rnd() - 0.5) * 3 - 0.5; fs[i] = 0.2 + rnd(); }
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fluff = new THREE.Points(fgeo, new THREE.PointsMaterial({ size: 0.07, map: fluffTex, transparent: true, depthWrite: false, opacity: 0.8, blending: THREE.AdditiveBlending, color: 0xffd9b0 }));
  scene.add(fluff);

  // ---- interaction : tirer pour faire tourner, avec élan ----
  let vx = 0, vy = 0.004, dragging = false, lx = 0, ly = 0, tiltX = 0, tiltY = 0, mx = 0, my = 0;
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); host.classList.add('is-grabbing'); host.classList.add('was-touched'); });
  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    vy = (e.clientX - lx) * 0.006; vx = (e.clientY - ly) * 0.004;
    lx = e.clientX; ly = e.clientY;
  });
  const up = () => { dragging = false; host.classList.remove('is-grabbing'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 7.6 : 6.4;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) loop(); }).observe(host);

  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    const scrollK = Math.min(1, scrollY / (innerHeight * 0.9));
    if (!dragging) { vy += (0.004 - vy) * 0.03; vx *= 0.94; }
    ball.rotation.y += vy + scrollK * 0.01;
    ball.rotation.x = THREE.MathUtils.clamp(ball.rotation.x + vx, -0.8, 0.8);
    // lampe qui suit la souris, amortie comme un ressort
    tiltX += (my * 0.25 - tiltX) * 0.05; tiltY += (mx * 0.35 - tiltY) * 0.05;
    scene.rotation.x = tiltX; scene.rotation.y = tiltY;
    ball.position.y = Math.sin(t * 0.8) * 0.05 - scrollK * 0.5;
    loose.position.y = ball.position.y;
    const p = fgeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      p[i * 3 + 1] += 0.0016 * fs[i];
      p[i * 3] += Math.sin(t * 0.4 + i) * 0.0008;
      if (p[i * 3 + 1] > 2.6) p[i * 3 + 1] = -2.6;
    }
    fgeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  let running = false;
  function loop() {
    if (running) return; running = true;
    const tick = () => { if (!visible || reduce) { running = false; return; } frame(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  frame();
  host.classList.add('is-ready');
  if (!reduce) loop();
}
