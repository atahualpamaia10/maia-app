/* Menu próprio no lugar do select, da data e do mês do navegador. O campo de verdade continua ali, escondido:
   quem lê ou grava .value não muda. */
const Campo = (() => {
  const { I, IC, esc } = UI, MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SETA = I('<path d="M6.500 9.500l5.500 5.500 5.500-5.500"/>'), CAL = IC.semana, p2 = n => String(n).padStart(2, '0');
  const texto = e => { const v = e.value; if (e.tagName === 'SELECT') return e.selectedOptions[0]?.textContent || ''; if (!v) return ''; const [a, m, d] = v.split('-'); return d ? `${d}/${m}/${a}` : `${MES[m - 1]} de ${a}`; };
  const pinta = e => { const b = e.pk_, t = texto(e); b.classList.toggle('vz_', !t); b.firstChild.textContent = t || 'Escolher'; };
  function veste(e) {
    if (e.pk_) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pk'; b.setAttribute('aria-haspopup', e.tagName === 'SELECT' ? 'listbox' : 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span></span>' + (e.tagName === 'SELECT' ? SETA : CAL); e.pk_ = b; e.before(b); e.classList.add('nat'); e.required = false; e.tabIndex = -1;
    const P = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value');
    Object.defineProperty(e, 'value', { get() { return P.get.call(e); }, set(v) { P.set.call(e, v); pinta(e); } });
    if (e.tagName === 'SELECT') new MutationObserver(() => pinta(e)).observe(e, { childList: true });
    e.form?.addEventListener('reset', () => setTimeout(() => pinta(e), 0));
    b.onclick = ev => { ev.preventDefault(); M && M.e === e ? fecha() : abre(e); }; pinta(e);
  }
  let M = null;
  function fecha(foco) { if (!M) return; const b = M.e.pk_; M.m.remove(); b.setAttribute('aria-expanded', 'false'); M = null; if (foco) b.focus(); }
  function poe(e, v) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); fecha(true); }
  function abre(e) {
    fecha(); const m = document.createElement('div'); m.className = 'mn'; M = { e, m }; e.pk_.setAttribute('aria-expanded', 'true'); (e.closest('dialog') || document.body).append(m);
    if (e.tagName === 'SELECT') {
      m.setAttribute('role', 'listbox'); m.style.minWidth = e.pk_.offsetWidth + 'px';
      m.innerHTML = [...e.options].map((o, i) => `<button type="button" class="mi${o.selected ? ' on' : ''}" role="option" aria-selected="${o.selected}" data-i="${i}"><span>${esc(o.textContent)}</span>${o.selected ? IC.ok : ''}</button>`).join('');
      m.onclick = ev => { const b = ev.target.closest('.mi'); if (b) poe(e, e.options[b.dataset.i].value); };
    } else {
      const so = e.type === 'month', h = new Date(), iso = `${h.getFullYear()}-${p2(h.getMonth() + 1)}-${p2(h.getDate())}`, v = e.value || iso; let a = +v.slice(0, 4), me = +v.slice(5, 7) - 1;
      const des = () => {
        const nav = `<header><button type="button" class="rb" data-n="-1" aria-label="Anterior">${IC.volta}</button><b>${so ? a : MES[me] + ' de ' + a}</b><button type="button" class="rb" data-n="1" aria-label="Próximo">${IC.vai}</button></header>`;
        const bt = (k, t) => `<button type="button" data-v="${k}" class="${k === e.value ? 'on' : k === iso.slice(0, k.length) ? 'h' : ''}" ${e.min && k < e.min.slice(0, k.length) ? 'disabled' : ''}>${t}</button>`;
        m.innerHTML = `<div class="cl_">${nav}${so ? `<div class="g m">${MES.map((n, i) => bt(`${a}-${p2(i + 1)}`, n.slice(0, 3))).join('')}</div>` : `<div class="g">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(new Date(a, me, 1).getDay())}${Array.from({ length: new Date(a, me + 1, 0).getDate() }, (_, i) => bt(`${a}-${p2(me + 1)}-${p2(i + 1)}`, i + 1)).join('')}</div>`}</div>`;
      };
      des(); m.onclick = ev => { const n = ev.target.closest('[data-n]'), d = ev.target.closest('[data-v]'); if (n) { if (so) a += +n.dataset.n; else { me += +n.dataset.n; a += Math.floor(me / 12); me = (me + 12) % 12; } des(); } else if (d) poe(e, d.dataset.v); };
    }
    const r = e.pk_.getBoundingClientRect(), ht = m.offsetHeight, w = m.offsetWidth;
    m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; m.style.top = Math.max(8, r.bottom + 6 + ht > innerHeight - 8 ? r.top - ht - 6 : r.bottom + 6) + 'px';
    (m.querySelector('.on') || m.querySelector('button')).focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', e => { if (M && !M.m.contains(e.target) && !M.e.pk_.contains(e.target)) fecha(); }, true);
  document.addEventListener('keydown', e => {
    if (!M) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return fecha(true); }
    if (/^Arrow(Up|Down)$/.test(e.key) && M.e.tagName === 'SELECT') { e.preventDefault(); const l = [...M.m.querySelectorAll('.mi')], i = l.indexOf(document.activeElement); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
  }, true);
  const todos = () => document.querySelectorAll('dialog select, dialog input[type=date], dialog input[type=month]').forEach(veste);
  new MutationObserver(l => { if (l.some(x => x.addedNodes.length)) { if (M && !M.m.isConnected) M = null; todos(); } }).observe(document.body, { childList: true, subtree: true }); todos();
})();
