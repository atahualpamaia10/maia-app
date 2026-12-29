/* ── Relógio: o que o robô da Garmin grava todo dia às 8h30 (sono, corpo e treinos). Só leitura ── */
const Relogio = (() => {
  const { cx, hl, seg, kpis, barras, hm, n0, n1, IC } = UI;
  const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let L = null, noite = null;                      // L: dias em ordem; noite: a escolhida na página Sono
  const hoje = () => BO.iso(new Date()), dt = d => d.slice(8) + '/' + d.slice(5, 7), dow = d => DS[new Date(d + 'T12:00').getDay()];
  const med = l => { const v = l.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const quando = d => { const n = BO.entre(d, hoje()); return n === 0 ? 'esta noite' : n === 1 ? 'noite de ontem' : `${dow(d)}, ${dt(d)}`; };
  const noites = () => L.filter(x => x.dados.sono);
  const dif = (v, m, un = '') => { const d = Math.round(v - m); return d ? `${n0(Math.abs(d))}${un} ${d > 0 ? 'acima' : 'abaixo'} da média` : 'na média'; };

  async function recarrega() {
    const { data, error } = await SB.from('garmin_dias').select('dia,dados,updated_at').gte('dia', BO.soma1(hoje(), -120)).order('dia');
    if (error) { L = L || []; App.erro('Não carregou os dados da Garmin. Recarregue a página.'); } else L = data;
    App.pinta();
  }
  const ultimaVez = () => L && L.length ? L.reduce((a, x) => x.updated_at > a ? x.updated_at : a, '') : '';
  /* aviso se o robô parar: mais de 36 horas sem gravar */
  const parado = () => { const u = ultimaVez(); return u && Date.now() - new Date(u) > 36 * 36e5 ? `<div class="av"><span>A Garmin não atualiza desde ${new Date(u).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}. Sono e passos podem estar velhos.</span></div>` : ''; };
  const ajuste = () => { const u = ultimaVez(); return u ? cx('Garmin', `<p class="nota">Puxa sozinho todo dia às 8h30. Última vez: ${new Date(u).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</p>`) : ''; };

  /* a janela de dias do calendário, com buraco onde não teve relógio */
  const faixa = (ate, n) => { const m = Object.fromEntries(L.map(x => [x.dia, x.dados])); return Array.from({ length: n }, (_, i) => { const d = BO.soma1(ate, i - n + 1); return { d, x: m[d] || {} }; }); };
  const corpoDia = x => x.dia && x.dia.passos != null ? x.dia : null;

  /* ── Início ── */
  /* gráfico de linha dos cards: o último dia em destaque, buraco onde não teve relógio */
  function traco(f, val, rot, txt, dens, min) {
    const u = f.length - 1, v = f.map(x => val(x) ?? null), c = v.filter(x => x != null), lo = Math.min(...c), hi = Math.max(...c), fo = Math.max(2, (hi - lo) * .25);
    return UI.linha({ xs: f.map((_, i) => i / u), series: [{ v, area: true }], alt: 62, limpo: true, min: min ?? lo - fo, max: hi,
      pontos: [{ x: 1, v: v[u] }], rot: f.map((x, i) => [i / u, i === u ? `<b>${rot(x)}</b>` : rot(x)]).filter((_, i) => (u - i) % dens === 0),
      dica: i => `${dow(f[i].d)}, ${dt(f[i].d)}<b>${v[i] == null ? 'sem relógio' : txt(f[i])}</b>` });
  }
  function cardSono() {
    const ns = noites(); if (!ns.length) return '';
    const u = ns[ns.length - 1], s = u.dados.sono, f = faixa(u.dia, 14), m = med(f.slice(0, 13).map(x => x.x.sono?.nota)), falta = BO.entre(u.dia, hoje());
    return cx('Sono', `<div class="pz"><b class="vv">${s.nota}</b><span class="dl">${m ? dif(s.nota, m) : ''}</span></div>${traco(f, x => x.x.sono?.nota, x => String(+x.d.slice(8)), x => `nota ${x.x.sono.nota}, ${hm(x.x.sono.min)}`, 3)}<p class="ft"><span>Dormiu <b>${hm(s.min)}</b></span><span>HRV <b>${u.dados.hrv?.noite ?? '-'}</b></span></p>`,
      { ic: IC.lua, g: 'son', f: 'ir', a: 'sono', sub: falta ? `${quando(u.dia)}${falta === 1 ? ', a última com relógio' : ', a última com relógio'}` : '' });
  }
  function cardOntem() {
    const o = BO.soma1(hoje(), -1), f = faixa(o, 7), x = corpoDia(f[6].x); if (!x) return '';
    const m = med(f.slice(0, 6).map(y => corpoDia(y.x)?.passos)), parc = x.ate && x.ate.slice(0, 10) === o;
    return cx('Ontem', `<div class="pz"><b class="vv">${n0(x.passos)}</b><span class="dl">passos${m && !parc ? ', ' + dif(x.passos, m) : ''}</span></div>${traco(f, y => corpoDia(y.x)?.passos, y => dow(y.d).slice(0, 3), y => n0(corpoDia(y.x).passos) + ' passos', 1, 0)}<p class="ft"><span>Body Battery <b>${x.bbMax ?? '-'}</b></span><span>Repouso <b>${x.fcRepouso ?? '-'} bpm</b></span></p>`,
      { ic: IC.pulso, g: 'cor', f: 'ir', a: 'sono', sub: parc ? `o relógio só mandou até as ${+x.ate.slice(11, 13)}h` : '' });
  }

  /* ── página Sono ── */
  const MS = {
    nota: { n: 'Nota', v: x => x.sono?.nota, f: v => n0(v), ref: 80, min: 40, max: 100, leg: 'a linha é 80, o "bom" da Garmin' },
    horas: { n: 'Horas', v: x => x.sono && x.sono.min / 60, f: v => hm(v * 60), leg: 'a linha é o quanto o corpo pedia, na média', refF: l => med(l.map(x => x.x.sono?.precisava && x.x.sono.precisava / 60)) },
    hrv: { n: 'HRV', v: x => x.hrv?.noite, f: v => n0(v) + ' ms', leg: 'a faixa é o teu normal', fx: l => { const u = [...l].reverse().find(x => x.x.hrv?.baixo); return u ? [u.x.hrv.baixo, u.x.hrv.alto] : null; }, min: 20 },
  };
  const MD = {
    passos: { n: 'Passos', v: x => corpoDia(x)?.passos, f: v => n0(v) + ' passos', ref: 10000, leg: 'a linha é a meta de 10 mil' },
    bb: { n: 'Body Battery', v: x => corpoDia(x)?.bbMax, f: v => n0(v), max: 100, leg: 'o mais alto do dia' },
    rep: { n: 'Repouso', v: x => corpoDia(x)?.fcRepouso, f: v => n0(v) + ' bpm', min: 35, leg: 'batimento em repouso, menor é melhor' },
    est: { n: 'Estresse', v: x => corpoDia(x)?.estresse, f: v => n0(v), max: 60, leg: 'média do dia, menor é melhor' },
  };
  function graf(M, f, sel, clica) {
    const p = f.length > 14, cur = v => M === MS.horas ? hm(v * 60) : UI.curto(v);
    return barras(f.map(x => ({ l: p ? dt(x.d) : String(+x.d.slice(8)), v: M.v(x.x) ?? null, on: x.d === sel, f: clica && x.x.sono ? 'noite' : '', a: x.d, t: `${dow(x.d)}, ${dt(x.d)}|${M.v(x.x) == null ? 'sem relógio' : M.f(M.v(x.x))}` })),
      { alt: 170, val: p ? 'on' : 'todos', fmt: cur, meta: M.refF ? M.refF(f) : M.ref ?? null, faixa: M.fx ? M.fx(f) : null, min: M.min ?? null, max: M.max || 0, dens: p ? Math.ceil(f.length / 6) : 1 });
  }
  function pagina() {
    if (!L) return '';
    const ns = noites(); if (!ns.length) return UI.vz('Nenhuma noite com o relógio ainda.');
    const ult = ns[ns.length - 1].dia, sel = noite && ns.some(x => x.dia === noite) ? noite : ult, u = ns.find(x => x.dia === sel), s = u.dados.sono, h = u.dados.hrv || {};
    const n = +UI.s('sN', 14), k = UI.s('sM', 'nota'), M = MS[k], f = faixa(ult > hoje() ? ult : hoje(), n), com = f.filter(x => x.x.sono);
    const mm = med(com.map(x => M.v(x.x))), nD = +UI.s('dN', 14), kD = UI.s('dM', 'passos'), D = MD[kD], fD = faixa(BO.soma1(hoje(), -1), nD), mD = med(fD.map(x => D.v(x.x)));
    const deve = s.precisava ? s.precisava - s.min : null, st = { BALANCED: 'equilibrado', UNBALANCED: 'fora do normal', LOW: 'baixo', POOR: 'ruim' }[h.status];
    const boas = com.filter(x => x.x.sono.nota >= 80).length;
    let seq = 0; for (let i = ns.length - 1; i >= 0 && ns[i].dados.sono.nota >= 80; i--) seq++;
    const P = [['14', '14'], ['30', '30'], ['90', '90']];
    return hl(`Nota ${s.nota}, dormiu ${hm(s.min)}`, `${quando(sel)[0].toUpperCase() + quando(sel).slice(1)}, das ${s.dormiu} às ${s.acordou}.${deve != null ? deve > 5 ? ` O corpo pedia ${hm(s.precisava)}, faltaram ${hm(deve)}.` : ' Dormiu o que o corpo pedia.' : ''}`, sel !== ult ? `<div class="dr"><button class="btn" data-f="noite" data-a="${ult}">Voltar pra última</button></div>` : '')
      + parado() + `<div class="gd">
      ${cx('Noite a noite', `<div class="fl">${seg('sM', Object.entries(MS).map(([a, x]) => [a, x.n]), k, 'O que mostrar')}</div>${graf(M, f, sel, true)}<p class="ft" style="margin-top:12px"><span>Média <b>${mm == null ? '-' : M.f(mm)}</b> em ${UI.pl(com.length, 'noite', 'noites')}</span><span>${M.leg}</span></p>`, { cls: 'w2', sub: 'clica numa noite pra ver o detalhe', dir: seg('sN', P, n, 'Quantas noites') })}
      ${cx('Como foi a noite', UI.faixa([['Profundo', s.prof], ['REM', s.rem], ['Leve', s.leve], ['Acordado', s.acordado]].map(([a, v]) => ({ n: a, v: v || 0, t: hm(v || 0) }))) + `<div style="height:10px"></div>` + UI.ls([['HRV', h.noite ? `${h.noite} ms` : '-', st ? 'na semana, ' + st : ''], ['Batimento médio', s.fc ? s.fc + ' bpm' : '-', ''], ['Despertares', s.despertares ?? '-', ''], ['Estresse na noite', s.estresse ?? '-', ''], ['Oxigenação', s.spo2 ? s.spo2 + '%' : '-', '']].map(([a, v, b]) => UI.li('', a, b, v))), { sub: `${dow(sel)}, ${dt(sel)}` })}
      ${cx('Dia a dia', `<div class="fl">${seg('dM', Object.entries(MD).map(([a, x]) => [a, x.n]), kD, 'O que mostrar')}</div>${graf(D, fD, BO.soma1(hoje(), -1), false)}<p class="ft" style="margin-top:12px"><span>Média <b>${mD == null ? '-' : D.f(mD)}</b></span><span>${D.leg}</span></p>`, { cls: 'w2', g: 'cor', dir: seg('dN', P, nD, 'Quantos dias') })}
      ${cx('Noites boas', `<div class="pz"><b class="vv">${boas} de ${com.length}</b><span class="dl">com nota 80 ou mais</span></div>${UI.prog(com.length ? boas / com.length : 0, 'al')}<p class="ft" style="margin-top:14px"><span>${seq ? `<b>${seq}</b> seguida${seq > 1 ? 's' : ''} agora` : `Faltaram <b>${80 - ns[ns.length - 1].dados.sono.nota}</b> pontos na última`}</span></p>`, { cls: 'st', sub: `últimos ${n} dias` })}</div>`;
  }
  UI.faz('noite', d => { noite = d; App.agora(); });

  /* treinos que o relógio gravou, pro Treino */
  const TP = { strength_training: 'Musculação', running: 'Corrida', treadmill_running: 'Esteira', walking: 'Caminhada', soccer: 'Futebol', cycling: 'Bicicleta', indoor_cycling: 'Bicicleta', hiit: 'HIIT', yoga: 'Alongamento', other: 'Outro' };
  const treinos = () => (L || []).flatMap(x => (x.dados.treinos || []).map(t => ({ ...t, dia: x.dia, nome: TP[t.tipo] || (/soccer/.test(t.tipo) ? 'Futebol' : String(t.tipo).replace(/_/g, ' ')) }))).sort((a, b) => a.dia + a.hora < b.dia + b.hora ? 1 : -1);

  return { liga: () => recarrega().catch(() => {}), recarrega, pronto: () => !!L, pagina, cardSono, cardOntem, treinos, parado, ajuste, mostra: () => { noite = null; } };
})();
