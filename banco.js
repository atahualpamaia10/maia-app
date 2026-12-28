/* MAIA: uma conexão só com o Supabase pros três assuntos.
   Login: sessão e email. fazBanco(tabela): documentos (colecao, id, data) do Office e do corpo.
   A Carteira usa tabelas próprias, no store.js. */
const SB = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.key);

const Login = {
  id: null, email: '',
  async sessao() {
    const { data } = await SB.auth.getSession();
    Login.id = data.session ? data.session.user.id : null;
    Login.email = data.session ? data.session.user.email : '';
    return data.session;
  },
  async entra(email, senha) {
    const { error } = await SB.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    await Login.sessao();
  },
  sai: () => SB.auth.signOut(),
};

function fazBanco(tabela) {
  const ouvintes = [];
  let linhas = [], agendado = null, canal = null;

  const snapDoc = r => ({ exists: !!r, data: () => r && r.data });
  const snapCol = rs => ({ docs: rs.map(r => ({ id: r.id, data: () => r.data })) });
  function avisa() {
    for (const o of ouvintes) {
      const rs = linhas.filter(r => r.colecao === o.col && (o.id == null || r.id === o.id));
      o.fn(o.id == null ? snapCol(rs) : snapDoc(rs[0]));
    }
  }

  async function recarrega(tentativa = 0) {
    const { data, error } = await SB.from(tabela).select('colecao,id,data');
    if (error) {
      // token recém-emitido às vezes volta como "issued at future": a segunda tentativa passa
      if (tentativa < 2 && /future|issued at|jwt/i.test(error.message || '')) {
        await new Promise(r => setTimeout(r, 1200));
        return recarrega(tentativa + 1);
      }
      ouvintes.forEach(o => o.fail && o.fail(error));
      return;
    }
    linhas = data;
    avisa();
  }
  const agenda = ms => { clearTimeout(agendado); agendado = setTimeout(recarrega, ms); };

  async function grava(col, id, data) {
    const { error } = await SB.from(tabela).upsert(
      { user_id: Login.id, colecao: col, id, data, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,colecao,id' });
    if (error) throw error;
    linhas = linhas.filter(r => !(r.colecao === col && r.id === id)).concat({ colecao: col, id, data });
    avisa();
  }

  const db = {
    doc(caminho) {
      const [col, id] = caminho.split('/');
      return {
        onSnapshot(fn, fail) { ouvintes.push({ col, id, fn, fail }); agenda(0); },
        set: data => grava(col, id, data),
        async delete() {
          const { error } = await SB.from(tabela).delete().match({ user_id: Login.id, colecao: col, id });
          if (error) throw error;
          linhas = linhas.filter(r => !(r.colecao === col && r.id === id));
          avisa();
        },
      };
    },
    collection(col) {
      return {
        onSnapshot(fn, fail) { ouvintes.push({ col, id: null, fn, fail }); agenda(0); },
        async add(data) { const id = crypto.randomUUID(); await grava(col, id, data); return { id }; },
      };
    },
  };

  // ao vivo: o que o Claude ou o outro aparelho gravar aparece sem recarregar a página
  function aoVivo() {
    if (canal || !Login.id) return;
    canal = SB.channel(tabela).on('postgres_changes',
      { event: '*', schema: 'public', table: tabela, filter: 'user_id=eq.' + Login.id },
      () => agenda(300)).subscribe();
  }

  return { db, recarrega, aoVivo };
}
