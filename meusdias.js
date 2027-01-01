/* ── Meus dias: o gráfico do Início. Uma linha por assunto (sono, passos, dieta) e os ícones das atividades,
   todos nos mesmos dias. Passar o mouse ou tocar num dia mostra os números dele. Só leitura ── */
const MeusDias = (() => {
  const { cx, seg, IC, n0, hm } = UI;
  const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const dow = d => DS[new Date(d + 'T12:00').getDay()], p = v => v.toFixed(2);
  let l = [], sel = null;                          // l: os dias na tela; sel: o escolhido (posição) ou nenhum

  /* junta o relógio e o corpo num registro por dia. Hoje só entra na linha quando fecha: pela metade, a linha despencaria */
  function junta(n) {
    const h = BO.iso(new Date());
    return Relogio.faixa(h, n).map(({ d, x }) => {
      const c = Corpo.resumoDia(d), s = x.sono || {}, r = x.dia || {}, hj = d === h;
      return { d, hj, nota: s.nota ?? null, min: s.min, passos: hj ? null : r.passos ?? null, ate: r.ate && r.ate.slice(0, 10) === d ? `até ${+r.ate.slice(11, 13)}h` : '', kcal: hj && !c.fechou ? null : c.kcal, ...c.at, fechou: c.fechou, semProt: c.semProt, fx: c.faixa };
    });
  }
  const R = [
    { k: 'nota', n: 'Sono', c: 'son', pag: 'sono', lo: 55, hi: 95, ref: 80, rt: 'bom, 80', ap: x => [hm(x.min)] },
    { k: 'passos', n: 'Passos', c: 'cor', pag: 'atividade', lo: 0, hi: 8000, ref: BO.META_PASSOS, rt: 'meta 5 mil', ap: () => [], dp: x => x.ate },
    { k: 'kcal', n: 'Dieta', c: 'lar', pag: 'hoje', ap: x => [sel == null ? 'kcal' : x.fechou ? 'kcal, fechou' : x.kcal < x.fx[0] ? 'kcal, abaixo' : x.kcal > x.fx[1] ? 'kcal, acima' : x.semProt ? 'faltou proteína' : 'kcal'] },
  ];
  const HAB = [['Treino', x => x.treinos.map(t => ({ futebol: 'chuteira', corrida: 'corrida' })[t] || 'halter')], ['Alongamento', x => x.along ? ['along'] : []], ['Meditação', x => x.medit ? ['medit'] : []], ['Leitura', x => x.leit ? ['livro'] : []]];

  const X = i => i / (l.length - 1) * 100;
  /* dia completo: dieta fechada e as quatro atividades. Dias seguidos viram um bloco verde só */
  const completo = x => x.fechou && HAB.every(h => h[1](x).length);
  function blocos() {
    const g = []; l.forEach((x, i) => { if (!completo(x)) return; const u = g[g.length - 1]; u && u[1] === i - 1 ? u[1] = i : g.push([i, i]); });
    return `<div class="dc" style="--n:${l.length - 1}">${g.map(([a, b]) => `<i style="--a:${p(X(a))}%;--b:${p(X(b))}%"></i>`).join('')}</div>`;
  }
  function escala(r) {
    const v = l.map(x => x[r.k]).filter(x => x != null).concat(r.k === 'kcal' ? l.flatMap(x => [x.fx[0] * .75, x.fx[1] * 1.05]) : []), a = Math.min(r.lo ?? Infinity, ...v), b = Math.max(r.hi ?? -Infinity, ...v);
    return y => 100 - (y - a) / (b - a) * 100;
  }
  /* linha com buraco onde não tem dado; a faixa da dieta segue a meta de cada dia */
  function tracos(r, Y) {
    let d = '', a = '', g = [];
    const fim = () => { if (!g.length) return; const s = g.map(([i, v]) => p(X(i)) + ' ' + p(Y(v))); d += 'M' + s.join('L') + (g.length === 1 ? 'h0' : ''); a += `M${p(X(g[0][0]))} 100L${s.join('L')}L${p(X(g[g.length - 1][0]))} 100Z`; g = []; };
    l.forEach((x, i) => { x[r.k] == null ? fim() : g.push([i, x[r.k]]); }); fim();
    if (r.k === 'kcal') a = 'M' + l.map((x, i) => p(X(i)) + ' ' + p(Y(x.fx[1]))).join('L') + 'L' + l.map((x, i) => p(X(i)) + ' ' + p(Y(x.fx[0]))).reverse().join('L') + 'Z';
    return `<svg class="gr" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="${a}"/><path class="t" d="${d}"/></svg>`;
  }
  /* nome da meta: fica do lado da linha tracejada onde os últimos dias não passam */
  const acima = r => { const v = l.slice(-Math.ceil(l.length / 4)).map(x => x[r.k]).filter(x => x != null); return v.filter(x => x >= r.ref).length * 2 > v.length; };
  const ult = r => l.reduce((a, x, i) => x[r.k] != null ? i : a, -1);

  /* as partes que mudam com o dia escolhido */
  function rotulo(r) {
    const i = sel ?? ult(r), x = l[i], t = x && x[r.k] != null, dia = t && sel == null ? `${dow(x.d)} ${+x.d.slice(8)}` : '';
    return `<span class="no">${r.n}</span><b class="n">${t ? n0(x[r.k]) : '-'}</b>${t ? [...r.ap(x), dia, r.dp && r.dp(x)].filter(Boolean).join(', ') || '&nbsp;' : x && x.hj && r.k !== 'nota' ? 'em aberto' : r.k === 'kcal' ? 'sem registro' : 'sem relógio'}`;
  }
  function pontos(r, Y) {
    const u = ult(r), die = r.k === 'kcal';
    return l.map((x, i) => x[r.k] == null || !(sel === i || die && l.length < 20 || sel == null && i === u) ? '' : `<i class="b${die && !x.fechou ? ' v' : ''}${sel === i ? ' s' : ''}" style="left:${p(X(i))}%;top:${p(Y(x[r.k]))}%"></i>`).join('');
  }
  function eixo() {
    const n = l.length, pa = n > 14 ? 5 : n > 7 ? 2 : 1, u = n - 1;
    return l.map((x, i) => sel === i || (u - i) % pa === 0 && (sel == null || Math.abs(i - sel) >= pa) ? `<span class="${i === (sel ?? u) ? 's' : ''}" style="left:${p(X(i))}%">${n > 7 ? +x.d.slice(8) : dow(x.d)}</span>` : '').join('');
  }
  const nomeHab = ([n, f], k) => { const t = sel != null && !k ? l[sel].treinos : []; return t.length ? UI.esc(t.map(BO.nomeTipo).join(', ')) : n + (sel == null ? ` <b>${l.reduce((a, x) => a + f(x).length, 0)}</b>` : ''); };
  const sub = () => sel == null ? `últimos ${l.length} dias` : `${dow(l[sel].d)} ${l[sel].d.slice(8)}/${l[sel].d.slice(5, 7)}`;

  function rodape() {
    const ini = Corpo.desde(), n = l.filter(x => x.d >= ini).length, m = v => v.reduce((a, b) => a + b, 0) / v.length;
    /* sono na noite depois de treino contra as outras: só com 3 noites ou mais de cada lado */
    const g = [[], []]; l.forEach(x => { if (x.nota != null && x.d > ini) g[Corpo.resumoDia(BO.soma1(x.d, -1)).at.treinos.length ? 0 : 1].push(x.nota); });
    return `<p class="ft"><span>Dieta fechada <b>${l.filter(x => x.fechou).length} de ${n}</b></span>${g.every(v => v.length > 2) ? `<span>Nota do sono: <b>${n0(m(g[0]))}</b> após treino, <b>${n0(m(g[1]))}</b> sem treino</span>` : ''}</p>`;
  }
  function card() {
    const n = +UI.s('mdN', 30); l = junta(n); if (sel != null && sel >= n) sel = null;
    return cx('Rotina diária', `<div class="tu${n > 20 ? ' m30' : ''}">${R.map((r, j) => { const Y = escala(r); return `<div class="ra g-${r.c}"><button data-f="ir" data-a="${r.pag}" data-md="r${j}">${rotulo(r)}</button><div class="pt_">${r.ref ? `<u style="top:${p(Y(r.ref))}%"><em${acima(r) ? ' class="bx"' : ''}>${r.rt}</em></u>` : ''}${tracos(r, Y)}<div data-md="p${j}">${pontos(r, Y)}</div></div></div>`; }).join('')}
      <div class="hbs">${blocos()}${HAB.map((h, k) => `<div class="ra tre"><div data-md="h${k}">${nomeHab(h, k)}</div><div class="pt_">${l.map((x, i) => { const f = h[1](x); return f.length ? `<span class="ha${completo(x) ? ' ok' : ''}${sel === i ? ' s' : ''}" data-i="${i}" style="left:${p(X(i))}%">${[...new Set(f)].map(q => IC[q]).join('')}</span>` : ''; }).join('')}</div></div>`).join('')}</div>
      <div class="dd"><span></span><div data-md="x">${eixo()}</div></div><div class="cv"><span${sel == null ? ' hidden' : ''} style="left:${cur()}"></span></div></div>${rodape()}`,
      { cls: 'w2 md', g: 'cor', ic: IC.pulso, q: 'Sono, passos e dieta em linha, atividades em ícones, nos mesmos dias. Em verde, os dias com a dieta fechada e as quatro atividades.', sub: `<span data-md="s">${sub()}</span>`, dir: seg('mdN', [[7, '7 dias'], [14, '14'], [30, '30']], n, 'Quantos dias') });
  }
  const cur = () => `calc(12px + (100% - 24px) * ${(sel ?? 0) / (l.length - 1)})`;

  /* troca só os números e as bolinhas: redesenhar a caixa inteira no meio do toque quebra a rolagem no iPhone */
  function troca(i) {
    if (i === sel) return; sel = i;
    const c = document.querySelector('.md'); if (!c) return;
    const q = k => c.querySelector(`[data-md="${k}"]`);
    R.forEach((r, j) => { q('r' + j).innerHTML = rotulo(r); q('p' + j).innerHTML = pontos(r, escala(r)); });
    HAB.forEach((h, k) => { q('h' + k).innerHTML = nomeHab(h, k); });
    q('x').innerHTML = eixo(); q('s').textContent = sub();
    c.querySelectorAll('.ha').forEach(a => a.classList.toggle('s', +a.dataset.i === sel));
    const t = c.querySelector('.cv>span'); t.hidden = sel == null; t.style.left = cur();
  }
  function aponta(e) {
    const c = e.target.closest?.('.md .cv'); if (!c) { if (e.type === 'pointerdown' || e.pointerType === 'mouse') troca(null); return; }
    const q = c.getBoundingClientRect(); troca(Math.max(0, Math.min(l.length - 1, Math.round((e.clientX - q.left - 12) / (q.width - 24) * (l.length - 1)))));
  }
  addEventListener('pointermove', aponta, { passive: true }); addEventListener('pointerdown', aponta, { passive: true });

  return { card };
})();
