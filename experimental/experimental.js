/* ============================================================================
   experimental.js - Part Two integration for the KB fit/gap document.

   The main assessment is a compiled React app (chapters 01-09). This script
   weaves the kb-lending-experimental analysis into the SAME document:

     1. waits for the app to mount its sections
     2. fetches experimental/sections.html and inserts chapters 10-17 after
        chapter 09, before the app's closing band and footer
     3. hides the app's own chip nav and backdrop, and runs unified ones
        covering all 17 chapters (reading line at innerHeight * 0.42,
        chip after 55% of the cold open, 240ms film roll, C / Esc keys)

   The app's internals (its reveals, instruments, hash routing) are untouched.
   No dependencies, no build step. Edit freely.
   ========================================================================== */
(() => {
  'use strict';

  const reduced = () =>
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  const GROUND = { open: '#0D0D13', dark: '#17171F', light: '#EDEDEA', warm: '#F6F1EA', mid: '#D6D5D0' };

  /* register of a section, read live from its surf class (07 can change) */
  const regOf = (el) => {
    const c = el.classList;
    if (c.contains('surf-open')) return 'open';
    if (c.contains('surf-light')) return 'light';
    if (c.contains('surf-warm')) return 'warm';
    if (c.contains('surf-mid')) return 'mid';
    return 'dark';
  };

  let sections = [];   // every [data-nav-label] section, app + part two, in order
  let backdrop, chip, film, mark, hero;
  let line = null, shown = false, open = false, raf = 0, rollT = 0;

  const items = () => sections.map((el) => ({
    id: el.id, no: el.dataset.navNo || '', label: el.dataset.navLabel || '', el,
  }));

  const lineHTML = (it) =>
    `<span class="chip-no num">${it.no}</span>` +
    `<span class="chip-sep" aria-hidden="true">·</span>` +
    `<span class="chip-name">${it.label}</span>`;

  const registerOf = () => {
    if (!line) return 'open';
    const el = document.getElementById(line);
    return el ? regOf(el) : 'dark';
  };

  const applyRegister = () => {
    const reg = registerOf();
    if (backdrop) backdrop.dataset.reg = reg;
    document.documentElement.style.backgroundColor = GROUND[reg] || GROUND.dark;
    if (chip) chip.dataset.reg = reg;
    const cur = document.querySelector('.curtain[data-x2]');
    if (cur) cur.dataset.reg = reg;
  };

  /* the chip's arc: this document's own tonal journey, computed from the
     chapters so it stays true if a chapter's register ever changes */
  const paintArc = () => {
    const arc = chip && chip.querySelector('.chip-arc');
    if (!arc) return;
    const its = items();
    const n = its.length + 1; // + the cold open
    const stops = [`${GROUND.open} 0% ${(100 / n).toFixed(1)}%`];
    its.forEach((it, i) => {
      const c = GROUND[regOf(it.el)] || GROUND.dark;
      stops.push(`${c} ${((i + 1) * 100 / n).toFixed(1)}% ${((i + 2) * 100 / n).toFixed(1)}%`);
    });
    arc.style.background = `linear-gradient(90deg,${stops.join(',')})`;
  };

  const roll = (prev) => {
    if (!chip || !film) return;
    const cur = items().find((i) => i.id === line);
    if (!cur) return;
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

  const measure = () => {
    raf = 0;
    let next = null;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= innerHeight * 0.42) next = s.id;
    }
    const nextShown = scrollY > (hero ? hero.offsetHeight : 600) * 0.55;
    if (next !== line) {
      const prev = items().find((i) => i.id === line) || null;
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

  const closeCurtain = () => {
    open = false;
    const c = document.querySelector('.curtain[data-x2]');
    if (c) c.remove();
    if (chip) chip.setAttribute('aria-expanded', 'false');
  };

  const openCurtain = () => {
    if (open) return;
    open = true;
    const c = document.createElement('div');
    c.className = 'curtain';
    c.dataset.x2 = '1';
    c.dataset.reg = registerOf();
    c.setAttribute('role', 'dialog');
    c.setAttribute('aria-modal', 'true');
    const inner = document.createElement('div');
    inner.className = 'curtain-inner panel-scroll';
    for (const it of items()) {
      const a = document.createElement('a');
      a.href = `#${it.id}`;
      a.className = 'curow';
      a.dataset.cur = it.id === line ? '1' : '0';
      a.innerHTML =
        `<span class="curow-no num">${it.no}</span>` +
        `<span class="curow-name">${it.label}</span>` +
        `<span class="curow-arc" style="background:${GROUND[regOf(it.el)] || GROUND.dark}" aria-hidden="true"></span>`;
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

  const buildChrome = () => {
    backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.dataset.reg = 'open';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);

    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'All chapters');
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
    paintArc();
  };

  /* ---- part two injection -------------------------------------------------- */
  const inject = async () => {
    const res = await fetch('./experimental/sections.html');
    const htmlText = await res.text();
    const tpl = document.createElement('template');
    tpl.innerHTML = htmlText;
    const frag = tpl.content;

    /* derived counts before insertion */
    const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
    frag.querySelectorAll('[data-count-sel]').forEach((el) => {
      const n = frag.querySelectorAll(el.dataset.countSel.replace(/^#\w+\s*/, '')).length ||
                frag.querySelectorAll('.p1-card').length;
      el.textContent = WORDS[n] || String(n);
    });

    const root = document.getElementById('root');
    const foot = root.querySelector(':scope > footer.doc-foot');
    const finale = foot && foot.previousElementSibling; // the app's closing band
    const anchor = finale || foot;
    const injected = [...frag.querySelectorAll('section[data-nav-label]')];
    injected.forEach((s) => s.setAttribute('data-x2-sec', '1'));
    root.insertBefore(frag, anchor);

    /* reveals for part two only; the app choreographs its own */
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.querySelectorAll(':scope > .sec-head, :scope > .sec-body, :scope > .sec-foot')
          .forEach((el) => el.classList.add('on'));
        io.unobserve(e.target);
      }
    }, { threshold: 0.18 });
    injected.forEach((s) => io.observe(s));

    /* provenance line in the shared footer */
    const prov = foot && foot.querySelector('.doc-foot-prov');
    if (prov) {
      const span = document.createElement('span');
      span.textContent = 'Part two grounded → kb-lending-experimental @ 85e64456 · cross-checked → nCino evidence @ 55fc20fd';
      prov.appendChild(span);
    }
  };

  /* ---- boot: wait for the app, then take over the chrome ------------------- */
  const boot = async () => {
    hero = document.getElementById('top');
    await inject();
    sections = [...document.querySelectorAll('section[data-nav-label]')];
    document.body.classList.add('x2'); // switches on the CSS that hides app chrome
    buildChrome();
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCurtain();
      if ((e.key === 'c' || e.key === 'C') && !open && shown &&
          !(e.target && e.target.closest && e.target.closest('input,textarea'))) openCurtain();
    }, true);
    measure();
    applyRegister();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    /* section 07 can change its surface with the app's repo toggle */
    const s07 = document.getElementById('repo');
    if (s07) new MutationObserver(() => { paintArc(); applyRegister(); })
      .observe(s07, { attributes: true, attributeFilter: ['class'] });
  };

  const waitForApp = () => {
    if (document.getElementById('next') && document.querySelector('#root > footer.doc-foot')) { boot(); return; }
    const mo = new MutationObserver(() => {
      if (document.getElementById('next') && document.querySelector('#root > footer.doc-foot')) {
        mo.disconnect(); boot();
      }
    });
    mo.observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', waitForApp);
  } else waitForApp();
})();
