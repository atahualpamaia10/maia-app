/* Avisos no iPhone e no Mac: o aparelho se inscreve uma vez, aqui, e o robô do banco manda (robo/avisos.ts).
   Pausa: config/pausa guarda o dia em que os avisos voltam ({volta:'AAAA-MM-DD'}); até lá o robô só manda os lembretes de Tarefas. */
const Avisos = (() => {
  const VAPID = 'BI8C7y_WEwQ-KRKYxvZ1mMPoyQHTeWy5W32NvBGC8jkkqEGUmrXXQvtOaSYxY2rxdySg_2me-sXKYwlQyrj0eh4';
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let est = '', volta = null, falha = '';

  async function checa() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { est = ios && !app ? 'ios' : ''; return; }
    const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return;
    const sub = await reg.pushManager.getSubscription();
    est = Notification.permission === 'denied' ? 'negado' : sub && Notification.permission === 'granted' ? 'on' : 'off';
    if (est === 'on') await guarda(sub);
  }
  async function guarda(sub) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint)));
    const id = [...h.slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (localStorage.getItem('lifeos.push') === id) return;
    const { error } = await SB.from('body_docs').upsert({ user_id: Login.id, colecao: 'push', id, updated_at: new Date().toISOString(),
      data: { app: 'lifeOS', sub: sub.toJSON(), aparelho: ios ? 'iPhone' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'outro', desde: BO.iso(new Date()) } }, { onConflict: 'user_id,colecao,id' });
    if (error) throw error;
    localStorage.setItem('lifeos.push', id);
  }
  UI.faz('avisos', async () => {
    falha = '';
    try {
      const p = await Notification.requestPermission();
      if (p === 'granted') {
        const k = Uint8Array.from(atob(VAPID.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        await guarda(await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }));
        est = 'on';
      } else est = p === 'denied' ? 'negado' : 'off';
    } catch (e) { falha = 'Não ativou os avisos (' + (e && e.name || 'erro') + '). Tenta de novo.'; }
    App.agora();
  });

  async function recarrega() {
    const { data } = await SB.from('body_docs').select('data').eq('colecao', 'config').eq('id', 'pausa');
    volta = data && data[0] && data[0].data.volta || null;
    await checa().catch(e => { falha = 'Não conferiu os avisos (' + (e && e.name || 'erro') + ').'; });
    App.pinta();
  }

  const pausado = () => volta && BO.iso(new Date()) < volta ? volta.split('-').reverse().slice(0, 2).join('/') : '';
  const diz = () => pausado() ? `Pausados, voltam em ${pausado()}. Os lembretes de Tarefas continuam.` : 'Tarefas na hora marcada (sem hora, às 9h), treino às 11h, jantar às 19h30, dia aberto às 22h30, troféu novo, pesar e medir.';
  const botao = '<button class="btn" data-f="avisos">Ativar avisos</button>';
  /* No Início, só no iPhone e só enquanto não ativar */
  const barra = () => !ios || !['off', 'ios'].includes(est) ? '' : `<div class="av az"><span><b>${est === 'ios' ? 'Avisos: abre pelo ícone da Tela de Início pra ativar' : 'Avisos neste iPhone'}</b><br>${falha || diz()}</span>${est === 'off' ? botao : ''}</div>`;
  const ajuste = () => UI.cx('Avisos', `<p class="nota">${falha || diz()}</p>${est === 'on' ? '<p class="nota"><b>Ativos neste aparelho.</b></p>'
    : est === 'off' ? `<p>${botao}</p>` : est === 'negado' ? '<p class="nota"><b>Bloqueados.</b> Libera em Ajustes do aparelho, Notificações, lifeOS.</p>'
    : est === 'ios' ? '<p class="nota">Abre pelo ícone da Tela de Início pra ativar.</p>' : '<p class="nota">Este navegador não recebe avisos.</p>'}`);
  return { recarrega, barra, ajuste };
})();
