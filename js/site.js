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
