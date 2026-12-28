/* MAIA: a casca do app. Menu, topo, botão Novo, Início, Ajustes, login e atualização.
   Cada assunto (Carteira, Office, Corpo) desenha as próprias páginas dentro de #view. */
const App = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* grupo: cor do menu; c: cor da página; m: quem desenha; mes: tem seletor de mês */
  const GRUPOS = { inicio: ['Início', '--tinta'], dinheiro: ['Dinheiro', '--verde'], futuro: ['Futuro', '--gold'], corpo: ['Corpo', '--ac'], ajustes: ['Ajustes', '--tinta'] };
  const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PAGS = {
    inicio: { g: 'inicio', n: 'Início', c: '--tinta', i: I('<path d="M4 11l8-7 8 7v8a1.500 1.500 0 0 1-1.500 1.500H14.500V15h-5v5.500H5.500A1.500 1.500 0 0 1 4 19z"/>') },
    resumo: { g: 'dinheiro', n: 'Resumo', c: '--verde', m: 'cart', mes: 1, i: I('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 16v-4M12 16V8M16 16v-2.500"/>') },
    transacoes: { g: 'dinheiro', n: 'Transações', c: '--verde', m: 'cart', mes: 1, i: I('<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>') },
    contas: { g: 'dinheiro', n: 'Contas', c: '--verde', m: 'cart', i: I('<path d="M4 9.500L12 5l8 4.500zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.500h16"/>') },
    cartoes: { g: 'dinheiro', n: 'Cartões', c: '--pet', m: 'off', mes: 1, i: I('<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18M7 15h3"/>') },
    salario: { g: 'dinheiro', n: 'Salário', c: '--ver', m: 'off', mes: 1, i: I('<rect x="3" y="6.500" width="18" height="11" rx="2.500"/><circle cx="12" cy="12" r="2.500"/><path d="M6.500 12h.01M17.500 12h.01"/>') },
    fixos: { g: 'dinheiro', n: 'Fixos', c: '--ter', m: 'off', i: I('<path d="M6 3.500h12v17l-3-1.800-3 1.800-3-1.800-3 1.800zM9.500 8.500h5M9.500 12.500h5"/>') },
    road: { g: 'futuro', n: 'Road to 1M', c: '--gold', m: 'off', i: I('<path d="M4 18l5.500-6 3.500 3.500L20 8M15 7.500h5v5"/>') },
    fin: { g: 'futuro', n: 'Financiamento', c: '--amx', m: 'off', i: I('<path d="M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>') },
    hoje: { g: 'corpo', n: 'Hoje', c: '--ac', m: 'corpo', i: I('<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12.200l2.500 2.500 4.500-5"/>') },
    treino: { g: 'corpo', n: 'Treino', c: '--ac', m: 'corpo', i: I('<path d="M6.500 7v10M3.500 9.500v5M17.500 7v10M20.500 9.500v5M6.500 12h11"/>') },
    medidas: { g: 'corpo', n: 'Medidas', c: '--ac', m: 'corpo', i: I('<circle cx="12" cy="5.500" r="2.500"/><path d="M5.500 10.500h13M12 10.500v4M12 14.500L9 20.500M12 14.500l3 6"/>') },
    rewards: { g: 'corpo', n: 'Rewards', c: '--ac', m: 'corpo', i: I('<path d="M7.500 4.500h9v5a4.500 4.500 0 0 1-9 0zM7.500 6H4.500c0 3 1 4.500 3.300 4.800M16.500 6h3c0 3-1 4.500-3.300 4.800M12 14v3.500M8.500 20h7"/>') },
    ajustes: { g: 'ajustes', n: 'Ajustes', c: '--tinta', i: I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>') },
  };
  const IG = { dinheiro: PAGS.salario.i, futuro: PAGS.road.i, corpo: PAGS.medidas.i };
  const doGrupo = g => Object.keys(PAGS).filter(p => PAGS[p].g === g);
  const MOD = { cart: () => Carteira, off: () => Office, corpo: () => Corpo };
  const ultima = { dinheiro: 'resumo', futuro: 'road', corpo: 'hoje' };
  let atual = 'inicio', agendado = null;
  const selos = {};

  /* ── menu: lateral no Mac, cápsula embaixo no iPhone ── */
  const selo = p => `<em data-selo="${p}">${selos[p] || ''}</em>`;
  const link = p => `<a href="#${p}" data-p="${p}" style="--c:var(${PAGS[p].c})">${PAGS[p].i}<span>${PAGS[p].n}</span>${p === 'rewards' ? selo(p) : ''}</a>`;
  $('lado').innerHTML = `<a class="marca" href="#inicio"><small>Central de comando</small>MAIA</a>${link('inicio')}`
    + ['dinheiro', 'futuro', 'corpo'].map(g => `<h2>${GRUPOS[g][0]}</h2>${doGrupo(g).map(link).join('')}`).join('') + `<div class="pe">${link('ajustes')}</div>`;
  $('baixo').innerHTML = Object.entries(GRUPOS).map(([g, [n, c]]) =>
    `<a href="#${ultima[g] || g}" data-g="${g}" style="--c:var(${c})">${IG[g] || PAGS[g].i}<span>${n}</span>${g === 'corpo' ? selo('rewards') : ''}</a>`).join('');

  /* ── navegação ── */
  function pinta() { clearTimeout(agendado); agendado = setTimeout(desenha, 0); }
  function desenha() {
    const P = PAGS[atual];
    if (P.m) return MOD[P.m]().render();
    if (atual === 'ajustes') return ajustes();
    inicio();
  }
  function vai() {
    const h = location.hash.slice(1), p = PAGS[h] ? h : 'inicio', P = PAGS[p];
    atual = p; if (ultima[P.g]) ultima[P.g] = p;
    const R = document.documentElement.style;
    R.setProperty('--area', `var(${GRUPOS[P.g][1]})`); R.setProperty('--c', `var(${P.c})`);
    document.querySelectorAll('#lado a[data-p]').forEach(a => { const on = a.dataset.p === p; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.querySelectorAll('#baixo a').forEach(a => { a.classList.toggle('on', a.dataset.g === P.g); if (ultima[a.dataset.g]) a.hash = ultima[a.dataset.g]; });
    $('grupo').textContent = p === 'inicio' ? dataHoje() : P.g === 'ajustes' ? 'App' : GRUPOS[P.g][0];
    $('titulo').textContent = p === 'inicio' ? saudacao() : P.n;
    $('sub').hidden = !ultima[P.g];
    $('sub').innerHTML = ultima[P.g] ? doGrupo(P.g).map(q => `<a role="tab" aria-selected="${q === p}" class="${q === p ? 'on' : ''}" href="#${q}" style="--c:var(${PAGS[q].c})">${PAGS[q].n}${q === 'rewards' ? selo(q) : ''}</a>`).join('') : '';
    const on = $('sub').querySelector('.on'); if (on) $('sub').scrollLeft = on.offsetLeft - 60;
    $('view').className = P.m ? 'm-' + P.m : 'p-' + p;
    $('mes').hidden = !P.mes; mes(); menu(false); erro('');
    const M = P.m && MOD[P.m](); if (M && M.mostra) M.mostra(p); else desenha();
    scrollTo(0, 0);
  }
  function mes() {
    const P = PAGS[atual]; if (!P.mes) return;
    const [n, a] = MOD[P.m]().mes().split(' ');
    $('mesTxt').innerHTML = `<span class="so-mac">${n} ${a}</span><span class="so-cel">${n.slice(0, 3)} ${a.slice(2)}</span>`;
  }
  $('mes').onclick = e => { const b = e.target.closest('[data-mes]'); if (b) MOD[PAGS[atual].m]().anda(+b.dataset.mes); };
  const ir = p => { if (location.hash.slice(1) === p) vai(); else { location.hash = p; } };
  const erro = m => { $('status').textContent = m; };

  /* ── botão Novo ── */
  const NOVO = [
    ['tx', '--verde', PAGS.transacoes.i, 'Gasto ou receita', 'vai pra Transações'],
    ['compra', '--pet', PAGS.cartoes.i, 'Compra no cartão', 'soma na fatura'],
    ['ref', '--ac', PAGS.hoje.i, 'Refeição', 'marca as de hoje'],
    ['treino', '--ac', PAGS.treino.i, 'Treino', 'marca o de hoje, com o tipo'],
    ['peso', '--ac', PAGS.medidas.i, 'Peso', 'o de hoje, em kg'],
  ];
  $('menu').innerHTML = NOVO.map(([k, c, i, t, s]) => `<button role="menuitem" data-novo="${k}" style="--c:var(${c})">${i}<span>${t}<small>${s}</small></span></button>`).join('');
  const menu = v => { $('menu').hidden = !v; $('novo').setAttribute('aria-expanded', v); };
  const FAZ = { tx: () => Carteira.pronto() && Carteira.nova(), compra: () => Office.nova(), ref: () => ir('hoje'), treino: () => Corpo.pronto() && Corpo.treinar(), peso: () => Corpo.pronto() && Corpo.peso() };
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-novo]');
    if (n) { menu(false); FAZ[n.dataset.novo](); return; }
    menu(!!e.target.closest('#novo') && $('menu').hidden);
    const f = e.target.closest('[data-fecha]'); if (f) f.closest('dialog').close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

  /* ── Início: o dia numa tela ── */
  const DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const dataHoje = () => { const d = new Date(); return `${DIA[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}`; };
  const saudacao = () => { const h = new Date().getHours(); return (h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', Maia'; };
  function inicio() {
    const cx = (m, cls, html) => `<section class="m-${m} ${cls}">${html || '<div class="card espera"></div>'}</section>`;
    $('view').innerHTML = `<div class="painel">
      ${cx('cart', 'livre', Carteira.pronto() ? Carteira.livreHTML(4) : '')}
      ${cx('corpo', 'dia', Corpo.cardHoje())}
      ${cx('off', 'fatura', Office.cardFatura())}
      ${cx('off', 'patri', Office.cardPatrimonio())}
      ${cx('corpo', 'sete', Corpo.cardSete())}
      ${cx('corpo', 'trein', Corpo.cardTreino())}
      ${cx('corpo', 'trof', Corpo.cardTrofeus())}</div>`;
  }

  /* ── Ajustes ── */
  const TK = 'maia.tema', tema = () => { try { return localStorage.getItem(TK) || 'auto'; } catch (e) { return 'auto'; } };
  function ajustes() {
    $('view').innerHTML = `<div class="aj"><div class="card"><h2>Tema</h2><div class="tseg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, n]) => `<button data-tema="${v}" class="${v === tema() ? 'is-active' : ''}" aria-pressed="${v === tema()}">${n}</button>`).join('')}</div><p class="nota">No automático, segue o tema do aparelho.</p></div>
      <div class="card"><h2>Login</h2><div class="linha1"><span>${esc(Login.email)}</span><button class="btn perigo" data-sair>Sair</button></div></div></div>`;
  }
  $('view').addEventListener('click', async e => {
    const t = e.target.closest('[data-tema]');
    if (t) { const v = t.dataset.tema; if (v === 'auto') { localStorage.removeItem(TK); delete document.documentElement.dataset.theme; } else { localStorage.setItem(TK, v); document.documentElement.dataset.theme = v; } ajustes(); }
    if (e.target.closest('[data-sair]')) { await Login.sai(); location.reload(); }
  });

  /* ── selo de troféu novo, no menu ── */
  function selar(p, n) { selos[p] = n; document.querySelectorAll(`[data-selo="${p}"]`).forEach(x => { x.textContent = n || ''; }); }

  /* ── puxar pra baixo e voltar pro app: busca tudo de novo ── */
  const recarrega = () => Promise.all([Carteira.recarrega(), Office.recarrega(), Corpo.recarrega()]);
  const aberto = () => !!document.querySelector('dialog[open],[role=dialog]');
  const ptr = $('ptr'); let y0 = null;
  addEventListener('touchstart', e => { y0 = scrollY <= 0 && e.touches.length === 1 && !aberto() ? e.touches[0].clientY : null; ptr.style.transition = 'none'; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; ptr.style.height = dy > 0 && scrollY <= 0 ? Math.min(dy * .5, 90) + 'px' : '0px'; }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 == null) return; y0 = null; ptr.style.transition = '';
    if (parseFloat(ptr.style.height) >= 40) { ptr.classList.add('gira'); ptr.style.height = '56px'; try { await recarrega(); } catch (e) {} ptr.classList.remove('gira'); }
    ptr.style.height = '0px';
  });

  /* ── login e partida ── */
  function pedeLogin() {
    return new Promise(ok => {
      const d = $('login'), f = $('flogin'); d.showModal();
      d.addEventListener('cancel', e => e.preventDefault());
      f.onsubmit = async e => {
        e.preventDefault(); $('lerro').textContent = ''; $('lbtn').disabled = true;
        try { await Login.entra(f.email.value.trim(), f.senha.value); d.close(); ok(); }
        catch (err) { $('lerro').textContent = 'Email ou senha não conferem.'; }
        $('lbtn').disabled = false;
      };
    });
  }
  async function liga() {
    /* ao abrir, sempre o Início */
    if (location.hash && location.hash !== '#inicio') history.replaceState(null, '', location.pathname + location.search);
    addEventListener('hashchange', vai); vai();
    if (!await Login.sessao()) await pedeLogin();
    Office.liga(); Corpo.liga();
    Carteira.carrega().catch(e => erro('Não carregou as transações (' + (e.message || e) + '). Recarregue a página.'));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recarrega(); });
  }

  /* versão nova: entra sozinha quando ele volta pro app, sem janela ou campo aberto */
  if ('serviceWorker' in navigator) {
    const ocupado = () => aberto() || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || !!document.querySelector('form[data-col=itens],form[data-col=fixos]');
    const troca = () => ocupado() ? setTimeout(troca, 1000) : location.reload();
    const tinha = !!navigator.serviceWorker.controller; let trocou;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha || trocou) return; trocou = true; troca(); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update(); })).catch(() => {});
  }

  return { pag: () => atual, ir, pinta, mes, erro, selo: selar, liga };
})();
