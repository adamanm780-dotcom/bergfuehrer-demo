/* Tourfinder: Filter im Link, Monats- und Platzfilter auf echten Terminen */
(async () => {
  const res = document.querySelector('[data-results]');
  if (!res) return;
  const T = await fetch('/bergfuehrer-demo/data/tours.json').then(r => r.json());
  const by = Object.fromEntries(T.map(t => [t.s, t]));
  const cards = [...res.querySelectorAll('.card')].map(el => {
    const s = el.getAttribute('href').split('/').filter(Boolean).pop();
    const next = el.querySelector('.card__next');
    return { el, t: by[s], next, nextHTML: next ? next.innerHTML : '' };
  }).filter(c => c.t);

  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const fmt = iso => { const d = new Date(iso + 'T12:00'); return `${WD[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
  const seat = n => n <= 0 ? ['seat seat--full', 'Ausgebucht · Warteliste'] : n <= 3 ? ['seat seat--few', `Nur noch ${n} ${n === 1 ? 'Platz' : 'Plätze'}`] : ['seat', `${n} Plätze frei`];

  const st = { saison: '', kat: [], monat: '', dauer: '', schwer: '', reise: '', frei: false, sort: 'next' };
  const q = new URLSearchParams(location.search);
  st.saison = q.get('saison') || ''; st.kat = (q.get('kat') || '').split(',').filter(Boolean);
  st.monat = q.get('monat') || ''; st.dauer = q.get('dauer') || ''; st.schwer = q.get('schwer') || '';
  st.reise = q.get('reise') || ''; st.frei = q.get('frei') === '1'; st.sort = q.get('sort') || 'next';

  const chips = [...document.querySelectorAll('.filters .chip')];
  const monat = document.querySelector('[data-f="monat"]'), frei = document.querySelector('[data-f="frei"]'), sort = document.querySelector('[data-sort]');
  const count = document.querySelector('[data-count]'), empty = document.querySelector('[data-empty]');

  function syncUI() {
    chips.forEach(c => {
      const f = c.dataset.f, v = c.dataset.v;
      c.setAttribute('aria-pressed', f === 'kat' ? st.kat.includes(v) : (st[f] || '') === v);
    });
    monat.value = st.monat; frei.checked = st.frei; sort.value = st.sort;
  }

  // relevante Termine einer Tour unter den aktuellen Filtern
  const depsOf = t => t.deps.filter(d => (!st.monat || d.a.slice(0, 7) === st.monat) && (!st.frei || d.n > 0));

  function apply() {
    let n = 0;
    const rows = cards.map(c => {
      const t = c.t, deps = depsOf(t);
      let ok = true;
      if (st.saison && t.season !== st.saison) ok = false;
      if (st.kat.length && !st.kat.includes(t.cat)) ok = false;
      if ((st.monat || st.frei) && !deps.length) ok = false;
      if (st.dauer) { const [a, b] = st.dauer.split('-').map(Number); const d = t.days || 1; if (d < a || d > (b || a)) ok = false; }
      if (st.schwer && t.diff && t.diff > +st.schwer) ok = false;
      if (st.reise === 'ausland' && !t.abroad) ok = false;
      if (st.reise === 'alpen' && t.abroad) ok = false;
      c.el.hidden = !ok;
      if (ok) n++;
      // Kartenfuß zeigt im Monatsfilter den passenden Termin
      if (c.next) {
        if (st.monat && deps.length) {
          const d = deps[0], [cls, lab] = seat(d.n);
          c.next.innerHTML = `Termin im Monat<b>${fmt(d.a)}</b>${deps.length > 1 ? `<span class="muted small">+ ${deps.length - 1} weitere im Monat</span><br>` : ''}<span class="${cls}">${lab}</span>`;
        } else c.next.innerHTML = c.nextHTML;
      }
      const first = (deps[0] || t.deps.find(d => d.n > 0) || {}).a || '9999';
      return { c, first };
    });
    const key = { next: r => r.first, price: r => r.c.t.price ?? 1e9, '-price': r => -(r.c.t.price ?? -1), days: r => r.c.t.days || 0 }[st.sort] || (r => r.first);
    rows.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
    rows.forEach(r => { res.appendChild(r.c.el); if (!r.c.el.hidden && window.__reveal) window.__reveal(r.c.el); });
    count.textContent = n;
    count.parentElement.lastChild.textContent = n === 1 ? ' Tour' : ' Touren';
    empty.hidden = n > 0;
    const p = new URLSearchParams();
    if (st.saison) p.set('saison', st.saison); if (st.kat.length) p.set('kat', st.kat.join(','));
    if (st.monat) p.set('monat', st.monat); if (st.dauer) p.set('dauer', st.dauer); if (st.schwer) p.set('schwer', st.schwer);
    if (st.reise) p.set('reise', st.reise); if (st.frei) p.set('frei', '1'); if (st.sort !== 'next') p.set('sort', st.sort);
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
  }

  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.f, v = c.dataset.v;
    if (f === 'kat') st.kat = st.kat.includes(v) ? st.kat.filter(x => x !== v) : [...st.kat, v];
    else st[f] = (st[f] === v && v !== '') ? '' : v;
    syncUI(); apply();
  }));
  monat.addEventListener('change', () => { st.monat = monat.value; apply(); });
  frei.addEventListener('change', () => { st.frei = frei.checked; apply(); });
  sort.addEventListener('change', () => { st.sort = sort.value; apply(); });
  document.querySelectorAll('[data-reset]').forEach(b => b.addEventListener('click', () => {
    Object.assign(st, { saison: '', kat: [], monat: '', dauer: '', schwer: '', reise: '', frei: false });
    syncUI(); apply();
  }));
  document.querySelector('[data-fopen]').addEventListener('click', () => document.body.classList.add('filters-open'));
  document.querySelector('[data-fclose]').addEventListener('click', () => { document.body.classList.remove('filters-open'); res.scrollIntoView({ behavior: 'smooth' }); });

  syncUI(); apply();
})();
