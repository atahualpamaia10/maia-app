/* ── Corpo: Dieta, Treino, Medidas e Rewards, nos grupos Saúde e Início (veio do The Journey; as contas ficam no logica.js) ── */
const Corpo=(()=>{
const{$,esc,n0,n1,hl,cx,seg,kpis,li,ls,hb,lk,ck,prog,anel,IC}=UI;
const n2=v=>(+v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const n3=v=>(+v).toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3});
const DS=['dom','seg','ter','qua','qui','sex','sáb'],MS=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const hojeISO=()=>BO.iso(new Date());
const dtxt=s=>{const[,m,d]=s.split('-');return d+'/'+m};
/* Troféu na cor do nível: bronze, prata, ouro, platina e cobalto */
const COR=[['#c98a5a','#8f5a34'],['#aab3bd','#6f7884'],['#d6b665','#9c7f30'],['#a9c8e6','#6a8fb4'],['#5b8ff0','#3f6fd0']];
const TROFEU='M18 6h28v14c0 9-6 16-14 16S18 29 18 20zM18 11H8v5c0 7 5 11 11 11M46 11h10v5c0 7-5 11-11 11M28 36h8v10h-8zM20 46h24v8H20zM16 54h32v5H16z';
const CUP=nv=>`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${TROFEU}" style="fill:${COR[nv][0]};stroke:${COR[nv][1]}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

/* Estado */
let db=null,ok=false;
let perfil=null,plano=null,hist=null,dias={},meds=[],pesos=[],vo2=[],treino={},exs={},cfgTreino=null;
let rw=null,rwOk=false,novosTela=[],rwTimer=null,frases=[];
let trOff=0,sel=hojeISO(),parte=UI.lembra('parte')||'bracoD',calOff=0;

const meta=()=>({kcal:+perfil.kcal||0,p:+perfil.p||0,c:+perfil.c||0,g:+perfil.g||0});
const pronto=()=>ok&&perfil&&plano;
/* Meta e plano que valiam na data (histórico em config/historico; sem ele, os atuais) */
const vig=d=>BO.vigente(hist,d,plano,meta());
const st=()=>({dias,plano,meta:meta(),hist,meds,pesos,vo2,treino,exs,metas:metasTr(),passos:Relogio.passos()});
const tab=()=>App.pag();
const dlt=v=>(v>0?'+':'-')+n1(Math.abs(v));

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

const metasTr=()=>Object.assign({},BO.METAS,cfgTreino&&cfgTreino.metas||{});
const dsem=s=>DS[new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8)).getDay()]+' '+dtxt(s);
const kgTxt=kg=>kg>0?n1(kg)+' kg':'peso do corpo';
/* séries seguidas na mesma carga viram "30 kg × 10, 10, 9" */
function seriesTxt(ss){
  const g=[];ss.forEach(x=>{const k=+x.kg||0,u=g[g.length-1];if(u&&u.kg===k)u.r.push(x.r);else g.push({kg:k,r:[x.r]})});
  return g.map(x=>kgTxt(x.kg)+' × '+x.r.join(', ')).join(' · ');
}
function seloTxt(p){
  if(p.tipo==='sobe')return ['sobe',p.de>0?'subir para '+n1(p.kg)+' kg':'põe carga'];
  if(p.tipo==='parado')return ['parado','parado há 3 treinos'];
  return ['',`${p.kg>0?n1(p.kg)+' kg':'corpo'} · busca ${p.hi} em todas`];
}

const CAP=t=>t[0].toUpperCase()+t.slice(1),dow=d=>DS[new Date(d+'T12:00').getDay()],DL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const itensDe=(dia,r)=>{const e=dia.ref&&dia.ref[r.id]||{};return e.itens&&e.itens.length?e.itens:r.itens};
const kcalDe=its=>BO.kcal(BO.soma(its));
const nivelAgora=()=>BO.nivel(BO.conquistas(st()));

/* ── Início ── */
function faltaTxt(dia,pl,m){
  const t=BO.totalDia(dia,pl),r=pl.refeicoes.length-BO.marcadas(dia,pl),p=Math.max(0,m.p*.9-t.p);
  return[r?UI.pl(r,'refeição','refeições'):'',!r&&p?n0(p)+' g de proteína':'',!r&&t.kcal<m.kcal*.9?n0(m.kcal*.9-t.kcal)+' kcal':''].filter(Boolean);
}
function chamada(){
  const h=hojeISO(),v=vig(h),dia=dias[h]||{},fech=BO.fechado(dia,v.plano,v.meta),t=BO.totalDia(dia,v.plano),tr=(dia.treinos||[]).length,N=nivelAgora();
  const f=faltaTxt(dia,v.plano,v.meta);if(!tr)f.push('treino');
  const seq=BO.sequencia(dias,plano,meta(),h,hist),txt=f.length?CAP(`${f.length>1?f.slice(0,-1).join(', ')+' e '+f[f.length-1]:f[0]} ${f.length>1||!/^1 |^treino/.test(f[0])?'pendentes':'pendente'}`):fech?'Dia fechado, treino feito':t.kcal>v.meta.kcal*1.1?`${n0(t.kcal-v.meta.kcal*1.1)} kcal acima do limite de hoje`:'Nenhuma pendência hoje';
  return hl(txt,`Sequência atual: ${UI.pl(seq,'dia fechado','dias fechados')}.`,`<div class="dr"><a class="chp" href="#rewards"><span style="width:20px;height:20px">${CUP(N.i)}</span>Nível ${N.nome} <b>${N.feitos} de ${N.total}</b></a></div>`);
}
/* treino, alongar, meditar e ler: a mesma lista no Início e na página Dieta. info: o texto de apoio de cada um */
const ATV=[['along','Alongar','alongamento'],['medit','Meditar','meditação'],['leit','Ler','leitura']];
const icTreino=l=>({futebol:IC.chuteira,corrida:IC.corrida})[l[0]]||IC.halter;
function atividades(dia,fT,fH,info,hora){
  const tr=dia.treinos||[],i=x=>`<i class="ih">${x}</i>`;
  return'<li class="gh">Atividades</li>'+li(ck(tr.length,fT,'','treino')+i(icTreino(tr)),tr.length?esc(tr.map(BO.nomeTipo).join(', ')):'Treino',info('treinos'),hora?`<span class="dl">${tr.length?'feito':'11h'}</span>`:'',{cls:tr.length&&hora?'fe':'',f:fT})
    +ATV.map(([k,n,r])=>li(ck(dia[k],fH,k,r)+i(IC[k==='leit'?'livro':k]),n,info(k),'',{cls:dia[k]&&hora?'fe':''})).join('');
}
function cardHoje(){
  const h=hojeISO(),v=vig(h),dia=dias[h]||{},t=BO.totalDia(dia,v.plano),n=BO.marcadas(dia,v.plano)+((dia.treinos||[]).length?1:0)+ATV.filter(([k])=>dia[k]).length,tot=v.plano.refeicoes.length+1+ATV.length;
  return cx('Hoje',prog(n/tot)+`<div style="height:6px"></div>`+ls([...v.plano.refeicoes.map(r=>{const on=!!(dia.ref&&dia.ref[r.id]&&dia.ref[r.id].ok);return li(ck(on,'refHoje',r.id,r.nome),esc(r.nome),'',`<span class="dl">${esc(r.hora)}</span>`,{cls:on?'fe':'',f:'refeicao',a:h+'|'+r.id})}),atividades(dia,'treinoHoje','habHoje',()=>'',true)])+`<p class="ft"><span><b>${n0(t.kcal)}</b> de ${n0(v.meta.kcal)} kcal</span><span><b>${n0(t.p)} g</b> de ${n0(v.meta.p)} g de proteína</span></p>`,{cls:'hj',g:'cor',f:'ir',a:'hoje',dir:`<span class="tg${n===tot?' bo_':''}">${n} de ${tot}</span>`});
}
/* o que o gráfico Meus dias precisa de cada data */
const resumoDia=k=>{const d=dias[k]||{},v=vig(k),t=BO.totalDia(d,v.plano);return{kcal:t.kcal||null,semProt:t.p<v.meta.p*.9,fechou:BO.fechadoEm(dias,k,hist,plano,meta()),faixa:[v.meta.kcal*.9,v.meta.kcal*1.1],at:{treinos:d.treinos||[],along:!!d.along,medit:!!d.medit,leit:!!d.leit}}};
const desde=()=>Object.keys(dias).sort()[0]||hojeISO();
/* calendário da dieta: cinco semanas, de segunda a domingo. Quem começou há pouco vê as próximas semanas ainda vazias */
function calDieta(){
  const h=hojeISO(),seg_=k=>BO.soma1(k,-((new Date(k+'T12:00').getDay()+6)%7)),a=BO.soma1(seg_(h),-28),b=seg_(desde()),ini=a>b?a:b;let fe=0,pa=0,tq=0;
  const c=Array.from({length:35},(_,i)=>{const k=BO.soma1(ini,i),s=i%7?'':`<span>${dtxt(k)}</span>`;if(k>h)return s+`<i class="n">${+k.slice(8)}</i>`;
    const d=dias[k]||{},f=BO.fechadoEm(dias,k,hist,plano,meta()),p=BO.marcadas(d,vig(k).plano)>0,t=(d.treinos||[]).length;if(f)fe++;else if(p)pa++;tq+=t;
    return s+`<button class="${f?'e':''}${k===sel?' on':''}${t?' tr_':''}" style="--p:${f?100:p?30:0}%" data-f="dia" data-a="${k}" data-dica="${esc(`${CAP(DL[new Date(k+'T12:00').getDay()])}, ${dtxt(k)}|${f?'dieta fechada':p?'parte da dieta':'sem dieta marcada'}|${t?d.treinos.map(BO.nomeTipo).join(', '):'sem treino'}`)}">${+k.slice(8)}</button>`}).join('');
  return `<div class="mp cd_"><span></span>${['seg','ter','qua','qui','sex','sáb','dom'].map(x=>`<span class="d_">${x}</span>`).join('')}${c}</div><div class="lg" style="margin-top:10px"><span><i></i>Fechada <b>${fe}</b></span><span><i style="--k:30%"></i>Parcial <b>${pa}</b></span><span><i class="tq_"></i>Treino <b>${tq}</b></span></div>`;
}

/* ── Dieta (o endereço continua #hoje, que os avisos usam) ── */
function vHoje(){
  const h=hojeISO(),v=vig(sel),m=v.meta,pl=v.plano,dia=dias[sel]||{},t=BO.totalDia(dia,pl),fech=BO.fechado(dia,pl,m),tr=dia.treinos||[],ex=dia.extras||[],eh=sel===h;
  const up=pesos.slice().sort((a,b)=>a.data<b.data?1:-1)[0],kg=up?up.kg:perfil.peso,f=faltaTxt(dia,pl,m),n=BO.marcadas(dia,pl);
  const tit=fech?'Dia fechado':t.kcal>m.kcal*1.1?`${n0(t.kcal-m.kcal*1.1)} kcal acima do limite`:f.length?`${f.join(' e ')} ${f.length>1||!/^1 /.test(f[0])?'pendentes':'pendente'}`:'Dia em aberto';
  const an=(l,x,mt,un)=>`<div style="display:grid;justify-items:center;gap:4px">${anel(x/mt,n0(x),un?`de ${n0(mt)} ${un}`:`de ${n0(mt)}`,x>mt*1.1?'pas':'')}<b style="font-size:13px">${l}</b></div>`;
  const faixaK=t.kcal<m.kcal*.9?`${n0(m.kcal*.9-t.kcal)} kcal para a faixa da meta`:t.kcal>m.kcal*1.1?'acima da faixa da meta':'dentro da faixa da meta';
  /* 14 dias de caloria ou proteína, com a faixa da meta */
  const mk=UI.s('hM','kcal'),nd=+UI.s('hN',14),fx=mk==='kcal'?[m.kcal*.9,m.kcal*1.1]:null,dd=Array.from({length:nd},(_,i)=>BO.soma1(h,i-nd+1));
  const g=UI.barras(dd.map(k=>{const d=dias[k],x=d?BO.totalDia(d,vig(k).plano):null,val=x?(mk==='kcal'?x.kcal:x.p):null;return{l:nd>14?dtxt(k):String(+k.slice(8)),v:val,on:k===sel,f:'dia',a:k,t:`${CAP(dow(k))} ${dtxt(k)}|${val==null?'nada lançado':n0(val)+(mk==='kcal'?' kcal':' g de proteína')}${d&&BO.fechadoEm(dias,k,hist,plano,meta())?'|dia fechado':''}`}}),{alt:200,val:nd>14?'on':'todos',fmt:n0,faixa:fx,meta:mk==='kcal'?null:m.p*.9,metaT:mk==='kcal'?'':'mínimo',larg:620,dens:nd>14?5:1});
  const at=BO.atividades(dias),prox=(q)=>BO.MARCOS.find(x=>x>q);
  const seq=BO.sequencia(dias,plano,meta(),h,hist),rec=BO.maiorSeq(Object.keys(dias),d=>BO.fechadoEm(dias,d,hist,plano,meta()));
  const nav=`<div class="dr"><button class="rb" data-f="diaAnda" data-a="-1" aria-label="Dia anterior">${IC.volta}</button><b>${eh?'Hoje':CAP(dow(sel))+' '+dtxt(sel)}</b><button class="rb" data-f="diaAnda" data-a="1" aria-label="Próximo dia" ${eh?'disabled':''}>${IC.vai}</button>${eh?'':'<button class="btn" data-f="dia" data-a="'+h+'">Hoje</button>'}</div>`;
  return hl(tit,`${n0(t.kcal)} de ${n0(m.kcal)} kcal, ${n0(t.p)} de ${n0(m.p)} g de proteína.`,nav)+`<div class="gd">
  ${cx('Refeições e atividades',ls(pl.refeicoes.map(r=>{const e=dia.ref&&dia.ref[r.id]||{},its=itensDe(dia,r);return li(ck(e.ok,'ref',r.id,r.nome),esc(r.nome),e.troca?'substituída por '+esc(e.troca):esc(its.map(i=>i.n).join(', ')),`${n0(kcalDe(its))}<small>kcal, ${esc(r.hora)}</small>`,{cls:e.ok?'fe':'',f:'refeicao',a:sel+'|'+r.id})}))+(ex.length?`<h3 style="margin:12px 0 2px">Fora do plano</h3>`+ls(ex.map(i=>li('',esc(i.n),'',n0(BO.kcal(i))+' kcal'))):'')+`<div style="height:14px"></div>`+ls([atividades(dia,'tipoTreino','hab',k=>`${at[k]} no total${prox(at[k])?', próximo troféu em '+prox(at[k]):''}`)]),{cls:'w2',q:`O dia fecha com as ${pl.refeicoes.length} refeições, calorias entre 90% e 110% da meta e pelo menos 90% da proteína. Atividades não contam.`,dir:`<span class="tg${n===pl.refeicoes.length?' bo_':''}">${n} de ${pl.refeicoes.length}</span>`})}
  ${cx('Consumo do dia',`<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">${an('Calorias',t.kcal,m.kcal,'')}${an('Proteína',t.p,m.p,'g')}</div>${hb([{n:'Carbo',v:`${n0(t.c)} de ${n0(m.c)} g`,p:t.c/m.c},{n:'Gordura',v:`${n0(t.g)} de ${n0(m.g)} g`,p:t.g/m.g}])}<p class="ft" style="margin-top:12px"><span>${CAP(faixaK)}. Gasto estimado: ${n0(BO.gasto(kg,perfil))} kcal</span></p>`)}
  ${cx('Histórico diário',`<div class="fl">${seg('hM',[['kcal','Calorias'],['p','Proteína']],mk,'O que mostrar')}</div>${g}`,{cls:'w2',q:`${mk==='kcal'?'A faixa mostra a meta de calorias do dia':'A linha mostra a proteína mínima do dia'}. Clique em um dia para abrir.`,dir:seg('hN',[[14,'14 dias'],[30,'30']],nd,'Quantos dias')})}
  ${cx('Calendário da dieta',calDieta(),{q:'Cada linha é uma semana. Cor cheia: dieta fechada. Cor clara: parte das refeições. Ponto: dia com treino.',sub:`<b>${UI.pl(seq,'dia','dias')}</b> em sequência, recorde ${rec}`})}</div>`;
}
/* janela da refeição: o que tem nela, com os macros */
function janRef(a){
  const[d,id]=a.split('|');
  UI.abre({g:'cor',t:()=>esc(vig(d).plano.refeicoes.find(r=>r.id===id).nome),s:()=>{const r=vig(d).plano.refeicoes.find(r=>r.id===id),e=(dias[d]||{}).ref?.[id];return esc(r.hora)+(e&&e.troca?', trocou por '+esc(e.troca):'')},
    h:()=>{const its=itensDe(dias[d]||{},vig(d).plano.refeicoes.find(r=>r.id===id)),s=BO.soma(its);return kpis([['Calorias',n0(kcalDe(its))],['Proteína',n0(s.p)+' g'],['Carbo',n0(s.c)+' g'],['Gordura',n0(s.g)+' g']])+ls(its.map(i=>li('',esc(i.n),`${n1(i.p)} g de proteína, ${n1(i.c)} de carbo, ${n1(i.g)} de gordura`,n0(BO.kcal(i))+' kcal')))+'<p class="nota">Para trocar um alimento, informe ao Claude.</p>'},
    pe:()=>{const on=!!(dias[d]||{}).ref?.[id]?.ok;return `<button class="btn ${on?'':'cheio'}" data-f="refJan" data-a="${esc(a)}">${on?'Desmarcar':'Comi'}</button>`}});
}
function janTreino(d){
  UI.abre({g:'cor',t:'Tipo de treino',s:d===hojeISO()?'é possível marcar mais de um por dia':dtxt(d),h:()=>{const tr=(dias[d]||{}).treinos||[];return `<div class="chips">${Object.entries(BO.TIPOS).map(([k,l])=>`<button class="chp" data-f="poeTreino" data-a="${d}|${k}">${l}</button>`).join('')}<button class="chp" data-f="poeTreino" data-a="${d}|">Outro</button></div>${tr.length?'<h3>Marcados</h3>'+ls(tr.map((t,i)=>li('',esc(BO.nomeTipo(t)),'',`<button class="btn perigo" data-f="tiraTreino" data-a="${d}|${i}">Tirar</button>`))):''}`}});
}

/* VO2 no tempo: o histórico da Garmin, com a casa decimal, mais os que ele mandou. O relógio mostra inteiro (49,3 vira 49):
   número mandado igual ao arredondado da última medição é a mesma medição e não entra de novo. Troféu olha só os que ele mandou */
const serieVo2=()=>{const g=Relogio.vo2(),m=Object.fromEntries(g.map(x=>[x.data,x]));vo2.forEach(x=>{const u=g.filter(y=>y.data<=x.data).pop();if(u&&Math.round(u.v.vo2)===+x.valor)return;m[x.data]={data:x.data,v:{vo2:+x.valor}}});return BO.ordena(Object.values(m))};
/* as medidas da última medição contra a anterior de cada uma: quantas foram pro lado bom e pro ruim */
function saldoMedidas(){
  const o=BO.ordena(meds),u=o[o.length-1];let ok=0,ru=0;if(!u)return null;
  BO.MED.forEach(([k,,dir])=>{const a=val(k);if(!dir||!a||a.m!==u||!a.dv)return;a.dv*dir>0?ok++:ru++});return{ok,ru};
}

/* treinos de um dia: os marcados no app ou os gravados pelo relógio, sem caminhada */
const treinosDia=(d,rel=Relogio.treinos())=>Math.max(((dias[d]||{}).treinos||[]).length,rel.filter(x=>x.dia===d&&x.nome!=='Caminhada').length);
/* o que o Resumo e a Atividade da Saúde precisam daqui */
function ultimoTreino(){
  const r=Relogio.treinos().find(x=>x.nome!=='Caminhada'),d=Object.keys(dias).filter(k=>(dias[k].treinos||[]).length).sort().pop();
  return d&&(!r||d>=r.dia)?{d,nome:BO.nomeTipo(dias[d].treinos[dias[d].treinos.length-1])}:r?{d:r.dia,nome:r.nome}:null;
}
const refeicoes=d=>{const p=vig(d).plano;return{n:BO.marcadas(dias[d]||{},p),de:p.refeicoes.length}};
function resumoMedidas(){
  const o=BO.ordena(meds),u=o[o.length-1];if(!u)return null;const sh=BO.shapeAtual(meds);
  return{l:[['cintura','Cintura'],['abdomen','Abdômen'],['ombro','Ombro'],['bracoCD','Braço contraído'],['coxaD','Coxa'],['pantD','Panturrilha']].map(([k,n])=>({n,dir:LBL[k][1],...val(k)})).filter(x=>x.v),shape:sh?n3(sh.valor):'',quando:rotM(u),prox:BO.proximas(meds,pesos,hojeISO()).medir};
}
const grafVo2=()=>{const l=serieVo2().filter(x=>x.data>=BO.soma1(hojeISO(),-365));return l.length?grafMed([['vo2','']],{src:l,un:'',alt:190,metas:[{v:54,t:'meta 54'}]}):UI.vz('Nenhum VO2 registrado nos últimos 12 meses.')};

/* ── Treino ── */
/* o alto da página: VO2, treinos e séries em 30 dias contra os 30 anteriores, e o saldo das medidas */
function treinoCima(h,rel,w8){
  const v=serieVo2(),a=v[v.length-1],b=v[v.length-2],M=saldoMedidas(),dia=n=>BO.soma1(h,-n);
  const tr=(de,n)=>{let t=0;for(let i=de;i<de+n;i++)t+=treinosDia(dia(i),rel);return t};
  const sr=de=>Object.values(BO.seriesMusc(treino,exs,dia(de+29),dia(de))).reduce((p,q)=>p+q,0),s1=sr(0),s0=sr(30),ini=Object.keys(treino).sort()[0];
  return kpis([['VO2 máx.',a?n1(a.v.vo2):'-',a?'':'sem registro',{f:'missao',a:'vo2',s:UI.mini(v.slice(-12).map(x=>x.v.vo2)),d:a&&b?UI.delta(a.v.vo2,b.v.vo2,{f:x=>n1(x)+(x<2?' ponto':' pontos'),com:'que em '+rotM(b)}):''}],
    ['Treinos em 30 dias',tr(0,30),'',{s:UI.mini([7,6,5,4,3,2,1,0].map(i=>tr(i*7,7))),d:UI.delta(tr(0,30),tr(30,30),{f:x=>UI.pl(x,'treino','treinos')}),q:'Treinos marcados no app ou gravados pelo relógio, sem contar caminhada.'}],
    ['Séries em 30 dias',n1(s1),s0?'':ini?'registradas desde '+dtxt(ini):'',{s:s0?UI.mini(w8.map(x=>x.v)):'',d:s0?UI.delta(s1,s0,{f:n1}):'',q:'A mesma conta de Séries por semana: cada série vale para todos os músculos que trabalha, e o secundário conta meia.'}],
    ['Saldo das medidas',M?(M.ok>M.ru?'+':M.ok<M.ru?'−':'')+UI.pl(Math.abs(M.ok-M.ru),'ponto','pontos'):'-',M?`<i class="pos">${M.ok} ${M.ok===1?'melhorou':'melhoraram'}</i>, <i class="${M.ru?'neg':''}">${M.ru} ${M.ru===1?'piorou':'pioraram'}</i>`:'sem medição',{cls:'sdm',q:'Medidas que melhoraram menos as que pioraram, da última medição contra a anterior. Cintura e abdômen melhoram quando diminuem. Quadril não conta.'}]]);
}
const nomeMusc=k=>(BO.MUSC.find(m=>m[0]===k)||[k,k])[1];
function vTreino(){
  const h=hojeISO(),M=metasTr(),sem=UI.s('tM','semana')==='semana',s0=BO.segunda(h);
  let de,ate,per,div=1;
  if(sem){de=BO.soma1(s0,7*trOff);ate=BO.soma1(de,6);per=trOff===0?'Esta semana':dtxt(de)+' a '+dtxt(ate)}
  else{const b=new Date();b.setDate(1);b.setMonth(b.getMonth()+trOff);const y=b.getFullYear(),mo=b.getMonth();de=BO.iso(new Date(y,mo,1));ate=BO.iso(new Date(y,mo+1,0));per=CAP(MS[mo])+' '+y;div=Math.max(1,(BO.entre(de,ate<h?ate:h)+1)/7)}
  const aberta=ate>=h,s=BO.seriesMusc(treino,exs,de,ate),tot=Object.values(s).reduce((a,v)=>a+v,0),okM=BO.MUSC.filter(([k])=>(s[k]||0)/div>=M[k][0]).length;
  const ford=UI.s('tO','falta'),mus=BO.MUSC.map(([k,nome])=>{const v=s[k]||0,w=v/div,[mn,mx]=M[k];return{k,nome,v,w,mn,mx,f:Math.max(0,mn-w)}});if(ford==='falta')mus.sort((a,b)=>b.f-a.f);
  const S=Math.max(...mus.map(x=>Math.max(x.mx,x.w)))*1.03;
  const cMus=hb(mus.map(x=>({n:x.nome,sub:x.w<x.mn?`${aberta&&sem?'faltam':sem?'faltaram':'média de'} ${n1(sem?x.f:x.w)}${sem?'':' por semana'}`:x.w<=x.mx?'na faixa':n1(x.w-x.mx)+' acima da faixa',v:n1(x.v),p:x.w/S,fx:[x.mn/S,x.mx/S],t:x.mn/S,f:'musculo',a:x.k,cls:x.w<x.mn?'so':x.w>x.mx?'ng':''})));
  const sg=BO.sugestoes(treino,exs,M,h),ha=d=>{const n=BO.entre(d,h);return n===0?'hoje':n===1?'ontem':'há '+n+' dias'};
  const lista=Object.entries(exs).map(([id,e])=>({id,e,ses:BO.sessoes(treino,id)})).filter(x=>x.ses.length).sort((a,b)=>a.ses[a.ses.length-1].data<b.ses[b.ses.length-1].data?1:-1),sobe=lista.filter(x=>BO.progressao(x.ses,x.e).tipo==='sobe').length;
  const eF=UI.s('eF','todos'),vis=eF==='sobe'?lista.filter(x=>BO.progressao(x.ses,x.e).tipo==='sobe'):lista;
  /* 8 semanas de séries */
  const w8=[-7,-6,-5,-4,-3,-2,-1,0].map(n=>{const a=BO.soma1(s0,7*n),v=Object.values(BO.seriesMusc(treino,exs,a,BO.soma1(a,6))).reduce((p,q)=>p+q,0);return{n,a,v}});
  const notas=Object.keys(treino).sort().reverse().flatMap(d=>(treino[d].notas||[]).map(n=>[d,n])),rel=Relogio.pronto()?Relogio.treinos():[],nN=UI.s('nN','')==='1'?99:3;
  const tit=okM===BO.MUSC.length?`Todos os músculos na meta${sem?' semanal':''}`:`${okM} de ${BO.MUSC.length} músculos na meta${sem?' semanal':''}`;
  return hl(tit,sg.livres.length?`Prioridade: ${sg.livres.slice(0,3).map(m=>m.nome.toLowerCase()).join(', ')}.`:sg.faltando?'Músculos pendentes em descanso.':'Semana completa.')+treinoCima(h,rel,w8)+`<div class="gd" style="margin-top:14px">
  ${cx('Séries por músculo',`<div class="fl" style="justify-content:space-between">${seg('tO',[['falta','Mais pendentes'],['corpo','Ordem do corpo']],ford,'Ordem')}<div style="display:flex;align-items:center;gap:4px"><button class="rb" data-f="trAnda" data-a="-1" aria-label="Anterior">${IC.volta}</button><b>${per}</b><button class="rb" data-f="trAnda" data-a="1" aria-label="Próximo" ${trOff>=0?'disabled':''}>${IC.vai}</button></div></div>${cMus}<p class="ft" style="margin-top:14px"><span><b>${n1(tot)}</b> ${tot===1?'série':'séries'} no total</span></p>`,{cls:'w2',q:'Séries feitas por músculo. O traço marca o mínimo da semana e a sombra, a faixa recomendada.',dir:seg('tM',[['semana','Semana'],['mes','Mês']],sem?'semana':'mes','Período')})}
  <div class="pil">${cx('Prioridades de treino',sg.livres.length?ls(sg.livres.map(m=>li('',esc(m.nome),m.ult?'último treino '+ha(m.ult):'sem treino ainda','faltam '+n1(m.falta),{f:'musculo',a:m.k}))):UI.vz(sg.faltando?'Músculos pendentes em descanso.':'Todos os músculos na meta.'),{q:'Músculos com mais séries pendentes, fora os treinados hoje e ontem.'})}
  ${cx('Séries por semana',UI.barras(w8.map(x=>({l:dtxt(x.a),v:x.v,on:sem&&x.n===trOff,f:'trSem',a:x.n,t:`Semana de ${dtxt(x.a)}|${n1(x.v)} séries`})),{alt:80,dens:3,fmt:v=>v?n1(v):''}))}
  ${rel.length?cx('Atividades do Garmin',ls(rel.slice(0,4).map(t=>li('',esc(t.nome),`${dow(t.dia)} ${dtxt(t.dia)}, ${t.min} min${t.km?', '+n1(t.km)+' km':''}`,t.fc?`${t.fc} bpm<small>${n0(t.kcal)} kcal</small>`:n0(t.kcal)+' kcal'))),{q:'Frequência cardíaca média e gasto calórico de cada atividade.'}):''}</div>
  ${cx('Exercícios',(lista.length?`<div class="fl">${seg('eF',[['todos','Todos',lista.length],['sobe','Subir carga',sobe]],eF,'Filtrar')}</div>`:'')+(vis.length&&!UI.cel()?UI.tabela([['Exercício',IC.nome,'nm'],['Último treino',IC.semana,'mu'],['Séries',IC.halter,'mu'],['Próximo',IC.passo_]],vis.map(({id,e,ses})=>{const u=ses[ses.length-1],[sc,tx]=seloTxt(BO.progressao(ses,e));return{f:'exercicio',a:id,c:[`<div><b>${esc(e.nome)}</b></div>`,esc(dsem(u.data)),esc(seriesTxt(u.series)),`<span class="tg ${sc==='sobe'?'bo_':sc==='parado'?'al':''}">${esc(tx)}</span>`]}})):vis.length?ls(vis.map(({id,e,ses})=>{const u=ses[ses.length-1],[sc,tx]=seloTxt(BO.progressao(ses,e));return li('',esc(e.nome),esc(seriesTxt(u.series))+', '+esc(dsem(u.data)),`<span class="tg ${sc==='sobe'?'bo_':sc==='parado'?'al':''}">${esc(tx)}</span>`,{f:'exercicio',a:id})})):UI.vz(lista.length?'Nenhum pronto pra subir ainda.':'Conta o treino pro Claude ("supino 30 kg: 10, 10, 9, 8"), que ele lança.')),{cls:'w2',q:'A carga sobe quando todas as séries chegam ao topo da faixa de repetições.'})}
  ${cx('Anotações',notas.length?ls(notas.slice(0,nN).map(([d,n])=>li(`<span class="k_">${dtxt(d)}</span>`,esc(n))))+(notas.length>3?`<p class="ft"><button class="lk" data-s="nN:${nN===3?1:''}">${nN===3?'Ver as '+notas.length:'Ver menos'}</button></p>`:''):UI.vz('Nenhuma anotação registrada.'),{cls:'st',q:'Dores, limites e sensações registrados nos treinos.'})}</div>`;
}
function janMusc(k){
  const h=hojeISO(),s0=BO.segunda(h);
  UI.abre({g:'cor',t:nomeMusc(k),s:()=>{const[a,b]=metasTr()[k];return `faixa de ${a} a ${b} séries por semana`},h:()=>{
    const w=[-7,-6,-5,-4,-3,-2,-1,0].map(n=>{const a=BO.soma1(s0,7*n);return{a,v:BO.seriesMusc(treino,exs,a,BO.soma1(a,6))[k]||0,n}}),ex=Object.entries(exs).filter(([,e])=>(e.musc||{})[k]).map(([id,e])=>({id,e,ses:BO.sessoes(treino,id)})).filter(x=>x.ses.length);
    return UI.barras(w.map(x=>({l:dtxt(x.a),v:x.v,on:!x.n,t:`Semana de ${dtxt(x.a)}|${n1(x.v)} séries`})),{alt:120,faixa:metasTr()[k],fmt:v=>v?n1(v):''})+'<h3>Exercícios que contam</h3>'+(ex.length?ls(ex.map(x=>li('',esc(x.e.nome),x.e.musc[k]<1?'músculo secundário, cada série vale meia':'músculo principal','',{f:'exercicio',a:x.id}))):UI.vz('Nenhum exercício lançado ainda.'))}});
}
function janEx(id){
  const e=exs[id];if(!e)return;
  UI.abre({g:'cor',t:esc(e.nome),s:Object.entries(e.musc||{}).sort((a,b)=>b[1]-a[1]).map(([k,w])=>nomeMusc(k).toLowerCase()+(w<1?' (meia)':'')).join(', '),h:()=>{
    const ses=BO.sessoes(treino,id),mt=UI.s('xM','forca'),[lo,hi]=e.faixa||[8,12],p=BO.progressao(ses,e),cg=ses.some(x=>BO.cargaDe(x)>0);
    let rc=null;ses.forEach(x=>x.series.forEach(y=>{const k=+y.kg||0,r=+y.r||0;if(!rc||k>rc.kg||(k===rc.kg&&r>rc.r))rc={kg:k,r,d:x.data}}));
    const F={forca:x=>BO.melhor(x),carga:x=>BO.cargaDe(x),vol:x=>x.series.reduce((a,y)=>a+(+y.kg||1)*(+y.r||0),0)},un=mt==='vol'&&!cg?' repetições':cg?' kg':' repetições';
    return kpis([['Próximo treino',p.tipo==='sobe'?(p.de>0?n1(p.kg)+' kg':'põe carga'):p.kg>0?n1(p.kg)+' kg':'corpo',p.tipo==='sobe'?'subiu, bateu o topo em todas':p.tipo==='parado'?'parado há 3 treinos':`busca ${hi} em todas`],['Recorde',rc.kg>0?`${n1(rc.kg)} kg × ${rc.r}`:rc.r+' rep.',dtxt(rc.d)],[cg?'Força estimada':'Melhor série',n1(Math.max(...ses.map(BO.melhor)))+(cg?' kg':' rep.'),'a melhor até hoje']])
      +`<div class="fl">${seg('xM',cg?[['forca','Força'],['carga','Carga'],['vol','Volume']]:[['forca','Melhor série'],['vol','Repetições']],mt,'O que mostrar')}</div>`+UI.barras(ses.slice(-10).map((x,i,l)=>({l:dtxt(x.data),v:F[mt](x),on:i===l.length-1,t:`${dsem(x.data)}|${n1(F[mt](x))}${un}|${seriesTxt(x.series)}`})),{alt:120,fmt:n1})
      +'<h3>Treinos</h3>'+ls(ses.slice(-6).reverse().map(x=>li('',esc(seriesTxt(x.series)),'',`<span class="dl">${esc(dsem(x.data))}</span>`)))+`<p class="nota">Faixa de ${lo} a ${hi} repetições, sobe ${n1(e.passo||2.5)} kg por vez.</p>`}});
}

/* ── Medidas ── */
const GR={tronco:'Ombro, tórax e cintura',bracoD:'Braço',antD:'Antebraço',coxaD:'Coxa',pantD:'Panturrilha'},GN={bracoE:'bracoD',antE:'antD',coxaE:'coxaD',pantE:'pantD'};
const serieDe=k=>BO.ordena(meds).filter(m=>m.v&&typeof m.v[k]==='number');
const val=k=>{const v=serieDe(k);if(!v.length)return null;const a=v[v.length-1],b=v[v.length-2];return{v:a.v[k],dv:b?a.v[k]-b.v[k]:0,m:a}};
/* linha no tempo de uma ou duas medidas (lado direito e esquerdo) */
function grafMed(ks,{alt=170,src,un=' cm',metas=[]}={}){
  const l=(src||BO.ordena(meds)).filter(m=>ks.some(([k])=>m.v&&typeof m.v[k]==='number'));if(!l.length)return UI.vz('Sem medida dessa parte ainda.');
  const tm=m=>new Date(m.data+'T12:00').getTime(),a=tm(l[0]),b=tm(l[l.length-1]),xs=l.map(m=>b>a?.04+(tm(m)-a)/(b-a)*.92:.5),COR2=['var(--c)','var(--lar)'];
  const vs=l.flatMap(m=>ks.map(([k])=>m.v[k]).filter(v=>typeof v==='number')).concat(metas.map(m=>m.v)),lo=Math.min(...vs),hi=Math.max(...vs),f=Math.max(1,(hi-lo)*.15);
  const rot=[];let u=-1;l.forEach((m,i)=>{if(xs[i]-u>(UI.cel()?.24:.15)){rot.push([xs[i],esc(rotM(m))]);u=xs[i]}});
  return UI.linha({xs,rot,alt,min:Math.floor(lo-f),max:Math.ceil(hi+f),ticks:4,metas,fmt:n1,series:ks.map(([k],i)=>({c:COR2[i],v:l.map(m=>typeof m.v[k]==='number'?m.v[k]:null)})),pontos:ks.flatMap(([k],i)=>l.map((m,j)=>typeof m.v[k]==='number'?{x:xs[j],v:m.v[k],c:COR2[i]}:null).filter(Boolean)),
    dica:i=>esc(rotM(l[i]))+UI.d2(ks.filter(([k])=>typeof l[i].v[k]==='number').map(([k,n])=>[n||'',n1(l[i].v[k])+un]))});
}
const rotM=m=>m.rotulo||dtxt(m.data)+'/'+m.data.slice(2,4);
const OPS={tronco:[['ombro','Ombro'],['cintura','Cintura'],['abdomen','Abdômen'],['torax','Tórax'],['quadril','Quadril'],['ombroFrente','Ombro frente']],bracoD:[['relax','Relaxado'],['contr','Contraído']]};
function grafParte(){
  const p=GN[parte]||parte,op=OPS[p],esc_=op?UI.s('p_'+p,op[0][0]):'';
  const ks=p==='tronco'?[[esc_,'']]:p==='bracoD'?(esc_==='contr'?[['bracoCD','direito'],['bracoCE','esquerdo']]:[['bracoD','direito'],['bracoE','esquerdo']]):[[p,'direito'],[p.replace('D','E'),'esquerdo']];
  return(op?`<div class="fl">${seg('p_'+p,op,esc_,'Medida')}</div>`:'')+grafMed(ks)+(ks.length>1?'<div class="lg"><span><i class="li_"></i>Direito</span><span><i class="li_" style="--k2:var(--lar)"></i>Esquerdo</span></div>':'');
}
function vMedidas(){
  const o=BO.ordena(meds),ult=o[o.length-1],sh=BO.shapeAtual(meds),L=sh&&BO.shapeLevel(sh.valor),p0=GN[parte]||parte;
  const slot=(l,k,k2,g)=>{const a=val(k),b=k2?val(k2):null,dir=LBL[k][1],dv=a?a.dv:0;return `<button class="slt" data-f="parte" data-a="${g}|${k}" aria-pressed="${p0===g&&(g!=='tronco'||UI.s('p_tronco','ombro')===k)}"><small>${l}</small><b>${a?n1(a.v):'-'}${b?' / '+n1(b.v):''}</b>${dv?`<em class="${dir*dv>0?'pos':dir?'neg':''}">${dlt(dv)}</em>`:''}</button>`};
  let fig=UI.vz('Sem medidas ainda.');
  if(ult){const cur=BO.corpoEm(meds,ult.data),f=BO.formas(cur,cur.ombro?'volta':'frente');
    fig=`<svg viewBox="0 0 200 345" role="img" aria-label="Boneco com as medidas de ${esc(rotM(ult))}"><style>.pt_{fill:color-mix(in srgb,var(--c) 14%,var(--card));stroke:var(--c);stroke-width:1.4}.pt_[data-g^="${p0.replace(/D$/,'')}"]{fill:color-mix(in srgb,var(--c) 42%,var(--card))}</style>${boneco(f,'pt').replace(/class="pt"/g,'class="pt_"').replace(/data-g="(\w+)"/g,(_,g)=>`data-g="${g}" data-f="parte" data-a="${GN[g]||g}|"`)}</svg>`}
  const c40=Math.max(0,...meds.map(BO.bracoC).filter(Boolean)),vs=serieVo2(),v2=vs.length?vs[vs.length-1].v.vo2:0,h=hojeISO();
  let corr=0;for(let d=BO.segunda(h);d<=h;d=BO.soma1(d,1))corr+=((dias[d]||{}).treinos||[]).filter(t=>t==='corrida').length;
  const ms=[{n:'Road to 1.618',v:sh?n3(sh.valor):'-',p:sh?(sh.valor-1.2)/(1.618-1.2):0,sub:sh?`level ${L.n}, faltam ${n1(Math.max(0,sh.med.v.cintura*1.618-sh.med.v.ombro))} cm de ombro`:'sem medição de ombro e cintura',f:'missao',a:'shape'},{n:'Road to 40',v:c40?n1(c40)+' cm':'-',p:(c40-30)/10,sub:c40?`faltam ${n1(Math.max(0,40-c40))} cm no braço contraído`:'sem medição do braço contraído',f:'missao',a:'braco'},{n:'VO2 Elite',v:v2?n1(v2):'-',p:(v2-40)/14,sub:v2?(v2>=54?'nível superior atingido':`faltam ${n1(54-v2)} para o nível superior`):'sem registro',f:'missao',a:'vo2'}];
  const prox=BO.proximas(meds,pesos,h),ps=pesos.slice().sort((a,b)=>a.data<b.data?1:-1),up=ps[0],em=n=>n===0?'hoje':'em '+UI.pl(n,'dia','dias');
  const pg=ps.length>1?grafMed([['kg','']],{alt:110,un:' kg',src:ps.slice().reverse().map(p=>({data:p.data,v:{kg:p.kg}}))}):'';
  return hl(sh?`Shape: ${n3(sh.valor)}, meta 1,618`:'Nenhuma medição de shape',ult?`Última medição: ${esc(rotM(ult))}. Próxima ${em(prox.medir)}, pesagem ${em(prox.pesar)}.`:'')+(BO.alertaCintura(meds)?'<div class="av"><span>A cintura subiu nas duas últimas medições. Recomendação: rever as calorias.</span></div>':'')+`<div class="gd">
  ${cx('Medidas atuais',`<div class="corpoG"><div>${slot('Ombro','ombro','ombroFrente','tronco')}${slot('Tórax','torax',null,'tronco')}${slot('Cintura','cintura',null,'tronco')}${slot('Abdômen','abdomen',null,'tronco')}${slot('Quadril','quadril',null,'tronco')}</div><div class="fig">${fig}</div><div>${slot('Braço dir. / esq.','bracoD','bracoE','bracoD')}${slot('Contraído','bracoCD','bracoCE','bracoD')}${slot('Antebraço','antD','antE','antD')}${slot('Coxa','coxaD','coxaE','coxaD')}${slot('Panturrilha','pantD','pantE','pantD')}</div></div>`,{cls:'w2',q:'Valores em cm. Ombro: volta / frente. Braços e pernas: direito / esquerdo. Clique em uma parte para ver a evolução.'})}
  <div class="pil">${cx('Missões',hb(ms),{q:'Progresso até cada meta. Clique em uma missão para ver o histórico.'})}
  ${cx('Peso',`<div class="pz"><b class="vv">${up?n1(up.kg)+' kg':'-'}</b><span class="dl">${up?'em '+dtxt(up.data):''}</span></div>${pg}`,{dir:'<button class="btn" data-f="peso">Registrar</button>'})}</div>
  ${cx('Evolução: '+GR[p0].toLowerCase(),grafParte(),{cls:'w2',dir:'<button class="btn" data-f="tabMed">Ver tabela</button>'})}
  ${cx('Corrida semanal',`<p class="nota">10 min de trote, 4 tiros de 4 min forte com 3 min de trote entre eles, 5 min de desaquecimento. Uma por semana até a volta do futebol.</p>`,{dir:`<span class="tg${corr?' bo_':''}">${corr?'feita':'pendente'}</span>`,cls:'st'})}</div>`;
}
function tabMed(){
  const o=BO.ordena(meds),cols=o.slice(-6),rows=BO.MED.filter(([k])=>cols.some(m=>m.v&&typeof m.v[k]==='number'));
  return `<div class="tb_"><table><thead><tr><th>Medida</th>${cols.map(m=>`<th>${esc(rotM(m))}</th>`).join('')}</tr></thead><tbody>${rows.map(([k,l,dir])=>{let a=null;return `<tr><td>${esc(l)}</td>${cols.map(m=>{const v=m.v&&m.v[k];if(typeof v!=='number')return '<td>-</td>';const dv=a!=null?v-a:0;a=v;return `<td>${n1(v)}${dv?`<small class="${dir*dv>0?'pos':dir?'neg':''}">${dlt(dv)}</small>`:''}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div><p class="nota" style="margin-top:12px">Verde é o lado bom da meta: subir em tudo, menos cintura e abdômen. As de 2023 e 2024 são do mês, e a de 2025 é do ano, sem mês.</p>`;
}
function janMissao(k){
  const o=BO.ordena(meds);
  if(k==='shape')return UI.abre({g:'cor',t:'Road to 1.618',s:'volta do ombro dividida pela cintura',h:()=>{const sh=BO.shapeAtual(meds);if(!sh)return UI.vz('Nenhuma medição de ombro e cintura.');const L=BO.shapeLevel(sh.valor),c=sh.med.v.cintura,b=sh.med.v.ombro,l=o.filter(m=>m.v&&m.v.ombro&&m.v.cintura).map(m=>({...m,v:{s:m.v.ombro/m.v.cintura}}));
    return kpis([['Atual',n3(sh.valor),'level '+L.n],['Próximo level',n2(L.meta)],['Meta','1,618']])+UI.barras(l.map((m,i)=>({l:esc(rotM(m)),v:m.v.s,on:i===l.length-1,t:`${rotM(m)}|${n3(m.v.s)}`})),{alt:130,min:1.2,max:1.65,meta:1.618,fmt:n2})+'<h3>Para atingir a meta</h3>'+ls([li('','Mantendo a cintura em '+n1(c),'','ombro de '+n1(c*1.618)),li('','Mantendo o ombro em '+n1(b),'','cintura de '+n1(b/1.618))])}});
  if(k==='braco')return UI.abre({g:'cor',t:'Road to 40',s:'braço contraído, em cm',h:()=>grafMed([['bracoCD','direito'],['bracoCE','esquerdo']],{metas:[{v:40,t:'40 cm'}]})+'<div class="lg"><span><i class="li_"></i>Direito</span><span><i class="li_" style="--k2:var(--lar)"></i>Esquerdo</span></div>'});
  const vs=serieVo2();
  UI.abre({g:'cor',t:'VO2 Elite',s:'medições do Garmin, com a meta de 54',h:()=>(vs.length?grafMed([['vo2','']],{src:vs,un:'',metas:[{v:54,t:'Superior, 54'}]}):UI.vz('Nenhum VO2 registrado.'))+'<h3>Pra 30 a 39 anos</h3>'+ls([['Bom',44],['Excelente',48.3],['Superior',54]].map(([n,v])=>{const x=vs.length?vs[vs.length-1].v.vo2:0;return li(`<span class="tg${x>=v?' bo_':''}">${x>=v?'feito':'falta '+n1(v-x)}</span>`,n,'',n1(v))}))});
}

/* ── Rewards ── */
function vRewards(){
  const cq=BO.conquistas(st()),N=BO.nivel(cq),m=meta(),h=hojeISO(),nv=+UI.s('nv'+N.i,N.i),prox=BO.NIVEIS[N.i+1],l=cq.filter(c=>c.nivel===nv),falta=N.total-N.feitos;
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+calOff);const y=base.getFullYear(),mo=base.getMonth(),nd=new Date(y,mo+1,0).getDate();
  let cel=['D','S','T','Q','Q','S','S'].map(d=>`<span>${d}</span>`).join('')+'<b class="x"></b>'.repeat(new Date(y,mo,1).getDay()),fe=0;
  for(let d=1;d<=nd;d++){const k=BO.iso(new Date(y,mo,d)),dd=dias[k],f=BO.fechadoEm(dias,k,hist,plano,m),p=dd&&BO.marcadas(dd,vig(k).plano)>0;if(f)fe++;cel+=`<b class="${k>h?'fu':f?'f':p?'p':''}${k===h?' h':''}">${d}</b>`}
  /* os que estão mais perto: quem tem número no progresso ("3 de 5"), pela fração feita */
  const fr=c=>{const q=/^([\d.,]+) de ([\d.,]+)/.exec(c.prog||'');if(!q)return 0;const x=v=>+v.replace(/\./g,'').replace(',','.');return Math.min(1,x(q[1])/x(q[2]))};
  const perto=cq.filter(c=>!c.ok).map(c=>({c,p:fr(c)})).filter(x=>x.p>0).sort((a,b)=>a.c.nivel-b.c.nivel||b.p-a.p).slice(0,5),rec=BO.recordes(meds);
  return hl(N.fim?'Todos os troféus':`Nível ${N.nome}: ${N.feitos} de ${N.total} troféus`,`${N.todos} de ${N.de} no total.${prox?` Próximo nível: ${prox}.`:''}`)+`<div class="gd">
  <div class="pil w2">${cx('Níveis',`<div class="nvs">${BO.NIVEIS.map((n,i)=>{const q=cq.filter(c=>c.nivel===i),f=q.filter(c=>c.ok).length;return `<button data-s="nv${N.i}:${i}" aria-pressed="${i===nv}" class="${f?'':'of'}">${i?`<u aria-hidden="true">${IC.vai}</u>`:''}${CUP(i)}${n}${prog(f/q.length)}<span>${f} de ${q.length}</span></button>`}).join('')}</div><h3 style="margin:16px 0 10px">Troféus do ${BO.NIVEIS[nv]}</h3><div class="tro">${l.slice().sort((a,b)=>b.ok-a.ok).map(c=>`<div class="${c.ok?(novosTela.includes(c.id)?'nv_':''):'of'}">${CUP(nv)}<b>${esc(c.nome)}</b><small>${novosTela.includes(c.id)?'novo':c.ok?'conquistado':esc(c.prog)}</small></div>`).join('')}</div>`,{q:'Troféus conquistados em cada nível. Clique em um nível para ver a lista.'})}
  ${cx('Recordes do corpo',`<div class="rcs">${BO.MED.filter(([k])=>rec[k]).map(([k,l])=>{const r=String(rec[k].rotulo);return `<div><span>${esc(l)}<small>${r.length===10?dtxt(r)+'/'+r.slice(2,4):esc(r)}</small></span><b>${n1(rec[k].v)}</b></div>`}).join('')}</div>`,{q:'Melhor marca de cada medida, em cm: a maior, exceto cintura e abdômen, em que vale a menor.'})}</div>
  <div class="pil">${perto.length?cx('Próximos troféus',hb(perto.map(({c,p})=>({n:esc(c.nome),v:`<span class="dl">${esc(c.prog)}</span>`,p})))):''}
  ${cx(`${CAP(MS[mo])} ${y}`,`<div class="cal">${cel}</div><p class="ft" style="margin-top:12px"><span><b>${fe}</b> ${fe===1?'dia fechado':'dias fechados'}</span><span>Tom claro: dieta parcial</span></p>`,{dir:`<button class="rb" data-f="calAnda" data-a="-1" aria-label="Mês anterior">${IC.volta}</button><button class="rb" data-f="calAnda" data-a="1" aria-label="Próximo mês" ${calOff>=0?'disabled':''}>${IC.vai}</button>`})}</div></div>`;
}
/* ── o que cada clique faz ── */
UI.faz('ref',id=>marca(sel,id));UI.faz('refHoje',id=>marca(hojeISO(),id));UI.faz('refJan',a=>marca(...a.split('|')));UI.faz('refeicao',janRef);
const marca=(d,id)=>salvaDia(d,x=>{const r=x.ref[id]||{};r.ok=!r.ok;if(!r.ok){delete r.itens;delete r.troca}x.ref[id]=r});
UI.faz('hab',k=>salvaDia(sel,d=>{d[k]=!d[k]}));UI.faz('habHoje',k=>salvaDia(hojeISO(),d=>{d[k]=!d[k]}));UI.faz('tipoTreino',()=>janTreino(sel));UI.faz('treinoHoje',()=>janTreino(hojeISO()));
UI.faz('poeTreino',a=>{let[d,t]=a.split('|');if(!t){t=(prompt('Qual treino?')||'').trim().toLowerCase();if(!t)return}UI.fecha();salvaDia(d,x=>{x.treinos=(x.treinos||[]).concat(t)})});
UI.faz('tiraTreino',a=>{const[d,i]=a.split('|');salvaDia(d,x=>{x.treinos=(x.treinos||[]).filter((_,j)=>j!==+i)})});
UI.faz('dia',d=>{sel=d;App.agora()});UI.faz('diaAnda',n=>{const d=BO.soma1(sel,+n);if(d<=hojeISO())sel=d;App.agora()});
UI.faz('trAnda',n=>{trOff=Math.min(0,trOff+ +n);App.agora()});UI.faz('trSem',n=>{UI.S.tM='semana';trOff=+n;App.agora()});UI.faz('calAnda',n=>{calOff=Math.min(0,calOff+ +n);App.agora()});
UI.faz('musculo',janMusc);UI.faz('exercicio',janEx);UI.faz('missao',janMissao);UI.faz('peso',()=>peso());
UI.faz('parte',a=>{const[g,k]=a.split('|');parte=g;UI.guarda('parte',g);if(g==='tronco'&&k)UI.S.p_tronco=k;if(g==='bracoD'&&k)UI.S.p_bracoD=/C[DE]$/.test(k)?'contr':'relax';App.agora()});
UI.faz('tabMed',()=>UI.abre({g:'cor',t:'Todas as medidas',s:'em cm',h:tabMed}));

/* Gravar o dia: monta o documento a partir do último que chegou do banco */
async function salvaDia(q,fn){
  const novo=JSON.parse(JSON.stringify(dias[q]||{ref:{}}));novo.ref=novo.ref||{};
  fn(novo);dias[q]=novo;muda();UI.refaz();
  if(!db)return;
  try{await db.doc('dias/'+q).set(novo)}catch(e){App.erro('Não salvou ('+(e&&e.code||'erro')+'). Tenta de novo.')}
}
/* mudou dado do corpo: redesenha e vê se saiu troféu novo */
function muda(){App.pinta();clearTimeout(rwTimer);rwTimer=setTimeout(confere,0)}
/* Troféu novo: abre a tela de conquista uma vez (anim) e deixa a bolinha no Rewards até abrir a aba (vistos).
   Fica no banco, então o que foi visto no iPhone não aparece de novo no Mac. */
function salvaRw(){if(!db)return;db.doc('config/rewards').set(rw).catch(()=>{})}
function confere(){
  if(!pronto()||!rwOk||!Relogio.passos())return;
  const cq=BO.conquistas(st()),ganhos=cq.filter(c=>c.ok).map(c=>c.id);
  rw.anim=rw.anim||[];rw.vistos=rw.vistos||[];
  if(tab()==='rewards'){const nv=ganhos.filter(id=>!rw.vistos.includes(id));if(nv.length){novosTela=novosTela.concat(nv);rw.vistos=ganhos.slice();salvaRw();App.pinta();return}}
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

async function salvaPeso(inp){
  const kg=parseFloat(String(inp.value).replace(',','.'));
  if(!(kg>30&&kg<250)){inp.value='';inp.placeholder='Peso inválido, tenta de novo';return false}
  inp.blur();
  const h=hojeISO();pesos=pesos.filter(p=>p.data!==h).concat({data:h,kg});muda();
  try{await db.doc('pesos/'+h).set({data:h,kg})}catch(err){App.erro('Não salvou o peso ('+(err&&err.code||'erro')+').')}
  return true;
}
document.addEventListener('submit',async e=>{
  if(e.target.id==='fpeso2'){e.preventDefault();if(await salvaPeso($('kg2')))$('dpeso').close()}
});

const banco=fazBanco('body_docs');
function liga(){
  db=banco.db;banco.aoVivo();
  const fail=e=>App.erro('Erro ao ler o banco ('+(e&&e.code||'erro')+').');
  const lista=s=>s.docs.map(d=>Object.assign({id:d.id},d.data())),mapa=s=>Object.fromEntries(s.docs.map(d=>[d.id,d.data()])),doc=s=>s.exists?s.data():null;
  db.doc('config/perfil').onSnapshot(s=>{ok=true;perfil=doc(s);muda()},fail);
  db.doc('plano/padrao').onSnapshot(s=>{plano=doc(s);muda()},fail);
  db.doc('config/historico').onSnapshot(s=>{hist=doc(s);muda()},fail);
  db.collection('dias').onSnapshot(s=>{dias=mapa(s);muda()},fail);
  db.collection('medidas').onSnapshot(s=>{meds=lista(s);muda()},fail);
  db.collection('pesos').onSnapshot(s=>{pesos=lista(s);muda()},fail);
  db.collection('vo2').onSnapshot(s=>{vo2=lista(s);muda()},fail);
  db.collection('treino').onSnapshot(s=>{treino=mapa(s);muda()},fail);
  db.collection('exercicios').onSnapshot(s=>{exs=mapa(s);muda()},fail);
  db.doc('config/treino').onSnapshot(s=>{cfgTreino=doc(s);muda()},fail);
  db.doc('frases/lista').onSnapshot(s=>{frases=s.exists&&Array.isArray(s.data().frases)?s.data().frases:[]},fail);
  db.doc('config/rewards').onSnapshot(s=>{rw=doc(s)||{anim:[],vistos:[]};rwOk=true;muda()},fail);
}
const VISTA={hoje:vHoje,treino:vTreino,medidas:vMedidas,rewards:vRewards};
const peso=()=>{$('kg2').value='';$('kg2').placeholder='ex.: 88,4';$('dpeso').showModal()};
return{treinosDia,ultimoTreino,refeicoes,resumoMedidas,grafVo2,vo2:serieVo2,pesos:()=>pesos.slice().sort((a,b)=>a.data<b.data?-1:1),liga,recarrega:()=>banco.recarrega(),pronto,muda,chamada,cardHoje,resumoDia,desde,peso,
  pagina:p=>pronto()?VISTA[p]():ok?'<p class="vz">O plano ainda não foi carregado no banco.</p>':'',
  mostra(p){if(p==='hoje')sel=hojeISO();if(p!=='rewards')novosTela=[];trOff=0;calOff=0;clearTimeout(rwTimer);rwTimer=setTimeout(confere,0)},
  treinar(){janTreino(hojeISO())}};
})();
