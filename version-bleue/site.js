/* Atelier du Tissage — version 1 : le fil se dévide de la pelote au défilement,
   l'aiguille le mène et coud le point sous chaque titre. */
(() => {
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav ---------- */
  const nav = document.querySelector('.nav');
  const menuBtn = document.querySelector('.menu-btn');
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();
  const closeMenu = () => { nav.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.querySelector('span').textContent = 'Menu'; };
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('span').textContent = open ? 'Fermer' : 'Menu';
  });
  nav.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); } });

  /* ---------- Réservation ---------- */
  const form = document.getElementById('booking');
  const select = form.querySelector('#f-formule');
  document.querySelectorAll('[data-formule]').forEach(a => a.addEventListener('click', () => { select.value = a.dataset.formule; }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(el => {
      const field = el.closest('.field');
      const err = field.querySelector('.err');
      let msg = '';
      if (!el.value.trim()) msg = 'Ce champ est à remplir.';
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())) msg = 'Cette adresse e-mail ne semble pas complète.';
      field.classList.toggle('invalid', !!msg);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      err.textContent = msg;
      if (msg && ok) { el.focus(); ok = false; }
    });
    if (!ok) return;
    const v = id => form.querySelector(id).value.trim();
    const subject = `Demande de stage – ${v('#f-formule')}`;
    const body = ['Bonjour Fabienne,', '', `Je souhaite m'inscrire à : ${v('#f-formule')}`, `Nombre de personnes : ${v('#f-personnes')}`, `Dates souhaitées : ${v('#f-dates')}`, '', v('#f-message'), '', v('#f-nom'), v('#f-email')].join('\n');
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const sent = form.querySelector('.sent');
    sent.hidden = false;
    sent.focus();
  });

  /* ---------- Le fil ---------- */
  const layer = document.querySelector('.thread-layer');
  const ghost = layer.querySelector('.thread-ghost');
  const path = layer.querySelector('.thread-path');
  const needle = document.querySelector('.needle');
  const pelote = document.querySelector('.pelote-slot');
  const spin = document.querySelector('.pelote-spin');
  const sections = [...document.querySelectorAll('main > section:not(.hero)')];
  const endEl = document.querySelector('[data-thread-end]');
  let total = 0, samples = [], sewAt = [];
  const pageRect = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

  function build() {
    const W = doc.clientWidth, H = doc.scrollHeight;
    layer.setAttribute('width', W); layer.setAttribute('height', H); layer.setAttribute('viewBox', `0 0 ${W} ${H}`); layer.style.height = H + 'px';
    const wrap = document.querySelector('main .wrap').getBoundingClientRect();
    const m = Math.max(8, wrap.left / 2), L = m, R = W - m;
    const p = pageRect(pelote);
    const start = { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    const hero = pageRect(document.querySelector('.hero')), heroEnd = hero.y + hero.h;
    let d = `M ${start.x} ${start.y}`;
    let side = L;
    d += ` C ${start.x} ${start.y + 160}, ${L} ${heroEnd - 120}, ${L} ${heroEnd}`;
    sections.forEach((s, i) => {
      const r = pageRect(s), top = r.y;
      if (i > 0) {
        const next = side === L ? R : L;
        d += ` L ${side} ${top - 40} C ${side} ${top + 30}, ${next} ${top - 30}, ${next} ${top + 40}`;
        side = next;
      }
      if (i === sections.length - 1 && endEl) {
        const e = pageRect(endEl), y = e.y + e.h / 2;
        d += ` L ${side} ${y - 60} Q ${side} ${y}, ${side === L ? e.x - 14 : e.x + e.w + 14} ${y}`;
      } else d += ` L ${side} ${r.y + r.h - 40}`;
    });
    path.setAttribute('d', d); ghost.setAttribute('d', d);
    total = path.getTotalLength();
    path.style.strokeDasharray = `${total} ${total}`;
    samples = [];
    const N = Math.ceil(total / 6);
    for (let i = 0; i <= N; i++) { const l = (total * i) / N, pt = path.getPointAtLength(l); samples.push({ l, x: pt.x, y: pt.y }); }
    sewAt = sections.map(s => {
      const h = s.querySelector('.h2');
      const hy = h ? pageRect(h).y + pageRect(h).h : pageRect(s).y;
      const hit = samples.find(q => q.y >= hy);
      return { s, l: hit ? hit.l : total };
    });
    update();
  }
  function lengthForY(ty) { let best = 0, maxY = -Infinity; for (const q of samples) { maxY = Math.max(maxY, q.y); if (maxY <= ty) best = q.l; else break; } return best; }
  let ticking = false;
  function update() {
    ticking = false;
    if (!total) return;
    let len;
    if (reduce) len = total;
    else {
      const atEnd = scrollY + innerHeight >= doc.scrollHeight - 4;
      len = atEnd ? total : Math.max(28, lengthForY(scrollY + innerHeight * 0.62));
    }
    path.style.strokeDashoffset = String(total - len);
    const a = path.getPointAtLength(len), b = path.getPointAtLength(Math.max(0, len - 4));
    needle.style.transform = `translate(${a.x}px, ${a.y}px) rotate(${Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI}deg)`;
    const k = len / total;
    spin.style.transform = `rotate(${len * 0.6}deg) scale(${1 - k * 0.32})`;
    sewAt.forEach(({ s, l }) => s.classList.toggle('is-sewn', len >= l));
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  if (reduce) doc.classList.add('no-thread');
  addEventListener('scroll', request, { passive: true });
  let rt;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(build, 80); };
  new ResizeObserver(rebuild).observe(document.body);
  addEventListener('load', build);
  if (document.fonts) document.fonts.ready.then(build);
  build();
})();
