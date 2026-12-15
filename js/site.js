/* Die Bergführer – Demo · globales Verhalten */
(() => {
  const b = document.body;

  // Header: auf der Startseite Logo erst nach dem Hero einblenden
  if (b.classList.contains('is-home')) {
    const hero = document.querySelector('.hero');
    const on = () => b.classList.toggle('scrolled', scrollY > (hero ? hero.offsetHeight * 0.55 : 200));
    addEventListener('scroll', on, { passive: true }); on();
  }

  // aktiver Menüpunkt
  const here = location.pathname + location.search;
  document.querySelectorAll('.hdr nav a, .drawer a').forEach(a => {
    const h = a.getAttribute('href');
    if (h === here || (h === location.pathname && !location.search && h !== '/')) a.setAttribute('aria-current', 'page');
  });

  // Mobilmenü
  const burger = document.querySelector('.burger'), drawer = document.querySelector('.drawer');
  if (burger) burger.addEventListener('click', () => {
    const open = b.classList.toggle('nav-open');
    burger.setAttribute('aria-expanded', open);
    drawer && drawer.setAttribute('aria-hidden', !open);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && b.classList.contains('nav-open')) burger.click(); });

  // Reveal
  const rv = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('is-in'));
  setTimeout(() => rv.forEach(el => el.classList.add('is-in')), 4000);
  window.__reveal = el => el.classList.add('is-in');

  // Sprungnavigation auf Tourseiten
  const jump = document.querySelector('.jump');
  if (jump) {
    const links = [...jump.querySelectorAll('a')];
    const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const set = id => links.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-on', on);
      if (on) { const w = a.parentElement; w.scrollLeft = a.offsetLeft - w.clientWidth / 2 + a.offsetWidth / 2; }
    });
    const spy = () => {
      const y = scrollY + innerHeight * 0.3;
      let cur = secs[0];
      secs.forEach(s => { if (s.offsetTop <= y) cur = s; });
      if (cur && jump.dataset.cur !== cur.id) { jump.dataset.cur = cur.id; set(cur.id); }
    };
    addEventListener('scroll', spy, { passive: true }); spy();
  }

  // Chips in verlinkten Kacheln
  document.querySelectorAll('[data-href]').forEach(c => c.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); location.href = c.dataset.href; }));

  // Demo-Formulare (Termin-Info)
  document.querySelectorAll('form[data-demo]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    (f.closest('.nodates') || f.parentElement).classList.add('sent');
    f.querySelectorAll('input,button').forEach(x => x.disabled = true);
  }));
})();

/* ---------- v2 · 15.12.2026 ---------- */
(() => {
  const b = document.body;

  // Hauptmenü: Klick öffnet/schließt, Hover auf Maus-Geräten, Esc + Klick außerhalb schließt
  const items = [...document.querySelectorAll('.nav__item')];
  const close = except => items.forEach(i => { if (i !== except) { i.classList.remove('open'); i.querySelector('.nav__btn').setAttribute('aria-expanded', 'false'); } });
  items.forEach(i => {
    const btn = i.querySelector('.nav__btn');
    btn.addEventListener('click', e => { e.stopPropagation(); const on = !i.classList.contains('open'); close(i); i.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); });
    if (matchMedia('(hover: hover)').matches) {
      let t;
      i.addEventListener('mouseenter', () => { clearTimeout(t); t = setTimeout(() => { close(i); i.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }, 90); });
      i.addEventListener('mouseleave', () => { clearTimeout(t); t = setTimeout(() => { i.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }, 180); });
    }
  });
  document.addEventListener('click', e => { if (!e.target.closest('.nav__item')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  // aktiver Hauptpunkt
  const p = location.pathname;
  document.querySelectorAll('.hdr nav .nav__a').forEach(a => { if (p.startsWith(a.getAttribute('href'))) a.setAttribute('aria-current', 'page'); });
  const sect = ['/bergfuehrer-demo/sommer/', '/bergfuehrer-demo/winter/', '/bergfuehrer-demo/skitourenreisen/', '/bergfuehrer-demo/touren/'].some(x => p.startsWith(x));
  if (sect && items[0]) items[0].querySelector('.nav__btn').classList.add('is-cur');

  // Merkliste (nur im Browser gespeichert)
  const KEY = 'bf-merkliste';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const set = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const paint = () => {
    const f = get();
    document.querySelectorAll('[data-fav]').forEach(x => {
      const on = f.includes(x.dataset.fav);
      x.setAttribute('aria-pressed', on);
      const l = x.querySelector('[data-fav-label]'); if (l) l.textContent = on ? 'Auf der Merkliste' : 'Auf die Merkliste';
    });
    document.querySelectorAll('[data-favcount]').forEach(c => c.textContent = f.length || '');
  };
  document.addEventListener('click', e => {
    const x = e.target.closest('[data-fav]'); if (!x) return;
    e.preventDefault(); e.stopPropagation();
    const s = x.dataset.fav, f = get();
    set(f.includes(s) ? f.filter(y => y !== s) : [...f, s]);
    paint();
    document.dispatchEvent(new CustomEvent('fav-change'));
  });
  window.__favPaint = paint; window.__favGet = get;
  paint();

  // Formulare der Demo (Kontakt, Newsletter, Widerruf)
  document.querySelectorAll('form.dform[data-demo], form.news[data-demo]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); f.classList.add('sent');
    const ok = f.querySelector('.ok-msg'); if (ok) ok.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }));
  // Kontakt: Thema/Tour aus dem Link vorbelegen
  const cf = document.querySelector('[data-contact]');
  if (cf) {
    const q = new URLSearchParams(location.search);
    if (q.get('thema')) cf.querySelector('[data-thema]').value = q.get('thema');
    if (q.get('tour')) { cf.querySelector('[data-tour]').value = q.get('tour'); if (!q.get('thema')) cf.querySelector('[data-thema]').value = 'privat'; }
  }

  // Team-Filter
  const tf = document.querySelector('[data-teamfilter]');
  if (tf) tf.addEventListener('click', e => {
    const c = e.target.closest('[data-rg]'); if (!c) return;
    tf.querySelectorAll('[data-rg]').forEach(x => x.setAttribute('aria-pressed', x === c));
    document.querySelectorAll('.people .member').forEach(m => m.hidden = !!c.dataset.rg && m.dataset.rg !== c.dataset.rg);
  });

  // Terminkalender-Filter
  const tfl = document.querySelector('[data-tfilter]');
  if (tfl) {
    const q = new URLSearchParams(location.search);
    const st = { g: q.get('g') || '', free: true };
    const chips = [...tfl.querySelectorAll('[data-g]')], fr = tfl.querySelector('[data-free]'), cnt = tfl.querySelector('[data-tcount]');
    const apply = () => {
      let n = 0;
      chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.g === st.g));
      document.querySelectorAll('[data-month]').forEach(m => {
        let k = 0;
        m.querySelectorAll('.dep').forEach(d => {
          const ok = (!st.g || (st.g === 'skitourenreisen' ? d.dataset.group === 'skitourenreisen' : d.dataset.season === st.g)) && (!st.free || d.dataset.free === '1');
          d.hidden = !ok; if (ok) k++;
        });
        m.hidden = !k; n += k;
        const mc = m.querySelector('[data-mcount]'); if (mc) mc.textContent = k + (k === 1 ? ' Termin' : ' Termine');
      });
      cnt.textContent = n + (n === 1 ? ' Termin' : ' Termine');
      document.querySelector('[data-tempty]').hidden = n > 0;
      const p = new URLSearchParams(); if (st.g) p.set('g', st.g); if (!st.free) p.set('alle', '1');
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    };
    if (q.get('alle') === '1') { st.free = false; fr.checked = false; }
    chips.forEach(c => c.addEventListener('click', () => { st.g = c.dataset.g; apply(); }));
    fr.addEventListener('change', () => { st.free = fr.checked; apply(); });
    apply();
  }
})();
