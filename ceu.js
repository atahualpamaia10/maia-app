/* Cor do app e claro ou escuro. Carrega antes do estilo, pra tela já abrir na cor certa.
   Zênite (alto) e Horizonte: o céu segue a hora, dia das 6h às 17h, entardecer até 19h30 e noite. Claro e Escuro fixam o dia ou a noite.
   Areia: claro e escuro de sempre, pelo aparelho ou pela escolha. */
const Ceu = (() => {
  const r = document.documentElement, LK = 'lifeos.look', TK = 'maia.tema', TARDE = 17, NOITE = 19.5, MANHA = 6;
  const le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, grava = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  /* quem usava Aurora ou Lavanda passa pro Zênite, no automático */
  if (!['alto', 'horizonte', 'areia'].includes(le(LK))) { grava(LK, 'alto'); grava(TK, null); }
  const look = () => le(LK) || 'alto', tema = () => le(TK) || 'auto', temCeu = () => look() !== 'areia';
  const mac = matchMedia('(min-width:900px)'), calmo = matchMedia('(prefers-reduced-motion:reduce)');
  const hora = () => { const d = new Date(); return { light: 12, dark: 22 }[tema()] || d.getHours() + d.getMinutes() / 60; };
  let vista = hora(), anda = 0, c = null, tela, pintada = '';
  const tex = new Image(), barra = [...document.querySelectorAll('meta[name=theme-color]')].map(m => [m, m.content]);

  /* hora: três cores do céu, miolo e borda do sol, brilho do sol */
  const HEX = s => s.match(/\w\w/g).map(x => parseInt(x, 16)), C = (h, ...a) => [h, a.map(HEX)];
  const CEU = {
    horizonte: [C(0, '0a1126', '0e1833', '1a2a55'), C(5.99, '0a1126', '0e1833', '1a2a55'), C(6, 'cfe3fa', 'e4f0fd', 'f6fafe'), C(16, 'cfe3fa', 'e4f0fd', 'f6fafe'), C(17, 'e4e3ee', 'f7ebdd', 'fde6c6'), C(18.25, 'f2d6bb', 'f9dab5', 'fcc08a'), C(19.49, 'dcbcc0', 'f0bea6', 'f2a173'), C(19.5, '171a3c', '2a2549', '4f2f4d'), C(21, '0a1126', '0e1833', '1a2a55'), C(24, '0a1126', '0e1833', '1a2a55')],
    alto: [C(0, '091024', '0e1833', '142145'), C(5.99, '091024', '0e1833', '142145'), C(6, 'bcd9f8', 'dfedfc', 'f5f9fe'), C(16, 'bcd9f8', 'dfedfc', 'f5f9fe'), C(17, 'dcdfee', 'f6e9dc', 'fdf0e0'), C(18.25, 'f4cfa9', 'f9dfc2', 'fcefdd'), C(19.49, 'e5b4a6', 'f3c9ae', 'f8dcc2'), C(19.5, '1b1b40', '262347', '3a2a4c'), C(21, '091024', '0e1833', '142145'), C(24, '091024', '0e1833', '142145')],
  };
  const SOL = [C(0, 'ffffff', 'fff3dc', 'fff3d6'), C(16, 'ffffff', 'fff3dc', 'fff3d6'), C(17, 'fffaee', 'ffe2b0', 'ffe3ae'), C(18.25, 'fff0d0', 'fbb877', 'fdb978'), C(19.5, 'ffd9ab', 'ee8450', 'f0905c'), C(24, 'ffd9ab', 'ee8450', 'f0905c')];
  const entre = (T, h) => { let i = T.findIndex(t => t[0] > h); if (i < 1) i = T.length - 1; const [a, A] = T[i - 1], [b, B] = T[i], u = Math.min(1, Math.max(0, (h - a) / (b - a))); return A.map((c, k) => c.map((v, j) => Math.round(v + (B[k][j] - v) * u))); };
  const rampa = (a, b, h) => Math.min(1, Math.max(0, (h - a) / (b - a)));
  const fase = h => h >= NOITE || h < MANHA ? 'noite' : h >= TARDE ? 'tarde' : 'dia';

  /* fase da lua (Meeus, cap. 48): ângulo em graus, 0 nova, 180 cheia, 360 nova de novo */
  function angulo(d) {
    const T = (d / 864e5 + 2440587.5 - 2451545) / 36525, g = x => x * Math.PI / 180, s = x => Math.sin(g(x));
    const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, L = 134.9633964 + 477198.8675055 * T;
    return (((D + 6.289 * s(L) - 2.1 * s(M) + 1.274 * s(2 * D - L) + .658 * s(2 * D) + .214 * s(2 * L) + .11 * s(D)) % 360) + 360) % 360;
  }
  const luz = a => (1 - Math.cos(a * Math.PI / 180)) / 2;

  function lua() {
    const a = angulo(Date.now()), grande = look() === 'horizonte', N = grande ? (mac.matches ? 900 : 420) : 300, chave = [a.toFixed(1), N].join();
    c.style.setProperty('--k', luz(a).toFixed(2));
    /* visto do sul do Brasil, a crescente acende do lado esquerdo. No Horizonte só aparece um pedaço dela, então o lado aceso vira pra esse pedaço */
    tela.style.setProperty('--gira', grande ? (mac.matches ? (a < 180 ? '238deg' : '118deg') : a < 180 ? '135deg' : '315deg') : '160deg');
    if (!tex.naturalWidth || pintada === chave) return; pintada = chave;
    const o = document.createElement('canvas'); o.width = N * 3; o.height = N; const g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(tex, 0, 0, N * 3, N);
    const p = g.getImageData(0, 0, N * 3, N).data; tela.width = tela.height = N; const k = tela.getContext('2d'), im = k.createImageData(N, N), t = im.data;
    const rd = a * Math.PI / 180, lx = Math.sin(rd), lz = -Math.cos(rd), R = N / 2 - 1, m = (N - 1) / 2, f = .75;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = (x - m) / R, Y = (m - y) / R, r2 = X * X + Y * Y; if (r2 >= 1) continue;
      const Z = Math.sqrt(1 - r2), i = (y * N * 3 + x) * 4, gx = (p[i] - 128) / 127 * f, gy = (p[i + N * 4] - 128) / 127 * f, al = p[i + N * 8] / 255;
      const nx = X - gx, ny = Y - gy, n = Math.hypot(nx, ny, Z), bruto = Math.max(0, (nx * lx + Z * lz) / n), reto = Math.max(0, X * lx + Z * lz), lado = Math.min(1, (reto / (reto + Z + .001)) / .14);
      const v = Math.min(1, Math.pow(Math.min(1, 2 * bruto / (bruto + Z + .02)) * lado, .8) * (.56 + .54 * al)), e = .75 + .5 * al, j = (y * N + x) * 4;
      t[j] = 27 * e * (1 - v) + 246 * v; t[j + 1] = 38 * e * (1 - v) + 247 * v; t[j + 2] = 72 * e * (1 - v) + 250 * v;
      t[j + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * R / 1.5) * (.8 + .2 * v);
    }
    k.putImageData(im, 0, 0);
  }

  /* o que a folha de estilo lê: o tema, a fase do dia e claro ou escuro */
  function marca() {
    r.dataset.look = look();
    if (!temCeu()) { delete r.dataset.ceu; delete r.dataset.fase; tema() === 'auto' ? delete r.dataset.theme : r.dataset.theme = tema(); barra.forEach(([m, v]) => { m.content = v; }); return; }
    const f = fase(vista); r.dataset.ceu = look(); r.dataset.fase = f; r.dataset.theme = f === 'noite' ? 'dark' : 'light';
    barra.forEach(([m]) => { m.content = `rgb(${entre(CEU[look()], vista)[0].join(',')})`; });
  }
  function desenha() {
    marca(); if (!c) return; c.hidden = !temCeu(); if (c.hidden) return;
    const h = vista, f = fase(h), e = c.style, P = (k, v) => e.setProperty(k, v), rgb = x => `rgb(${x.join(' ')})`;
    const z = entre(CEU[look()], h), s = entre(SOL, h), cai = rampa(TARDE, NOITE, h), sobe = f === 'noite' ? (h < MANHA ? 1 : rampa(NOITE, 21, h)) : 0;
    z.forEach((x, i) => P('--c' + (i + 1), rgb(x))); P('--s1', rgb(s[0])); P('--s2', rgb(s[1])); P('--sh_', s[2].join(' '));
    P('--ys', cai); P('--yl', 1 - sobe); P('--osol', f === 'noite' ? 0 : 1); P('--olua', f === 'noite' ? Math.min(1, .35 + sobe) : 0);
    P('--oest', f === 'noite' ? .25 + .75 * sobe : 0); P('--onuv', f === 'noite' ? 0 : 1 - rampa(16.5, 17.75, h)); P('--onut', f === 'tarde' ? rampa(16.5, 17.75, h) : 0);
    if (f === 'noite') { if (!tex.src) { tex.onload = lua; tex.src = 'ceu-lua.webp'; } lua(); }
  }
  /* vai até a hora certa; na troca feita por ele, o sol desce e a lua sobe */
  function vai(devagar) {
    cancelAnimationFrame(anda); const de = vista, ate = hora(), t0 = performance.now();
    if (!devagar || !temCeu() || calmo.matches || Math.abs(ate - de) < .4) { vista = ate; return desenha(); }
    const passo = t => { const u = Math.min(1, Math.max(0, (t - t0) / 1500)), s = u * u * (3 - 2 * u); vista = de + (ate - de) * s; desenha(); if (u < 1) anda = requestAnimationFrame(passo); }; anda = requestAnimationFrame(passo);
  }
  /* a camada fica atrás de tudo no Mac e dentro do topo no iPhone */
  function liga() {
    c = document.createElement('div'); c.id = 'ceu'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<div class="est"></div><div class="nuv"></div><div class="nut"></div><div class="sol"></div><div class="lua"><canvas></canvas></div>'; tela = c.querySelector('canvas');
    const poe = () => { (mac.matches ? document.body : document.getElementById('topo')).append(c); desenha(); };
    mac.addEventListener('change', poe); poe();
    setInterval(() => vai(false), 60000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') vai(false); });
  }
  marca();
  return { look, tema, temCeu, liga, mudaLook: v => { grava(LK, v); vai(false); }, mudaTema: v => { grava(TK, v === 'auto' ? null : v); vai(true); } };
})();
