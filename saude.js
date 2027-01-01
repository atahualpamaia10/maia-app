/* ── Saúde: Resumo e Atividade. Junta o relógio (Relogio) e o que ele lança (Corpo). Só leitura ── */
const Saude = (() => {
  const { cx, seg, kpis, li, ls, IC, hm, n0, n1, hl, pl, vz } = UI;
  const M = BO.META_PASSOS, DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const hoje = () => BO.iso(new Date()), mais = (d, n) => BO.soma1(d, n), dt = d => d.slice(8) + '/' + d.slice(5, 7), dow = d => DS[new Date(d + 'T12:00').getDay()];
  const quando = d => d === hoje() ? 'hoje' : d === mais(hoje(), -1) ? 'ontem' : dow(d) + ' ' + dt(d), C = t => t[0].toUpperCase() + t.slice(1);
  const med = l => { const v = l.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }, ult = l => [...l].reverse().find(x => x.v != null);
  /* o que vem do relógio. de: 1 deixa o dia de hoje fora das médias, porque ele ainda não fechou */
  const K = {
    sono: { v: x => x.sono?.nota, f: n0, d: x => pl(Math.round(x), 'ponto', 'pontos') },
    passos: { v: x => x.dia?.passos, f: n0, d: n0, de: 1 },
    rep: { v: x => x.dia?.fcRepouso, f: v => n0(v) + ' bpm', d: x => n1(x) + ' bpm', menos: 1 },
    hrv: { v: x => x.hrv?.noite, f: v => n0(v) + ' ms', d: x => n1(x) + ' ms' },
  };
  const serie = (k, n, pula = 0) => Relogio.faixa(mais(hoje(), -pula), n).map(({ d, x }) => ({ d, x, v: K[k].v(x) ?? null }));
  /* média do período e a seta contra o anterior, que só vale se tiver dado em pelo menos metade dos dias */
  function muda(k, n) {
    const q = K[k], de = q.de || 0, a = serie(k, n, de).map(x => x.v), b = serie(k, n, n + de).map(x => x.v), ma = med(a), mb = b.filter(x => x != null).length >= n / 2 ? med(b) : null;
    return { a: ma, bom: ma == null || mb == null ? null : (ma - mb) * (q.menos ? -1 : 1), h: UI.delta(ma, mb, { f: q.d, menos: q.menos, com: '' }) };
  }
  const treinos = (de, n) => { let t = 0; for (let i = de; i < de + n; i++) t += Corpo.treinosDia(mais(hoje(), -i)); return t; };
  const ponto = x => n1(x) + (x < 2 ? ' ponto' : ' pontos');
  const IT = { Futebol: IC.chuteira, Corrida: IC.corrida, Esteira: IC.corrida, Alongamento: IC.along, Caminhada: App.icone('atividade') };

  /* ── Resumo ── */
  /* barrinhas do cartão: a última cheia; sem dado, um traço */
  function mb(v) {
    const ok = v.filter(x => x > 0); if (ok.length < 2) return '';
    const mx = Math.max(...ok), mn = Math.min(...ok) * .82, u = v.reduce((a, x, i) => x > 0 ? i : a, -1);
    return `<div class="mb" aria-hidden="true">${v.map((x, i) => `<i class="${x > 0 ? i === u ? 'u' : '' : 'z'}"${x > 0 ? ` style="height:${Math.max(8, (x - mn) / (mx - mn || 1) * 100).toFixed(0)}%"` : ''}></i>`).join('')}</div>`;
  }
  const cartao = (n, c, ic, pag, v, un, sub, b) => `<button class="s-${c}" data-f="ir" data-a="${pag}"><span class="t">${ic}${n}</span><b class="v">${v}${un ? `<small>${un}</small>` : ''}</b><span class="s">${sub}</span>${mb(b)}</button>`;
  function cartoes() {
    const S = serie('sono', 14), P = serie('passos', 14), R = serie('rep', 14), H = serie('hrv', 14), s = ult(S), p = ult(P), r = ult(R), h = ult(H), I = App.icone;
    const D = Array.from({ length: 14 }, (_, i) => mais(hoje(), i - 13)).map(d => ({ d, v: Corpo.resumoDia(d).kcal })), d = D.at(-1).v ? D.at(-1) : D.at(-2), rf = Corpo.refeicoes(d.d);
    const tu = Corpo.ultimoTreino(), V = Corpo.vo2(), v = V.at(-1)?.v.vo2, W = Corpo.pesos(), w = W.at(-1), sem = [7, 6, 5, 4, 3, 2, 1, 0].map(i => treinos(i * 7, 7));
    return `<div class="sc">${[
      cartao('Sono', 'son', I('sono'), 'sono', s ? UI.nota(s.v) : '-', s ? 'de 100' : '', s ? `${hm(s.x.sono.min)} dormidas${s.d === hoje() ? '' : ', ' + quando(s.d)}` : 'sem registro', S.map(x => x.v)),
      cartao('Passos', 'cor', I('atividade'), 'atividade', p ? n0(p.v) : '-', '', p ? `${p.v >= M ? 'meta batida' : 'faltam ' + n0(M - p.v)}, ${quando(p.d)}` : 'sem registro', P.map(x => x.v)),
      cartao('Treino', 'cor', I('treino'), 'treino', sem.at(-1), 'em 7 dias', tu ? `último: ${UI.esc(tu.nome.toLowerCase())}, ${quando(tu.d)}` : 'nenhum treino registrado', sem),
      cartao('Dieta', 'lar', I('hoje'), 'hoje', d.v ? n0(d.v) : '-', d.v ? 'kcal' : '', d.v ? `${quando(d.d)}, ${rf.n} de ${pl(rf.de, 'refeição', 'refeições')}` : 'sem registro', D.map(x => x.v)),
      cartao('Repouso', 'ver', I('saude'), 'sono', r ? n0(r.v) : '-', r ? 'bpm' : '', r ? quando(r.d) : 'sem registro', R.map(x => x.v)),
      cartao('HRV', 'son', IC.onda, 'sono', h ? n0(h.v) : '-', h ? 'ms' : '', h ? quando(h.d) : 'sem registro', H.map(x => x.v)),
      cartao('VO2 máx.', 'cor', IC.ar, 'atividade', v ? n1(v) : '-', '', v ? v >= 54 ? 'meta de 54 atingida' : `faltam ${n1(54 - v)} para a meta` : 'sem registro', V.slice(-10).map(x => x.v.vo2)),
      cartao('Peso', 'din', IC.peso, 'medidas', w ? n1(w.kg) : '-', w ? 'kg' : '', w ? quando(w.data) : 'sem registro', W.slice(-12).map(x => x.kg)),
    ].join('')}</div>`;
  }
  function tendencias() {
    const G = [[], [], []], poe = (n, c, ic, pag, sub, h, bom) => G[/Igual/.test(h) ? 2 : bom > 0 ? 0 : 1].push(li(`<i class="ih s-${c}">${ic}</i>`, n, sub, h, { f: 'ir', a: pag }));
    for (const [k, n, c, ic, pag] of [['sono', 'Sono', 'son', 'sono', 'sono'], ['passos', 'Passos', 'cor', 'atividade', 'atividade'], ['rep', 'Repouso', 'ver', 'saude', 'sono'], ['hrv', 'HRV', 'son', '', 'sono']]) {
      const m = muda(k, 30); if (m.h) poe(n, c, ic ? App.icone(ic) : IC.onda, pag, `média de ${K[k].f(m.a)}`, m.h, m.bom);
    }
    const a = treinos(0, 30), b = treinos(30, 30); if (a || b) poe('Treino', 'cor', App.icone('treino'), 'treino', `${pl(a, 'treino', 'treinos')} no período`, UI.delta(a, b, { f: n0, com: '' }), a - b);
    const V = Corpo.vo2(), v = V.at(-1), o = V.filter(x => x.data <= mais(hoje(), -30) && x.data > mais(hoje(), -60)).pop(); if (v && o && v !== o) poe('VO2 máx.', 'cor', IC.ar, 'atividade', `última medição: ${n1(v.v.vo2)}`, UI.delta(v.v.vo2, o.v.vo2, { f: ponto, com: '' }), v.v.vo2 - o.v.vo2);
    const t = ['Melhorando', 'Piorando', 'Estável'].map((n, i) => G[i].length ? `<li class="gh">${n}</li>` + G[i].join('') : '').filter(Boolean);
    return cx('Tendências em 30 dias', t.length ? `<div class="tv">${ls(t)}</div>` : vz('Ainda não há 60 dias de registro para comparar.'), { cls: 'hf', q: 'Últimos 30 dias contra os 30 anteriores. Passos contam até ontem.' });
  }
  function medidas() {
    const m = Corpo.resumoMedidas(); if (!m) return cx('Medidas', vz('Nenhuma medição registrada.'), { cls: 'hf' });
    return cx('Medidas', ls(m.l.map(x => li('', x.n, '', `${n1(x.v)} cm${x.dv ? UI.delta(x.v, x.v - x.dv, { f: y => n1(y) + ' cm', menos: x.dir < 0, com: '' }) : ''}`, { f: 'ir', a: 'medidas' }))) + `<p class="ft"><span>${m.shape ? `Shape <b>${m.shape}</b>, meta 1,618` : ''}</span><span>Próxima medição ${m.prox ? 'em ' + pl(m.prox, 'dia', 'dias') : 'hoje'}</span></p>`, { cls: 'hf tv', q: `Última medição, de ${m.quando}, comparada com a anterior de cada medida.` });
  }
  function resumo() {
    const s = ult(serie('sono', 2)), p = ult(serie('passos', 1)), rf = Corpo.refeicoes(hoje());
    return hl([s ? 'Sono ' + n0(s.v) : '', p ? n0(p.v) + ' passos' : ''].filter(Boolean).join(', ') || 'Sem dados do relógio hoje', `${p ? p.v >= M ? 'Meta de passos batida. ' : `Faltam ${n0(M - p.v)} passos para a meta de hoje. ` : ''}Dieta com ${rf.n} de ${pl(rf.de, 'refeição', 'refeições')}.`) + Relogio.parado() + cartoes() + `<div class="gd">${tendencias()}${medidas()}</div>`;
  }

  /* ── Atividade ── */
  const LEG = '<div class="lg" style="margin-top:10px"><span><i></i>Meta batida</span><span><i style="--k:38%"></i>Abaixo da meta</span></div>';
  function calendario() {
    const ini = mais(BO.segunda(hoje()), -28), m = Object.fromEntries(serie('passos', 35).map(x => [x.d, x.v]));
    return cx('Calendário de passos', `<div class="mp cd_"><span></span>${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(x => `<span class="d_">${x}</span>`).join('')}${Array.from({ length: 35 }, (_, i) => { const d = mais(ini, i), v = m[d], f = v >= M; return (i % 7 ? '' : `<span>${dt(d)}</span>`) + (d > hoje() ? `<i class="n">${+d.slice(8)}</i>` : `<button class="${f ? 'e' : ''}${d === hoje() ? ' on' : ''}" style="--p:${f ? 100 : v ? 30 : 0}%" data-dica="${dow(d)}, ${dt(d)}|${v != null ? n0(v) + ' passos' : 'sem relógio'}">${+d.slice(8)}</button>`); }).join('')}</div>${LEG}`, { cls: 'hf', q: 'Cada linha é uma semana.' });
  }
  function atividade() {
    const n = +UI.s('saP', 30), l = serie('passos', n), fe = serie('passos', n, 1).filter(x => x.v != null), u = ult(l), ok = fe.filter(x => x.v >= M).length, m = muda('passos', n), p = n > 14;
    const V = Corpo.vo2(), v = V.at(-1)?.v.vo2, T = Relogio.treinos().slice(0, 5), mx = l.reduce((a, x) => x.v > (a?.v ?? 0) ? x : a, null);
    /* sequência: o dia de hoje só entra depois de bater a meta */
    let sq = 0, r = 0, mr = 0; for (const x of l) { r = x.v >= M ? r + 1 : 0; mr = Math.max(mr, r); } for (const x of [...l].reverse()) { if (x.v >= M) sq++; else if (x.d !== hoje()) break; }
    return hl(u ? `${n0(u.v)} passos ${quando(u.d)}` : 'Sem passos registrados', u ? u.v >= M ? `Meta de ${n0(M)} batida.` : `Faltam ${n0(M - u.v)} para a meta de ${n0(M)}.` : '', `<div class="dr">${seg('saP', [['14', '14 dias'], ['30', '30'], ['90', '90']], n, 'Período')}</div>`) + Relogio.parado()
      + kpis([['Média por dia', m.a == null ? '-' : n0(m.a), '', { s: UI.mini(fe.map(x => x.v)), d: m.h, q: 'Conta só os dias fechados, até ontem.' }], ['Dias na meta', `${ok} de ${fe.length}`, fe.length ? Math.round(ok / fe.length * 100) + '% dos dias fechados' : ''], ['Sequência na meta', pl(sq, 'dia', 'dias'), `maior do período: ${pl(mr, 'dia', 'dias')}`], ['Melhor dia', mx ? n0(mx.v) : '-', mx ? quando(mx.d) : '']])
      + `<div class="gd" style="margin-top:14px">${cx('Passos por dia', UI.barras(l.map(x => ({ l: p ? dt(x.d) : String(+x.d.slice(8)), v: x.v, on: x.d === hoje(), cls: x.v < M ? 'ab' : '', t: `${dow(x.d)}, ${dt(x.d)}|${x.v == null ? 'sem relógio' : n0(x.v) + ' passos'}` })), { alt: 200, val: p ? 'on' : 'todos', meta: M, metaT: 'meta', dens: p ? Math.ceil(n / 6) : 1 }) + LEG, { cls: 'hf', q: 'Passos do relógio. A linha marca a meta do dia.' })}${calendario()}
      ${cx('VO2 máx.', Corpo.grafVo2(), { cls: 'hf', q: 'As 12 últimas medições do Garmin.', sub: v ? `<b>${n1(v)}</b>${v >= 54 ? ', meta atingida' : `, faltam ${n1(54 - v)} para a meta`}` : '', dir: '<button class="btn" data-f="missao" data-a="vo2">Ver tudo</button>' })}
      ${cx('Atividades do relógio', T.length ? ls(T.map(x => li(`<i class="ih">${IT[x.nome] || IC.halter}</i>`, UI.esc(x.nome), `${quando(x.dia)}, ${x.min} min${x.km ? ', ' + n1(x.km) + ' km' : ''}`, `<span class="dl">${n0(x.kcal)} kcal</span>`))) : vz('Nenhuma atividade gravada pelo relógio.'), { cls: 'hf' })}</div>`;
  }

  return { pagina: p => !Corpo.pronto() || !Relogio.pronto() ? '' : p === 'atividade' ? atividade() : resumo() };
})();
