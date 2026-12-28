/* ── Corpo: Hoje, Treino, Medidas e Rewards (veio do The Journey; as contas ficam no logica.js) ── */
const Corpo=(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const n1=v=>(Math.round((+v||0)*10)/10).toLocaleString('pt-BR');
const n2=v=>(+v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const n3=v=>(+v).toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3});
const DS=['dom','seg','ter','qua','qui','sex','sáb'],MS=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const hojeISO=()=>BO.iso(new Date());
const dtxt=s=>{const[,m,d]=s.split('-');return d+'/'+m};
const pct=(v,t)=>t?Math.max(0,Math.min(100,v/t*100)):0;
/* Troféu na cor do nível: bronze, prata, ouro, platina e cobalto */
const COR=[['#c98a5a','#8f5a34'],['#aab3bd','#6f7884'],['#d6b665','#9c7f30'],['#a9c8e6','#6a8fb4'],['#5b8ff0','#3f6fd0']];
const TROFEU='M18 6h28v14c0 9-6 16-14 16S18 29 18 20zM18 11H8v5c0 7 5 11 11 11M46 11h10v5c0 7-5 11-11 11M28 36h8v10h-8zM20 46h24v8H20zM16 54h32v5H16z';
const CUP=nv=>`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${TROFEU}" style="fill:${COR[nv][0]};stroke:${COR[nv][1]}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
const CHK='<svg width="20" height="20" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7l3 3 7-7" style="stroke:var(--onac)" stroke-width="3" fill="none"/></svg>';
const pb=w=>`<span class="bar"><i style="width:${Math.max(0,Math.min(100,w)).toFixed(1)}%"></i></span>`;
const bar=(cls,w,h)=>`<span class="seg ${cls}"${h?` style="height:${h}px"`:''}><i style="width:${w.toFixed(1)}%"></i></span>`;

/* Estado */
let db=null,ok=false;
let perfil=null,plano=null,hist=null,dias={},meds=[],pesos=[],vo2=[],treino={},exs={},cfgTreino=null;
let rw=null,rwOk=false,novosTela=[],rwTimer=null,frases=[];
let trModo='semana',trOff=0,exAberto=null;
let sel=hojeISO(),aberta=null,parte='bracoD',calOff=0,erroTxt='',tpAberto=false,pedeTipo=false;

const meta=()=>({kcal:+perfil.kcal||0,p:+perfil.p||0,c:+perfil.c||0,g:+perfil.g||0});
const pronto=()=>ok&&perfil&&plano;
/* Meta e plano que valiam na data (histórico em config/historico; sem ele, os atuais) */
const vig=d=>BO.vigente(hist,d,plano,meta());
const st=()=>({dias,plano,meta:meta(),hist,meds,pesos,vo2,treino,exs,metas:metasTr()});
const ABAS=['hoje','treino','medidas','rewards'];
const tab=()=>App.pag();
const rot=m=>m.rotulo||dtxt(m.data)+'/'+m.data.slice(2,4);
const dlt=v=>(v>0?'+':'-')+n1(Math.abs(v));
const cls=(dir,dv)=>!dv||!dir?'':(dir*dv>0?'up':'dn');

/* Topo, igual em todas as abas: o troféu do nível atual e quanto falta pra fechar o nível */
function hero(){
  const N=BO.nivel(BO.conquistas(st())),prox=BO.NIVEIS[N.i+1];
  return `<a class="hero" href="#rewards"><span class="ic">${CUP(N.i)}<span>${N.i+1}</span></span><span class="hx"><span class="name">Nível ${N.nome}</span>${pb(N.pct)}<span class="bt"><span>${N.fim?'todos os troféus':N.feitos+' de '+N.total+' do '+N.nome}</span><span>${prox?'depois: '+prox:'último nível'}</span></span></span></a>`;
}

/* Atividades do dia (treino com o tipo, alongamento, meditação), na Home e no Hoje */
function ativDia(dia){
  const tr=Array.isArray(dia.treinos)?dia.treinos:[];
  const b=(on,attr,txt,extra)=>`<button ${attr} aria-pressed="${on}"${extra||''}><span class="chk${on?' on':''}"></span>${txt}</button>`;
  const hab=`<div class="hab3">${b(tr.length>0,'data-tpo',tr.length>1?'Treino ×'+tr.length:'Treino',tpAberto?' class="aberto"':'')}${b(!!dia.along,'data-at="along"','Alongar')}${b(!!dia.medit,'data-at="medit"','Meditar')}</div>`;
  const tp=tpAberto?`<div class="tp"><small>Qual treino? Dá pra marcar mais de um no dia.</small><div class="tpb">${Object.entries(BO.TIPOS).map(([k,l])=>`<button data-add="${k}">${l}</button>`).join('')}<button data-add="">Outro</button></div>${tr.length?`<div class="tpl">${tr.map((t,i)=>`<button data-rm="${i}" aria-label="Tirar ${esc(BO.nomeTipo(t))}">${esc(BO.nomeTipo(t))} ×</button>`).join('')}</div>`:''}</div>`:'';
  return hab+tp;
}

/* ---------- Hoje ---------- */
function vHoje(){
  const v=vig(sel),m=v.meta,pl=v.plano,dia=dias[sel]||{},t=BO.totalDia(dia,pl),fech=BO.fechado(dia,pl,m);
  const st1=(cls,l,v,mt)=>`<div class="stat ${cls}${v>mt*1.1?' over':''}"><span>${l}</span>${bar('',pct(v,mt))}<em>${n0(v)}/${n0(mt)}</em></div>`;
  const up=pesos.slice().sort((a,b)=>a.data<b.data?1:-1)[0],kg=up?up.kg:perfil.peso;
  const feitas=BO.marcadas(dia,pl),faltaR=pl.refeicoes.length-feitas,faltaP=Math.max(0,m.p*.9-t.p);
  const falta=[faltaR?`falta${faltaR>1?'m':''} ${faltaR} ${faltaR>1?'refeições':'refeição'}`:'',faltaP?`faltam ${n0(faltaP)} g de proteína`:'',t.kcal>m.kcal*1.1?`passou ${n0(t.kcal-m.kcal*1.1)} kcal do limite`:'',!faltaR&&t.kcal<m.kcal*.9?`faltam ${n0(m.kcal*.9-t.kcal)} kcal`:''].filter(Boolean).join(', ');
  const boss=fech?`<div class="boss win"><b>Chefão derrotado:</b> dia fechado.</div>`:`<div class="boss"><b>Chefão do dia:</b> ${falta}.</div>`;
  const attr=`<div><h3>Atributos de hoje<span>${t.kcal<=m.kcal?n0(m.kcal-t.kcal)+' kcal faltando':n0(t.kcal-m.kcal)+' kcal acima'}</span></h3>${st1('hp','Energia',t.kcal,m.kcal)}${st1('str','Proteína',t.p,m.p)}${st1('sta','Carbo',t.c,m.c)}${st1('res','Gordura',t.g,m.g)}${boss}<p class="small">Gasto estimado: ${n0(BO.gasto(kg,perfil))} kcal com ${n1(kg)} kg (fórmula da planilha). O dia fecha com as quatro refeições, calorias entre 90% e 110% e proteína a partir de 90%.</p></div>`;
  const qs=pl.refeicoes.map(r=>{
    const e=dia.ref&&dia.ref[r.id]||{},on=!!e.ok,its=e.itens&&e.itens.length?e.itens:r.itens,isOpen=aberta===r.id;
    return `<div class="q${on?' done':''}"><button class="bx" data-chk="${r.id}" aria-pressed="${on}" aria-label="Marcar ${esc(r.nome)}">${on?CHK:''}</button><button class="qn" data-open="${r.id}" aria-expanded="${isOpen}"><b>${esc(r.hora)} ${esc(r.nome)}</b><small${e.troca?' class="tr"':''}>${e.troca?'trocou por '+esc(e.troca):esc(its.map(i=>i.n).join(', '))} · ${n0(BO.kcal(BO.soma(its)))} kcal</small></button><span></span></div>${isOpen?`<div class="qx"><ul>${its.map(i=>`<li><span>${esc(i.n)}</span><span>${n1(i.p)}P ${n1(i.c)}C ${n1(i.g)}G</span></li>`).join('')}</ul></div>`:''}`}).join('');
  const ex=dia.extras||[];
  const quests=`<div><h3>Missões do dia<span>${feitas}/${pl.refeicoes.length}</span></h3>${qs}<h3>Atividades do dia<span>fora do dia fechado</span></h3>${ativDia(dia)}${ex.length?`<h3>Fora do plano<span>${n0(ex.reduce((a,i)=>a+BO.kcal(i),0))} kcal</span></h3><ul class="lst">${ex.map(i=>`<li><span>${esc(i.n)}</span><span>${n0(BO.kcal(i))} kcal</span></li>`).join('')}</ul>`:''}</div>`;
  const diaTxt=BO.entre(sel,hojeISO())===0?'hoje':BO.entre(sel,hojeISO())===1?'ontem':DS[new Date(+sel.slice(0,4),+sel.slice(5,7)-1,+sel.slice(8)).getDay()]+' '+dtxt(sel);
  const dbar=`<div class="dia"><button class="rb" id="prev" aria-label="Dia anterior">&lt;</button><span id="diaTxt">${esc(diaTxt)}</span><button class="rb" id="next" aria-label="Próximo dia" ${sel>=hojeISO()?'disabled':''}>&gt;</button></div>`;
  const x=pedacos();
  return `${dbar}<div class="grid">${attr}${quests}</div><div class="duo">${x.sete}${x.ativ}</div>`;
}

/* ---------- Corpo: o boneco, com as proporções da foto ---------- */
function cap(x1,y1,r1,x2,y2,r2){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,f=v=>v.toFixed(1);
  return `M${f(x1+nx*r1)} ${f(y1+ny*r1)}L${f(x2+nx*r2)} ${f(y2+ny*r2)}A${f(r2)} ${f(r2)} 0 0 0 ${f(x2-nx*r2)} ${f(y2-ny*r2)}L${f(x1-nx*r1)} ${f(y1-ny*r1)}A${f(r1)} ${f(r1)} 0 0 0 ${f(x1+nx*r1)} ${f(y1+ny*r1)}Z`;
}
function boneco(f,c){
  const {S,T,W,H}=f,P=[];
  const g=k=>c==='pt'?` data-g="${k}"`:'';
  /* lado direito dele fica à esquerda de quem olha */
  const lado=(sg,b,a,cx,p,sf)=>{
    const x=v=>100+sg*v;
    P.push(['coxa'+sf,cap(x(16),174,cx/2,x(15),240,cx*.3)]);
    P.push(['pant'+sf,cap(x(15),244,cx*.3,x(15.5),266,p/2)+cap(x(15.5),266,p/2,x(13),326,p*.25)+`M${x(13)} 322Q${x(26)} 330 ${x(25)} 340L${x(7)} 340Q${x(6)} 328 ${x(13)} 322Z`]);
    /* braços abertos uns 13 graus a partir do ombro, pra aparecer o V do tronco */
    const ab=` transform="rotate(${-sg*13} ${x(S-6)} 76)"`;
    P.push(['braco'+sf,cap(x(S-6),76,b/2,x(S+1),132,b*.36),ab]);
    P.push(['ant'+sf,cap(x(S+1),132,a/2,x(S+3),186,a*.3)+`M${x(S+3)} 186Q${x(S+11)} 196 ${x(S+6)} 212Q${x(S-1)} 208 ${x(S+3)} 186Z`,ab]);
  };
  lado(-1,f.bD,f.aD,f.cD,f.pD,'D');lado(1,f.bE,f.aE,f.cE,f.pE,'E');
  const tronco=`M89 58Q${100-S*.7} 60 ${100-S} 72L${100-T} 94Q${100-T+1} 112 ${100-W} 128Q${100-H} 140 ${100-H} 160L100 178L${100+H} 160Q${100+H} 140 ${100+W} 128Q${100+T-1} 112 ${100+T} 94L${100+S} 72Q${100+S*.7} 60 111 58Z`;
  const el=([k,d,t])=>`<path class="${c}"${g(k)} d="${d}"${t||''}/>`;
  return P.filter(([k])=>/coxa|pant/.test(k)).map(el).join('')+`<path class="${c}"${g('tronco')} d="${tronco}"/>`+P.filter(([k])=>/braco|ant/.test(k)).map(el).join('')+`<circle class="${c}"${g('tronco')} cx="100" cy="28" r="20"/><path class="${c}" d="M91 44h18v16h-18z"/>`;
}
const LBL=Object.fromEntries(BO.MED.map(([k,l,d])=>[k,[l,d]]));
const GRUPOS={tronco:['ombro','ombroFrente','torax','cintura','abdomen','quadril'],bracoD:['bracoD','bracoCD'],bracoE:['bracoE','bracoCE'],antD:['antD','antE'],antE:['antD','antE'],coxaD:['coxaD','coxaE'],coxaE:['coxaD','coxaE'],pantD:['pantD','pantE'],pantE:['pantD','pantE']};

/* um gráfico por parte do corpo, com todas as medições no tempo */
const EVO=[['Ombro em volta',[['ombro','--ac']]],['Ombro pela frente',[['ombroFrente','--ac']]],['Tórax',[['torax','--ac']]],['Cintura',[['cintura','--ac']]],['Abdômen',[['abdomen','--ac']]],['Quadril',[['quadril','--ac']]],
  ['Braço relaxado',[['bracoD','--ac','dir.'],['bracoE','--s2','esq.']]],['Braço contraído',[['bracoCD','--ac','dir.'],['bracoCE','--s2','esq.']]],['Antebraço',[['antD','--ac','dir.'],['antE','--s2','esq.']]],
  ['Coxa',[['coxaD','--ac','dir.'],['coxaE','--s2','esq.']]],['Panturrilha',[['pantD','--ac','dir.'],['pantE','--s2','esq.']]]];
function grafico(tit,ks,src){
  const num=(m,k)=>m.v&&typeof m.v[k]==='number';
  const pts=BO.ordena(src||meds).filter(m=>ks.some(([k])=>num(m,k)));
  if(!pts.length)return '';
  const tm=m=>new Date(m.data+'T12:00').getTime(),t0=tm(pts[0]),t1=tm(pts[pts.length-1]);
  const vals=pts.flatMap(m=>ks.filter(([k])=>num(m,k)).map(([k])=>m.v[k]));
  let lo=Math.floor(Math.min(...vals)-.5),hi=Math.ceil(Math.max(...vals)+.5);if(hi-lo<4){lo=Math.floor((lo+hi)/2-2);hi=lo+4}
  const W=240,H=112,L=24,R=8,T=8,B=20,pw=W-L-R;
  const X=m=>t1>t0?L+(tm(m)-t0)/(t1-t0)*pw:L+pw/2,Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const mid=Math.round((lo+hi)/2);
  let g=[lo,mid,hi].map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--line)" stroke-width="1"/><text x="${L-5}" y="${Y(v)+3.5}" text-anchor="end">${v}</text>`).join('');
  g+=`<text x="${pts.length>1?L:L+pw/2}" y="${H-4}" text-anchor="${pts.length>1?'start':'middle'}">${esc(rot(pts[0]))}</text>`+(pts.length>1?`<text x="${W-R}" y="${H-4}" text-anchor="end">${esc(rot(pts[pts.length-1]))}</text>`:'');
  g+=`<line class="cx" x1="0" x2="0" y1="${T}" y2="${H-B}"/>`;
  ks.forEach(([k,c])=>{const ps=pts.filter(m=>num(m,k));
    if(ps.length>1)g+=`<path d="${ps.map((m,i)=>(i?'L':'M')+X(m).toFixed(1)+' '+Y(m.v[k]).toFixed(1)).join('')}" fill="none" style="stroke:var(${c})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    g+=ps.map(m=>`<circle cx="${X(m).toFixed(1)}" cy="${Y(m.v[k]).toFixed(1)}" r="4" style="fill:var(${c});stroke:var(--pan)" stroke-width="2"/>`).join('')});
  /* faixa de toque em cada medição: mostra a data e os valores */
  g+=pts.map((m,i)=>{const x=X(m),a=i?(x+X(pts[i-1]))/2:L-6,b=i<pts.length-1?(x+X(pts[i+1]))/2:W-R+6;
    const tx=rot(m)+' · '+ks.filter(([k])=>num(m,k)).map(([k,,n])=>(n?n+' ':'')+n1(m.v[k])).join(' · ');
    return `<rect x="${a.toFixed(1)}" y="0" width="${Math.max(1,b-a).toFixed(1)}" height="${H-B}" fill="transparent" data-tt="${esc(tx)}" data-x="${(x/W*100).toFixed(1)}"/>`}).join('');
  const ult=ks.map(([k,c])=>{const ps=pts.filter(m=>num(m,k));return ps.length?`${ks.length>1?`<i style="background:var(${c})"></i>`:''}${n1(ps[ps.length-1].v[k])}`:''}).join('');
  return `<div class="gf"><div class="t"><span>${esc(tit)}</span><b>${ult}</b></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tit)}: ${pts.length} medições">${g}</svg><div class="tt"></div></div>`;
}
function vCorpo(){
  const o=BO.ordena(meds),ult=o[o.length-1],ant=o[o.length-2];
  /* valor atual e diferença pra medição anterior que tem a mesma medida */
  const val=k=>{const vs=o.filter(m=>m.v&&typeof m.v[k]==='number');if(!vs.length)return null;const a=vs[vs.length-1],b=vs[vs.length-2];return {v:a.v[k],dv:b?a.v[k]-b.v[k]:0}};
  const slot=(l,k,k2,grp)=>{const a=val(k),b=k2?val(k2):null;
    const dir=LBL[k][1],dv=a?a.dv:0,bad=dir&&dv&&dir*dv<0;
    return `<button class="slot${bad?' bad':''}${parte===grp?' sel':''}" data-g="${grp}"><small>${l}</small><b>${a?n1(a.v):'-'}${b?' / '+n1(b.v):''}</b>${dv?`<em class="${cls(dir,dv)}">${dlt(dv)}</em>`:''}</button>`};
  let fig='<p class="small">Sem medidas ainda.</p>';
  if(ult){
    const cur=BO.corpoEm(meds,ult.data),fc=BO.formas(cur,cur.ombro?'volta':'frente');
    const abs=`M${100-fc.T+7} 90Q${100-fc.T*.45} 101 100 95Q${100+fc.T*.45} 101 ${100+fc.T-7} 90M100 97V150M${100-fc.W*.42} 108H${100+fc.W*.42}M${100-fc.W*.4} 120H${100+fc.W*.4}M${100-fc.W*.38} 132H${100+fc.W*.38}`;
    fig=`<svg viewBox="0 0 200 345" role="img" aria-label="Boneco com as medidas de ${esc(rot(ult))}"><defs><filter id="ol" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="d"/><feFlood style="flood-color:var(--ac2s)"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><style>.pt{fill:var(--pan)}</style><g filter="url(#ol)">${boneco(fc,'pt')}</g><path d="${abs}" fill="none" style="stroke:var(--acT)" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round" pointer-events="none"/></svg>
      <div class="lg">medição de ${esc(rot(ult))}</div>`;
  }
  const gear=`<div class="gear"><div>${slot('Ombro volta / frente','ombro','ombroFrente','tronco')}${slot('Tórax','torax',null,'tronco')}${slot('Cintura','cintura',null,'tronco')}${slot('Abdômen','abdomen',null,'tronco')}${slot('Quadril','quadril',null,'tronco')}</div><div class="fig" id="fig">${fig}</div><div>${slot('Braço dir. / contraído','bracoD','bracoCD','bracoD')}${slot('Braço esq. / contraído','bracoE','bracoCE','bracoE')}${slot('Antebraço dir. / esq.','antD','antE','antD')}${slot('Coxa dir. / esq.','coxaD','coxaE','coxaD')}${slot('Panturrilha dir. / esq.','pantD','pantE','pantD')}</div></div>`;
  const hk=GRUPOS[parte]||GRUPOS.tronco;
  const hist=`<div class="hist">${hk.filter(k=>o.some(m=>m.v&&typeof m.v[k]==='number')).map(k=>{const vs=o.filter(m=>m.v&&typeof m.v[k]==='number');return `<h3>${esc(LBL[k][0])}</h3><ul class="lst">${vs.map((m,i)=>{const dv=i?m.v[k]-vs[i-1].v[k]:0;return `<li><span>${esc(rot(m))}</span><span>${n1(m.v[k])}${dv?` <span class="${cls(LBL[k][1],dv)}">${dlt(dv)}</span>`:''}</span></li>`}).join('')}</ul>`}).join('')||'<p class="small" style="margin:0">Sem medida dessa parte ainda.</p>'}</div>`;

  const sh=BO.shapeAtual(meds);
  const L=sh&&BO.shapeLevel(sh.valor);
  const mq1=sh?`<div class="mq"><div class="t"><b>Missão principal: Road to 1.618</b><span>${n3(sh.valor)}</span></div><small>ombro em volta ÷ cintura · level ${L.n} do shape, meta ${n2(L.meta)}</small>${bar('gd',pct(sh.valor-1.2,1.618-1.2),16)}<small>com cintura ${n1(sh.med.v.cintura)}, o 1,618 pede ombro de ${n1(sh.med.v.cintura*1.618)}; com ombro ${n1(sh.med.v.ombro)}, cintura de ${n1(sh.med.v.ombro/1.618)}</small>${BO.alertaCintura(meds)?'<div class="alerta">A cintura subiu nas duas últimas medições. Vale rever as calorias.</div>':''}</div>`
    :`<div class="mq"><div class="t"><b>Missão principal: Road to 1.618</b><span>-</span></div><small>Mede a volta do ombro e a cintura pra começar.</small></div>`;
  const c40=Math.max(0,...meds.map(BO.bracoC).filter(Boolean)),lc=o.filter(BO.bracoC).pop();
  const mq2=`<div class="mq s"><div class="t"><b>Missão: Road to 40</b><span>${c40?n1(c40):'-'}</span></div>${c40?`${bar('str',pct(c40-30,10),16)}<small>braço contraído · direito ${n1(lc.v.bracoCD)}, esquerdo ${n1(lc.v.bracoCE)} · faltam ${n1(Math.max(0,40-c40))} cm</small>`:'<small>Mede o braço contraído pra começar.</small>'}</div>`;
  /* VO2 máx.: o número do Garmin, que ele manda pelo Claude, e a corrida da semana (1 por semana enquanto não volta o futebol) */
  const vs=BO.ordena(vo2.map(x=>({data:x.data,v:{vo2:+x.valor}}))),v2=vs.length?vs[vs.length-1].v.vo2:0,h=hojeISO();
  let corr=0;for(let d=BO.segunda(h);d<=h;d=BO.soma1(d,1))corr+=((dias[d]||{}).treinos||[]).filter(t=>t==='corrida').length;
  const mq3=`<div class="mq s"><div class="t"><b>Missão: VO2 Elite</b><span>${v2?n1(v2):'-'}</span></div>${v2?`${bar('sta',pct(v2-40,14),16)}<small>VO2 máx. do Garmin · ${v2>=54?'superior':v2>=48.3?'excelente':v2>=44?'bom':'abaixo do bom'} pra 30 a 39 anos · ${v2>=54?'chegou no superior':'faltam '+n1(54-v2)+' pro superior (54)'}</small>`:'<small>Me manda o VO2 que o Garmin mostra pra começar.</small>'}
    <div class="corr${corr?' ok':''}"><span class="chk${corr?' on':''}"></span><div><b>Corrida da semana ${corr?'feita':'em aberto'}</b><small>4x4: 10 min de trote, 4 tiros de 4 min forte (85% a 95% da frequência máxima) com 3 min de trote entre eles, 5 min pra soltar. Uma por semana enquanto o futebol não volta.</small></div></div>
    ${vs.length?grafico('VO2 máx.',[['vo2','--teal']],vs):''}</div>`;
  const prox=BO.proximas(meds,pesos,hojeISO()),ps=pesos.slice().sort((a,b)=>a.data<b.data?1:-1),up=ps[0];
  const peso=`<div class="tw"><div class="chip"><b>${up?n1(up.kg):'-'}</b><small>kg · ${prox.pesar===0?'pesar hoje':'pesar em '+prox.pesar+(prox.pesar===1?' dia':' dias')}</small></div><div class="chip"><b>${prox.medir}</b><small>${prox.medir===0?'medir hoje':prox.medir===1?'dia pra medir':'dias pra medir'}</small></div></div>
    <form class="peso" id="fpeso"><input id="kg" inputmode="decimal" placeholder="Peso de hoje, em kg" aria-label="Peso de hoje em kg"><button type="submit">Salvar</button></form>
    ${ps.length?`<ul class="lst" style="margin-top:8px">${ps.slice(0,4).map((p,i)=>{const dv=ps[i+1]?p.kg-ps[i+1].kg:0;return `<li><span>${dtxt(p.data)}/${p.data.slice(2,4)}</span><span>${n1(p.kg)} kg${dv?' '+dlt(dv):''}</span></li>`}).join('')}</ul>`:''}`;
  const cols=o.slice(-5),rows=BO.MED.filter(([k])=>cols.some(m=>m.v&&typeof m.v[k]==='number'));
  const tb=`<h3>Todas as medidas<span>cm</span></h3><div class="scroll"><table class="tbl"><thead><tr><th>Medida</th>${cols.map(m=>`<th>${esc(rot(m))}</th>`).join('')}</tr></thead><tbody>${rows.map(([k,l,dir])=>{let prev=null;return `<tr><td>${esc(l)}</td>${cols.map(m=>{const v=m.v&&m.v[k];if(typeof v!=='number')return '<td><small>-</small></td>';const dv=prev!=null?v-prev:0;prev=v;return `<td class="n">${n1(v)}${dv?`<small class="${cls(dir,dv)}">${dlt(dv)}</small>`:''}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div><p class="small">Verde é o lado bom da meta: subir em tudo, menos cintura e abdômen. As de 2023 e 2024 são do mês, e a de 2025 é do ano, sem mês. As medidas entram pela conversa com o Claude.</p>`;
  const evo=`<h3>Evolução<span class="lgd"><i style="background:var(--ac)"></i>direito<i style="background:var(--s2)"></i>esquerdo · cm</span></h3><div class="evo">${EVO.map(([t,ks])=>grafico(t,ks)).join('')}</div>`;
  return `<h3>Equipamento<span>toque pra ver o histórico</span></h3>${gear}${hist}<div class="grid" style="margin-top:6px"><div><h3>Missões do corpo</h3>${mq1}${mq2}${mq3}</div><div><h3>Peso e medição</h3>${peso}</div><div class="full">${evo}</div><div class="full">${tb}</div></div>`;
}

/* ---------- Treino: séries por músculo, o que treinar, progressão de cada exercício e anotações ---------- */
const metasTr=()=>Object.assign({},BO.METAS,cfgTreino&&cfgTreino.metas||{});
const dsem=s=>DS[new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8)).getDay()]+' '+dtxt(s);
const kgTxt=kg=>kg>0?n1(kg)+' kg':'peso do corpo';
/* séries seguidas na mesma carga viram "30 kg × 10, 10, 9" */
function seriesTxt(ss){
  const g=[];ss.forEach(x=>{const k=+x.kg||0,u=g[g.length-1];if(u&&u.kg===k)u.r.push(x.r);else g.push({kg:k,r:[x.r]})});
  return g.map(x=>kgTxt(x.kg)+' × '+x.r.join(', ')).join(' · ');
}
function seloTxt(p){
  if(p.tipo==='sobe')return ['sobe',p.de>0?'sobe pra '+n1(p.kg)+' kg':'põe carga'];
  if(p.tipo==='parado')return ['parado','parado há 3 treinos'];
  return ['',`${p.kg>0?n1(p.kg)+' kg':'corpo'} · busca ${p.hi} em todas`];
}
/* gráfico de força de um exercício: o melhor da sessão em cada treino */
function grafEx(ses){
  const W=240,H=100,L=28,R=8,T=8,B=20,pw=W-L-R,vs=ses.map(BO.melhor);
  let lo=Math.floor(Math.min(...vs)*.97),hi=Math.ceil(Math.max(...vs)*1.03);if(hi-lo<4){lo-=2;hi+=2}
  const tm=s=>new Date(s.data+'T12:00').getTime(),t0=tm(ses[0]),t1=tm(ses[ses.length-1]);
  const X=s=>t1>t0?L+(tm(s)-t0)/(t1-t0)*pw:L+pw/2,Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  let g=[lo,hi].map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--line)" stroke-width="1"/><text x="${L-5}" y="${Y(v)+3.5}" text-anchor="end">${v}</text>`).join('');
  g+=`<text x="${ses.length>1?L:L+pw/2}" y="${H-4}" text-anchor="${ses.length>1?'start':'middle'}">${dtxt(ses[0].data)}</text>`+(ses.length>1?`<text x="${W-R}" y="${H-4}" text-anchor="end">${dtxt(ses[ses.length-1].data)}</text>`:'');
  g+=`<line class="cx" x1="0" x2="0" y1="${T}" y2="${H-B}"/>`;
  if(ses.length>1)g+=`<path d="${ses.map((s,i)=>(i?'L':'M')+X(s).toFixed(1)+' '+Y(vs[i]).toFixed(1)).join('')}" fill="none" style="stroke:var(--ac)" stroke-width="2" stroke-linejoin="round"/>`;
  g+=ses.map((s,i)=>`<circle cx="${X(s).toFixed(1)}" cy="${Y(vs[i]).toFixed(1)}" r="4" style="fill:var(--ac);stroke:var(--pan)" stroke-width="2"/>`).join('');
  g+=ses.map((s,i)=>{const x=X(s),a=i?(x+X(ses[i-1]))/2:L-6,b=i<ses.length-1?(x+X(ses[i+1]))/2:W-R+6;
    return `<rect x="${a.toFixed(1)}" y="0" width="${Math.max(1,b-a).toFixed(1)}" height="${H-B}" fill="transparent" data-tt="${esc(dtxt(s.data)+' · '+seriesTxt(s.series))}" data-x="${(x/W*100).toFixed(1)}"/>`}).join('');
  const cg=ses.some(s=>BO.cargaDe(s)>0);
  return `<div class="gf"><div class="t"><span>${cg?'Força estimada, em kg':'Repetições na melhor série'}</span><b>${n1(vs[vs.length-1])}</b></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução em ${ses.length} treinos">${g}</svg><div class="tt"></div></div>`;
}
function vTreino(){
  const h=hojeISO(),M=metasTr(),sem=trModo==='semana';
  let de,ate,per,div=1;
  if(sem){de=BO.soma1(BO.segunda(h),7*trOff);ate=BO.soma1(de,6);per=dtxt(de)+' a '+dtxt(ate)}
  else{const b=new Date();b.setDate(1);b.setMonth(b.getMonth()+trOff);const y=b.getFullYear(),mo=b.getMonth();
    de=BO.iso(new Date(y,mo,1));ate=BO.iso(new Date(y,mo+1,0));per=MS[mo]+' '+y;div=Math.max(1,(BO.entre(de,ate<h?ate:h)+1)/7)}
  const aberta=ate>=h,s=BO.seriesMusc(treino,exs,de,ate);
  const tot=Object.values(s).reduce((a,v)=>a+v,0);
  /* cada músculo: a barra vai até 20 (ou mais, se passou); a faixa fica marcada e o traço é o mínimo */
  const mus=BO.MUSC.map(([k,nome])=>{
    const v=s[k]||0,w=v/div,[mn,mx]=M[k],S=Math.max(mx,w)*1.04,c=w<mn?'':w<=mx?'ok':'ac';
    const st=c==='ok'?'na faixa':c==='ac'?n1(w-mx)+' acima':sem?(aberta?'faltam ':'faltaram ')+n1(mn-w):n1(w)+' por semana';
    return `<div class="mu ${c}"><span>${esc(nome)}</span><span class="bd"><u style="left:${(mn/S*100).toFixed(1)}%;width:${((mx-mn)/S*100).toFixed(1)}%"></u><i style="width:${(w/S*100).toFixed(1)}%"></i><s style="left:${(mn/S*100).toFixed(1)}%"></s></span><em>${n1(v)}<small>${sem?st:n1(w)+' por sem.'}</small></em></div>`}).join('');
  const pr=BO.PRIORIDADE.map(k=>BO.MUSC.find(m=>m[0]===k)[1].toLowerCase());
  const cMus=`<div class="card"><h3>Séries por músculo<span>${n1(tot)} ${tot===1?'série':'séries'}</span></h3>
    <div class="per"><span class="tgl"><button data-modo="semana" class="${sem?'on':''}">Semana</button><button data-modo="mes" class="${sem?'':'on'}">Mês</button></span><span><button class="rb" id="tprev" aria-label="Anterior">&lt;</button>${esc(per)}<button class="rb" id="tnext" aria-label="Próximo" ${trOff>=0?'disabled':''}>&gt;</button></span></div>
    ${mus}<p class="small">Faixa de 10 a 20 séries por semana (Schoenfeld, Ogborn e Krieger, 2017); a partir de 14 em ${pr.slice(0,-1).join(', ')} e ${pr[pr.length-1]}, que fazem o V e o braço. O traço é o mínimo. Série do músculo principal conta 1; de músculo secundário, meia. Aquecimento não conta.${sem?'':' No mês, a faixa vale pra média por semana.'}</p></div>`;
  /* pra treinar */
  const sg=BO.sugestoes(treino,exs,M,h);
  const ha=d=>{const n=BO.entre(d,h);return n===0?'hoje':n===1?'ontem':'há '+n+' dias'};
  const cSug=`<div class="card"><h3>Pra treinar<span>na semana</span></h3>${sg.livres.length?`<div class="sug">${sg.livres.map(m=>`<div><b>${esc(m.nome)}</b><small>faltam ${n1(m.falta)}</small><small>${m.ult?'último treino '+ha(m.ult):'sem treino ainda'}</small></div>`).join('')}</div><p class="small">Os músculos com mais séries faltando pra semana, fora os que trabalharam hoje ou ontem.</p>`:`<p class="small" style="margin:0">${sg.faltando?'O que falta trabalhou hoje ou ontem: dia de descanso pra esses.':'Semana completa: todos os músculos na faixa.'}</p>`}</div>`;
  /* exercícios: o último treino, o selo de carga e, aberto, o gráfico e o histórico */
  const lista=Object.entries(exs).map(([id,e])=>({id,e,ses:BO.sessoes(treino,id)})).filter(x=>x.ses.length)
    .sort((a,b)=>a.ses[a.ses.length-1].data<b.ses[b.ses.length-1].data?1:-1);
  const exRows=lista.map(({id,e,ses})=>{
    const u=ses[ses.length-1],[sc,stx]=seloTxt(BO.progressao(ses,e)),on=exAberto===id,[lo,hi]=e.faixa||[8,12];
    const cg=Math.max(...ses.map(BO.cargaDe)),fm=Math.max(...ses.map(BO.melhor));
    /* recorde: a maior carga de todos os treinos, com a melhor repetição nela e o dia */
    let rc=null;ses.forEach(x=>x.series.forEach(y=>{const k=+y.kg||0,r=+y.r||0;if(!rc||k>rc.kg||(k===rc.kg&&r>rc.r))rc={kg:k,r,d:x.data}}));
    const musc=Object.entries(e.musc||{}).sort((a,b)=>b[1]-a[1]).map(([k,w])=>(BO.MUSC.find(m=>m[0]===k)||[k,k])[1].toLowerCase()+(w<1?' (meia)':'')).join(', ');
    return `<button class="ex" data-ex="${esc(id)}" aria-expanded="${on}"><span><b>${esc(e.nome)}</b><small>${esc(seriesTxt(u.series))} · ${esc(dsem(u.data))}</small><small class="rec">recorde ${rc.kg>0?n1(rc.kg)+' kg × '+rc.r:rc.r+' repetições'} · ${esc(dtxt(rc.d))}</small></span><span class="selo ${sc}">${esc(stx)}</span></button>${on?`<div class="exd">${grafEx(ses)}<ul class="lst">${ses.slice(-6).reverse().map(x=>`<li><span>${esc(dsem(x.data))}</span><span>${esc(seriesTxt(x.series))}</span></li>`).join('')}</ul><p class="small">${esc(musc)} · faixa de ${lo} a ${hi} repetições, sobe ${n1(e.passo||2.5)} kg · ${cg>0?`maior carga ${n1(cg)} kg, força estimada recorde ${n1(fm)} kg`:`recorde ${fm} repetições`}</p></div>`:''}`}).join('');
  const cEx=`<div class="card"><h3>Exercícios<span>quando subir a carga</span></h3>${exRows||'<p class="small" style="margin:0">Nenhum exercício ainda. Me conta o treino ("supino 30 kg: 10, 10, 9, 8") e eu lanço.</p>'}${exRows?'<p class="small">A carga de referência é a que teve mais séries no último treino; a série pesada isolada fica no recorde. Sobe quando todas as séries nela chegam no topo da faixa. Parado: três treinos na mesma carga sem ganhar repetição. Toca no exercício pra ver a evolução.</p>':''}</div>`;
  /* anotações: dor, limite e sensação, com a data */
  const notas=Object.keys(treino).sort().reverse().flatMap(d=>(treino[d].notas||[]).map(n=>[d,n])).slice(0,8);
  const cNt=`<div class="card"><h3>Anotações<span>dor, limite, sensação</span></h3>${notas.length?`<ul class="lst nt">${notas.map(([d,n])=>`<li><span>${esc(dtxt(d))}</span><span>${esc(n)}</span></li>`).join('')}</ul>`:'<p class="small" style="margin:0">O que tu contar de dor, limite ou sensação no treino fica aqui, com a data.</p>'}</div>`;
  return `<div class="hcols"><div>${cMus}</div><div>${cSug}${cEx}${cNt}</div></div>`;
}

/* ---------- Rewards: níveis, calendário, troféus e recordes ---------- */
function vRewards(){
  const s=st(),cq=BO.conquistas(s),N=BO.nivel(cq),m=meta();
  const nv=`<div><h3>Níveis<span>${N.todos} de ${N.de} troféus</span></h3>${BO.NIVEIS.map((nome,i)=>{const l=cq.filter(c=>c.nivel===i),f=l.filter(c=>c.ok).length;return `<div class="niv"><span${f?'':' style="opacity:.3"'}>${CUP(i)}</span><div><b>${nome}</b>${i===N.i&&!N.fim?' <small style="color:var(--acT)">· nível atual</small>':''}${pb(f/l.length*100)}</div><em>${f} de ${l.length}</em></div>`}).join('')}<p class="small">Sobe de nível quando ganha todos os troféus do nível.</p></div>`;
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+calOff);
  const y=base.getFullYear(),mo=base.getMonth(),first=new Date(y,mo,1).getDay(),nd=new Date(y,mo+1,0).getDate(),h=hojeISO();
  let cells=['D','S','T','Q','Q','S','S'].map(d=>`<span>${d}</span>`).join('');for(let i=0;i<first;i++)cells+='<b class="x"></b>';
  let fech=0;
  for(let d=1;d<=nd;d++){const k=BO.iso(new Date(y,mo,d)),dd=dias[k],f=BO.fechadoEm(dias,k,hist,plano,m),p=dd&&BO.marcadas(dd,vig(k).plano)>0;if(f)fech++;cells+=`<b class="${k>h?'fu':f?'f':p?'p':''}${k===h?' h':''}">${d}</b>`}
  const cal=`<div><h3>${MS[mo][0].toUpperCase()+MS[mo].slice(1)} ${y}<span class="calh"><button class="rb" id="cprev" aria-label="Mês anterior">&lt;</button><button class="rb" id="cnext" aria-label="Próximo mês" ${calOff>=0?'disabled':''}>&gt;</button></span></h3><div class="cal">${cells}</div><p class="small">${fech} ${fech===1?'dia fechado':'dias fechados'}. Azul é dia fechado; azul-escuro, dia com alguma refeição marcada.</p></div>`;
  const tro=BO.NIVEIS.map((nome,i)=>{const l=cq.filter(c=>c.nivel===i);return `<div class="full"><h3>${nome}<span>${l.filter(c=>c.ok).length} de ${l.length}</span></h3><div class="tro">${l.map(c=>`<div class="${c.ok?(novosTela.includes(c.id)?'novo':''):'off'}">${novosTela.includes(c.id)?'<em>NOVO</em>':''}${CUP(i)}<b>${esc(c.nome)}</b><small>${c.ok?'conquistado':esc(c.prog)}</small></div>`).join('')}</div></div>`}).join('');
  const rec=BO.recordes(meds);
  const rc=`<div class="full"><h3>Recordes<span>o maior; em cintura e abdômen, o menor</span></h3><div class="scroll"><table class="tbl"><thead><tr><th>Medida</th><th>Recorde</th><th>Quando</th></tr></thead><tbody>${BO.MED.filter(([k])=>rec[k]).map(([k,l])=>{const r=String(rec[k].rotulo);return `<tr><td>${esc(l)}</td><td class="n">${n1(rec[k].v)}</td><td>${esc(r.length===10?dtxt(r)+'/'+r.slice(2,4):r)}</td></tr>`}).join('')}</tbody></table></div></div>`;
  return `<div class="grid">${nv}${cal}${tro}${rc}</div>`;
}

/* ---------- Home: hoje, os últimos 7 dias, as atividades e os troféus do nível ---------- */
function ring(p,v,t){const c=2*Math.PI*30;return `<div class="ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" fill="none" style="stroke:var(--pan)" stroke-width="9"/>${p>0?`<circle cx="36" cy="36" r="30" fill="none" style="stroke:var(--ac)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c*Math.min(1,p)).toFixed(1)} ${c.toFixed(1)}"/>`:''}</svg><div><b>${v}</b><small>${t}</small></div></div>`}
function pedacos(){
  const h=hojeISO(),v=vig(h),m=v.meta,pl=v.plano,dia=dias[h]||{},t=BO.totalDia(dia,pl),feitas=BO.marcadas(dia,pl),fech=BO.fechado(dia,pl,m);
  const fk=m.kcal-t.kcal,fp=m.p-t.p;
  const rings=`<div class="rings">${ring(m.kcal?t.kcal/m.kcal:0,fk>=0?n0(fk):'+'+n0(-fk),fk>=0?'kcal ainda pro dia':'kcal acima da meta')}${ring(m.p?t.p/m.p:0,fp>0?n0(fp)+' g':'feito',fp>0?'proteína ainda pro dia':'proteína do dia batida')}</div>`;
  const ref4=`<div class="ref4">${pl.refeicoes.map(r=>{const e=dia.ref&&dia.ref[r.id]||{},on=!!e.ok,its=e.itens&&e.itens.length?e.itens:r.itens;return `<button class="${on?'done':''}" data-chk="${r.id}" aria-pressed="${on}" aria-label="Marcar ${esc(r.nome)}"><span class="chk${on?' on':''}"></span><span class="t">${esc(r.hora)}</span><span class="n">${esc(r.nome)}</span><span class="k"><span class="so-cel">${esc(r.hora)} · </span>${n0(BO.kcal(BO.soma(its)))} kcal</span></button>`}).join('')}</div>`;
  const cHoje=`<div class="card hj"><h3>Dieta de hoje<span>${fech?'dia fechado':feitas+' de '+pl.refeicoes.length+' refeições'}</span></h3>${rings}${ref4}${ativDia(dia)}</div>`;
  /* últimos 7 dias: o quadrado é a dieta; os pontinhos, treino, alongamento e meditação */
  const datas=Object.keys(dias),fz=d=>BO.fechadoEm(dias,d,hist,plano,meta());
  let tr7=0;
  const sem=[6,5,4,3,2,1,0].map(i=>{const k=BO.soma1(h,-i),dd=dias[k]||{},f=fz(k),p=BO.marcadas(dd,vig(k).plano)>0,tr=(dd.treinos||[]).length;tr7+=tr;
    return `<div><span>${'DSTQQSS'[new Date(+k.slice(0,4),+k.slice(5,7)-1,+k.slice(8)).getDay()]}</span><b class="${f?'f':p?'p':''}${i===0?' h':''}">${+k.slice(8)}</b><div class="d3"><i class="${tr?'on':''}"></i><i class="${dd.along?'on':''}"></i><i class="${dd.medit?'on':''}"></i></div></div>`}).join('');
  const seq=BO.sequencia(dias,plano,meta(),h,hist),rec=BO.maiorSeq(datas,fz);
  const c7=`<div class="card"><h3>Últimos 7 dias</h3><div class="sem">${sem}</div><div class="leg"><span><i style="background:var(--ac)"></i>dieta fechada: as 4 refeições, calorias e proteína na meta</span><span><i style="background:var(--acDim);box-shadow:inset 0 0 0 1.5px var(--ac)"></i>marcou parte da dieta</span><span>Pontinhos, na ordem: treino, alongamento, meditação</span></div><div class="linha"><span><b>${seq}</b> ${seq===1?'dia seguido':'dias seguidos'}</span><span>recorde <b>${rec}</b></span><span><b>${tr7}</b> ${tr7===1?'treino':'treinos'} em 7 dias</span></div></div>`;
  /* atividades: total de cada uma e a barra até o próximo troféu */
  const at=BO.atividades(dias),M=BO.MARCOS;
  const tipos=Object.entries(at.tipos).sort((a,b)=>b[1]-a[1]).map(([k,v])=>BO.nomeTipo(k).toLowerCase()+' '+v).join(' · ');
  const linhaAt=(nome,sub,v)=>{const nx=M.find(x=>x>v),pv=[...M].reverse().find(x=>x<=v);
    return `<div><span class="nm">${nome}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="qt">${v}</span>${pb(nx?v/nx*100:100)}<div class="mk"><span>${pv?'troféu dos '+pv+' já saiu':'primeiro troféu nos 5'}</span><span>${nx?'próximo: '+nx:'todos os troféus'}</span></div></div>`};
  const cAt=`<div class="card"><h3>Atividades<span>desde o começo</span></h3><div class="atv">${linhaAt('Treinos',tipos,at.treinos)}${linhaAt('Alongamentos','',at.along)}${linhaAt('Meditações','',at.medit)}</div></div>`;
  return{hoje:cHoje,sete:c7,ativ:cAt};
}

/* Troféu novo: abre a tela de conquista uma vez (anim) e deixa a bolinha no Rewards até abrir a aba (vistos).
   Fica no banco, então o que foi visto no iPhone não aparece de novo no Mac. */
function salvaRw(){if(!db)return;db.doc('config/rewards').set(rw).catch(()=>{})}
function confere(){
  if(!pronto()||!rwOk)return;
  const cq=BO.conquistas(st()),ganhos=cq.filter(c=>c.ok).map(c=>c.id);
  rw.anim=rw.anim||[];rw.vistos=rw.vistos||[];
  if(tab()==='rewards'){const nv=ganhos.filter(id=>!rw.vistos.includes(id));if(nv.length){novosTela=novosTela.concat(nv);rw.vistos=ganhos.slice();salvaRw();render();return}}
  const nb=ganhos.filter(id=>!rw.vistos.includes(id)).length;
  App.selo('rewards',nb);
  if(navigator.setAppBadge)(nb?navigator.setAppBadge(nb):navigator.clearAppBadge()).catch(()=>{});
  const novos=cq.filter(c=>c.ok&&!rw.anim.includes(c.id));
  /* com o app escondido não comemora: aí o robô avisa no iPhone, e a tela sai quando voltar */
  if(novos.length&&!document.querySelector('.fx')&&!document.hidden){
    const antes=BO.nivel(cq.map(c=>novos.includes(c)?Object.assign({},c,{ok:false}):c)),agora=BO.nivel(cq);
    celebra(novos,agora.i>antes.i?agora:null,ganhos.length);
    rw.anim=Array.from(new Set(rw.anim.concat(ganhos)));salvaRw();
  }
}
/* A forja: metal de cada nível (claro, médio, escuro, sombra) e o troféu grande */
const METAL=[['#ffd9b4','#e2a66f','#b8743d','#5e3416'],['#ffffff','#d5dbe3','#9aa4b0','#47505c'],['#fff4c4','#efcd6a','#bf9733','#5c440d'],['#f3fbff','#c4dcf2','#8aaed2','#3b5b80'],['#dce8ff','#8fb1ff','#5b8ff0','#1d3784']];
const TG='M26 8H94V16H26ZM30 16H90V44C90 66 77 82 60 82C43 82 30 66 30 44ZM30 22H16C12 22 10 25 10 29V33C10 43 17 49 30 49V42C21 42 18 38 18 33V30H30ZM90 22H104C108 22 110 25 110 29V33C110 43 103 49 90 49V42C99 42 102 38 102 33V30H90ZM53 82H67L64 100H56ZM46 100H74V108H46ZM38 108H82V122H38ZM32 122H88V130H32Z';
const ONDA=(()=>{let d='M-60 0';for(let x=-60;x<180;x+=20)d+='q5 -3.5 10 0q5 3.5 10 0';return d+'V150H-60Z'})();
let fxId=0;
function forja(m,num){
  const k='fk'+(++fxId),g='fg'+fxId,h='fh'+fxId;
  return `<svg viewBox="0 0 120 140" aria-hidden="true" class="a"><defs><clipPath id="${k}"><path d="${TG}"/></clipPath>
    <linearGradient id="${g}" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="${m[1]}"/><stop offset=".3" stop-color="${m[0]}"/><stop offset=".55" stop-color="${m[1]}"/><stop offset=".85" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>
    <linearGradient id="${h}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g clip-path="url(#${k})"><rect width="120" height="140" fill="${m[3]}" opacity=".22"/>
      <g class="fx-metal a"><g class="fx-onda"><path d="${ONDA}" fill="url(#${g})"/></g></g>
      <path class="fx-reflexo a" d="M40 22C38 40 40 58 49 70" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect class="fx-brilho" y="-10" width="16" height="160" fill="url(#${h})"/></g>
    <path class="fx-contorno a" d="${TG}" pathLength="1" fill="none" stroke="${m[0]}" stroke-width="1.8" stroke-linejoin="round"/>
    ${num?`<text class="fx-numero a" x="60" y="56" text-anchor="middle" font-family="Oxanium" font-weight="800" font-size="28" fill="${m[3]}" stroke="${m[0]}" stroke-width=".8" style="paint-order:stroke">${num}</text>`:''}</svg>`;
}
const brasas=()=>{let h='';for(let i=0;i<34;i++){const t=Math.random(),R=(a,b)=>(a+Math.random()*(b-a)).toFixed(0);
  h+=`<i class="a" style="left:${R(14,86)}%;top:${(92-t*82).toFixed(0)}%;--d:${(.95+t*1.4).toFixed(2)}s;--t:${(.8+Math.random()*.7).toFixed(2)}s;--x:${R(-34,34)}px;--y:${R(-110,-50)}px"></i>`}return `<div class="fx-brasas">${h}</div>`};
const letras=s=>{let i=0;return s.split(' ').map(w=>`<b>${[...w].map(c=>`<span style="--i:${i++}">${esc(c)}</span>`).join('')}</b>`).join(' ')};
/* Frase sorteada do banco, sem repetir as últimas que saíram neste aparelho */
function sorteia(){
  if(!frases.length)return null;
  let ult=[];try{ult=JSON.parse(localStorage.getItem('habits.frases')||'[]')}catch(e){}
  const livres=frases.filter(f=>!ult.includes(f.t)),pool=livres.length?livres:frases,f=pool[Math.floor(Math.random()*pool.length)];
  try{localStorage.setItem('habits.frases',JSON.stringify(ult.concat(f.t).slice(-Math.min(20,Math.floor(frases.length/2)))))}catch(e){}
  return f;
}
const dataPlaca=()=>{const d=new Date();return d.getDate()+' · '+MS[d.getMonth()].slice(0,3).toUpperCase()+' · '+d.getFullYear()};
function celebra(novos,subiu,ganhos){
  const base=ganhos-novos.length,de=BO.conquistas(st()).length;
  const fila=novos.slice().sort((a,b)=>a.nivel-b.nivel).map((c,i)=>({nome:c.nome,nivel:c.nivel,linha:dataPlaca()+' · '+(base+i+1)+' DE '+de}));
  if(subiu)fila.push({subiu:true,nome:subiu.nome,nivel:subiu.i,linha:subiu.fim?'TODOS OS TROFÉUS':'NÍVEL '+(subiu.i+1)+' DE 5 · '+subiu.total+' TROFÉUS',total:subiu.fim?0:subiu.total});
  const ov=document.createElement('div');ov.className='fx';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  const fecha=()=>{ov.remove();removeEventListener('keydown',tecla)},tecla=e=>{if(e.key==='Escape')fecha()};
  addEventListener('keydown',tecla);document.body.appendChild(ov);
  const mostra=i=>{
    const x=fila[i],m=METAL[x.nivel],ult=i===fila.length-1,f=sorteia();
    ov.classList.remove('fx-pula');['m1','m2','m3','m4'].forEach((v,j)=>ov.style.setProperty('--'+v,m[j]));
    ov.setAttribute('aria-label',x.subiu?'Subiu de nível: '+x.nome:'Troféu conquistado: '+x.nome);
    const barras=fila.length>1?`<div class="fx-fila">${fila.map((_,j)=>`<i class="${j<i?'ja':j===i?'ag a':''}"></i>`).join('')}</div>`:'';
    const vaga=`<svg viewBox="0 0 120 140" aria-hidden="true" class="a" style="--i:IDX"><path d="${TG}" fill="none" stroke="${m[1]}" stroke-width="6" stroke-linejoin="round"/></svg>`;
    ov.innerHTML=`${barras}<div class="fx-palco">
      <div class="fx-selo a">${x.subiu?'Subiu de nível':'Troféu'} · <b>${x.subiu?'Nível '+(x.nivel+1):esc(BO.NIVEIS[x.nivel])}</b></div>
      <div class="fx-forja"><div class="fx-boia">${forja(m,x.subiu?x.nivel+1:0)}</div>${brasas()}</div>
      <h2 class="fx-nome a">${letras(x.nome)}</h2>
      <div class="fx-placa a">${f?`<p class="a">${esc(f.t)}</p>${f.a?`<em class="a">${esc(f.a)}</em>`:''}`:''}<small class="a">${esc(x.linha)}</small></div>
      ${x.total?`<div class="fx-vagas">${Array.from({length:x.total},(_,j)=>vaga.replace('IDX',j)).join('')}</div>`:''}
      <div class="fx-acoes a">${ult?'<button class="ir">VER NO REWARDS</button>':`<button class="ir prox">PRÓXIMO · ${i+2} DE ${fila.length}</button>`}<button class="sai">Fechar</button></div></div>`;
    ov.querySelector('.fx-acoes button').focus({preventScroll:true});
    ov.onclick=e=>{
      if(e.target.closest('.prox')){mostra(i+1);return}
      if(e.target.closest('.ir')){fecha();location.hash='rewards';return}
      if(e.target.closest('.sai')){fecha();return}
      ov.classList.add('fx-pula');
    };
  };
  mostra(0);
}

function render(){
  clearTimeout(rwTimer);rwTimer=setTimeout(confere,0);
  if(tab()==='inicio'){sel=hojeISO();return App.pinta()}
  if(!ABAS.includes(tab()))return;
  const v=$('view');
  /* não apaga o peso que ele está digitando */
  const a=document.activeElement;if(a&&a.id==='kg'&&v.contains(a))return;
  App.mes();
  if(!pronto()){v.innerHTML=`<p class="vazio">${ok?'O plano ainda não foi carregado no banco.':'Carregando…'}</p>`;return}
  const t=tab(),y=scrollY;
  v.innerHTML=hero()+(t==='treino'?vTreino():t==='medidas'?vCorpo():t==='rewards'?vRewards():vHoje());
  scrollTo(0,y);
}

/* Gravar o dia: monta o documento a partir do último que chegou do banco */
async function salvaDia(fn){
  const novo=JSON.parse(JSON.stringify(dias[sel]||{ref:{}}));novo.ref=novo.ref||{};
  fn(novo);dias[sel]=novo;render();
  if(!db)return;
  try{await db.doc('dias/'+sel).set(novo)}catch(e){App.erro('Não salvou ('+(e&&e.code||'erro')+'). Tenta de novo.')}
}

/* gráficos da Evolução: passar o dedo ou o mouse numa medição mostra a data e os valores */
const mostraTT=r=>{const gf=r.closest('.gf'),tt=gf.querySelector('.tt'),cx=gf.querySelector('.cx'),svg=gf.querySelector('svg');
  tt.textContent=r.dataset.tt;const x=+r.dataset.x;tt.style.left=Math.min(Math.max(x,32),68)+'%';const vx=x/100*svg.viewBox.baseVal.width;cx.setAttribute('x1',vx);cx.setAttribute('x2',vx);
  document.querySelectorAll('.gf.on').forEach(o=>o!==gf&&o.classList.remove('on'));gf.classList.add('on')};
document.addEventListener('pointerover',e=>{const r=e.target.closest('[data-tt]');if(r)mostraTT(r)});
document.addEventListener('pointerout',e=>{const gf=e.target.closest('.gf');if(gf&&e.pointerType==='mouse'&&!gf.contains(e.relatedTarget))gf.classList.remove('on')});
document.addEventListener('click',e=>{
  if(!pronto()||!e.target.closest('main .m-corpo, main.m-corpo'))return;
  const tq=e.target.closest('[data-tt]');
  if(tq){mostraTT(tq);return}
  const c=e.target.closest('[data-chk]');
  if(c){const id=c.dataset.chk;salvaDia(d=>{const r=d.ref[id]||{};r.ok=!r.ok;if(!r.ok){delete r.itens;delete r.troca}d.ref[id]=r});return}
  const tp=e.target.closest('[data-tpo]');
  if(tp){tpAberto=!tpAberto;render();return}
  const at=e.target.closest('[data-at]');
  if(at){const k=at.dataset.at;salvaDia(d=>{d[k]=!d[k]});return}
  const ad=e.target.closest('[data-add]');
  if(ad){let t=ad.dataset.add;if(!t){t=(prompt('Qual treino?')||'').trim().toLowerCase();if(!t)return}salvaDia(d=>{d.treinos=(d.treinos||[]).concat(t)});return}
  const rm=e.target.closest('[data-rm]');
  if(rm){const i=+rm.dataset.rm;salvaDia(d=>{d.treinos=(d.treinos||[]).filter((_,j)=>j!==i)});return}
  const md=e.target.closest('[data-modo]');
  if(md){trModo=md.dataset.modo;trOff=0;render();return}
  if(e.target.closest('#tprev')){trOff--;render();return}
  if(e.target.closest('#tnext')){trOff=Math.min(0,trOff+1);render();return}
  const ex=e.target.closest('[data-ex]');
  if(ex){exAberto=exAberto===ex.dataset.ex?null:ex.dataset.ex;render();return}
  const o=e.target.closest('[data-open]');
  if(o){aberta=aberta===o.dataset.open?null:o.dataset.open;render();return}
  const g=e.target.closest('[data-g]');
  if(g&&g.dataset.g){parte=g.dataset.g;render();return}
  if(e.target.closest('#prev')){sel=BO.soma1(sel,-1);aberta=null;tpAberto=false;render();return}
  if(e.target.closest('#next')){if(sel<hojeISO()){sel=BO.soma1(sel,1);aberta=null;tpAberto=false;render()}return}
  if(e.target.closest('#cprev')){calOff--;render();return}
  if(e.target.closest('#cnext')){calOff=Math.min(0,calOff+1);render()}
});
async function salvaPeso(inp){
  const kg=parseFloat(String(inp.value).replace(',','.'));
  if(!(kg>30&&kg<250)){inp.value='';inp.placeholder='Peso inválido, tenta de novo';return false}
  inp.blur();
  const h=hojeISO();pesos=pesos.filter(p=>p.data!==h).concat({data:h,kg});render();
  try{await db.doc('pesos/'+h).set({data:h,kg})}catch(err){App.erro('Não salvou o peso ('+(err&&err.code||'erro')+').')}
  return true;
}
document.addEventListener('submit',async e=>{
  if(e.target.id==='fpeso'){e.preventDefault();salvaPeso($('kg'))}
  if(e.target.id==='fpeso2'){e.preventDefault();if(await salvaPeso($('kg2')))$('dpeso').close()}
});

/* Início: o que treinar hoje e os troféus mais perto de sair */
function cardTreino(){
  if(!pronto())return '';
  const sg=BO.sugestoes(treino,exs,metasTr(),hojeISO());
  return `<a class="card ini" href="#treino"><h3>Pra treinar<span>na semana</span></h3>${sg.livres.length?`<ul class="lst">${sg.livres.map(m=>`<li><span>${esc(m.nome)}</span><span>faltam ${n1(m.falta)} séries</span></li>`).join('')}</ul>`:`<p class="small" style="margin:0">${sg.faltando?'O que falta trabalhou hoje ou ontem: dia de descanso pra esses.':'Semana completa: todos os músculos na faixa.'}</p>`}</a>`;
}
function cardTrofeus(){
  if(!pronto())return '';
  const N=BO.nivel(BO.conquistas(st())),l=N.trofeus.filter(c=>!c.ok).slice(0,5);
  return `<a class="card ini" href="#rewards"><h3>Nível ${N.nome}<span>${N.feitos} de ${N.total} troféus</span></h3>${pb(N.pct)}<ul class="lst">${l.map(c=>`<li><span class="tf">${CUP(N.i)}${esc(c.nome)}</span><span>${esc(c.prog)}</span></li>`).join('')}</ul></a>`;
}

const banco=fazBanco('body_docs');
function liga(){
  db=banco.db;banco.aoVivo();
  const fail=e=>App.erro('Erro ao ler o banco ('+(e&&e.code||'erro')+').');
  const lista=s=>s.docs.map(d=>Object.assign({id:d.id},d.data())),mapa=s=>Object.fromEntries(s.docs.map(d=>[d.id,d.data()])),doc=s=>s.exists?s.data():null;
  db.doc('config/perfil').onSnapshot(s=>{ok=true;perfil=doc(s);render()},fail);
  db.doc('plano/padrao').onSnapshot(s=>{plano=doc(s);render()},fail);
  db.doc('config/historico').onSnapshot(s=>{hist=doc(s);render()},fail);
  db.collection('dias').onSnapshot(s=>{dias=mapa(s);render()},fail);
  db.collection('medidas').onSnapshot(s=>{meds=lista(s);render()},fail);
  db.collection('pesos').onSnapshot(s=>{pesos=lista(s);render()},fail);
  db.collection('vo2').onSnapshot(s=>{vo2=lista(s);render()},fail);
  db.collection('treino').onSnapshot(s=>{treino=mapa(s);render()},fail);
  db.collection('exercicios').onSnapshot(s=>{exs=mapa(s);render()},fail);
  db.doc('config/treino').onSnapshot(s=>{cfgTreino=doc(s);render()},fail);
  db.doc('frases/lista').onSnapshot(s=>{frases=s.exists&&Array.isArray(s.data().frases)?s.data().frases:[]},fail);
  db.doc('config/rewards').onSnapshot(s=>{rw=doc(s)||{anim:[],vistos:[]};rwOk=true;render()},fail);
}
return{liga,recarrega:()=>banco.recarrega(),render,pronto,cardTreino,cardTrofeus,
  cardHoje:()=>pronto()?pedacos().hoje:'',cardSete:()=>pronto()?pedacos().sete:'',
  mostra(p){tpAberto=pedeTipo;pedeTipo=false;if(p!=='rewards')novosTela=[];render()},
  peso(){$('kg2').value='';$('kg2').placeholder='ex.: 88,4';$('dpeso').showModal()},
  treinar(){sel=hojeISO();pedeTipo=true;App.ir('hoje')}};
})();
