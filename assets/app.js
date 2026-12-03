/* Atelier du Tissage — interactions : nav, halo de lampe, fil qui court, métier à tisser, échantillons, réservation */
(() => {
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Nav ---------- */
  const nav = document.querySelector('.nav');
  const menuBtn = document.querySelector('.menu-btn');
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('span').textContent = open ? 'Fermer' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Halo de lampe (souris) ---------- */
  const lamp = document.querySelector('.lamp');
  if (fine && !reduce && lamp) {
    let tx = innerWidth * 0.7, ty = innerHeight * 0.3, cx = tx, cy = ty, raf = 0;
    const step = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      lamp.style.setProperty('--lx', cx + 'px'); lamp.style.setProperty('--ly', cy + 'px');
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
  }

  /* ---------- Apparition douce des blocs ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(el => reduce ? el.classList.add('is-in') : io.observe(el));

  /* ---------- Tissages générés (échantillons des formules) ---------- */
  const plaids = {
    indigo: { warp: ['#3f5f86', '#3f5f86', '#e6b25e', '#3f5f86', '#22344d', '#22344d', '#f4e7d7', '#3f5f86'], weft: ['#3f5f86', '#22344d', '#3f5f86', '#e6b25e', '#3f5f86', '#f4e7d7', '#22344d', '#3f5f86'] },
    plaid: { warp: ['#7b6a55', '#7b6a55', '#f4e7d7', '#5e5a3c', '#7b6a55', '#e6b25e', '#7b6a55', '#5e5a3c'], weft: ['#7b6a55', '#5e5a3c', '#7b6a55', '#f4e7d7', '#7b6a55', '#7b6a55', '#e6b25e', '#5e5a3c'] },
    rouille: { warp: ['#b8603a', '#c8743f', '#b8603a', '#9aa46a', '#b8603a', '#a8323a', '#c8743f', '#b8603a'], weft: ['#c8743f', '#b8603a', '#4f5b35', '#b8603a', '#c8743f', '#a8323a', '#b8603a', '#c8743f'] },
  };
  function drawPlaid(canvas, p) {
    const dpr = Math.min(devicePixelRatio, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const x = canvas.getContext('2d'); x.scale(dpr, dpr);
    const s = 7;
    for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) {
      const over = (i + j) % 4 < 2; // sergé 2/2
      x.fillStyle = over ? p.warp[Math.floor(i / 3) % p.warp.length] : p.weft[Math.floor(j / 3) % p.weft.length];
      x.fillRect(i * s, j * s, s, s);
      x.fillStyle = over ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.10)';
      over ? x.fillRect(i * s + 1, j * s, 1.5, s) : x.fillRect(i * s, j * s + 1, s, 1.5);
    }
  }
  const weaves = [...document.querySelectorAll('[data-plaid]')];
  const paintWeaves = () => weaves.forEach(c => drawPlaid(c, plaids[c.dataset.plaid]));
  paintWeaves();

  /* ---------- Le métier à tisser interactif ---------- */
  const loomCanvas = document.getElementById('loom');
  const W = 500, H = 400, TOP = 70, BOTTOM = 352, LEFT = 52, RIGHT = 448, WARPS = 30, ROW = 15;
  const MAX_ROWS = Math.floor((BOTTOM - TOP - 40) / ROW);
  let rows = [{ c: '#3f5f86' }, { c: '#3f5f86' }, { c: '#e6b25e' }];
  let colour = '#c8743f', anim = null;
  const lx = loomCanvas.getContext('2d');
  const msg = document.querySelector('.loom-msg');
  const sizeLoom = () => { const dpr = Math.min(devicePixelRatio, 2); loomCanvas.width = W * dpr; loomCanvas.height = H * dpr; lx.setTransform(dpr, 0, 0, dpr, 0, 0); drawLoom(); };

  function warpX(i) { return LEFT + 10 + i * ((RIGHT - LEFT - 20) / (WARPS - 1)); }
  function drawLoom(progress = 1, dir = 1) {
    const x = lx;
    x.clearRect(0, 0, W, H);
    // ensouples en bois
    const beam = (y) => { const g = x.createLinearGradient(0, y - 12, 0, y + 12); g.addColorStop(0, '#a07150'); g.addColorStop(0.5, '#c99a6b'); g.addColorStop(1, '#7a5238'); x.fillStyle = g; x.beginPath(); x.roundRect(LEFT - 26, y - 12, RIGHT - LEFT + 52, 24, 12); x.fill(); };
    // fils de chaîne
    for (let i = 0; i < WARPS; i++) {
      x.strokeStyle = 'rgba(244,231,215,.85)'; x.lineWidth = 2.2;
      x.beginPath(); x.moveTo(warpX(i), TOP); x.lineTo(warpX(i), BOTTOM); x.stroke();
    }
    // rangs tissés, du bas vers le haut
    const n = rows.length;
    for (let r = 0; r < n; r++) {
      const y = BOTTOM - 14 - (r + 1) * ROW;
      const last = r === n - 1;
      const clipW = last ? (RIGHT - LEFT) * progress : RIGHT - LEFT;
      x.save();
      x.beginPath();
      if (dir > 0 || !last) x.rect(LEFT, y, clipW, ROW); else x.rect(RIGHT - clipW, y, clipW, ROW);
      x.clip();
      x.fillStyle = rows[r].c; x.fillRect(LEFT, y + 1, RIGHT - LEFT, ROW - 2);
      // texture de laine
      x.fillStyle = 'rgba(255,255,255,.10)';
      for (let k = 0; k < 30; k++) x.fillRect(LEFT + ((k * 53 + r * 31) % (RIGHT - LEFT)), y + 2 + (k % 3) * 2.5, 9, 1.2);
      // la chaîne passe dessus un fil sur deux
      for (let i = 0; i < WARPS; i++) if ((i + r) % 2 === 0) {
        x.fillStyle = '#efe0cc'; x.beginPath(); x.roundRect(warpX(i) - 2.4, y, 4.8, ROW, 2.4); x.fill();
        x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(warpX(i) + 1.2, y + 1, 1.2, ROW - 2);
      }
      x.restore();
    }
    beam(TOP - 14); beam(BOTTOM + 2);
    // le peigne (ros)
    const reedY = BOTTOM - 14 - (n + 1) * ROW - 18;
    x.fillStyle = 'rgba(160,113,80,.9)'; x.fillRect(LEFT - 8, reedY, RIGHT - LEFT + 16, 5);
    // la navette pendant son passage
    if (anim) {
      const y = BOTTOM - 14 - n * ROW + ROW / 2;
      const sx = dir > 0 ? LEFT + (RIGHT - LEFT) * progress : RIGHT - (RIGHT - LEFT) * progress;
      x.save(); x.translate(sx, y);
      const g = x.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#d8ab78'); g.addColorStop(1, '#8a5a3b');
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 34, 7.5, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = rows[n - 1].c; x.beginPath(); x.roundRect(-12, -3.5, 24, 7, 3); x.fill();
      x.restore();
    }
  }
  function throwShuttle() {
    if (anim) return;
    if (rows.length >= MAX_ROWS) { rows = []; drawLoom(); }
    rows.push({ c: colour });
    const dir = rows.length % 2 ? 1 : -1;
    const t0 = performance.now(), dur = reduce ? 1 : 750;
    anim = true;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      drawLoom(e, dir);
      if (k < 1) requestAnimationFrame(tick); else { anim = null; drawLoom(); updateMsg(); }
    };
    requestAnimationFrame(tick);
  }
  function updateMsg() {
    const n = rows.length;
    msg.textContent = n >= MAX_ROWS ? 'Votre premier tissage est fini ! Bravo.'
      : n >= 12 ? 'Joli motif ! À l’atelier, on le fait sur un vrai métier.'
      : n >= 6 ? 'Ça prend forme… encore quelques rangs ?' : '';
  }
  document.querySelectorAll('.swatch').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach(s => s.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true'); colour = b.dataset.c;
  }));
  document.getElementById('shuttle').addEventListener('click', throwShuttle);
  document.getElementById('unweave').addEventListener('click', () => { if (anim) return; rows = []; drawLoom(); updateMsg(); });
  loomCanvas.addEventListener('click', throwShuttle);
  sizeLoom();

  /* ---------- Réservation : e-mail pré-rempli ---------- */
  const form = document.getElementById('booking');
  const select = form.querySelector('#f-formule');
  document.querySelectorAll('[data-formule]').forEach(a => a.addEventListener('click', () => { select.value = a.dataset.formule; }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(el => {
      const field = el.closest('.field'), err = field.querySelector('.err');
      let m = '';
      if (!el.value.trim()) m = 'Ce champ est à remplir.';
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())) m = 'Cette adresse e-mail ne semble pas complète.';
      field.classList.toggle('invalid', !!m); el.setAttribute('aria-invalid', m ? 'true' : 'false'); err.textContent = m;
      if (m && ok) { el.focus(); ok = false; }
    });
    if (!ok) return;
    const v = id => form.querySelector(id).value.trim();
    const body = ['Bonjour Fabienne,', '', `Je souhaite m'inscrire à : ${v('#f-formule')}`, `Nombre de personnes : ${v('#f-personnes')}`, `Dates souhaitées : ${v('#f-dates')}`, '', v('#f-message'), '', v('#f-nom'), v('#f-email')].join('\n');
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Demande de stage – ' + v('#f-formule'))}&body=${encodeURIComponent(body)}`;
    const sent = form.querySelector('.sent'); sent.hidden = false; sent.focus();
  });

  /* ---------- Le fil qui court de la pelote jusqu'au bouton d'envoi ---------- */
  const layer = document.querySelector('.thread-layer');
  const ghost = layer.querySelector('.thread-ghost'), path = layer.querySelector('.thread-path');
  const needle = document.querySelector('.needle');
  const anchor = document.querySelector('.thread-anchor');
  const sections = [...document.querySelectorAll('main > section:not(.hero)')];
  const endEl = document.querySelector('[data-thread-end]');
  let total = 0, samples = [];
  const pr = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

  function build() {
    const Wd = doc.clientWidth, Hd = doc.scrollHeight;
    layer.setAttribute('width', Wd); layer.setAttribute('height', Hd); layer.setAttribute('viewBox', `0 0 ${Wd} ${Hd}`); layer.style.height = Hd + 'px';
    const wrapL = document.querySelector('main .wrap').getBoundingClientRect().left;
    const m = Math.max(8, wrapL / 2), L = m, R = Wd - m;
    const a = pr(anchor), s0 = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    const hero = pr(document.querySelector('.hero')), heroEnd = hero.y + hero.h;
    let side = s0.x > Wd / 2 ? R : L;
    let d = `M ${s0.x} ${s0.y} C ${s0.x} ${s0.y + 50}, ${side} ${s0.y + 20}, ${side} ${s0.y + 110} L ${side} ${heroEnd}`;
    sections.forEach((s, i) => {
      const r = pr(s);
      if (i > 0) {
        const next = side === L ? R : L;
        d += ` L ${side} ${r.y - 50} C ${side} ${r.y + 30}, ${next} ${r.y - 30}, ${next} ${r.y + 50}`;
        side = next;
      }
      if (i === sections.length - 1 && endEl) {
        const e = pr(endEl), y = e.y + e.h / 2;
        d += ` L ${side} ${y - 70} Q ${side} ${y}, ${side === L ? e.x - 14 : e.x + e.w + 14} ${y}`;
      } else d += ` L ${side} ${r.y + r.h - 50}`;
    });
    path.setAttribute('d', d); ghost.setAttribute('d', d);
    total = path.getTotalLength();
    path.style.strokeDasharray = `${total} ${total}`;
    samples = [];
    const N = Math.ceil(total / 8);
    for (let i = 0; i <= N; i++) { const l = total * i / N, p = path.getPointAtLength(l); samples.push({ l, y: p.y }); }
    update();
  }
  function lengthForY(ty) { let best = 0, maxY = -Infinity; for (const q of samples) { maxY = Math.max(maxY, q.y); if (maxY <= ty) best = q.l; else break; } return best; }
  let ticking = false, shown = 0;
  function update() {
    ticking = false; if (!total) return;
    const atEnd = scrollY + innerHeight >= doc.scrollHeight - 4;
    const target = reduce || atEnd ? total : Math.max(24, lengthForY(scrollY + innerHeight * 0.62));
    shown = reduce ? target : shown + (target - shown) * 0.18;
    path.style.strokeDashoffset = String(total - shown);
    const p1 = path.getPointAtLength(shown), p0 = path.getPointAtLength(Math.max(0, shown - 4));
    needle.style.transform = `translate(${p1.x}px, ${p1.y}px) rotate(${Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI}deg)`;
    if (Math.abs(target - shown) > 0.5) request();
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  let rt; const rebuild = () => { clearTimeout(rt); rt = setTimeout(() => { build(); paintWeaves(); }, 100); };
  new ResizeObserver(rebuild).observe(document.body);
  addEventListener('load', build);
  if (document.fonts) document.fonts.ready.then(build);
  build();
})();
