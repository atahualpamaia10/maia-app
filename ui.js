/* As peças de tela, iguais em todas as páginas: caixa, chamada, botões do gráfico, barras, linha, progresso e janela.
   Botão que troca uma escolha: data-s="chave:valor". Botão que faz algo: data-f="nome" data-a="argumento". */
const UI = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    onda: I('<path d="M3 12h4l2.500-6 4 12 2.500-6h5"/>'), ar: I('<path d="M4 9h10a2.500 2.500 0 1 0-2.500-2.500M4 13h14a2.500 2.500 0 1 1-2.500 2.500M4 17h7"/>'), peso: I('<rect x="4" y="4.500" width="16" height="15.500" rx="3"/><path d="M8.500 10a3.500 3.500 0 0 1 7 0zM12 10l1.200-2"/>'),
    abre: I('<path d="M14 5h5v5M19 5l-6 6M10 19H5v-5M5 19l6-6"/>'), ok: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>'), volta: I('<path d="M14.5 6l-6 6 6 6"/>'), vai: I('<path d="M9.5 6l6 6-6 6"/>'),
    lua: I('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>'), pulso: I('<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>'), semana: I('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    halter: I('<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>'), chuteira: I('<path d="M3.5 5.8c1.8 1 3.8 1 5.6 0l2.7 4.4c1.9 1.7 4.8 1.6 7 2.6 1.4.6 2 1.7 2 3.4H3.5z"/><path d="M11.4 9.6L9 11.2M6.2 16.2v3.2M12 16.2v3.2M17.8 16.2v3.2"/>'),
    corrida: I('<circle cx="14.8" cy="4.6" r="1.9"/><path d="M13 8.5l-3.4 5 3.4 2.6-1 5M13 8.5L9 8l-2.5 3M13 8.5l2 3.5 3.5.6M9.6 13.5L8 17l-4 .5"/>'),
    along: I('<circle cx="8.6" cy="6" r="2.1"/><path d="M10.4 10l2.1 5M12.5 15L9 21M12.5 15l4 6M10.4 10c2-2.6 4.6-4.4 8.6-5M10.8 11.2L6.6 14"/>'),
    medit: I('<circle cx="12" cy="5" r="2.2"/><path d="M12 9.6c-3 0-4.4 2.4-5.6 6M12 9.6c3 0 4.4 2.4 5.6 6M12 9.6v5M4 19.6c3.2.6 5.4-.4 8-2.6 2.6 2.2 4.8 3.2 8 2.6"/>'),
    livro: I('<path d="M12 6.8C10.2 5.4 7.6 4.9 4 4.9v12.6c3.6 0 6.2.5 8 1.9 1.8-1.4 4.4-1.9 8-1.9V4.9c-3.6 0-6.2.5-8 1.9zM12 6.8v12.6"/>'),
    nome: I('<path d="M4 7h16M4 12h10M4 17h7"/>'), valor: I('<path d="M5 19v-6M12 19V5M19 19v-9"/>'), tipo: I('<path d="M4 4.5h7l9 9-7 7-9-9z"/><path d="M8 8.500h.01"/>'), conta: I('<path d="M4 9.5L12 5l8 4.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.500h16"/>'), saldo: I('<path d="M4 18l5.500-6 3.500 3.500L20 8"/>'), passo_: I('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    mais: I('<path d="M12 5.5v13M5.5 12h13"/>'), menos: I('<path d="M5.5 12h13"/>'), fogo: I('<path d="M12 3.5c.5 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2-4.5.3 1.5 1 2.3 2 2.5C10.2 9.5 10.5 6 12 3.5z"/>'),
  };

  /* números */
  const f2 = v => (Math.abs(+v || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sn = (v, s) => v < 0 ? '−' : s && v > 0 ? '+' : '';
  const rs = (v, s) => { const [a, c] = f2(v).split(','); return `<span class="rs">${sn(v, s)}<i>R$</i> ${a}<small>,${c}</small></span>`; };
  const rt = (v, s) => sn(v, s) + 'R$\u00a0' + f2(v);
  const mil = v => (v < 0 ? '−' : '') + 'R$ ' + Math.round(Math.abs(v)).toLocaleString('pt-BR');
  const n0 = v => Math.round(+v || 0).toLocaleString('pt-BR'), n1 = v => (Math.round((+v || 0) * 10) / 10).toLocaleString('pt-BR');
  const curto = v => { const a = Math.abs(v), f = (x, d) => x.toLocaleString('pt-BR', { maximumFractionDigits: d }); return a >= 1e6 ? f(v / 1e6, 2) + ' mi' : a >= 1e4 ? f(v / 1e3, 0) + ' mil' : a >= 1e3 ? f(v / 1e3, 1) + ' mil' : String(Math.round(v)); };
  const hm = m => m < 60 ? Math.round(m) + ' min' : `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
  const pl = (n, um, mais) => `${n0(n)} ${n === 1 ? um : mais}`;
  const cel = () => innerWidth < 900;

  /* escolhas e ações. Linha de tabela também responde ao Enter */
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('tr[data-f]')) e.target.click(); });
  /* a última escolha dele em cada tela fica guardada no aparelho: botões, filtros, contas marcadas e mês.
     Mudou ou tirou uma opção de um botão: trocar a chave dele, porque a escolha antiga continua guardada.
     O mês vale até o mês do calendário virar, pra não abrir em janeiro quando já é fevereiro */
  const TELA = (() => { try { return JSON.parse(localStorage.getItem('lifeos.tela')) || {}; } catch (e) { return {}; } })();
  const guarda = (k, v) => { TELA[k] = v; try { localStorage.setItem('lifeos.tela', JSON.stringify(TELA)); } catch (e) {} }, lembra = k => TELA[k];
  const esteMes = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };
  const guardaMes = (k, v) => guarda(k, { v, em: esteMes() }), lembraMes = (k, d) => TELA[k] && TELA[k].em === esteMes() ? TELA[k].v : d;
  const S = new Proxy(TELA.s || (TELA.s = {}), { set(o, k, v) { o[k] = v; guarda('s', o); return true; } }), F = {};
  const s = (k, d) => S[k] ?? d;
  const faz = (n, fn) => { F[n] = fn; };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-s],[data-f]'); if (!b || b.disabled) return;
    if (b.dataset.s) { const i = b.dataset.s.indexOf(':'); S[b.dataset.s.slice(0, i)] = b.dataset.s.slice(i + 1); refaz(b); return; }
    F[b.dataset.f]?.(b.dataset.a, b, e);
  });
  /* redesenha a página e a janela sem perder o foco do teclado */
  function refaz(b) {
    const sel = b && b.dataset.s ? `[data-s="${CSS.escape(b.dataset.s)}"]` : null, naJan = b && jan.contains(b);
    App.agora(); if (J && jan.open) monta();
    if (sel) (naJan ? jan : $('view')).querySelector(sel)?.focus({ preventScroll: true });
  }

  /* chamada da página: a frase que resume tudo, e o apoio */
  const hl = (t, sub, dir = '') => `<header class="hl"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${dir}</header>`;
  /* caixa. f/a: o que o clique na caixa inteira faz */
  const cx = (t, corpo, { ic = '', sub = '', dir = '', cls = '', f = '', a = '', g = '', q = '' } = {}) => `<section class="cx ${cls} ${g ? 'g-' + g : ''}${f ? ' cl' : ''}"${f ? ` data-f="${f}" data-a="${esc(a)}"` : ''}><header>${ic ? `<i class="ic">${ic}</i>` : ''}<h3>${t}${q ? info(q) : ''}${sub ? `<small>${sub}</small>` : ''}</h3>${dir}${f ? `<button class="xp" data-f="${f}" data-a="${esc(a)}" aria-label="Abrir ${esc(String(t).replace(/<[^>]+>/g, ''))}">${IC.abre}</button>` : ''}</header>${corpo}</section>`;
  const seg = (k, ops, v, rot = '') => `<div class="sg" role="group"${rot ? ` aria-label="${rot}"` : ''}>${ops.map(([o, n, q]) => `<button data-s="${k}:${o}" aria-pressed="${String(o) === String(v)}">${n}${q != null ? `<em>${q}</em>` : ''}</button>`).join('')}</div>`;
  const kpis = (l, cls = '') => `<div class="kp n${l.length} ${cls}">${l.map(([n, v, sub, x]) => { const t = x && x.f ? 'button' : 'div'; return `<${t} class="${x && x.cls || ''}"${x && x.f ? ` data-f="${x.f}" data-a="${esc(x.a)}"` : ''}><span>${n}${x && x.q ? info(x.q) : ''}</span>${x && x.s ? `<div class="vl"><b>${v}</b>${x.s}</div>` : `<b>${v}</b>`}${x && x.d || ''}${sub ? `<small>${sub}</small>` : ''}</${t}>`; }).join('')}</div>`;
  const prog = (p, cls = '') => `<span class="pg ${cls}"><i style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></span>`;
  const anel = (p, v, sub = '', cls = '') => { const c = 2 * Math.PI * 42; return `<div class="an ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/>${p > 0 ? `<circle class="v" cx="50" cy="50" r="42" stroke-dasharray="${(c * Math.min(1, p)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>` : ''}</svg><div><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`; };
  const ck = (on, f, a, rot) => `<button class="ck" data-f="${f}" data-a="${esc(a)}" aria-pressed="${!!on}" aria-label="${on ? 'Desmarcar' : 'Marcar'} ${esc(rot)}">${IC.ok}</button>`;
  const lk = (t, f, a = '') => `<button class="lk" data-f="${f}" data-a="${esc(a)}">${t}</button>`;
  /* linha de lista: esq (check ou rótulo), texto, apoio, valor à direita; f/a: clique na linha */
  const li = (esq, t, sub, dir, { f = '', a = '', cls = '' } = {}) => { const m = `<span class="tx_">${t}${sub ? `<small>${sub}</small>` : ''}</span>${dir ? `<em>${dir}</em>` : ''}`; return `<li class="${cls}">${esq || ''}${f ? `<button class="ro" data-f="${f}" data-a="${esc(a)}">${m}</button>` : m}</li>`; };
  const ls = l => `<ul class="ls">${l.join('')}</ul>`;
  /* barras deitadas: [{n, sub, v: texto, p: 0 a 1, de: início 0 a 1, cls, f, a, fx: [de, até], t: traço}] */
  const hb = l => `<div class="hbw"><div class="hb">${l.map(x => { const T = x.f ? 'button' : 'div'; return `<${T} class="${x.cls || ''}"${x.f ? ` data-f="${x.f}" data-a="${esc(x.a)}"` : ''}><span>${x.n}${x.sub ? ` <small>${x.sub}</small>` : ''}</span><span>${x.v}</span><span class="tr_">${x.fx ? `<u style="left:${(x.fx[0] * 100).toFixed(1)}%;width:${((x.fx[1] - x.fx[0]) * 100).toFixed(1)}%"></u>` : ''}<i style="left:${((x.de || 0) * 100).toFixed(1)}%;width:${Math.max(0, Math.min(1 - (x.de || 0), x.p) * 100).toFixed(1)}%"></i>${x.t != null ? `<s style="left:${(x.t * 100).toFixed(1)}%"></s>` : ''}</span></${T}>`; }).join('')}</div></div>`;
  /* uma faixa dividida em partes: [{n, v, t: valor escrito}], do tom cheio pro claro */
  const TOM = ['100%', '64%', '40%', '22%'], tons = l => l.map((x, i) => ({ ...x, k: x.k || TOM[i % 4] })).filter(x => x.v > 0);
  const faixa = l => { const m = tons(l); return `<div class="fx1">${m.map(x => `<i style="flex:${x.v} 0 0;--k:${x.k}" data-dica="${esc(x.n + '|' + (x.d || x.t))}"></i>`).join('')}</div><div class="nf">${m.map(x => `<div><span><i style="--k:${x.k}"></i>${x.n}</span><b>${x.t}</b></div>`).join('')}</div>`; };
  const leg = l => `<div class="lg">${l.map(([n, k]) => `<span><i style="--k:${k}"></i>${n}</span>`).join('')}</div>`;
  /* rosca: [{n, v, t}] do tom cheio pro claro, com o total no meio */
  function rosca(l, big, sub) {
    const m = tons(l), T = m.reduce((a, x) => a + x.v, 0) || 1, C = 2 * Math.PI * 62, cor = x => `color-mix(in srgb,var(--c) ${x.k},var(--card))`; let at = 0;
    return `<div class="ros"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(m.map(x => x.n + ': ' + x.t).join('. '))}">${m.map(x => { const q = x.v / T * C, L = Math.max(1, q - (m.length > 1 ? 2.5 : 0)), r = `<circle cx="80" cy="80" r="62" style="stroke:${cor(x)}" stroke-dasharray="${L.toFixed(2)} ${(C - L).toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}" data-dica="${esc(x.n + '|' + x.t)}"/>`; at += q; return r; }).join('')}<text x="80" y="82"${String(big).length > 9 ? ` style="font-size:${Math.max(11, Math.floor(165 / String(big).length))}px"` : ''}>${big}</text><text class="s" x="80" y="100">${sub}</text></svg><ul>${m.map(x => `<li><i style="background:${cor(x)}"></i><span>${x.n}</span><b>${Math.round(x.v / T * 100)}%</b><small>${x.t}</small></li>`).join('')}</ul></div>`;
  }
  /* melhor ou pior que antes. menos: quanto menor, melhor; neutro: sem cor */
  function delta(a, b, { menos, neutro, f, com = 'que antes' } = {}) {
    if (a == null || b == null || !b && !f) return '';
    const d = a - b, t = f ? f(Math.abs(d)) : Math.round(Math.abs(d) / Math.abs(b) * 100) + '%';
    if (Math.abs(d) < 1e-9 || /^0( |%|$)/.test(t)) return `<span class="dt"><b style="all:unset">Igual</b></span>`;
    return `<span class="dt ${neutro ? '' : d < 0 === !!menos ? 'up' : 'dn_'}"><i class="${d > 0 ? '' : 'f'}" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M3 9 9 3M4.500 3H9v4.500"/></svg></i>${t}<small>${d > 0 ? 'a mais' : 'a menos'} ${com}</small></span>`;
  }
  function mini(v) {
    const ok = v.filter(x => x != null); if (ok.length < 3) return '';
    const mx = Math.max(...ok), mn = Math.min(...ok), p = v.map((x, i) => x == null ? null : [2 + i * 60 / (v.length - 1), 19 - (mx === mn ? .5 : (x - mn) / (mx - mn)) * 16]).filter(Boolean), e = p[p.length - 1];
    return `<svg class="sp_" viewBox="0 0 64 22" aria-hidden="true"><polyline points="${p.map(q => q.map(n => n.toFixed(1)).join()).join(' ')}"/><circle cx="${e[0]}" cy="${e[1].toFixed(1)}" r="2.6"/></svg>`;
  }
  /* quadradinho com as iniciais, a cor sai do nome */
  const info = t => `<span class="qi" tabindex="0" role="note" aria-label="${esc(t)}" data-dica="${esc(t)}">?</span>`;
  /* nota de 0 a 100 no quadrado. A cor segue as faixas da Garmin: vermelho, amarelo, verde e verde forte */
  const nivel = v => v >= 90 ? 3 : v >= 80 ? 2 : v >= 60 ? 1 : 0;
  const nota = v => `<span class="nota_ nt${nivel(v)}">${v}</span>`;
  /* tabela do Mac: cols [[título, ícone, classe]], linhas [{c: células, f, a, cls}] */
  const tabela = (cols, lin) => `<div class="tx"><table><thead><tr>${cols.map(([t, i, c]) => `<th class="${c || ''}"><span>${i || ''}${t}</span></th>`).join('')}</tr></thead><tbody>${lin.map(r => `<tr class="${r.cls || ''}"${r.f ? ` data-f="${r.f}" data-a="${esc(r.a)}" tabindex="0"` : ''}>${r.c.map((x, k) => `<td class="${cols[k][2] || ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const vz = t => `<p class="vz">${t}</p>`;

  /* barras: [{l: rótulo, v, t: dica, on, f, a, cls}]. Aceita valor negativo; meta e faixa são linhas de referência */
  /* x.p: partes empilhadas [{v, k: tom}]; x.g: par lado a lado [a, b]. eixo: linhas com valor à esquerda; metaT: nome da linha de meta */
  function barras(l, { alt = 150, val = 'todos', fmt = curto, meta = null, metaT = '', faixa = null, dens = 1, min = null, max = 0, eixo = alt >= 130, larg = 430 } = {}) {
    if (l.some(x => Math.abs(x.v ?? 0) >= 1e5)) fmt = curto;
    /* número em cima de todas as colunas só quando cabe; senão, no escolhido e no maior */
    const cabe = Math.max(...l.map(x => x.v == null ? 0 : String(fmt(x.v)).length)) * 6.6 <= (cel() ? 270 : innerWidth < 1180 ? larg * .74 : larg) / l.length, topoI = l.reduce((a, x, i) => (x.v ?? -Infinity) > (l[a].v ?? -Infinity) ? i : a, 0), vz_ = (i, k) => l[i + k] ? l[i + k].v ?? -Infinity : -Infinity;
    const livre = i => vz_(i, -1) <= l[i].v && vz_(i, 1) <= l[i].v, onI = l.findIndex(x => x.on);
    const mostra = (x, i) => cabe ? val === 'todos' || x.on : x.on ? livre(i) : val === 'todos' && i === topoI && !(Math.abs(i - onI) < 3 && onI >= 0 && livre(onI));
    const vs = l.map(x => x.g ? Math.max(...x.g) : x.v ?? 0), base = min ?? 0; let mx = Math.max(...vs, meta ?? -Infinity, faixa ? faixa[1] : -Infinity, max, l.some(x => x.v) ? base + 1e-9 : base + 1), mn = Math.min(...vs.filter((_, i) => l[i].v != null), base), grade = '';
    const st = passo(mx - mn || 1, 4);
    if (eixo) { mx = max && mx === max ? max : Math.ceil(mx / st - 1e-9) * st; if (mn < base) mn = Math.floor(mn / st) * st; }
    const am = mx - mn || 1, y = v => (v - mn) / am * 100, z = y(Math.max(base, mn));
    if (eixo) for (let t = Math.ceil(mn / st - 1e-9) * st; t <= (l.some(x => x.v) ? mx + st / 1e3 : base); t += st) grade += `<span class="gl_${Math.abs(t - base) < st / 1e3 ? ' z' : ''}" style="bottom:calc(20px + ${y(t) / 100} * var(--h))"><span>${fmt(Math.abs(t) < st / 1e3 ? 0 : t)}</span></span>`;
    return `<div class="bw${eixo ? ' ei' : ''}${metaT ? ' mm' : ''}"><div class="bs${l.length > 20 ? ' mt' : ''}" style="--h:${alt}px">${grade}${faixa ? `<u class="fx_" style="bottom:calc(20px + ${y(faixa[0]) / 100} * var(--h));height:calc(${(y(faixa[1]) - y(faixa[0])) / 100} * var(--h))"></u>` : ''}${meta != null ? `<u style="bottom:calc(20px + ${y(meta) / 100} * var(--h))">${metaT ? `<b><small>${metaT}</small>${fmt(meta)}</b>` : ''}</u>` : ''}${l.map((x, i) => {
      const v = x.v, h = v == null ? 0 : Math.max(v === base ? 0 : 1.5, Math.abs(y(v) - z)), b = v == null ? 0 : v < base ? y(v) : z, T = x.f ? 'button' : 'div', topo = v == null ? 0 : Math.max(x.g ? y(Math.max(...x.g)) : y(v), z), B = (c, b, h, e = '') => `<i class="${c}" style="bottom:${b.toFixed(1)}%;height:${h};${e}"></i>`;
      let ac = z; const ps = (x.p || []).filter(q => q.v > 0);
      const corpo = v == null ? '' : x.g ? x.g.map((q, k) => q > 0 ? B('g' + (k + 1), z, (y(q) - z).toFixed(1) + '%') : '').join('') : ps.length ? ps.map((q, k) => { const a = y(q.v) - y(0), r = B('sg_' + (k === ps.length - 1 ? ' tp' : ''), ac, `calc(${a.toFixed(2)}% - ${k === ps.length - 1 ? 0 : 2}px)`, `--k:${q.k}`); ac += a; return r; }).join('') : B('', b, h.toFixed(1) + '%');
      return `<${T} class="${x.on ? 'on ' : ''}${x.cls || ''}${v == null ? ' oc' : ''}${v < base ? ' ng' : ''}"${x.f ? ` data-f="${x.f}" data-a="${esc(x.a)}" aria-label="${esc((x.t || x.l).replace(/[|~]/g, ': '))}"` : ''} data-dica="${esc(x.t || x.l + '|' + fmt(v))}"><span class="tr">${v != null && !x.g && v !== 0 && mostra(x, i) ? `<em style="bottom:${topo.toFixed(1)}%">${fmt(v)}</em>` : ''}${corpo}</span><small>${i % dens && !x.on ? '' : x.l}</small></${T}>`;
    }).join('')}</div></div>`;
  }

  /* linha: séries sobre o mesmo eixo. xs: posição de 0 a 1 de cada ponto; dica(i): texto do ponto */
  const LN = new Map(); let nL = 0;
  const passo = (a, n) => { const r = a / n, p = 10 ** Math.floor(Math.log10(r)), q = r / p; return (q <= 1 ? 1 : q <= 2 ? 2 : q <= 2.5 ? 2.5 : q <= 5 ? 5 : 10) * p; };
  function linha({ xs, series, rot, dica, alt = 220, min, max, fmt = curto, metas = [], pontos = [], ticks = 4 }) {
    const id = 'l' + ++nL, vs = series.flatMap(q => q.v.filter(v => v != null)).concat(metas.map(m => m.v));
    let lo = min ?? Math.min(...vs), hi = max ?? Math.max(...vs); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const st = passo(hi - lo, ticks); lo = min ?? Math.floor(lo / st) * st; hi = Math.ceil(hi / st - 1e-9) * st;
    const X = i => xs[i] * 100, Y = v => 100 - (v - lo) / (hi - lo) * 100, p = v => v.toFixed(2);
    const tr = q => { let d = '', pen = 0; q.v.forEach((v, i) => { if (v == null) { pen = 0; return; } d += (pen ? 'L' : 'M') + p(X(i)) + ' ' + p(Y(v)) + (!pen && q.v[i + 1] == null ? 'h0' : ''); pen = 1; }); return d; };
    /* pedaços sem buracos, pra área não atravessar dia vazio */
    const pedacos = v => v.reduce((a, x, i) => { if (x == null) return a; if (i && v[i - 1] != null) a[a.length - 1].push(i); else a.push([i]); return a; }, []);
    let g = '', grade = '';
    for (let t = lo; t <= hi + st / 1e3; t += st) grade += `<span class="rg" style="top:${p(Y(t))}%"><em>${fmt(Math.abs(t) < st / 1e3 ? 0 : t)}</em></span>`;
    for (const q of series) {
      const cor = q.c || 'var(--c)';
      if (q.area) { const chao = q.base || q.v.map(() => lo), pt = (i, v) => p(X(i)) + ' ' + p(Y(v)), pd = pedacos(q.v); if (pd.length) g += `<path d="${pd.map(l => 'M' + l.map(i => pt(i, q.v[i])).join('L') + l.slice().reverse().map(i => 'L' + pt(i, chao[i])).join('') + 'Z').join('')}" style="fill:${q.area === true ? `color-mix(in srgb,${cor} 13%,transparent)` : q.area}"/>`; }
      if (!q.so) g += `<path d="${tr(q)}" style="stroke:${cor}" class="t${q.dash ? ' ds' : ''}"/>`;
    }
    const mt = metas.map(m => `<span class="mt_" style="top:${p(Y(m.v))}%;--k:${m.c || 'var(--mute)'}"><em>${m.t}</em></span>`).join('');
    const marcas = pontos.map(m => `<b class="pt" style="left:${p(m.x * 100)}%;top:${p(Y(m.v))}%;--k:${m.c || 'var(--c)'}">${m.t ? `<em class="${m.x > .82 ? 'es' : ''}"${m.dy ? ` style="margin-bottom:${-m.dy}px"` : ''}>${m.t}</em>` : ''}</b>`).join('');
    LN.set(id, { xs, series, Y, dica }); if (LN.size > 40) LN.delete(LN.keys().next().value);
    return `<div class="ln" data-ln="${id}" style="--h:${alt}px"><div class="pl">${grade}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${g}</svg>${mt}${marcas}<span class="cz" hidden></span></div><div class="ex">${rot.map(([x, t]) => `<span style="left:${p(x * 100)}%" class="${x < .04 ? 'in' : x > .96 ? 'fi' : ''}">${t}</span>`).join('')}</div></div>`;
  }

  /* dica: segue o mouse nas barras e na linha */
  const dica = document.createElement('div'); dica.id = 'dica'; dica.hidden = true;
  const mostra = (html, x, y) => { const pai = jan.open ? jan : document.body; if (dica.parentNode !== pai) pai.append(dica); dica.innerHTML = html; dica.hidden = false; const w = dica.offsetWidth, h = dica.offsetHeight; dica.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; dica.style.top = (y - h - 12 < 8 ? y + 18 : y - h - 12) + 'px'; };
  const some = () => { dica.hidden = true; document.querySelectorAll('.cz:not([hidden])').forEach(c => { c.hidden = true; }); };
  function passa(e) {
    const l = e.target.closest?.('[data-ln]');
    if (l && LN.has(l.dataset.ln)) {
      const o = LN.get(l.dataset.ln), q = l.querySelector('.pl').getBoundingClientRect(), u = (e.clientX - q.left) / q.width; let k = 0;
      o.xs.forEach((x, i) => { if (Math.abs(x - u) < Math.abs(o.xs[k] - u)) k = i; });
      const c = l.querySelector('.cz'); c.hidden = false; c.style.left = o.xs[k] * 100 + '%';
      c.innerHTML = o.series.filter(z => !z.so && z.v[k] != null).map(z => `<i style="top:${o.Y(z.v[k])}%;background:${z.c || 'var(--c)'}"></i>`).join('');
      return mostra(o.dica(k), q.left + o.xs[k] * q.width, q.top + 8);
    }
    const b = e.target.closest?.('[data-dica]');
    if (b) { const q = (b.querySelector('.tr>i') || b).getBoundingClientRect(), [a, ...r] = b.dataset.dica.split('|'); return mostra(`${esc(a)}${r.map(x => x.includes('~') ? d2([x.split('~').map(esc)]) : `<b>${esc(x)}</b>`).join('')}`, q.left + q.width / 2, q.top); }
    some();
  }
  addEventListener('pointermove', passa, { passive: true }); addEventListener('pointerdown', passa, { passive: true }); addEventListener('scroll', some, { passive: true, capture: true });
  document.addEventListener('pointerleave', some);

  /* janela: uma só no app. o = {t, s, g, h: () => html, pe, volta}; t, s e pe podem ser função */
  const jan = document.createElement('dialog'); jan.id = 'jan'; document.body.append(jan, dica);
  let J = null; const v = x => typeof x === 'function' ? x() : x || '';
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function monta() {
    const y = jan.querySelector('.jb')?.scrollTop || 0; jan.className = 'g-' + (J.g || App.grupo());
    jan.innerHTML = `<header class="jh">${J.volta ? `<button class="jx" data-jan="volta" aria-label="Voltar">${IC.volta}</button>` : ''}<div><h2 tabindex="-1" autofocus>${v(J.t)}</h2>${J.s ? `<p>${v(J.s)}</p>` : ''}</div><button class="jx" data-jan="fecha" aria-label="Fechar">${IC.x}</button></header><div class="jb">${J.h()}</div>${J.pe ? `<footer>${v(J.pe)}</footer>` : ''}`;
    jan.querySelector('.jb').scrollTop = y;
  }
  function abre(o) {
    J = o; const ja = jan.open; if (ja) jan.querySelector('.jb') && (jan.querySelector('.jb').scrollTop = 0); monta(); if (ja) return;
    jan.showModal(); some(); if (calmo) return;
    jan.animate(cel() ? [{ transform: 'translateY(60%)', opacity: .4 }, { transform: 'none', opacity: 1 }] : [{ transform: 'translateY(10px) scale(.985)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: cel() ? 260 : 170, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }
  const fecha = () => jan.open && jan.close();
  const volta = () => J && J.volta ? J.volta() : fecha();
  jan.addEventListener('close', () => { J = null; jan.innerHTML = ''; some(); });
  jan.addEventListener('click', e => { const b = e.target.closest('[data-jan]'); if (b) return b.dataset.jan === 'volta' ? volta() : fecha(); if (e.target === jan) fecha(); });
  const digitando = () => { const a = document.activeElement; return !!a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox'; };
  /* dado novo do banco: atualiza a janela aberta, menos se ele estiver digitando nela */
  const atualiza = () => { if (J && jan.open && !(digitando() && jan.contains(document.activeElement)) && !jan.querySelector('form')) monta(); };

  /* tabela de duas colunas dentro da dica */
  const d2 = l => l.map(([n, v]) => `<span class="d2">${n}<b>${v}</b></span>`).join('');
  return { rosca, delta, mini, info, nota, nivel, tabela, leg, TOM, d2, $, esc, I, IC, f2, rs, rt, mil, n0, n1, curto, hm, pl, cel, s, S, guarda, lembra, guardaMes, lembraMes, faz, refaz, hl, cx, seg, kpis, prog, anel, ck, lk, li, ls, hb, faixa, vz, barras, linha, abre, fecha, volta, atualiza, monta: () => J && monta(), digitando, aberta: () => jan.open };
})();
