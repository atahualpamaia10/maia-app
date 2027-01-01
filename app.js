/* A casca do app: menu, topo, botão Novo, Início, Ajustes, login e atualização.
   Cada assunto (Carteira, Office, Corpo, Relogio) devolve o conteúdo das próprias páginas; quem põe na tela é aqui. */
const App = (() => {
  const { $, esc, I, IC } = UI;
  const AM = '<svg viewBox="0 0 1280 1280" role="img" aria-label="AM"><rect width="1280" height="1280" rx="290" fill="var(--marca)"/><path fill="var(--no)" fill-rule="evenodd" d="M163 220 515 550 640 217 765 550 1117 220V1040H1008V471L807 660 940 1017 838 1055 721 742 640 817 559 742 442 1055 340 1017 473 660 272 471V1040H163ZM640 526 679 631 640 668 601 631Z" transform="translate(0 4)"/></svg>';
  document.querySelectorAll('.mc').forEach(x => { x.innerHTML = AM; });

  /* grupo: nome e cor; m: quem desenha; mes: tem seletor de mês; c: cor própria da página */
  const GRUPOS = { inicio: ['Início', 'tin'], dinheiro: ['Dinheiro', 'din'], futuro: ['Futuro', 'fut'], corpo: ['Saúde', 'cor'], ajustes: ['Ajustes', 'tin'] };
  const PAGS = {
    inicio: { g: 'inicio', n: 'Início', i: I('<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5H14.5V15h-5v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>') },
    tarefas: { g: 'inicio', n: 'Tarefas', c: 'tar', m: 'tar', i: I('<path d="M10 6.5h10M10 12h10M10 17.5h10M3.800 6.500l1.200 1.200 2.200-2.400M3.800 12l1.200 1.200 2.200-2.400M3.800 17.500l1.200 1.200 2.200-2.400"/>') },
    rewards: { g: 'inicio', n: 'Rewards', c: 'cor', m: 'corpo', i: I('<path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0zM7.5 6H4.5c0 3 1 4.5 3.3 4.8M16.5 6h3c0 3-1 4.5-3.3 4.8M12 14v3.5M8.5 20h7"/>') },
    transacoes: { g: 'dinheiro', n: 'Carteira', m: 'cart', mes: 1, i: I('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>') },
    contas: { g: 'dinheiro', n: 'Contas', m: 'cart', i: I('<path d="M4 9.5L12 5l8 4.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16"/>') },
    cartoes: { g: 'dinheiro', n: 'Cartões', m: 'off', mes: 1, i: I('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>') },
    salario: { g: 'dinheiro', n: 'Salário', m: 'off', mes: 1, i: I('<rect x="3" y="6.5" width="18" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 12h.01M17.5 12h.01"/>') },
    fixos: { g: 'dinheiro', n: 'Fixos', m: 'off', i: I('<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8zM9.5 8.5h5M9.5 12.5h5"/>') },
    road: { g: 'futuro', n: 'Road to 1M', m: 'off', i: I('<path d="M4 18l5.5-6 3.5 3.5L20 8M15 7.5h5v5"/>') },
    fin: { g: 'futuro', n: 'Financiamento', m: 'off', i: I('<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>') },
    saude: { g: 'corpo', n: 'Resumo', m: 'sau', i: I('<path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>') },
    atividade: { g: 'corpo', n: 'Atividade', m: 'sau', i: I('<path d="M8.200 3.500c1.700 0 2.800 1.900 2.800 4.300 0 2-.700 3.200-.700 4.700H6c0-1.700-.800-2.600-.800-4.700 0-2.400 1.300-4.300 3-4.300zM6.200 15h4c0 1.700-.700 2.800-2 2.800s-2-1.100-2-2.800zM16 7.200c1.600 0 2.800 1.700 2.800 4 0 1.900-.800 2.800-.800 4.300h-4.100c0-1.400-.700-2.500-.700-4.300 0-2.300 1.200-4 2.800-4zM14 17.800h4c0 1.500-.700 2.700-2 2.700s-2-1.200-2-2.700z"/>') },
    hoje: { g: 'corpo', n: 'Dieta', m: 'corpo', i: I('<path d="M5 3.5v4a2.700 2.700 0 0 0 5.400 0v-4M7.700 3.500v17M17.500 20.500v-17c-2.300 1.200-3.500 3.800-3.500 7 0 2 1.200 3 3.500 3"/>') },
    treino: { g: 'corpo', n: 'Treino', m: 'corpo', i: I('<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>') },
    sono: { g: 'corpo', n: 'Sono', c: 'son', m: 'rel', i: I('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>') },
    medidas: { g: 'corpo', n: 'Medidas', m: 'corpo', i: I('<circle cx="12" cy="5.5" r="2.5"/><path d="M5.5 10.5h13M12 10.5v4M12 14.5L9 20.5M12 14.5l3 6"/>') },
    ajustes: { g: 'ajustes', n: 'Ajustes', i: I('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>') },
  };
  const cor = p => PAGS[p].c || GRUPOS[PAGS[p].g][1];
  const IG = { dinheiro: PAGS.salario.i, futuro: PAGS.road.i, corpo: PAGS.saude.i };
  const doGrupo = g => Object.keys(PAGS).filter(p => PAGS[p].g === g);
  const MOD = { cart: () => Carteira, off: () => Office, corpo: () => Corpo, rel: () => Relogio, tar: () => Tarefas, sau: () => Saude };
  const ultima = { inicio: 'inicio', dinheiro: 'transacoes', futuro: 'road', corpo: 'saude' };
  for (const [g, p] of Object.entries(UI.lembra('ultimaPag') || {})) if (PAGS[p]?.g === g) ultima[g] = p;
  let atual = 'inicio', agendado = null, pend = false;
  const selos = {};

  /* ── menu: lateral no Mac, cápsula embaixo no iPhone ── */
  const SELO = ['rewards', 'tarefas'], selo = p => `<em data-selo="${p}">${selos[p] || ''}</em>`;
  const link = p => `<a href="#${p}" data-p="${p}" class="g-${cor(p)}">${PAGS[p].i}<span>${PAGS[p].n}</span>${SELO.includes(p) ? selo(p) : ''}</a>`;
  $('lado').innerHTML = `<a class="marca" href="#inicio" aria-label="lifeOS, Início">${AM}<span>lifeOS</span></a>${link('inicio')}${link('tarefas')}${link('rewards')}`
    + ['dinheiro', 'futuro', 'corpo'].map(g => `<h2>${GRUPOS[g][0]}</h2>${doGrupo(g).map(link).join('')}`).join('') + `<div class="pe">${link('ajustes')}<div class="ver_" role="group" aria-label="Claro ou escuro"></div></div>`;
  $('baixo').innerHTML = Object.entries(GRUPOS).map(([g, [n, c]]) =>
    `<a href="#${ultima[g] || g}" data-g="${g}" class="g-${c}">${IG[g] || PAGS[g].i}<span>${n}</span>${g === 'inicio' ? selo('inicio') : ''}</a>`).join('');

  /* ── navegação ── */
  function pinta() { clearTimeout(agendado); agendado = setTimeout(desenha, 0); }
  function desenha() {
    /* não apaga o que ele está digitando na página: espera sair do campo */
    if (UI.digitando() && $('view').contains(document.activeElement)) { pend = true; return; }
    agora(); UI.atualiza();
  }
  function agora() {
    pend = false; const P = PAGS[atual]; mes();
    $('view').innerHTML = P.m ? MOD[P.m]().pagina(atual) || '<p class="vz">Carregando…</p>' : atual === 'ajustes' ? ajustes() : inicio();
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (pend && !$('view').contains(document.activeElement)) agora(); }, 0));
  function vai() {
    const h = location.hash.slice(1), v = { resumo: 'contas', carteira: 'transacoes' }[h] || h, p = PAGS[v] ? v : 'inicio', P = PAGS[p];
    atual = p; if (ultima[P.g]) { ultima[P.g] = p; UI.guarda('ultimaPag', ultima); }
    UI.fecha(); document.body.className = 'g-' + cor(p);
    document.querySelectorAll('#lado a[data-p]').forEach(a => { const on = a.dataset.p === p; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.querySelectorAll('#baixo a').forEach(a => { a.classList.toggle('on', a.dataset.g === P.g); if (ultima[a.dataset.g] && a.dataset.g !== 'inicio') a.hash = ultima[a.dataset.g]; });
    $('grupo').textContent = p === 'inicio' ? dataHoje() : ''; $('titulo').textContent = P.n;
    $('sub').hidden = !ultima[P.g];
    $('sub').innerHTML = ultima[P.g] ? doGrupo(P.g).map(q => `<a role="tab" aria-selected="${q === p}" class="${q === p ? 'on' : ''}" href="#${q}">${PAGS[q].n}${SELO.includes(q) ? selo(q) : ''}</a>`).join('') : '';
    const on = $('sub').querySelector('.on'); if (on) $('sub').scrollLeft = on.offsetLeft - 60;
    $('mes').hidden = !P.mes; menu(false); erro('');
    const M = P.m && MOD[P.m](); if (M && M.mostra) M.mostra(p); agora();
    scrollTo(0, 0);
  }
  function mes() {
    const P = PAGS[atual]; if (!P.mes) return;
    const [n, a] = MOD[P.m]().mes().split(' ');
    $('mesTxt').innerHTML = `<span class="so-mac">${n} <small>${a}</small></span><span class="so-cel">${n.slice(0, 3)} ${a.slice(2)}</span>`;
  }
  $('mes').onclick = e => { const b = e.target.closest('[data-mes]'); if (b) { MOD[PAGS[atual].m]().anda(+b.dataset.mes); agora(); } };
  const ir = p => { if (location.hash.slice(1) === p) vai(); else location.hash = p; };
  const erro = m => { $('status').textContent = m; };
  UI.faz('ir', p => { UI.fecha(); ir(p); });

  /* ── botão Novo ── */
  const mac = matchMedia('(min-width:900px)'), poeNovo = () => mac.matches ? $('lado').querySelector('.marca').after($('novo')) : $('topo').querySelector('.tl').append($('novo'));
  mac.addEventListener('change', poeNovo); poeNovo();
  const NOVO = [
    ['tx', 'din', PAGS.transacoes.i, 'Gasto ou receita', 'lançamento na Carteira'],
    ['compra', 'din', PAGS.cartoes.i, 'Compra no cartão', 'lançamento na fatura'],
    ['ref', 'cor', PAGS.hoje.i, 'Refeição', 'registro de hoje'],
    ['treino', 'cor', PAGS.treino.i, 'Treino', 'registro de hoje, com o tipo'],
    ['peso', 'cor', PAGS.medidas.i, 'Peso', 'registro de hoje, em kg'],
    ['tarefa', 'tar', PAGS.tarefas.i, 'Tarefa', 'item da lista de tarefas'],
  ];
  $('menu').innerHTML = NOVO.map(([k, c, i, t, s]) => `<button role="menuitem" data-novo="${k}" class="g-${c}">${i}<span>${t}<small>${s}</small></span></button>`).join('');
  const menu = v => { $('menu').hidden = !v; $('novo').setAttribute('aria-expanded', v); };
  const FAZ = { tx: () => Carteira.pronto() && Carteira.nova(), compra: () => Office.nova(), ref: () => ir('hoje'), treino: () => Corpo.pronto() && Corpo.treinar(), peso: () => Corpo.pronto() && Corpo.peso(), tarefa: () => Tarefas.nova() };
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
  const espera = '<section class="cx"><p class="vz">Carregando…</p></section>';
  function inicio() {
    const c = Corpo.pronto(), r = Relogio.pronto();
    return `${c ? Corpo.chamada() : ''}${Avisos.barra()}${Office.aviso()}${Relogio.parado()}<div class="gd">${Carteira.pronto() ? Carteira.cards() : espera}
      ${c ? Corpo.cardHoje() : espera}${Tarefas.card()}${c && r ? MeusDias.card() : espera}</div>`;
  }

  /* ── Ajustes ── */
  /* cor do app: dois temas de céu, que seguem a hora, e a Areia. Quem aplica é o ceu.js */
  const LOOKS = [['alto', 'Zênite', 'radial-gradient(circle at 50% 30%,#fffdf6 8px,transparent 9px),linear-gradient(100deg,#bcd9f8,#fbdcb4 54%,#1b2450)'], ['horizonte', 'Horizonte', 'radial-gradient(circle at 50% 128%,#fff3da 32px,transparent 33px),linear-gradient(100deg,#bcd9f8,#fbc893 54%,#1b2450)'], ['areia', 'Areia', 'linear-gradient(180deg,#fbf6ec,#f7ece0 52%,#f3e2df)']];
  const { look, tema } = Ceu; Ceu.liga();
  UI.faz('look', v => { Ceu.mudaLook(v); agora(); });
  const chave = () => { document.querySelector('.ver_').innerHTML = [['light', 'Claro'], ['dark', 'Escuro'], ['auto', 'Auto']].map(([v, n]) => `<button data-f="tema" data-a="${v}" aria-pressed="${v === tema()}">${n}</button>`).join(''); };
  chave();
  function ajustes() {
    return `<div class="gd">${UI.cx('Cor do app', `<div class="tms">${LOOKS.map(([k, n, c]) => `<button data-f="look" data-a="${k}" aria-pressed="${k === look()}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`, { q: 'Muda o fundo, o menu e o botão principal. Zênite e Horizonte seguem a hora do dia e a fase da lua.' })}${UI.cx('Tema', `<div class="tseg" style="margin:0 0 8px">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, n]) => `<button data-f="tema" data-a="${v}" class="${v === tema() ? 'is-active' : ''}" aria-pressed="${v === tema()}">${n}</button>`).join('')}</div><p class="nota">${Ceu.temCeu() ? 'Automático: dia das 6h às 17h, entardecer até 19h30, depois noite.' : 'Automático: segue o tema do aparelho.'}</p>`)}
      ${UI.cx('Login', UI.ls([UI.li('', esc(Login.email), '', '<button class="btn perigo" data-f="sair">Sair</button>')]))}
      ${Avisos.ajuste()}${Relogio.ajuste()}</div>`;
  }
  UI.faz('tema', v => { Ceu.mudaTema(v); chave(); agora(); });
  /* tabela no Mac, lista no iPhone: refaz quando a largura cruza a linha */
  mac.addEventListener('change', () => pinta());
  UI.faz('sair', async () => { await Login.sai(); location.reload(); });

  /* ── selos do menu: tarefa atrasada ou de hoje, e troféu novo (só este vai pro ícone do app) ── */
  function conta(p, n) { selos[p] = n; if (p !== 'inicio') conta('inicio', (selos.tarefas || 0) + (selos.rewards || 0)); document.querySelectorAll(`[data-selo="${p}"]`).forEach(x => { x.textContent = n || ''; }); }
  function selar(p, n) { conta(p, n); if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); }

  /* ── puxar pra baixo e voltar pro app: busca tudo de novo ── */
  const recarrega = () => Promise.all([Carteira.recarrega(), Office.recarrega(), Corpo.recarrega(), Relogio.recarrega(), Avisos.recarrega()]);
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
    /* ao abrir, sempre o Início; vindo de um aviso, a página dele; ao atualizar, a página em que ele está */
    const aba = new URLSearchParams(location.search).get('aba') || (performance.getEntriesByType('navigation')[0]?.type === 'reload' ? location.hash.slice(1) : '');
    history.replaceState(null, '', location.pathname + (PAGS[aba] ? '#' + aba : ''));
    addEventListener('hashchange', vai); vai();
    if (!await Login.sessao()) await pedeLogin();
    Office.liga(); Tarefas.liga(Office.banco()); Corpo.liga(); Relogio.liga(); Avisos.recarrega().catch(() => {});
    Carteira.carrega().catch(e => erro('Não carregou as transações (' + (e.message || e) + '). Recarregue a página.'));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recarrega(); });
  }

  /* versão nova: entra sozinha quando ele volta pro app, sem janela ou campo aberto */
  if ('serviceWorker' in navigator) {
    const ocupado = () => aberto() || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') ;
    const troca = () => ocupado() ? setTimeout(troca, 1000) : location.reload();
    const tinha = !!navigator.serviceWorker.controller; let trocou;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!tinha || trocou) return; trocou = true; troca(); });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && PAGS[e.data.aba]) ir(e.data.aba); });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update(); })).catch(() => {});
  }

  return { pag: () => atual, icone: p => PAGS[p].i, grupo: () => cor(atual), ir, pinta, agora, mes, erro, selo: selar, conta, liga };
})();
