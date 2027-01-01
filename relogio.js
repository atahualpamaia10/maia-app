/* ── Relógio: o que o robô da Garmin grava todo dia a partir das 8h30 (sono, corpo e treinos). Só leitura ── */
const Relogio = (() => {
  const { cx, hl, seg, kpis, barras, hm, n0, n1, IC } = UI;
  const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let L = null, P5 = null, V2 = [], noite = null;             // L: dias em ordem; P5: passos por dia, pros troféus; V2: todas as medições de VO2; noite: a escolhida na página Sono
  const hoje = () => BO.iso(new Date()), dt = d => d.slice(8) + '/' + d.slice(5, 7), dow = d => DS[new Date(d + 'T12:00').getDay()];
  const med = l => { const v = l.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const quando = d => { const n = BO.entre(d, hoje()); return n === 0 ? 'esta noite' : n === 1 ? 'noite de ontem' : `${dow(d)}, ${dt(d)}`; };
  const noites = () => L.filter(x => x.dados.sono);

  async function recarrega() {
    const [{ data, error }, ps, vs] = await Promise.all([SB.from('garmin_dias').select('dia,dados,updated_at').gte('dia', BO.soma1(hoje(), -120)).order('dia'),
      SB.from('garmin_dias').select('dia,passos:dados->dia->passos').gte('dia', BO.PASSOS_DESDE).order('dia'),
      SB.from('garmin_dias').select('dia,v:dados->vo2').not('dados->vo2', 'is', null).order('dia')]);
    if (!vs.error) V2 = vs.data.filter(x => +x.v > 0).map(x => ({ data: x.dia, v: { vo2: Math.round(+x.v) } })); // inteiro, como o relógio mostra
    if (!ps.error) P5 = Object.fromEntries(ps.data.map(x => [x.dia, x.passos]));
    if (error) { L = L || []; App.erro('Não carregou os dados da Garmin. Recarregue a página.'); } else L = data;
    Corpo.muda();
  }
  const ultimaVez = () => L && L.length ? L.reduce((a, x) => x.updated_at > a ? x.updated_at : a, '') : '';
  /* aviso se o robô parar: mais de 36 horas sem gravar */
  const parado = () => { const u = ultimaVez(); return u && Date.now() - new Date(u) > 36 * 36e5 ? `<div class="av"><span>A Garmin não atualiza desde ${new Date(u).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Sono e passos podem estar velhos.</span></div>` : ''; };
  const ajuste = () => { const u = ultimaVez(); return u ? cx('Garmin', `<p class="nota">Puxa sozinho todo dia às 8h30 e, se o sono ainda não chegou, de hora em hora até 20h30. Última vez: ${new Date(u).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</p>`) : ''; };

  /* a janela de dias do calendário, com buraco onde não teve relógio */
  const faixa = (ate, n) => { const m = Object.fromEntries(L.map(x => [x.dia, x.dados])); return Array.from({ length: n }, (_, i) => { const d = BO.soma1(ate, i - n + 1); return { d, x: m[d] || {} }; }); };
  const corpoDia = x => x.dia && x.dia.passos != null ? x.dia : null;

  /* ── página Sono ── */
  const MS = {
    nota: { n: 'Nota', v: x => x.sono?.nota, f: v => n0(v), ref: 80, rt: 'bom', min: 40, max: 100, leg: 'nota de 0 a 100 da Garmin; a linha marca 80, considerada boa' },
    horas: { n: 'Horas', v: x => x.sono && x.sono.min / 60, f: v => hm(v * 60), rt: 'ideal', leg: 'horas dormidas por noite; a linha marca a necessidade média de sono', refF: l => med(l.map(x => x.x.sono?.precisava && x.x.sono.precisava / 60)) },
    hrv: { n: 'HRV', v: x => x.hrv?.noite, f: v => n0(v) + ' ms', leg: 'variação da frequência cardíaca à noite; a faixa marca o intervalo normal', fx: l => { const u = [...l].reverse().find(x => x.x.hrv?.baixo); return u ? [u.x.hrv.baixo, u.x.hrv.alto] : null; }, min: 20 },
  };
  const MD = {
    passos: { n: 'Passos', v: x => corpoDia(x)?.passos, f: v => n0(v) + ' passos', ref: BO.META_PASSOS, rt: 'meta', leg: 'passos por dia; a linha marca a meta de 5 mil' },
    bb: { n: 'Body Battery', v: x => corpoDia(x)?.bbMax, f: v => n0(v), max: 100, leg: 'maior nível de energia do dia, de 0 a 100' },
    rep: { n: 'Repouso', v: x => corpoDia(x)?.fcRepouso, f: v => n0(v) + ' bpm', min: 35, leg: 'batimento em repouso do dia; menor é melhor' },
    est: { n: 'Estresse', v: x => corpoDia(x)?.estresse, f: v => n0(v), max: 60, leg: 'estresse médio do dia, de 0 a 100; menor é melhor' },
  };
  const ESC = `<div class="lg" style="margin-top:10px">${['Até 59', '60 a 79', '80 a 89', '90 ou mais'].map((t, i) => `<span><i class="nt${i}"></i>${t}</span>`).join('')}</div>`;
  function graf(M, f, sel, clica) {
    const p = f.length > 14, cur = v => M === MS.horas ? hm(v * 60) : UI.curto(v);
    return barras(f.map(x => ({ l: p ? dt(x.d) : String(+x.d.slice(8)), v: M.v(x.x) ?? null, on: x.d === sel, cls: clica && x.x.sono ? 'nt' + UI.nivel(x.x.sono.nota) : '', f: clica && x.x.sono ? 'noite' : '', a: x.d, t: `${dow(x.d)}, ${dt(x.d)}|${M.v(x.x) == null ? 'sem relógio' : M.f(M.v(x.x))}` })),
      { alt: clica ? 226 : 178, val: p ? 'on' : 'todos', fmt: cur, meta: M.refF ? M.refF(f) : M.ref ?? null, metaT: M.rt || '', faixa: M.fx ? M.fx(f) : null, min: M.min ?? null, max: M.max || 0, dens: p ? Math.ceil(f.length / 6) : 1 });
  }
  function pagina() {
    if (!L) return '';
    const ns = noites(); if (!ns.length) return UI.vz('Nenhuma noite registrada pelo relógio.');
    const ult = ns[ns.length - 1].dia, sel = noite && ns.some(x => x.dia === noite) ? noite : ult, u = ns.find(x => x.dia === sel), s = u.dados.sono, h = u.dados.hrv || {};
    const n = +UI.s('sN', 14), k = UI.s('sM', 'nota'), M = MS[k], f = faixa(ult > hoje() ? ult : hoje(), n), com = f.filter(x => x.x.sono);
    const mm = med(com.map(x => M.v(x.x))), nD = n, kD = UI.s('dM', 'passos'), D = MD[kD], fD = faixa(BO.soma1(hoje(), -1), nD), mD = med(fD.map(x => D.v(x.x)));
    const deve = s.precisava ? s.precisava - s.min : null, st = { BALANCED: 'equilibrado', UNBALANCED: 'fora do normal', LOW: 'baixo', POOR: 'ruim' }[h.status];
    let seq = 0; for (let i = ns.length - 1; i >= 0 && ns[i].dados.sono.nota >= 80; i--) seq++;
    const P = [['14', '14 dias'], ['30', '30'], ['90', '90']], ate = f[f.length - 1].d, fa = faixa(BO.soma1(ate, -n), n), C = t => t[0].toUpperCase() + t.slice(1);
    /* cada número: média do período, seta contra o período anterior e o desenho dos dias */
    const num = (t, v, fm, o = {}) => { const a = med(f.map(x => v(x.x))), b = med(fa.map(x => v(x.x))); return [t, a == null ? '-' : fm(a), '', { s: UI.mini(f.map(x => v(x.x) ?? null)), d: UI.delta(a == null ? null : Math.round(a), b == null ? null : Math.round(b), { f: o.d || (x => n0(x)), menos: o.menos }) }]; };
    /* mapa: a semana começa na segunda, as últimas seis no máximo */
    const s0 = BO.segunda(BO.soma1(ate, -Math.min(41, Math.max(29, n)))), dd = []; for (let d = s0; d <= ate; d = BO.soma1(d, 1)) dd.push(d);
    const m_ = Object.fromEntries(ns.map(x => [x.dia, x.dados.sono.nota])), mapa = `<div class="mp"><span></span>${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(x => `<span class="d_">${x}</span>`).join('')}${dd.map((d, i) => { const v = m_[d]; return (i % 7 ? '' : `<span>${dt(d)}</span>`) + (v == null ? `<i data-dica="${dow(d)}, ${dt(d)}|sem relógio"></i>` : `<button class="nt${UI.nivel(v)}${d === sel ? ' on' : ''}" data-f="noite" data-a="${d}" data-dica="${dow(d)}, ${dt(d)}|Nota ${v}">${v}</button>`); }).join('')}</div>${ESC}`;
    const mv = dd.map(d => m_[d]).filter(v => v != null), mb = mv.filter(v => v >= 80).length;
    return hl(`${UI.nota(s.nota)} ${hm(s.min)} de sono`, `${C(quando(sel))}, ${s.dormiu} às ${s.acordou}.${deve != null ? deve > 5 ? ` Necessidade: ${hm(s.precisava)}, déficit de ${hm(deve)}.` : ' Necessidade atendida.' : ''}`, `<div class="dr">${sel !== ult ? `<button class="btn" data-f="noite" data-a="${ult}">Última noite</button>` : ''}${seg('sN', P, n, 'Período')}</div>`)
      + parado() + kpis([num('Nota média', x => x.sono?.nota, n0, { d: x => UI.pl(x, 'ponto', 'pontos') }), num('Tempo de sono', x => x.sono?.min, hm, { d: hm }), num('HRV', x => x.hrv?.noite, v => n0(v) + ' ms', { d: x => n0(x) + ' ms' }), num('Batimento em repouso', x => corpoDia(x)?.fcRepouso, v => n0(v) + ' bpm', { d: x => n0(x) + ' bpm', menos: 1 })]) + `<div class="gd" style="margin-top:14px">
      ${cx('Histórico de sono', `<div class="fl">${seg('sM', Object.entries(MS).map(([a, x]) => [a, x.n]), k, 'O que mostrar')}</div>${graf(M, f, sel, true)}${ESC}`, { cls: 'hf', q: `${C(M.leg)}. A cor é a nota da noite. Clique em uma noite para ver o detalhe.`, sub: `Média de <b>${mm == null ? '-' : M.f(mm)}</b> em ${UI.pl(com.length, 'noite', 'noites')}` })}
      ${cx('Fases do sono', UI.rosca([['Leve', s.leve, '40%'], ['REM', s.rem, '64%'], ['Profundo', s.prof, '100%'], ['Acordado', s.acordado, '18%']].map(([a, v, k]) => ({ n: a, v: v || 0, t: hm(v || 0), k })), hm(s.min), 'de sono') + `<div class="nf cinco" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">${[['HRV', h.noite ? h.noite + ' ms' : '-'], ['Batimento', s.fc ? s.fc + ' bpm' : '-'], ['Despertares', s.despertares ?? '-'], ['Estresse', s.estresse ?? '-'], ['Oxigenação', s.spo2 ? s.spo2 + '%' : '-']].map(([a, v]) => `<div><span>${a}</span><b>${v}</b></div>`).join('')}</div>`, { cls: 'hf', sub: `${dow(sel)}, ${dt(sel)}${st ? `, HRV da semana ${st}` : ''}` })}
      ${cx('Nota por dia da semana', mapa, { cls: 'hf', q: 'Cada linha é uma semana. A cor segue a faixa da nota na Garmin. Listrado: noite sem relógio.', sub: `<b>${mb} de ${mv.length}</b> com nota 80 ou mais${seq ? `, ${seq} seguida${seq > 1 ? 's' : ''} agora` : ''}` })}
      ${cx('Indicadores diários', `<div class="fl">${seg('dM', Object.entries(MD).map(([a, x]) => [a, x.n]), kD, 'O que mostrar')}</div>${graf(D, fD, BO.soma1(hoje(), -1), false)}`, { cls: 'hf', g: 'cor', q: C(D.leg) + '.', sub: `Média de <b>${mD == null ? '-' : D.f(mD)}</b>` })}</div>`;
  }
  UI.faz('noite', d => { noite = d; App.agora(); });

  /* treinos que o relógio gravou, pro Treino */
  const TP = { strength_training: 'Musculação', running: 'Corrida', treadmill_running: 'Esteira', walking: 'Caminhada', soccer: 'Futebol', cycling: 'Bicicleta', indoor_cycling: 'Bicicleta', hiit: 'HIIT', yoga: 'Alongamento', other: 'Outro' };
  const treinos = () => (L || []).flatMap(x => (x.dados.treinos || []).map(t => ({ ...t, dia: x.dia, nome: TP[t.tipo] || (/soccer/.test(t.tipo) ? 'Futebol' : String(t.tipo).replace(/_/g, ' ')) }))).sort((a, b) => a.dia + a.hora < b.dia + b.hora ? 1 : -1);

  return { liga: () => recarrega().catch(() => {}), recarrega, pronto: () => !!L, passos: () => P5, vo2: () => V2, pagina, faixa, treinos, parado, ajuste, mostra: () => { noite = null; } };
})();
