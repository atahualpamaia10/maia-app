/* ── Dinheiro: Resumo, Transações e Contas (veio da Carteira) ── */
const Carteira = (() => {

let S;                       // espelho de dados, preenchido no boot após login
const U = Store.util;

const ui = {
  ym: U.currentYM(),
  editingId: null,   // id da transação em edição (null = nova)
  formType: 'expense',
};

/* ── helpers ── */
const $  = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmt = cents => (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl = cents => 'R$ ' + fmt(cents);

function parseMoney(str) {
  let s = String(str).trim().replace(/R\$\s*/i, '').replace(/\s/g, '').replace(/^[-+]/, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  const v = Number(s);
  if (!isFinite(v) || v <= 0) return null;
  return Math.round(v * 100);
}

const MONTHS = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const ymLabel = ym => {
  const [y, m] = ym.split('-').map(Number);
  return { name: MONTHS[m - 1], year: y };
};
const dmy = dateStr => dateStr.slice(8, 10) + '/' + dateStr.slice(5, 7) + '/' + dateStr.slice(0, 4);
function weekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const w = new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long' });
  return w.charAt(0).toUpperCase() + w.slice(1);
}

const accById = id => S.accounts.find(a => a.id === id);

/* ── contabilidade ── */
// efeito numa conta específica
function signedForAccount(t, accId) {
  if (t.type === 'transfer') return t.account_id === accId ? -t.amount : t.account_to === accId ? t.amount : 0;
  if (t.account_id !== accId) return 0;
  return t.type === 'income' ? t.amount : -t.amount;
}
// efeito no conjunto de contas selecionadas (transferência interna se anula)
function signedSel(t, sel) {
  if (t.type === 'transfer') {
    let v = 0;
    if (sel.has(t.account_id)) v -= t.amount;
    if (sel.has(t.account_to)) v += t.amount;
    return v;
  }
  if (!sel.has(t.account_id)) return 0;
  return t.type === 'income' ? t.amount : -t.amount;
}
// a transação toca alguma conta selecionada?
const touches = (t, sel) => sel.has(t.account_id) || (t.type === 'transfer' && sel.has(t.account_to));

// o que vem do mês anterior: receitas menos despesas SÓ do mês imediatamente anterior.
// nunca encadeia meses de trás, nunca entra o saldo inicial da conta.
function prevMonthResult(ym, sel) {
  const prev = U.addMonthsYM(ym, -1);
  let v = 0;
  for (const t of S.transactions) if (U.ymOf(t.date) === prev) v += signedSel(t, sel);
  return v;
}
// a partir de novembro/2026 o mês abre com o fechamento do mês anterior (o "Resultado do mês"
// com o saldo trazido). Até outubro fica como estava.
const CARRY_CHAIN_FROM = '2026-11';
function prevMonthClose(ym, sel) {
  if (ym < CARRY_CHAIN_FROM) return prevMonthResult(ym, sel);
  return prevMonthClose(U.addMonthsYM(ym, -1), sel) + prevMonthResult(ym, sel);
}
function accountBalance(accId) {
  const today = U.todayStr();
  // conta principal: parte do mesmo fechamento do card "Livre" (sem o saldo inicial), até hoje.
  // não depende do "trazer pro mês": o dinheiro dos meses de trás está na conta de qualquer jeito
  if (accId === S.accounts[0].id) {
    const sel = new Set([accId]), cur = U.currentYM();
    return monthTxs(cur).filter(t => t.date <= today).reduce((a, t) => a + signedSel(t, sel), prevMonthClose(cur, sel));
  }
  let v = accById(accId).initial;
  for (const t of S.transactions) if (t.date <= today) v += signedForAccount(t, accId);
  return v;
}
// contas selecionadas (default: só a principal = primeira criada); descarta ids que sumiram
function selectedAccounts() {
  const ids = S.accounts.map(a => a.id);
  if (!ui.accSel) ui.accSel = new Set(ids.slice(0, 1));
  else for (const id of [...ui.accSel]) if (!ids.includes(id)) ui.accSel.delete(id);
  return ui.accSel;
}

const monthTxs = ym => S.transactions.filter(t => U.ymOf(t.date) === ym);
const isLocked = ym => ym < U.currentYM();


/* ── telas ── */
const render = () => App.pinta();
const { rs, rt, mil, curto, hl, cx, seg, kpis, li, ls, lk, IC } = UI;
const R = c => rs(c / 100), C = s => s[0].toUpperCase() + s.slice(1);
const cap = ym => C(ymLabel(ym).name), CURTO = ym => MONTHS[Number(ym.slice(5, 7)) - 1].slice(0, 3);
const anoSe = ym => ym.slice(0, 4) === U.currentYM().slice(0, 4) ? '' : ' de ' + ym.slice(0, 4);
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const porData = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
const principal = () => new Set(S.accounts.slice(0, 1).map(a => a.id));
/* o mês com que as contas fecham (dinheiro encadeado) e o que o mês sozinho deixa */
const doMes = (ym, sel) => monthTxs(ym).filter(t => touches(t, sel)).sort(porData);
const somaMes = (ym, sel) => monthTxs(ym).reduce((a, t) => a + signedSel(t, sel), 0);
const fimDe = (ym, sel) => prevMonthClose(ym, sel) + somaMes(ym, sel);
const entradas = (l, sel) => l.reduce((a, t) => a + Math.max(0, signedSel(t, sel)), 0);
const saidas = (l, sel) => l.reduce((a, t) => a + Math.max(0, -signedSel(t, sel)), 0);

function parcLabel(t) {
  const sr = Store.seriesOf(t);
  return sr && sr.kind === 'installment' ? ` <span class="tg">${t.series_index}/${sr.total}</span>` : '';
}
const contasSel = sel => S.accounts.length < 2 ? '' : `<div class="dr">${S.accounts.map(a => `<button class="chp" data-f="conta" data-a="${a.id}" aria-pressed="${sel.has(a.id)}">${IC.ok}<span>${esc(a.name)}</span> <b>${R(accountBalance(a.id))}</b></button>`).join('')}</div>`;

/* uma transação na lista: o círculo consolida, a linha abre a edição */
function txLi(t, sel, comConta, semDia) {
  const v = signedSel(t, sel), fora = isLocked(U.ymOf(t.date));
  const nome = esc(t.description) + parcLabel(t), conta = t.type === 'transfer'
    ? `Transferência de ${esc(accById(t.account_id)?.name ?? '?')} para ${esc(accById(t.account_to)?.name ?? '?')}` : comConta ? esc(accById(t.account_id)?.name ?? '?') : '';
  const sub = [semDia ? '' : dm(t.date), conta].filter(Boolean).join(', ');
  const valor = t.type === 'transfer' && !v ? R(t.amount) : `<span class="${v > 0 ? 'pos' : ''}">${rs(v / 100, 1)}</span>`;
  const ck = `<button class="ck" data-f="consolida" data-a="${t.id}" aria-pressed="${t.cleared}" ${fora ? 'disabled' : ''} aria-label="${t.cleared ? 'Consolidada' : 'Consolidar'}: ${esc(t.description)}">${IC.ok}</button>`;
  return li(ck, nome, sub, valor, { f: fora ? '' : 'editaTx', a: t.id });
}

/* janela de um mês: de onde parte, o que entra, o que sai e com quanto fecha */
function janMes(ym, sel = selectedAccounts()) {
  UI.abre({
    g: 'din', t: () => `${cap(ym)}${anoSe(ym)}`, s: () => ym === U.currentYM() ? 'do dia de hoje até o fim do mês' : 'o que já está lançado',
    h: () => {
      const cur = ym === U.currentYM(), hoje = U.todayStr(), l = doMes(ym, sel), fut = cur ? l.filter(t => t.date > hoje) : l, abre = fimDe(ym, sel) - fut.reduce((a, t) => a + signedSel(t, sel), 0);
      const lista = cur ? l.filter(t => t.date > hoje || !t.cleared) : l, so = lista.filter(t => t.date <= hoje).length;
      return kpis([[cur ? 'Saldo atual' : 'Saldo anterior', R(abre)], ['Entradas', R(entradas(fut, sel))], ['Saídas', R(saidas(fut, sel))], ['Saldo previsto', R(fimDe(ym, sel))]])
        + (lista.length ? ls(lista.map(t => txLi(t, sel, sel.size > 1))) : UI.vz(cur ? 'Mês totalmente consolidado.' : 'Nenhum lançamento neste mês.'))
        + (cur && so ? `<p class="nota">${so === 1 ? 'Uma linha é' : so + ' linhas são'} de hoje ou de antes e já ${so === 1 ? 'está' : 'estão'} no saldo, só falta consolidar.</p>` : '');
    },
    pe: `<button class="btn" data-f="extrato" data-a="${ym}">Ver o extrato</button>`,
  });
}

/* Início: na conta agora, fim deste mês e fim do mês que vem */
function cards() {
  const sel = principal(), cur = U.currentYM(), prox = U.addMonthsYM(cur, 1);
  const dn = (n, v, ym) => [n, `<span class="${v < 0 ? 'neg' : ''}">${R(v)}</span>`, '', { f: 'mesDinheiro', a: ym }];
  return kpis([dn('Saldo atual', accountBalance(S.accounts[0].id), cur), dn('Previsto em ' + ymLabel(cur).name, fimDe(cur, sel), cur), dn('Previsto em ' + ymLabel(prox).name, fimDe(prox, sel), prox)], 'gde w3');
}

/* ── Resumo ── */
const isRendimento = t => t.type === 'income' && (/rend/i.test(t.description) || t.description === 'Sem descrição');
const reservaConta = () => S.accounts.find(a => /reserva/i.test(a.name));
function rendimentos() {
  const r = reservaConta(); if (!r) return null;
  const cur = U.currentYM();
  let m = [-5, -4, -3, -2, -1, 0].map(n => U.addMonthsYM(cur, n)).map(ym => ({ ym, v: S.transactions.filter(t => t.account_id === r.id && U.ymOf(t.date) === ym && isRendimento(t)).reduce((a, t) => a + t.amount, 0) }));
  while (m.length > 1 && m[0].v === 0) m.shift();
  return { conta: r, saldo: accountBalance(r.id), meses: m, tot: m.reduce((a, x) => a + x.v, 0) };
}
function cardReserva(cls = '') {
  const r = rendimentos(); if (!r) return '';
  const cur = U.currentYM();
  return cx(esc(r.conta.name), `<div class="pz"><b class="vv">${R(r.saldo)}</b><span class="dl"><b class="pos">+${rt(r.tot / 100)}</b> de rendimento desde ${ymLabel(r.meses[0].ym).name}</span></div>${UI.barras(r.meses.map(m => ({ l: CURTO(m.ym) + (m.ym === cur ? '*' : ''), v: m.v / 100, on: false, cls: m.ym === cur ? 'cl' : '', t: `${cap(m.ym)}|${rt(m.v / 100)}` })), { alt: 92, fmt: v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })}<p class="nota">* ${ymLabel(cur).name} até hoje</p>`, { cls, q: 'Rendimento de cada mês na conta.' });
}
function vResumo() {
  const ym = ui.ym, sel = selectedAccounts(), cur = U.currentYM(), fim = fimDe(ym, sel);
  const falta = doMes(ym, sel).filter(t => !t.cleared), fs = saidas(falta, sel), fe = entradas(falta, sel);
  const n = +UI.s('rN', 6), modo = UI.s('rM', 'sobra');
  const meses = Array.from({ length: n }, (_, i) => U.addMonthsYM(cur, i + 1)).map(m => ({ m, s: somaMes(m, sel), f: fimDe(m, sel) }));
  const media = Math.round(meses.reduce((a, x) => a + x.s, 0) / n), ult = meses[n - 1];
  const es = m => { const l = doMes(m, sel); return [entradas(l, sel) / 100, saidas(l, sel) / 100]; };
  const graf = UI.barras(meses.map(x => ({ l: CURTO(x.m), v: (modo === 'saldo' ? x.f : x.s) / 100, g: modo === 'es' ? es(x.m) : null, on: x.m === ym, f: 'mesDinheiro', a: x.m, t: `${cap(x.m)} de ${x.m.slice(0, 4)}|${modo === 'es' ? `Entradas~${rt(es(x.m)[0])}|Saídas~${rt(es(x.m)[1])}|Resultado~${rt(x.s / 100)}` : modo === 'sobra' ? 'Resultado~' + rt(x.s / 100) : 'Saldo final~' + rt(x.f / 100)}` })), { alt: 178, fmt: v => UI.cel() ? curto(v) : Math.round(v).toLocaleString('pt-BR') });
  const titulo = `Saldo ${ym < cur ? 'final' : 'previsto'} em ${ymLabel(ym).name}${anoSe(ym)}: <span class="${fim < 0 ? 'neg' : ''}">${R(fim)}</span>`;
  const sub = falta.length ? `${[fs ? 'A pagar: ' + rt(fs / 100) : '', fe ? 'A receber: ' + rt(fe / 100) : ''].filter(Boolean).join('. ') || UI.pl(falta.length, 'transferência', 'transferências') + ' a consolidar'}.` : 'Mês totalmente consolidado.';
  const mm = doMes(ym, sel), ma = doMes(U.addMonthsYM(ym, -1), sel), ant = 'que ' + ymLabel(U.addMonthsYM(ym, -1)).name, en = entradas(mm, sel), sa = saidas(mm, sel), ea = entradas(ma, sel), sA = saidas(ma, sel);
  return hl(titulo, sub, contasSel(sel)) + kpis([['Entradas', R(en), '', { d: UI.delta(en, ea, { com: ant }) }], ['Saídas', R(sa), '', { d: UI.delta(sa, sA, { menos: 1, com: ant }) }], ['Resultado do mês', `<span class="${en < sa ? 'neg' : ''}">${R(en - sa)}</span>`, '', { q: 'Entradas menos saídas do mês, sem o saldo anterior.', d: UI.delta(en - sa, ea - sA, { com: ant, f: v => rt(v / 100) }) }], ['A pagar', R(fs), falta.length ? UI.pl(falta.length, 'lançamento em aberto', 'lançamentos em aberto') : 'tudo consolidado', { f: 'mesFalta', a: ym }]]) + `<div class="gd" style="margin-top:14px">
    <div class="pil hf">${cx('Projeção mensal', `<div class="fl">${seg('rM', [['sobra', 'Resultado'], ['es', 'Entradas e saídas'], ['saldo', 'Saldo final']], modo, 'O que mostrar')}</div>${graf}${modo === 'es' ? UI.leg([['Entradas', '100%'], ['Saídas', '42%']]) : ''}`, { q: 'Projeção com os lançamentos já cadastrados. Clique em um mês para abrir.', sub: modo === 'saldo' ? `<b>${rt(ult.f / 100)}</b> em ${ymLabel(ult.m).name}` : `Média de <b>${rt(media / 100)}</b> por mês`, dir: seg('rN', [[6, '6 meses'], [12, '12 meses']], n, 'Período') })}
    ${cardReserva()}</div>
    ${cx('Lançamentos em aberto', falta.length ? ls(falta.slice(0, 11).map(t => txLi(t, sel))) + (falta.length > 11 ? `<p class="ft">${lk('Ver os ' + falta.length, 'mesFalta', ym)}</p>` : '') : UI.vz('Nenhum lançamento em aberto neste mês.'), { cls: 'hf', q: 'Lançamentos do mês ainda não consolidados.', dir: falta.length ? `<span class="tg">${falta.length}</span>` : '' })}</div>`;
}

/* ── Transações ──
   A tela da Carteira, igual: mesmas medidas, letras, cores e textos (pedido do Maia). As caixas do lado são do lifeOS. */
function txRow(t, ym, sel) {
  const locked = isLocked(ym), sr = Store.seriesOf(t), parc = sr && sr.kind === 'installment' ? ` <span class="parc">(${t.series_index}/${sr.total})</span>` : '';
  const linha = (ico, meta, cls, sinal) => `<div class="m-tx${locked ? ' locked' : ''}${t.cleared ? ' cleared' : ''}"${locked ? '' : ` data-f="editaTx" data-a="${t.id}"`}><span class="ico">${ico}</span><button class="mid" ${locked ? 'disabled' : ''}><span class="desc">${esc(t.description)}${parc}</span><span class="meta">${meta}</span></button><span class="amt num ${cls}">${sinal}&nbsp;${fmt(t.amount)}</span><button class="chk num${t.cleared ? ' on' : ''}${locked ? ' ro' : ''}" data-f="consolida" data-a="${t.id}" aria-pressed="${t.cleared}" ${locked ? 'disabled' : ''} title="${t.cleared ? 'Consolidada' : 'Não consolidada'}" aria-label="${t.cleared ? 'Consolidada' : 'Consolidar'}: ${esc(t.description)}">&#10003;&#10003;</button></div>`;
  const nm = id => esc(accById(id)?.name ?? '?');
  if (t.type === 'transfer') return (sel.has(t.account_id) ? linha('&#8646;', `Transferência &rarr; ${nm(t.account_to)}`, 'xf', '&minus;') : '') + (sel.has(t.account_to) ? linha('&#8646;', `Transferência &larr; ${nm(t.account_id)}`, 'xf', '+') : '');
  const neg = t.type === 'expense';
  return linha(sr ? '&#8635;' : '', nm(t.account_id), neg ? 'neg' : 'pos', neg ? '&minus;' : '+');
}
function vTransacoes() {
  const ym = ui.ym, { name, year } = ymLabel(ym), sel = selectedAccounts(), carry = prevMonthClose(ym, sel), on = S.prefs.carry, prev = ymLabel(U.addMonthsYM(ym, -1)), locked = isLocked(ym);
  const txs = doMes(ym, sel), ab = txs.filter(t => !t.cleared).length, sai = t => signedSel(t, sel) < 0;
  /* saldo do dia parte do mesmo lugar que o Resultado do mês, pra fechar exatamente nele */
  const dias = U.daysInMonth(ym), sal = []; let run = on ? carry : 0, days = '';
  for (let d = 1; d <= dias; d++) {
    const k = `${ym}-${String(d).padStart(2, '0')}`, l = txs.filter(t => t.date === k); for (const t of l) run += signedSel(t, sel); sal.push(run / 100);
    if (l.length) days += `<div class="day"><div class="day-head">${dmy(k)}, <span class="wd">${weekday(k)}</span></div>${l.map(t => txRow(t, ym, sel)).join('')}<div class="day-close"><span class="l">SALDO DO DIA</span><span class="v num ${run < 0 ? 'neg' : ''}">${brl(run)}</span></div></div>`;
  }
  const mn = Math.min(...sal), im = sal.indexOf(mn), maior = txs.filter(sai).sort((a, b) => signedSel(a, sel) - signedSel(b, sel)).slice(0, 5), mx = maior.length ? -signedSel(maior[0], sel) : 1;
  const graf = txs.length ? UI.linha({ xs: sal.map((_, i) => i / (dias - 1)), series: [{ v: sal, area: true }], rot: [[0, '1'], [9 / (dias - 1), '10'], [19 / (dias - 1), '20'], [1, String(dias)]], alt: 130, ticks: 3, pontos: [{ x: im / (dias - 1), v: mn, c: 'var(--menos)' }], dica: i => `${i + 1} de ${name}<b>${rt(sal[i])}</b>` }) + `<p class="nota">Menor saldo: ${rt(mn)}, no dia ${im + 1}.</p>` : UI.vz('Sem lançamento ainda.');
  return `<div class="gd"><div class="mec w2${locked ? ' fechado' : ''}">
    <section class="m-nav"><h2 class="month-title">${name}<small>${year}</small></h2><button class="arrow" data-f="txMes" data-a="-1" aria-label="Mês anterior"></button><button class="arrow" data-f="txMes" data-a="1" aria-label="Próximo mês"></button>${locked ? '' : '<button class="m-fab" data-f="txNova" aria-label="Adicionar transação" title="Adicionar transação">+</button>'}</section>
    ${ym !== U.currentYM() ? '<button class="month-today" data-f="txHoje">voltar pro mês atual</button>' : ''}
    <div class="acc-strip">${S.accounts.map(a => { const k = sel.has(a.id), b = accountBalance(a.id); return `<button class="acc-chip${k ? ' on' : ''}" data-f="conta" data-a="${a.id}" aria-pressed="${k}"><span class="chkbox">${k ? '&#10003;' : ''}</span><span class="acc-txt"><span class="n">${esc(a.name)}</span><span class="v num ${b < 0 ? 'neg' : ''}">${brl(b)}</span></span></button>`; }).join('') || '<div class="empty">Nenhuma conta. Crie uma na aba Contas.</div>'}</div>
    <div class="m-card carry"><div><div class="lbl">Saldo do mês anterior (${prev.name} de ${prev.year})</div><div class="val num ${carry < 0 ? 'neg' : ''}">${brl(carry)}</div></div><button class="m-switch" role="switch" aria-checked="${!!on}" data-f="carry">trazer pro mês<i></i></button></div>
    <div class="m-card ledger">${locked ? '<div class="lock-note">&#128274; Mês anterior ao atual: somente leitura.</div>' : ''}${sel.size ? days || `<div class="empty">Nenhuma transação em ${name} de ${year}.</div>` : '<div class="empty">Marque uma conta acima pra ver o extrato.</div>'}</div>
    <div class="month-end"><span class="l">Resultado do mês ${on ? `(com o saldo de ${prev.name})` : '(receitas &minus; despesas)'}</span><span class="v num ${run < 0 ? 'neg' : ''}">${brl(run)}</span></div>
    </div>
    <div class="pil mec-lado">${cx('Resumo do mês', ls([li('', 'Entradas', '', R(entradas(txs, sel))), li('', 'Saídas', '', R(saidas(txs, sel))), li('', 'A consolidar', '', `${ab} de ${txs.length}`)]))}${cx('Saldo diário', graf)}${maior.length ? cx('Maiores saídas', UI.hb(maior.map((t, i) => ({ cls: i ? 'cl2' : '', n: esc(t.description), sub: dm(t.date), v: R(-signedSel(t, sel)), p: -signedSel(t, sel) / mx, f: locked ? '' : 'editaTx', a: t.id })))) : ''}</div></div>`;
}
/* no iPhone, o + desta tela abre direto o lançamento, como na Carteira */
document.getElementById('novo').addEventListener('click', e => { if (UI.cel() && App.pag() === 'transacoes') { e.stopImmediatePropagation(); openTxModal(null); } }, true);

/* ── Contas ── */
function vContas() {
  const terco = S.accounts.length === 2, cur = U.currentYM(), tot = S.accounts.reduce((a, c) => a + accountBalance(c.id), 0);
  const card = (a, i) => {
    const b = accountBalance(a.id), ed = `<button class="btn" data-f="editaConta" data-a="${a.id}">Editar</button>`;
    if (!i) {
      const sel = principal(), ms = [0, 1, 2, 3, 4, 5].map(n => U.addMonthsYM(cur, n)).map(m => ({ m, v: fimDe(m, sel) }));
      return cx(esc(a.name), `<div class="pz"><b class="vv ${b < 0 ? 'neg' : ''}">${R(b)}</b><span class="dl">saldo atual</span></div>${UI.barras(ms.map(x => ({ l: CURTO(x.m), v: x.v / 100, on: x.m === cur, f: 'mesPrincipal', a: x.m, t: `Fim de ${ymLabel(x.m).name}|${rt(x.v / 100)}` })), { alt: 190, larg: terco ? 250 : 430, fmt: v => UI.cel() || terco ? curto(v) : Math.round(v).toLocaleString('pt-BR') })}`, { cls: terco ? '' : 'hf', q: 'Saldo previsto no fim de cada mês, com os lançamentos já cadastrados.', dir: ed });
    }
    const r = rendimentos();
    if (r && r.conta.id === a.id) return cardReserva(terco ? '' : 'hf').replace('</header>', ed + '</header>');
    return cx(esc(a.name), `<b class="vv ${b < 0 ? 'neg' : ''}">${R(b)}</b>`, { cls: terco ? '' : 'hf', dir: ed });
  };
  return hl(`Saldo total: ${R(tot)}`, `${UI.pl(S.accounts.length, 'conta', 'contas')}, sem lançamentos futuros.`, '<div class="dr"><button class="btn" data-f="novaConta">Nova conta</button></div>')
    + `<div class="gd">${S.accounts.length > 1 ? cx('Distribuição do saldo', UI.rosca(S.accounts.map(a => ({ n: esc(a.name), v: Math.max(0, accountBalance(a.id)), t: rt(accountBalance(a.id) / 100) })), mil(tot / 100), 'no total'), { cls: terco ? 'ro3' : 'hf' }) : ''}${S.accounts.map(card).join('')}</div>`;
}

/* ── modal de transação ── */
const txModal = $('#txModal');
const txForm = $('#txForm');

function setFormType(type) {
  ui.formType = type;
  $$('#typeSeg button').forEach(b => b.classList.toggle('is-active', b.dataset.type === type));
  txForm.querySelector('[data-f="accountTo"]').style.display = type === 'transfer' ? '' : 'none';
  $('#accLabel').textContent = type === 'transfer' ? 'Conta origem' : 'Conta';
}

function fillSelects() {
  const accs = S.accounts.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
  txForm.account.innerHTML = accs;
  txForm.accountTo.innerHTML = accs;
}

function openTxModal(txId) {
  ui.editingId = txId;
  fillSelects();
  txForm.reset();
  txForm.date.min = `${U.currentYM()}-01`;
  const editing = !!txId;
  $('#txTitle').textContent = editing ? 'Editar transação' : 'Nova transação';
  $('#txDelete').hidden = !editing;
  txForm.querySelector('[data-f="repeat"]').style.display = editing ? 'none' : '';
  txForm.querySelector('[data-f="nparc"]').style.display = 'none';

  if (editing) {
    const t = S.transactions.find(x => x.id === txId);
    setFormType(t.type);
    txForm.date.value = t.date;
    txForm.amount.value = fmt(t.amount);
    txForm.description.value = t.description;
    txForm.account.value = t.account_id;
    if (t.account_to) txForm.accountTo.value = t.account_to;
    txForm.cleared.checked = t.cleared;
  } else {
    setFormType('expense');
    txForm.date.value = ['resumo', 'transacoes'].includes(App.pag()) && ui.ym > U.currentYM() ? `${ui.ym}-01` : U.todayStr();
  }
  txModal.showModal();
  if (!editing) setTimeout(() => txForm.description.focus(), 50);
}

function readForm() {
  const amount = parseMoney(txForm.amount.value);
  if (amount == null) { alert('Valor inválido.'); return null; }
  const date = txForm.date.value;
  if (!date) { alert('Escolha a data.'); return null; }
  if (U.ymOf(date) < U.currentYM()) { alert('Não dá pra criar ou mover transação pra mês anterior ao atual.'); return null; }
  const type = ui.formType;
  const account_id = txForm.account.value;
  const account_to = type === 'transfer' ? txForm.accountTo.value : null;
  if (type === 'transfer' && account_id === account_to) { alert('Origem e destino precisam ser contas diferentes.'); return null; }
  return {
    type, date, amount,
    description: txForm.description.value.trim() || 'Sem descrição',
    account_id, account_to,
    cleared: txForm.cleared.checked,
  };
}

/* escopo: 'one' | 'future' | null (cancelou) */
function askScope(what) {
  return new Promise(resolve => {
    const dlg = $('#scopeModal');
    $('#scopeTitle').textContent = what === 'delete' ? 'Excluir' : 'Salvar alteração em';
    $('#scopeHint').textContent = 'Essa transação se repete. Aplicar só nesta ou nesta e em todas as futuras?';
    let done = false;
    const finish = v => {
      if (done) return;
      done = true;
      dlg.removeEventListener('click', onClick);
      dlg.removeEventListener('close', onClose);
      resolve(v);
    };
    const onClick = e => {
      const sc = e.target.dataset.scope;
      if (!sc) return;
      dlg.close();
      finish(sc === 'cancel' ? null : sc);
    };
    const onClose = () => finish(null);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('close', onClose);
    dlg.showModal();
  });
}

/* modal de conta (add/editar). Resolve {name, initial}, {excluir:true} ou null */
function askAccount(init) {
  return new Promise(resolve => {
    const dlg = $('#accModal'), form = $('#accForm');
    $('#accTitle').textContent = init ? 'Editar conta' : 'Nova conta';
    form.querySelector('[data-excluir]').hidden = !init;
    form.reset();
    if (init) { form.accname.value = init.name; form.initial.value = fmt(init.initial); }
    let done = false;
    const finish = v => { if (done) return; done = true; cleanup(); resolve(v); };
    const onSubmit = e => {
      e.preventDefault();
      const name = form.accname.value.trim();
      if (!name) { form.accname.focus(); return; }
      dlg.close();
      finish({ name, initial: parseMoney(form.initial.value) ?? 0 });
    };
    const onClick = e => {
      if (e.target.closest('[data-excluir]')) { finish({ excluir: true }); dlg.close(); }
      else if (e.target.closest('[data-cancel]')) dlg.close();
    };
    const onClose = () => finish(null);
    function cleanup() { form.removeEventListener('submit', onSubmit); dlg.removeEventListener('click', onClick); dlg.removeEventListener('close', onClose); }
    form.addEventListener('submit', onSubmit);
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('close', onClose);
    dlg.showModal();
    setTimeout(() => form.accname.focus(), 50);
  });
}

/* modal de confirmação. Resolve true/false */
function askConfirm({ title, message = '', okLabel = 'Confirmar' }) {
  return new Promise(resolve => {
    const dlg = $('#confirmModal');
    $('#confirmTitle').textContent = title;
    $('#confirmMsg').textContent = message;
    $('#confirmMsg').hidden = !message;
    $('#confirmOk').textContent = okLabel;
    let done = false;
    const finish = v => { if (done) return; done = true; cleanup(); resolve(v); };
    const onClick = e => { const b = e.target.closest('[data-confirm]'); if (!b) return; dlg.close(); finish(b.dataset.confirm === '1'); };
    const onClose = () => finish(false);
    function cleanup() { dlg.removeEventListener('click', onClick); dlg.removeEventListener('close', onClose); }
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('close', onClose);
    dlg.showModal();
  });
}

async function saveTx() {
  const data = readForm();
  if (!data) return;

  if (!ui.editingId) {
    const repeat = txForm.repeat.value;
    const n = Math.max(2, Math.min(240, Number(txForm.installments.value) || 12));
    Store.addTransaction(data, repeat, n);
  } else {
    const t = S.transactions.find(x => x.id === ui.editingId);
    if (t.series_id) {
      const scope = await askScope('edit');
      if (!scope) return;
      if (scope === 'future') Store.updateTransactionForward(t.id, data);
      else Store.updateTransaction(t.id, data);
    } else {
      Store.updateTransaction(t.id, data);
    }
  }
  txModal.close();
  render();
}

async function deleteTx() {
  const t = S.transactions.find(x => x.id === ui.editingId);
  if (t.series_id) {
    const scope = await askScope('delete');
    if (!scope) return;
    if (scope === 'future') Store.deleteTransactionForward(t.id);
    else Store.deleteTransaction(t.id);
  } else {
    if (!confirm('Excluir esta transação?')) return;
    Store.deleteTransaction(t.id);
  }
  txModal.close();
  render();
}

/* ── o que cada clique faz ── */
UI.faz('conta', id => { const sel = selectedAccounts(); sel.has(id) ? sel.delete(id) : sel.add(id); App.agora(); });
UI.faz('carry', () => { Store.setPref('carry', !S.prefs.carry); App.agora(); });
UI.faz('consolida', id => { const t = S.transactions.find(x => x.id === id); Store.updateTransaction(id, { cleared: !t.cleared }); UI.refaz(); });
UI.faz('editaTx', id => { const t = S.transactions.find(x => x.id === id); if (t && !isLocked(U.ymOf(t.date))) openTxModal(id); });
UI.faz('mesDinheiro', ym => janMes(ym, App.pag() === 'inicio' ? principal() : selectedAccounts()));
UI.faz('mesPrincipal', ym => janMes(ym, principal()));
UI.faz('mesFalta', ym => UI.abre({ g: 'din', t: 'Lançamentos em aberto', s: `${cap(ym)}${anoSe(ym)}`, h: () => ls(doMes(ym, selectedAccounts()).filter(t => !t.cleared).map(t => txLi(t, selectedAccounts()))) || UI.vz('Nada em aberto.') }));
UI.faz('txMes', n => { ui.ym = U.addMonthsYM(ui.ym, +n); App.agora(); });
UI.faz('txHoje', () => { ui.ym = U.currentYM(); App.agora(); });
UI.faz('txNova', () => openTxModal(null));
UI.faz('extrato', ym => { UI.fecha(); ui.ym = ym; App.ir('transacoes'); });
UI.faz('novaConta', async () => { const r = await askAccount(null); if (!r) return; const a = Store.addAccount(r.name, r.initial); ui.accSel?.add(a.id); render(); });
UI.faz('editaConta', async id => {
  const a = accById(id), r = await askAccount({ name: a.name, initial: a.initial }); if (!r) return;
  if (r.excluir) {
    if (S.transactions.some(t => t.account_id === a.id || t.account_to === a.id)) { await askConfirm({ title: 'Não dá pra excluir', message: 'Essa conta tem transações. Apague ou mova as transações antes.', okLabel: 'Entendi' }); return; }
    if (await askConfirm({ title: 'Excluir conta?', message: a.name, okLabel: 'Excluir' })) { Store.deleteAccount(a.id); render(); }
    return;
  }
  Store.updateAccount(a.id, { name: r.name, initial: r.initial }); render();
});

// modal
$$('#typeSeg button').forEach(b => b.addEventListener('click', () => setFormType(b.dataset.type)));
txForm.addEventListener('change', e => {
  if (e.target.name === 'repeat')
    txForm.querySelector('[data-f="nparc"]').style.display = e.target.value === 'installment' ? '' : 'none';
});

txForm.addEventListener('submit', e => { e.preventDefault(); saveTx(); });
$('#txDelete').addEventListener('click', deleteTx);
$$('[data-close]').forEach(b => b.addEventListener('click', () => txModal.close()));

/* ── carga e atualização ── */
const anyDialogOpen = () => $$('dialog').some(d => d.open && d.id !== 'jan');
async function carrega() {
  S = await Store.load();
  App.pinta();
  let espera = null;
  Store.aoVivo(() => { clearTimeout(espera); espera = setTimeout(recarrega, 500); });
}
async function recarrega() {
  if (!S || anyDialogOpen()) return;
  try { S = await Store.load(); App.pinta(); } catch (_) {}
}

/* ── fatura do cartão: a linha "Santander" de cada mês em aberto, em centavos ── */
const faturas = () => !S ? [] : S.transactions
  .filter(t => t.type === 'expense' && t.description === 'Santander' && !t.cleared && U.ymOf(t.date) >= U.currentYM())
  .map(t => ({ id: t.id, ym: U.ymOf(t.date), valor: t.amount }));
const mudaFatura = (id, centavos) => Store.updateTransaction(id, { amount: centavos });

const VISTA = { resumo: vResumo, transacoes: vTransacoes, contas: vContas };
return {
  carrega, recarrega, faturas, mudaFatura, cards,
  pagina: p => S ? VISTA[p]() : '',
  pronto: () => !!S,
  reserva: () => { const r = S && reservaConta(); return r ? { nome: r.name, saldo: accountBalance(r.id) / 100 } : null; },
  nova: () => openTxModal(null),
  mes: () => { const { name, year } = ymLabel(ui.ym); return `${name} ${year}`; },
  anda: d => { ui.ym = d ? U.addMonthsYM(ui.ym, d) : U.currentYM(); },
};
})();
