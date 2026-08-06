/* ============================================================================
   experimental.js — the ground, the reveals, and the chip-and-curtain nav,
   as vanilla JS. Mirrors the mechanics of the main app's ground.ts / Nav.tsx:

     - ONE reading line at innerHeight * 0.42 decides which section is current
     - a fixed backdrop holds the register; sections wear alias classes
     - the chip appears once the cold open is 55% behind you
     - on a chapter change the chip label rolls once, film-credit style, 240ms
     - click the chip (or press C) for the curtain; Esc closes it

   No dependencies, no build step. Edit freely.
   ========================================================================== */
(() => {
  'use strict';

  const reduced = () =>
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- ground colours per register (mirrors --g-* tokens) ---------------- */
  const GROUND = { open: '#0D0D13', dark: '#17171F', light: '#EDEDEA', warm: '#F6F1EA', mid: '#D6D5D0' };

  const backdrop = document.querySelector('.backdrop');
  const hero = document.getElementById('top');
  const sections = [...document.querySelectorAll('section[data-nav-label]')];
  const items = sections.map((el) => ({
    id: el.id,
    no: el.dataset.navNo || '',
    label: el.dataset.navLabel || '',
    reg: el.dataset.reg || 'dark',
  }));

  /* ---- derived counts: numbers on the page come from the DOM ------------- */
  const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  document.querySelectorAll('[data-count-sel]').forEach((el) => {
    const n = document.querySelectorAll(el.dataset.countSel).length;
    el.textContent = WORDS[n] || String(n);
  });

  /* ---- reveals: sec-head choreography + body/foot rise, once ------------- */
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.querySelectorAll(':scope > .sec-head, :scope > .sec-body, :scope > .sec-foot')
          .forEach((el) => el.classList.add('on'));
        io.unobserve(e.target);
      }
    },
    { threshold: 0.18 }
  );
  sections.forEach((s) => io.observe(s));

  /* hero entrance: one beat after paint, or instantly under reduced motion */
  const heroHead = hero && hero.querySelector('.hero-head');
  if (heroHead) {
    if (reduced()) heroHead.classList.add('on');
    else setTimeout(() => heroHead.classList.add('on'), 140);
  }

  /* ---- the ground: one measurement per scroll frame ---------------------- */
  let line = null;    // id of the section owning the reading line
  let shown = false;  // is the cold open behind us
  let raf = 0;

  const registerOf = () => {
    if (!line) return 'open';
    const it = items.find((i) => i.id === line);
    return (it && it.reg) || 'dark';
  };

  const applyRegister = () => {
    const reg = registerOf();
    if (backdrop) backdrop.dataset.reg = reg;
    document.documentElement.style.backgroundColor = GROUND[reg] || GROUND.dark;
    if (chip) chip.dataset.reg = reg;
    const curtain = document.querySelector('.curtain');
    if (curtain) curtain.dataset.reg = reg;
  };

  const measure = () => {
    raf = 0;
    let next = null;
    for (const it of items) {
      const el = document.getElementById(it.id);
      if (el && el.getBoundingClientRect().top <= innerHeight * 0.42) next = it.id;
    }
    const nextShown = scrollY > (hero ? hero.offsetHeight : 600) * 0.55;
    if (next !== line) {
      const prev = items.find((i) => i.id === line) || null;
      line = next;
      roll(prev);
      applyRegister();
    }
    if (nextShown !== shown) {
      shown = nextShown;
      if (chip) chip.dataset.shown = shown ? '1' : '0';
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    const prog = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    if (mark) mark.style.left = (prog * 100).toFixed(2) + '%';
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };

  /* ---- the chip ----------------------------------------------------------- */
  let chip = null, film = null, mark = null, rollT = 0;

  const lineHTML = (it) =>
    `<span class="chip-no num">${it.no}</span>` +
    `<span class="chip-sep" aria-hidden="true">·</span>` +
    `<span class="chip-name">${it.label}</span>`;

  const roll = (prev) => {
    if (!chip || !film) return;
    const cur = items.find((i) => i.id === line);
    if (!cur) { chip.dataset.shown = '0'; return; }
    chip.setAttribute('aria-label', `Chapter ${cur.no}, ${cur.label}. Open chapters`);
    if (!prev || prev.id === cur.id || reduced()) {
      film.innerHTML = `<span class="chip-line" aria-hidden="true">${lineHTML(cur)}</span>`;
      return;
    }
    film.innerHTML =
      `<span class="chip-line chip-out" aria-hidden="true">${lineHTML(prev)}</span>` +
      `<span class="chip-line chip-in" aria-hidden="true">${lineHTML(cur)}</span>`;
    clearTimeout(rollT);
    rollT = setTimeout(() => {
      film.innerHTML = `<span class="chip-line" aria-hidden="true">${lineHTML(cur)}</span>`;
    }, 260);
  };

  /* ---- the curtain --------------------------------------------------------- */
  let open = false;

  const closeCurtain = () => {
    open = false;
    const c = document.querySelector('.curtain');
    if (c) c.remove();
    if (chip) chip.setAttribute('aria-expanded', 'false');
  };

  const openCurtain = () => {
    if (open) return;
    open = true;
    const reg = registerOf();
    const c = document.createElement('div');
    c.className = 'curtain';
    c.dataset.reg = reg;
    c.setAttribute('role', 'dialog');
    c.setAttribute('aria-modal', 'true');
    const inner = document.createElement('div');
    inner.className = 'curtain-inner';
    for (const it of items) {
      const a = document.createElement('a');
      a.href = `#${it.id}`;
      a.className = 'curow';
      a.dataset.cur = it.id === line ? '1' : '0';
      a.innerHTML =
        `<span class="curow-no num">${it.no}</span>` +
        `<span class="curow-name">${it.label}</span>` +
        `<span class="curow-arc" style="background:${GROUND[it.reg] || GROUND.dark}" aria-hidden="true"></span>`;
      a.addEventListener('click', closeCurtain);
      inner.appendChild(a);
    }
    const close = document.createElement('button');
    close.className = 'curtain-close eyebrow';
    close.textContent = 'Close · Esc';
    close.addEventListener('click', closeCurtain);
    inner.appendChild(close);
    c.appendChild(inner);
    c.addEventListener('click', (e) => { if (e.target === c) closeCurtain(); });
    document.body.appendChild(c);
    if (chip) chip.setAttribute('aria-expanded', 'true');
    const cur = inner.querySelector('[data-cur="1"]');
    if (cur) cur.focus();
  };

  const buildChip = () => {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Chapters');
    chip = document.createElement('button');
    chip.className = 'chip';
    chip.dataset.reg = 'open';
    chip.dataset.shown = '0';
    chip.setAttribute('aria-haspopup', 'dialog');
    chip.setAttribute('aria-expanded', 'false');
    film = document.createElement('span');
    film.className = 'chip-film';
    const arc = document.createElement('span');
    arc.className = 'chip-arc';
    arc.setAttribute('aria-hidden', 'true');
    mark = document.createElement('span');
    mark.className = 'chip-mark';
    arc.appendChild(mark);
    chip.appendChild(film);
    chip.appendChild(arc);
    chip.addEventListener('click', openCurtain);
    nav.appendChild(chip);
    document.body.appendChild(nav);
  };

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCurtain();
    if ((e.key === 'c' || e.key === 'C') && !open && shown &&
        !(e.target && e.target.closest && e.target.closest('input,textarea'))) openCurtain();
  });

  buildChip();
  measure();
  applyRegister();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
})();
