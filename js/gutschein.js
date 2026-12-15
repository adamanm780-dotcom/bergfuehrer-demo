/* Gutschein-Gestalter mit Live-Vorschau (Demo) */
(() => {
  const root = document.querySelector('[data-voucher]');
  if (!root) return;
  const f = root.querySelector('[data-voucher-form]');
  const $ = s => root.querySelector(s);
  const eur = n => n.toLocaleString('de-DE') + ' €';
  const IMG = { sommer: '/bergfuehrer-demo/img/t/alpenueberquerung-tegernsee-sterzing-0s.webp', winter: '/bergfuehrer-demo/img/t/skitouren-lofoten-norwegen-0s.webp', gipfel: '/bergfuehrer-demo/img/t/private-fuehrungen-0s.webp' };
  const S = { vt: 'wert', amt: 100, motif: 'sommer' };
  function upd() {
    const tourSel = $('[data-vtour]'), opt = tourSel.selectedOptions[0], pax = +$('[data-vpax]').value;
    let val, line;
    if (S.vt === 'tour' && tourSel.value) { val = (+opt.dataset.price) * pax; line = `für „${opt.textContent.split(' · ')[0]}“${pax > 1 ? ` · ${pax} Personen` : ''}`; }
    else if (S.vt === 'tour') { val = 0; line = 'für eine Tour deiner Wahl'; }
    else { val = S.amt; line = 'für ein Bergerlebnis mit Die Bergführer'; }
    const to = $('[data-vto]').value.trim(), from = $('[data-vfrom]').value.trim();
    $('[data-vval]').textContent = S.vt === 'tour' && !tourSel.value ? 'Tour' : eur(val);
    $('[data-vline]').textContent = (to ? `Für ${to} · ` : '') + line;
    $('[data-vmsgout]').textContent = ($('[data-vmsg]').value.trim() ? '„' + $('[data-vmsg]').value.trim() + '“' : '') + (from ? ` – ${from}` : '');
    $('[data-vsum]').textContent = val ? eur(val) : '–';
    root.querySelectorAll('[data-vt]').forEach(x => x.hidden = x.dataset.vt !== S.vt);
    $('[data-motif-img]').src = IMG[S.motif];
  }
  f.addEventListener('input', upd); f.addEventListener('change', e => { if (e.target.name === 'vt') { S.vt = e.target.value; } upd(); });
  root.querySelectorAll('[data-amt]').forEach(c => c.addEventListener('click', () => {
    S.amt = +c.dataset.amt; $('[data-amt-own]').value = '';
    root.querySelectorAll('[data-amt]').forEach(x => x.setAttribute('aria-pressed', x === c)); upd();
  }));
  $('[data-amt-own]').addEventListener('input', e => {
    const v = Math.round(+e.target.value);
    if (v >= 20) { S.amt = Math.min(v, 5000); root.querySelectorAll('[data-amt]').forEach(x => x.setAttribute('aria-pressed', 'false')); upd(); }
  });
  root.querySelectorAll('[data-motif]').forEach(c => c.addEventListener('click', () => {
    S.motif = c.dataset.motif; root.querySelectorAll('[data-motif]').forEach(x => x.setAttribute('aria-pressed', x === c)); upd();
  }));
  f.addEventListener('submit', e => { e.preventDefault(); if (S.vt === 'tour' && !$('[data-vtour]').value) { $('[data-vtour]').focus(); return; } f.classList.add('sent'); f.querySelector('.ok-msg').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  upd();
})();
