/* ── Tarefas: o que ele precisa fazer na vida ──
   Um documento por tarefa em office_docs, coleção tarefas: {nome, longo?, data?, hora?, nota?, criada, feita?}. hora: HH:MM, só com data; o robô dos avisos lembra nessa hora, ou às 9h sem ela. longo: true é longo prazo; sem o campo, curto. data e feita: AAAA-MM-DD.
   A skill tarefas grava no mesmo lugar. */
const Tarefas = (() => {
  const { esc, hl, cx, ck, ls, li, lk, pl, vz } = UI;
  const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let db = null, L = null, txt = '', quando = '', hr = '', longo = false, del = null;
  const hoje = () => BO.iso(new Date()), dm = d => `${+d.slice(8)}/${+d.slice(5, 7)}${d.slice(0, 4) === hoje().slice(0, 4) ? '' : '/' + d.slice(0, 4)}`;
  const falta = d => BO.entre(hoje(), d);   // dias até a data; negativo: passou
  const abertas = () => (L || []).filter(x => !x.feita).sort((a, b) => (a.data || '9').localeCompare(b.data || '9') || (a.hora || '99').localeCompare(b.hora || '99') || String(a.criada).localeCompare(String(b.criada)));
  const feitas = () => (L || []).filter(x => x.feita).sort((a, b) => b.feita.localeCompare(a.feita) || String(b.criada).localeCompare(String(a.criada)));
  const prazo = d => { const n = falta(d); return n < -1 ? `há ${-n} dias` : n === -1 ? 'ontem' : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n < 7 ? DS[new Date(d + 'T12:00').getDay()] : dm(d); };
  /* hora: aceita 10, 10h, 10h30, 1030 e 10:30. Devolve HH:MM, '' sem hora ou null se não for hora */
  const leHora = v => { const d = String(v).replace(/\D/g, ''); if (!String(v).trim()) return ''; const h = d.length > 2 ? +d.slice(0, -2) : +d, m = d.length > 2 ? +d.slice(-2) : 0; return !d || d.length > 4 || h > 23 || m > 59 ? null : String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
  const dizHora = h => h ? +h.slice(0, 2) + 'h' + (h.slice(3) === '00' ? '' : h.slice(3)) : '';
  /* hora sem data: hoje, ou amanhã se a hora já passou */
  const comData = (data, hora) => data || !hora ? data : BO.soma1(hoje(), hora > new Date().toTimeString().slice(0, 5) ? 0 : 1);
  const quandoTxt = x => [x.longo || falta(x.data) ? prazo(x.data) : '', dizHora(x.hora)].filter(Boolean).join(', ');
  const campoHora = v => `<input name="hora" inputmode="numeric" autocomplete="off" maxlength="5" aria-label="Hora" placeholder="Hora" value="${esc(v)}">`;
  const grupo = x => { if (!x.data) return 4; const n = falta(x.data); return n < 0 ? 0 : n === 0 ? 1 : n <= 7 ? 2 : 3; };
  const GR = ['Atrasadas', 'Hoje', 'Próximos 7 dias', 'Depois', 'Sem data'];
  const linha = x => li(ck(x.feita, 'tarefaOk', x.id, x.nome), esc(x.nome), x.nota ? esc(x.nota) : '', x.feita ? `<span class="dl">${dm(x.feita)}</span>` : x.data && quandoTxt(x) ? `<span class="dl${falta(x.data) < 0 ? ' atr' : ''}">${quandoTxt(x)}</span>` : '', { f: 'tarefa', a: x.id, cls: x.feita ? 'fe' : '' });

  function topo() {
    const a = abertas(), at = a.filter(x => grupo(x) === 0).length, h = a.filter(x => grupo(x) === 1).length;
    return hl(`Tarefas em aberto: ${a.length}`, [at ? pl(at, 'atrasada', 'atrasadas') : '', h ? `${h} para hoje` : ''].filter(Boolean).join(', ') || 'Nenhuma para hoje');
  }
  function lista() {
    if (!L) return cx('A fazer', vz('Carregando…'));
    const a = abertas(), c = a.filter(x => !x.longo), g = a.filter(x => x.longo), f = feitas(), n = l => l.length ? `<span class="dl">${l.length}</span>` : '';
    return cx('Curto prazo', c.length ? ls(GR.map((g, i) => { const l = c.filter(x => grupo(x) === i); return l.length ? `<li class="gh">${g}</li>` + l.map(linha).join('') : ''; })) : vz('Nenhuma tarefa de curto prazo.'), { dir: n(c) })
      + `<div>${cx('Longo prazo', g.length ? ls(g.map(linha)) : vz('Nenhuma tarefa de longo prazo.'), { dir: n(g) })}` + (f.length ? cx('Concluídas', ls(f.slice(0, 5).map(linha)) + (f.length > 5 ? `<p class="ft">${lk('Ver todas', 'tarefasFeitas')}</p>` : '')) : '') + '</div>';
  }
  const tipo = l => `<div class="sg tfp" role="group" aria-label="Prazo">${[['', 'Curto prazo'], ['1', 'Longo prazo']].map(([v, n]) => `<button type="button" data-f="tarefaTipo" data-a="${v}" aria-pressed="${!!v === !!l}">${n}</button>`).join('')}</div>`;
  const pagina = () => `<div class="tf"><div id="tfTopo">${topo()}</div>
    <form id="tfNova" class="tfn"><label class="inb"><input name="nome" autocomplete="off" enterkeyhint="done" maxlength="200" aria-label="Nova tarefa" placeholder="Nova tarefa" value="${esc(txt)}"></label>
      ${tipo(longo)}<div class="sg" id="tfQd" role="group" aria-label="Data"${longo ? ' hidden' : ''}>${[['', 'Sem data'], ['0', 'Hoje'], ['1', 'Amanhã']].map(([v, n]) => `<button type="button" data-f="tarefaQuando" data-a="${v}" aria-pressed="${v === quando}">${n}</button>`).join('')}</div><label class="inb tfh" id="tfHr"${longo || !quando ? ' hidden' : ''}>${campoHora(hr)}</label><button class="btn cheio">Adicionar</button></form>
    <div id="tfLista">${lista()}</div></div>`;

  /* atualiza só a lista, pra não tirar o foco de quem está digitando a próxima */
  function pinta() {
    App.conta('tarefas', abertas().filter(x => grupo(x) < 2).length);
    const a = UI.$('tfTopo'), b = UI.$('tfLista'); if (a) { a.innerHTML = topo(); b.innerHTML = lista(); }
    UI.atualiza();
  }
  async function grava(id, o) {
    if (!db) { App.erro('Sem conexão com os dados. Recarregue a página.'); return false; }
    try { await db.doc('tarefas/' + id).set(o); App.erro(''); return true; } catch (e) { App.erro('Não salvou a tarefa. Tente de novo.'); pinta(); return false; }
  }
  const limpa = ({ id, ...o }) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
  const acha = id => (L || []).find(x => x.id === id);

  function janela(id) {
    const x = acha(id) || {}; del = null;
    UI.abre({ g: 'tar', t: x.id ? 'Editar tarefa' : 'Nova tarefa', h: () => `<form class="fo" id="tfEd" data-id="${esc(x.id || '')}"><label class="grow">Tarefa<input name="nome" required maxlength="200" autocomplete="off" value="${esc(x.nome || '')}"></label><div class="grow">${tipo(x.longo)}</div><label>Data<input name="data" type="date" value="${esc(x.data || '')}"></label><label>Hora<input name="hora" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="Avisa às 9h" value="${esc(dizHora(x.hora))}"></label><label class="grow">Nota<input name="nota" maxlength="500" autocomplete="off" value="${esc(x.nota || '')}"></label><p class="erro tudo"></p><div class="fa">${x.id ? `<button type="button" class="btn perigo" data-f="tarefaApaga" data-a="${esc(x.id)}">Excluir</button>` : ''}<button type="button" class="btn" data-f="tarefaSemData">Sem data</button><i></i><button class="btn cheio">Salvar</button></div></form>` });
  }

  UI.faz('tarefa', janela); UI.faz('tarefaNova', () => janela());
  UI.faz('tarefaQuando', v => { quando = v; document.querySelectorAll('[data-f=tarefaQuando]').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === v)); UI.$('tfHr').hidden = !v; if (!UI.cel()) document.querySelector('#tfNova input').focus(); });
  UI.faz('tarefaTipo', (v, b) => {
    const jan = document.querySelector('dialog[open] #tfEd'), onde = jan || document.querySelector('#tfNova');
    onde.querySelectorAll('.tfp button').forEach(x => x.setAttribute('aria-pressed', x.dataset.a === v));
    if (jan) return;
    longo = !!v; UI.$('tfQd').hidden = longo; UI.$('tfHr').hidden = longo || !quando; if (!UI.cel()) onde.nome.focus();
  });
  UI.faz('tarefaOk', async id => { const x = acha(id); if (!x) return; await grava(id, limpa({ ...x, feita: x.feita ? '' : hoje() })); });
  UI.faz('tarefaSemData', () => { document.querySelector('#tfEd [name=data]').value = ''; document.querySelector('#tfEd [name=hora]').value = ''; });
  UI.faz('tarefasFeitas', () => UI.abre({ g: 'tar', t: 'Concluídas', h: () => ls(feitas().map(linha)) || vz('Nenhuma tarefa concluída.') }));
  UI.faz('tarefaApaga', async id => {
    if (del !== id) { del = id; document.querySelector('[data-f=tarefaApaga]').textContent = 'Confirmar exclusão'; return; }
    try { await db.doc('tarefas/' + id).delete(); UI.fecha(); } catch (e) { document.querySelector('#tfEd .erro').textContent = 'Não excluiu. Tente de novo.'; }
  });
  document.addEventListener('input', e => { if (e.target.matches('#tfNova [name=nome]')) txt = e.target.value; if (e.target.matches('#tfNova [name=hora]')) { hr = e.target.value; App.erro(''); } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (f.id !== 'tfNova' && f.id !== 'tfEd') return; e.preventDefault();
    const nome = f.nome.value.trim(), hora = leHora(f.hora.value), RUIM = 'Hora inválida. Exemplo: 10h30.';
    if (f.id === 'tfNova') {
      const data = longo || quando === '' ? '' : BO.soma1(hoje(), +quando), usa = data ? hora : '';
      if (!nome) return; if (usa === null) { App.erro(RUIM); return; }
      const era = hr; f.nome.value = txt = ''; f.hora.value = hr = '';
      if (!await grava(crypto.randomUUID(), limpa({ nome, longo, data, hora: usa, criada: new Date().toISOString() })) && !f.nome.value) { f.nome.value = txt = nome; f.hora.value = hr = era; }
      return;
    }
    if (!nome) { f.querySelector('.erro').textContent = 'Escreva a tarefa.'; return; }
    if (hora === null) { f.querySelector('.erro').textContent = RUIM; return; }
    const x = acha(f.dataset.id) || { criada: new Date().toISOString() };
    if (await grava(x.id || crypto.randomUUID(), limpa({ ...x, nome, longo: !!f.querySelector('.tfp [data-a="1"][aria-pressed=true]'), data: comData(f.data.value, hora), hora, nota: f.nota.value.trim() }))) UI.fecha();
    else f.querySelector('.erro').textContent = 'Não salvou. Tente de novo.';
  });

  function liga(banco) { db = banco; db.collection('tarefas').onSnapshot(s => { L = s.docs.map(d => ({ id: d.id, ...d.data() })); pinta(); }, () => App.erro('As tarefas pararam de atualizar. Recarregue a página.')); }
  return { liga, pagina, nova: () => janela() };
})();
