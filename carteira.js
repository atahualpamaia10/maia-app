/* ── Dinheiro: Carteira e Contas ── */
const Carteira = (() => {

let S;                       // espelho de dados, preenchido no boot após login
const U = Store.util;

const ui = {
  ym: UI.lembraMes('ym', U.currentYM()),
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
  // parte do mesmo fechamento do "Resultado do mês", até hoje, pra o saldo de cima bater com o de baixo.
  // não depende do "trazer pro mês": o dinheiro dos meses de trás está na conta de qualquer jeito.
  // o saldo inicial só não entra na conta principal
  const today = U.todayStr(), sel = new Set([accId]), cur = U.currentYM(), ini = accId === S.accounts[0].id ? 0 : accById(accId).initial;
  return monthTxs(cur).filter(t => t.date <= today).reduce((a, t) => a + signedSel(t, sel), ini + prevMonthClose(cur, sel));
}
// contas selecionadas (default: só a principal = primeira criada); descarta ids que sumiram
function selectedAccounts() {
  const ids = S.accounts.map(a => a.id);
  if (!ui.accSel) ui.accSel = new Set(UI.lembra('contas') || ids.slice(0, 1));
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
/* previsto de um mês: o atual parte do que tem na conta; os seguintes contam só o que entra e sai neles, sem a sobra dos outros (decisão do Maia) */
const previsto = (ym, sel) => ym > U.currentYM() ? somaMes(ym, sel) : fimDe(ym, sel);
const entradas = (l, sel) => l.reduce((a, t) => a + Math.max(0, signedSel(t, sel)), 0);
const saidas = (l, sel) => l.reduce((a, t) => a + Math.max(0, -signedSel(t, sel)), 0);

function parcLabel(t) {
  const sr = Store.seriesOf(t);
  return sr && sr.kind === 'installment' ? ` <span class="tg">${t.series_index}/${sr.total}</span>` : '';
}
const todas = () => new Set(S.accounts.map(a => a.id));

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
      return kpis([...(ym > U.currentYM() ? [] : [[cur ? 'Saldo atual' : 'Saldo anterior', R(abre)]]), ['Entradas', R(entradas(fut, sel))], ['Saídas', R(saidas(fut, sel))], ['Previsto em ' + ymLabel(ym).name, R(previsto(ym, sel))]])
        + (lista.length ? ls(lista.map(t => txLi(t, sel, sel.size > 1))) : UI.vz(cur ? 'Mês totalmente consolidado.' : 'Nenhum lançamento neste mês.'))
        + (cur && so ? `<p class="nota">${so === 1 ? 'Uma linha é' : so + ' linhas são'} de hoje ou de antes e já ${so === 1 ? 'está' : 'estão'} no saldo, só falta consolidar.</p>` : '');
    },
    pe: `<button class="btn" data-f="extrato" data-a="${ym}">Ver o extrato</button>`,
  });
}

/* Início: na conta agora, fim deste mês e o previsto só do mês que vem */
function cards() {
  const sel = principal(), cur = U.currentYM(), prox = U.addMonthsYM(cur, 1);
  const dn = (n, v, ym) => [n, `<span class="${v < 0 ? 'neg' : ''}">${R(v)}</span>`, '', { f: 'mesDinheiro', a: ym }];
  return kpis([dn('Saldo atual', accountBalance(S.accounts[0].id), cur), dn('Previsto em ' + ymLabel(cur).name, fimDe(cur, sel), cur), dn('Previsto em ' + ymLabel(prox).name, previsto(prox, sel), prox)], 'gde w3');
}

/* ── rendimento da reserva ── */
const isRendimento = t => t.type === 'income' && (/rend/i.test(t.description) || t.description === 'Sem descrição');
const reservaConta = () => S.accounts.find(a => /reserva/i.test(a.name));
function rendimentos() {
  const r = reservaConta(); if (!r) return null;
  const cur = U.currentYM(), hj = U.todayStr(), sel = new Set([r.id]), saldo = accountBalance(r.id);
  /* saldo no fim de cada mês: o de hoje menos o que entrou e saiu depois */
  let m = [-5, -4, -3, -2, -1, 0].map(n => U.addMonthsYM(cur, n)).map(ym => ({ ym, v: S.transactions.filter(t => U.ymOf(t.date) > ym && t.date <= hj).reduce((a, t) => a - signedSel(t, sel), saldo) }));
  while (m.length > 1 && m[0].v === 0) m.shift();
  /* 30 dias até hoje (n = 0) e os 30 antes deles (n = 30) */
  const h = BO.iso(new Date()), d30 = n => S.transactions.filter(t => t.account_id === r.id && t.date > BO.soma1(h, -30 - n) && t.date <= BO.soma1(h, -n) && isRendimento(t)).reduce((a, t) => a + t.amount, 0);
  return { conta: r, saldo, meses: m, d30: d30(0), antes: d30(30) };
}
/* conta com gráfico: valor, uma linha de apoio e seis meses de barras, sempre do mesmo tamanho */
const caixaConta = (a, apoio, barras, op, q, cls) => cx(esc(a.name), `<b class="vv ${accountBalance(a.id) < 0 ? 'neg' : ''}">${R(accountBalance(a.id))}</b><p class="apo">${apoio}</p>${UI.barras(barras, { alt: 170, larg: cls ? 430 : 250, ...op })}`, { cls, q, dir: `<button class="btn" data-f="editaConta" data-a="${a.id}">Editar</button>` });

/* ── Carteira ──
   A tela da Carteira antiga: mesmas medidas, letras e textos, com as cores do tema (pedido do Maia). */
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
  const txs = doMes(ym, sel);
  /* saldo do dia parte do mesmo lugar que o Resultado do mês, pra fechar exatamente nele */
  const dias = U.daysInMonth(ym); let run = on ? carry : 0, days = '';
  for (let d = 1; d <= dias; d++) {
    const k = `${ym}-${String(d).padStart(2, '0')}`, l = txs.filter(t => t.date === k); for (const t of l) run += signedSel(t, sel);
    if (l.length) days += `<div class="day"><div class="day-head">${dmy(k)}, <span class="wd">${weekday(k)}</span></div>${l.map(t => txRow(t, ym, sel)).join('')}<div class="day-close"><span class="l">SALDO DO DIA</span><span class="v num ${run < 0 ? 'neg' : ''}">${brl(run)}</span></div></div>`;
  }
  return `<div class="mec${locked ? ' fechado' : ''}">
    <section class="m-nav"><div class="m-mes"><button class="rb" data-f="txMes" data-a="-1" aria-label="Mês anterior">${IC.volta}</button><h2 class="month-title">${name} ${year}</h2><button class="rb" data-f="txMes" data-a="1" aria-label="Próximo mês">${IC.vai}</button></div>${locked ? '' : '<button class="m-fab" data-f="txNova" aria-label="Adicionar transação" title="Adicionar transação">+</button>'}</section>
    ${ym !== U.currentYM() ? '<button class="month-today" data-f="txHoje">voltar pro mês atual</button>' : ''}
    <div class="acc-strip">${S.accounts.map(a => { const k = sel.has(a.id), b = accountBalance(a.id); return `<button class="acc-chip${k ? ' on' : ''}" data-f="conta" data-a="${a.id}" aria-pressed="${k}"><span class="chkbox">${k ? '&#10003;' : ''}</span><span class="acc-txt"><span class="n">${esc(a.name)}</span><span class="v num ${b < 0 ? 'neg' : ''}">${brl(b)}</span></span></button>`; }).join('') || '<div class="empty">Nenhuma conta. Crie uma na aba Contas.</div>'}</div>
    <div class="m-card carry"><div><div class="lbl">Saldo do mês anterior (${prev.name} de ${prev.year})</div><div class="val num ${carry < 0 ? 'neg' : ''}">${brl(carry)}</div></div><button class="m-switch" role="switch" aria-checked="${!!on}" data-f="carry">trazer pro mês<i></i></button></div>
    <div class="m-card ledger">${locked ? '<div class="lock-note">&#128274; Mês anterior ao atual: somente leitura.</div>' : ''}${sel.size ? days || `<div class="empty">Nenhuma transação em ${name} de ${year}.</div>` : '<div class="empty">Marque uma conta acima pra ver o extrato.</div>'}</div>
    <div class="month-end"><span class="l">Resultado do mês ${on ? `(com o saldo de ${prev.name})` : '(receitas &minus; despesas)'}</span><span class="v num ${run < 0 ? 'neg' : ''}">${brl(run)}</span></div>
    </div>`;
}
/* no iPhone, o + desta tela abre direto o lançamento, como na Carteira */
document.getElementById('novo').addEventListener('click', e => { if (UI.cel() && App.pag() === 'transacoes') { e.stopImmediatePropagation(); openTxModal(null); } }, true);

/* ── Contas ── */
function vContas() {
  const terco = S.accounts.length === 2, cur = U.currentYM(), tot = S.accounts.reduce((a, c) => a + accountBalance(c.id), 0);
  const card = (a, i) => {
    const cls = terco ? '' : 'hf', r = rendimentos();
    if (!i) {
      const ms = [0, 1, 2, 3, 4, 5].map(n => U.addMonthsYM(cur, n)).map(m => ({ m, v: previsto(m, principal()) })), u = ms[1];
      return caixaConta(a, `<b>${rt(u.v / 100)}</b> previsto em ${ymLabel(u.m).name}`, ms.map(x => ({ l: CURTO(x.m), v: x.v / 100, on: x.m === cur, f: 'mesPrincipal', a: x.m, t: `Previsto em ${ymLabel(x.m).name}|${rt(x.v / 100)}` })), { fmt: v => UI.cel() || terco ? curto(v) : Math.round(v).toLocaleString('pt-BR') }, 'Previsto de cada mês, com os lançamentos já cadastrados. O mês atual parte do saldo da conta. Os seguintes contam só as entradas menos as saídas do próprio mês.', cls);
    }
    if (r && r.conta.id === a.id) return caixaConta(a, `<b class="pos">+${rt(r.d30 / 100)}</b> em 30 dias ${r.antes ? UI.delta(r.d30 / 100, r.antes / 100, { f: rt, com: '' }) : ''}`, r.meses.map(m => ({ l: CURTO(m.ym), v: m.v / 100, on: m.ym === cur, t: `${cap(m.ym)}${m.ym === cur ? ', até hoje' : ''}|${rt(m.v / 100)}` })), { fmt: curto }, 'As barras mostram o saldo da conta no fim de cada mês, e o atual é o de hoje. Em 30 dias: rendimento lançado, comparado com os 30 dias anteriores.', cls);
    return cx(esc(a.name), `<b class="vv ${accountBalance(a.id) < 0 ? 'neg' : ''}">${R(accountBalance(a.id))}</b>`, { cls, dir: `<button class="btn" data-f="editaConta" data-a="${a.id}">Editar</button>` });
  };
  /* resumo do mês atual, com todas as contas: transferência entre elas não conta */
  const sel = todas(), nm = ymLabel(cur).name, mm = doMes(cur, sel), ab = mm.filter(t => !t.cleared), en = entradas(mm, sel), sa = saidas(mm, sel);
  const resumo = kpis([['Entradas em ' + nm, R(en)], ['Saídas em ' + nm, R(sa)], ['Resultado do mês', `<span class="${en < sa ? 'neg' : ''}">${R(en - sa)}</span>`, '', { q: 'Entradas menos saídas do mês, sem o saldo anterior.' }], ['A pagar', R(saidas(ab, sel)), ab.length ? UI.pl(ab.length, 'lançamento em aberto', 'lançamentos em aberto') : 'tudo consolidado', { f: 'mesFalta', a: cur }]]);
  return hl(`Saldo total: ${R(tot)}`, `${UI.pl(S.accounts.length, 'conta', 'contas')}, sem lançamentos futuros.`, '<div class="dr"><button class="btn" data-f="novaConta">Nova conta</button></div>')
    + `${S.accounts.length ? resumo : ''}<div class="gd" style="margin-top:14px">${S.accounts.length > 1 ? cx('Distribuição do saldo', UI.rosca(S.accounts.map(a => ({ n: esc(a.name), v: Math.max(0, accountBalance(a.id)), t: rt(accountBalance(a.id) / 100) })), mil(tot / 100), 'no total'), { cls: terco ? 'ro3' : 'hf' }) : ''}${S.accounts.map(card).join('')}</div>`;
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
    txForm.date.value = App.pag() === 'transacoes' && ui.ym > U.currentYM() ? `${ui.ym}-01` : U.todayStr();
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
UI.faz('conta', id => { const sel = selectedAccounts(); sel.has(id) ? sel.delete(id) : sel.add(id); UI.guarda('contas', [...sel]); App.agora(); });
UI.faz('carry', () => { Store.setPref('carry', !S.prefs.carry); App.agora(); });
UI.faz('consolida', id => { const t = S.transactions.find(x => x.id === id); Store.updateTransaction(id, { cleared: !t.cleared }); UI.refaz(); });
UI.faz('editaTx', id => { const t = S.transactions.find(x => x.id === id); if (t && !isLocked(U.ymOf(t.date))) openTxModal(id); });
UI.faz('mesDinheiro', ym => janMes(ym, App.pag() === 'inicio' ? principal() : selectedAccounts()));
UI.faz('mesPrincipal', ym => janMes(ym, principal()));
UI.faz('mesFalta', ym => UI.abre({ g: 'din', t: 'Lançamentos em aberto', s: `${cap(ym)}${anoSe(ym)}`, h: () => ls(doMes(ym, todas()).filter(t => !t.cleared).map(t => txLi(t, todas()))) || UI.vz('Nada em aberto.') }));
const vaiMes = ym => { ui.ym = ym; UI.guardaMes('ym', ym); };
UI.faz('txMes', n => { vaiMes(U.addMonthsYM(ui.ym, +n)); App.agora(); });
UI.faz('txHoje', () => { vaiMes(U.currentYM()); App.agora(); });
UI.faz('txNova', () => openTxModal(null));
UI.faz('extrato', ym => { UI.fecha(); vaiMes(ym); App.ir('transacoes'); });
UI.faz('novaConta', async () => { const r = await askAccount(null); if (!r) return; const a = Store.addAccount(r.name, r.initial); ui.accSel?.add(a.id); UI.guarda('contas', [...selectedAccounts()]); render(); });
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

const VISTA = { transacoes: vTransacoes, contas: vContas };
return {
  carrega, recarrega, faturas, mudaFatura, cards,
  pagina: p => S ? VISTA[p]() : '',
  pronto: () => !!S,
  reserva: () => { const r = S && reservaConta(); return r ? { nome: r.name, saldo: accountBalance(r.id) / 100 } : null; },
  nova: () => openTxModal(null),
  mes: () => { const { name, year } = ymLabel(ui.ym); return `${name} ${year}`; },
  anda: d => vaiMes(d ? U.addMonthsYM(ui.ym, d) : U.currentYM()),
};
})();
