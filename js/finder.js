/* Tourfinder: Filter im Link, Monats- und Platzfilter auf echten Terminen */
(async () => {
  const res = document.querySelector('[data-results]');
  if (!res) return;
  const T = await fetch('/bergfuehrer-demo/data/tours.json').then(r => r.json());
  const by = Object.fromEntries(T.map(t => [t.s, t]));
  const cards = [...res.querySelectorAll('.card')].map(el => {
    const s = el.dataset.s;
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
  const act = document.querySelector('[data-active]');
  const chipLabel = (f, v) => { const c = chips.find(x => x.dataset.f === f && x.dataset.v === v); if (!c) return v; const k = c.cloneNode(true); k.querySelectorAll('b').forEach(b => b.remove()); return k.textContent.trim() || c.getAttribute('aria-label') || v; };
  function pills() {
    if (!act) return;
    const L = [];
    if (st.saison) L.push(['saison', '', chipLabel('saison', st.saison)]);
    st.kat.forEach(k => L.push(['kat', k, chipLabel('kat', k)]));
    if (st.monat) L.push(['monat', '', monat.selectedOptions[0] ? monat.selectedOptions[0].textContent : st.monat]);
    if (st.frei) L.push(['frei', '', 'Freie Plätze']);
    if (st.dauer) L.push(['dauer', '', chipLabel('dauer', st.dauer)]);
    if (st.schwer) L.push(['schwer', '', 'Technik bis ' + st.schwer + ' von 5']);
    if (st.reise) L.push(['reise', '', chipLabel('reise', st.reise)]);
    act.innerHTML = L.map(([f, v, l]) => `<button type="button" class="pill" data-rm="${f}" data-rv="${v}" aria-label="Filter ${l} entfernen">${l}</button>`).join('') + (L.length > 1 ? '<button type="button" class="pill pill--reset" data-rm="*">Alle löschen</button>' : '');
    act.hidden = !L.length;
  }
  if (act) act.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    const f = b.dataset.rm;
    if (f === '*') Object.assign(st, { saison: '', kat: [], monat: '', dauer: '', schwer: '', reise: '', frei: false });
    else if (f === 'kat') st.kat = st.kat.filter(x => x !== b.dataset.rv);
    else if (f === 'frei') st.frei = false;
    else st[f] = '';
    syncUI(); apply();
  });

  function syncUI() {
    chips.forEach(c => {
      const f = c.dataset.f, v = c.dataset.v;
      c.setAttribute('aria-pressed', f === 'kat' ? st.kat.includes(v) : (st[f] || '') === v);
    });
    const lands = chips.filter(c => 'land' in c.dataset).map(c => c.dataset.v);
    chips.filter(c => c.dataset.f === 'kat' && !('land' in c.dataset)).forEach(c => {
      c.hidden = !st.kat.includes(c.dataset.v) && !!st.saison && c.dataset.season !== st.saison;
    });
    const lw = document.querySelector('[data-landwrap]');
    if (lw) lw.hidden = !(st.kat.includes('skitourenreisen') || st.reise === 'ausland' || st.kat.some(k => lands.includes(k)));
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
      if (st.kat.length && !st.kat.some(k => (t.cats || []).includes(k))) ok = false;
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
    const key = { next: r => r.first, price: r => r.c.t.price ?? 1e9, '-price': r => -(r.c.t.price ?? -1), days: r => r.c.t.days || 0, diff: r => (r.c.t.diff || 9) * 1e4 + (r.c.t.fit || 0), '-diff': r => -((r.c.t.diff || 0) * 1e4 + (r.c.t.fit || 0)) }[st.sort] || (r => r.first);
    rows.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
    rows.forEach(r => { res.appendChild(r.c.el); if (!r.c.el.hidden && window.__reveal) window.__reveal(r.c.el); });
    count.textContent = n;
    count.parentElement.lastChild.textContent = n === 1 ? ' Tour' : ' Touren';
    const fo = document.querySelector('[data-fopen]'); if (fo) { const k = (st.saison ? 1 : 0) + st.kat.length + (st.monat ? 1 : 0) + (st.frei ? 1 : 0) + (st.dauer ? 1 : 0) + (st.schwer ? 1 : 0) + (st.reise ? 1 : 0); fo.textContent = k ? `Filter (${k})` : 'Filter'; }
    empty.hidden = n > 0;
    pills();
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
