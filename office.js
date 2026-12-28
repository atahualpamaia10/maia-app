/* ── Cartões, Salário, Fixos, Road to 1M e Financiamento (veio do Office) ── */
const Office=(()=>{
const MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const TIP={mensal:'Mensais',anual:'Anuais',parcela:'Parcelas',avulso:'Avulsos'};
const f2=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const brl=v=>'R$ '+f2(v);
const fh=v=>{const[a,c]=f2(v).split(',');return a+'<span class="c">,'+c+'</span>'};
const bh=v=>'R$ '+fh(v);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=s=>{s=String(s??'').replace(/R\$|US\$|%|\s/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:NaN};
const nv=v=>v==null||v===''?'':String(v).replace('.',',');
const ym=s=>{const m=/^(\d{4})-(\d{2})$/.exec(s||'');return m?(+m[1])*12+(+m[2]-1):NaN};
const pad=n=>String(n).padStart(2,'0');
const key=(y,m)=>y+'-'+pad(m+1);
const ymTxt=k=>MES[k%12].toLowerCase()+'/'+String(Math.floor(k/12)).slice(2);
const $=id=>document.getElementById(id);
const prox=new Date(new Date().getFullYear(),new Date().getMonth()+1,1),PY=prox.getFullYear(),PM=prox.getMonth();
const TABS=['cartoes','salario','fixos','fin','road'];
let tab='cartoes';
let ano=PY,sel=PM,cad='mensal',ed=null,del=null,pend=false,db=null,ok=false;
let itens=[],fixos=[],cfg={},road=null,modal=false,fin={},extraV=0,salvaX=null,linhas=[1000,5000,10000];
const NC=6,NF=4;

function doMes(y,m){
  const k=y*12+m,out=[];
  for(const it of itens){
    const v=+it.valor||0;
    if(it.tipo==='mensal')out.push({it,v,k:pad(it.dia||0)});
    else if(it.tipo==='anual'&&+it.mes===m+1)out.push({it,v,k:'anual'});
    else if(it.tipo==='parcela'){const a=ym(it.inicio),b=ym(it.fim);if(k>=a&&k<=b)out.push({it,v,k:(k-a+1)+'/'+(b-a+1)})}
    else if(it.tipo==='avulso'&&ym(it.mes)===k)out.push({it,v,k:'1x'});
  }
  return out;
}
const soma=l=>l.reduce((a,x)=>a+x.v,0);
const somaV=l=>l.reduce((a,x)=>a+(+x.valor||0),0);
const manuais=()=>fixos.filter(f=>!f.cartao).sort((a,b)=>(+a.ordem||0)-(+b.ordem||0));
const carregando=t=>ok?t:'Carregando…';
const acts=(col,id)=>`<div class="acts"><button class="btn">Salvar</button><button type="button" class="btn ghost" data-a="cancel">Cancelar</button>${id?`<button type="button" class="btn del${del===col+'/'+id?' sure':''}" data-a="del" data-col="${col}" data-id="${esc(id)}">${del===col+'/'+id?'Confirmar':'Apagar'}</button>`:''}</div>`;
function sal(){
  const o=cfg,usd=+o.usd||0,tar=usd*(+o.tarifa||0)/100,bruto=(usd-tar)*(+o.cambio||0),das=bruto*(+o.imp1||0)/100,darf=+o.imp2||0,ct=+o.contab||0;
  return{o,usd,tar,bruto,das,darf,ct,liq:bruto-ct-das-darf};
}

function campos(t,it){
  it=it||{};
  const nome=`<label class="grow">Nome<input name="nome" required value="${esc(it.nome)}"></label>`,val=`<label>Valor (R$)<input name="valor" class="w2" inputmode="decimal" required value="${esc(nv(it.valor))}"></label>`;
  if(t==='mensal')return nome+`<label>Dia<input name="dia" class="w1" type="number" min="1" max="31" required value="${esc(it.dia)}"></label>`+val;
  if(t==='anual')return nome+`<label>Mês<select name="mes" class="w3">${MESL.map((n,i)=>`<option value="${i+1}"${+it.mes===i+1?' selected':''}>${n}</option>`).join('')}</select></label>`+val;
  if(t==='parcela')return nome+`<label>Parcela (R$)<input name="valor" class="w2" inputmode="decimal" required value="${esc(nv(it.valor))}"></label><label>Primeira<input name="inicio" class="w3" type="month" required value="${esc(it.inicio)}"></label><label>Última<input name="fim" class="w3" type="month" required value="${esc(it.fim)}"></label>`;
  return nome+`<label>Mês<input name="mes" class="w3" type="month" required value="${esc(it.mes||key(ano,sel))}"></label>`+val;
}
const ordem={mensal:i=>+i.dia,anual:i=>+i.mes,parcela:i=>ym(i.fim),avulso:i=>ym(i.mes)};
function linhaItem(i){
  let k='',s='';
  if(i.tipo==='mensal')k=pad(i.dia);
  else if(i.tipo==='anual')k=MES[(+i.mes||1)-1];
  else if(i.tipo==='parcela'){const a=ym(i.inicio),b=ym(i.fim);k=(b-a+1)+'x';s='de '+ymTxt(a)+' a '+ymTxt(b)}
  else k=ymTxt(ym(i.mes));
  return `<div class="it" data-ed="itens/${esc(i.id)}"><span class="k">${esc(k)}</span><span>${esc(i.nome)}${s?`<small>${esc(s)}</small>`:''}</span><span class="v">${fh(i.valor)}</span></div>`;
}

function vCartoes(){
  const rows=MES.map((_,m)=>{const l=doMes(ano,m),by=t=>soma(l.filter(x=>x.it.tipo===t));return{m,mensal:by('mensal'),anual:by('anual'),parcela:by('parcela'),avulso:by('avulso'),tot:soma(l)}});
  const S=f=>rows.reduce((a,r)=>a+r[f],0);
  const l=doMes(ano,sel);
  const lc=itens.filter(i=>i.tipo===cad).sort((a,b)=>ordem[cad](a)-ordem[cad](b)||String(a.nome).localeCompare(b.nome));
  const cnt=t=>itens.filter(i=>i.tipo===t).length;
  const E=full=>full||!modal?ed:null;
  const cadBox=full=>{const e=E(full),ls=full?lc:lc.slice(0,NC);
    return `<div class="card ${full?'msc':'cad'}"><div class="ch"><h2>Cadastro</h2><div class="seg">${Object.entries(TIP).map(([t,n])=>`<button data-cad="${t}" class="${t===cad?'on':''}">${n}<span>${cnt(t)}</span></button>`).join('')}</div></div><div class="list">`+
    (ls.map(i=>e==='itens/'+i.id?`<form class="ed" data-col="itens" data-t="${cad}" data-id="${esc(i.id)}">${campos(cad,i)}${acts('itens',i.id)}</form>`:linhaItem(i)).join('')||`<div class="vazio">${carregando('Nenhum ainda.')}</div>`)+
    (e==='itens/new'?`<form data-col="itens" data-t="${cad}">${campos(cad)}${acts()}</form>`:'')+
    `</div><div class="foot"><button class="add" data-ed="itens/new">+ Adicionar</button>${!full&&lc.length>NC?`<button class="add" data-a="modal">Ver todos (${lc.length})</button>`:''}${cad==='mensal'?`<span>Total por mês <b>${bh(somaV(lc))}</b></span>`:cad==='anual'?`<span>Total por ano <b>${bh(somaV(lc))}</b></span>`:''}</div></div>`};
  const grupos=Object.keys(TIP).map(t=>{const g=l.filter(x=>x.it.tipo===t).sort((a,b)=>t==='mensal'?(+a.it.dia-+b.it.dia):b.v-a.v);if(!g.length)return '';
    return `<div class="gh"><span>${TIP[t]}</span><span>${fh(soma(g))}</span></div>`+g.map(x=>`<div class="it${ed==='itens/'+x.it.id?' sel':''}" data-ed="itens/${esc(x.it.id)}" data-t="${t}"><span class="k">${esc(x.k)}</span><span>${esc(x.it.nome)}</span><span class="v">${fh(x.v)}</span></div>`).join('')}).join('');
  const mensL=l.filter(x=>x.it.tipo==='mensal'),mensQ=mensL.length;
  const linhaF=x=>`<div class="it" data-ed="itens/${esc(x.it.id)}" data-t="${x.it.tipo}" data-modal="1"><span class="k">${esc(x.k)}</span><span>${esc(x.it.nome)}</span><span class="v">${fh(x.v)}</span></div>`;
  const resumo=(mensQ?[{v:soma(mensL),h:`<div class="it" data-a="modal"><span class="k">${mensQ}x</span><span>Mensais<small>assinaturas e serviços</small></span><span class="v">${fh(soma(mensL))}</span></div>`}]:[])
    .concat(l.filter(x=>x.it.tipo!=='mensal').map(x=>({v:x.v,h:linhaF(x)}))).sort((a,b)=>b.v-a.v).map(x=>x.h);
  const fatBox=full=>`<div class="card fat ${full?'msc':'cad'}"><div class="ch"><h2>Fatura de ${MESL[sel]} de ${ano}</h2><div class="ano"><button class="rb" data-mv="-1" aria-label="Mês anterior">‹</button><button class="rb" data-mv="1" aria-label="Próximo mês">›</button></div></div><div class="big">${bh(soma(l))}</div>`+
    (!l.length?`<div class="vazio">${carregando('Nada cai neste mês.')}</div>`:full?grupos:resumo.slice(0,NF).join(''))+
    (!full&&l.length?`<div class="foot"><button class="add" data-a="modal">Ver fatura completa</button></div>`:'')+`</div>`;
  const pop=modal?`<div class="ov"><div class="modal" role="dialog" aria-label="Cadastro e fatura do cartão"><div class="mh"><h2>Cartão</h2><button class="rb" data-a="fecha" aria-label="Fechar">✕</button></div><div class="mgrid">${cadBox(true)}${fatBox(true)}</div></div></div>`:'';
  const mx=Math.max(...rows.map(r=>r.tot),1);
  const bars=`<div class="bars">${rows.map(r=>`<button class="${r.m===sel?'on':''}" data-m="${r.m}" aria-label="${MESL[r.m]}: ${f2(r.tot)}"><em>${Math.round(r.tot).toLocaleString('pt-BR')}</em><i style="height:${(r.tot/mx*78).toFixed(1)}%"></i><span>${MES[r.m]}</span></button>`).join('')}</div>`;
  return pop+`<div class="grid">${cadBox(false)}${fatBox(false)}<div class="card full"><div class="ch"><h2>Fatura de cada mês</h2><span class="sub">Ano <b>${bh(S('tot'))}</b>, média <b>${bh(S('tot')/12)}</b></span></div>${bars}</div></div>`;
}

function vSalario(){
  const{o,usd,tar,bruto,das,darf,ct,liq}=sal();
  const fat=soma(doMes(ano,sel)),fx=somaV(manuais()),sobra=liq-fx-fat;
  const pin=(n,l,v)=>`<label>${l}<input name="${n}" inputmode="decimal" value="${esc(nv(v))}"></label>`;
  const us=v=>'US$ '+fh(v);
  return `<div class="grid">`+
  `<div class="card"><div class="ch"><h2>Salário de ${MESL[sel]} de ${ano}</h2></div><ul class="calc">`+
  `<li><span>Recebido na Wise</span><span>${us(usd)}</span></li>`+
  `<li class="m"><span>Tarifa Wise (${nv(o.tarifa||0)}%)</span><span>− ${us(tar)}</span></li>`+
  `<li class="m"><span>Câmbio</span><span>× ${f2(o.cambio)}</span></li>`+
  `<li class="tot"><span>Bruto</span><span>${bh(bruto)}</span></li>`+
  `<li class="m"><span>Contabilidade</span><span>− ${fh(ct)}</span></li>`+
  `<li class="m"><span>DAS (${nv(o.imp1||0)}%)</span><span>− ${fh(das)}</span></li>`+
  `<li class="m"><span>DARF</span><span>− ${fh(darf)}</span></li>`+
  `<li class="tot"><span>Líquido</span><span>${bh(liq)}</span></li>`+
  `<li class="m"><span>Fixos sem cartão e impostos</span><span>− ${fh(fx)}</span></li>`+
  `<li class="m"><span>Fatura de ${MESL[sel]}</span><span>− ${fh(fat)}</span></li>`+
  `<li class="tot"><span>Sobra</span><span class="${sobra<0?'neg':''}">${bh(sobra)}</span></li></ul></div>`+
  `<div class="card"><div class="ch"><h2>Valores de todo mês</h2></div><form class="fgrid" data-col="config" data-id="salario">${pin('usd','Recebido (US$)',o.usd)}${pin('cambio','Câmbio',o.cambio)}${pin('tarifa','Tarifa Wise (%)',o.tarifa)}${pin('contab','Contabilidade (R$)',o.contab)}${pin('imp1','DAS (%)',o.imp1)}${pin('imp2','DARF (R$)',o.imp2)}<div class="acts"><button class="btn">Salvar</button></div></form></div></div>`;
}

/* Fixos: os dele (editáveis) + o que já é fixo no app, calculado sozinho */
function autos(){
  const men=somaV(itens.filter(i=>i.tipo==='mensal')),anu=somaV(itens.filter(i=>i.tipo==='anual'))/12;
  return[
    {g:'Do cartão',nome:'Mensais do cartão',info:'assinaturas',v:men,go:'cartoes',t:'mensal'},
    {g:'Do cartão',nome:'Anuais do cartão',info:'média por mês',v:anu,go:'cartoes',t:'anual'},
  ];
}
function vFixos(){
  const l=manuais(),a=autos(),tm=somaV(l),t=tm+a.reduce((x,y)=>x+y.v,0);
  const form=f=>`<form data-col="fixos"${f?` data-id="${esc(f.id)}"`:''}><label class="grow">Nome<input name="nome" required value="${esc(f&&f.nome)}"></label><label>Valor (R$)<input name="valor" class="w2" inputmode="decimal" required value="${esc(nv(f&&f.valor))}"></label>${acts('fixos',f&&f.id)}</form>`;
  const grp=g=>{const x=a.filter(y=>y.g===g);return `<div class="gh"><span>${g}, automático</span><span>${fh(x.reduce((p,y)=>p+y.v,0))}</span></div>`+x.map(y=>`<div class="li" data-go="${y.go}"${y.t?` data-t="${y.t}"`:''}><span>${esc(y.nome)}</span><span class="info">${esc(y.info)}</span><span class="v">${fh(y.v)}</span></div>`).join('')};
  return `<div class="grid">`+
  `<div class="card"><div class="ch"><h2>Gastos fixos</h2><span class="sub">por mês</span></div><div class="list">`+
  `<div class="gh"><span>Lançados à mão</span><span>${fh(tm)}</span></div>`+
  (l.map(f=>ed==='fixos/'+f.id?form(f):`<div class="li" data-ed="fixos/${esc(f.id)}"><span>${esc(f.nome)}</span><span class="info"></span><span class="v">${fh(f.valor)}</span></div>`).join('')||`<div class="vazio">${carregando('Nenhum ainda.')}</div>`)+
  (ed==='fixos/new'?form():'')+
  `<div class="foot" style="border-top:0;margin:0 0 6px;padding-top:6px"><button class="add" data-ed="fixos/new">+ Adicionar</button></div>`+
  grp('Do cartão')+
  `</div><div class="foot"><span class="sub">Os automáticos mudam na aba Cartões</span><span>Total <b>${bh(t)}</b></span></div></div>`+
  `<div class="card"><div class="ch"><h2>Reservas</h2></div><div class="sub">Total por mês</div><div class="big">${bh(t)}</div><ul class="res">${[3,4,5,6].map(n=>`<li><span>${n} meses</span><b>${bh(t*n)}</b></li>`).join('')}</ul></div></div>`;
}

/* Road to 1M: meta de R$ 1 mi líquido, mês a mês, com IR regressivo aporte por aporte */
const DEF={start:100000,monthly:5000,rate:11},GOAL=1e6,MAXM=600;
const FIELDS=[['start','Valor que tenho','money'],['monthly','Investimento mensal','money'],['rate','Rendimento ao ano, bruto','pct']];
let P={...DEF},salvaT=null;
const money=v=>(v<0?'−':'')+'R$ '+Math.round(Math.abs(v)).toLocaleString('pt-BR');
const curto=v=>{const a=Math.abs(v),f=(x,d)=>x.toLocaleString('pt-BR',{maximumFractionDigits:d});if(a>=1e6)return f(v/1e6,2)+' mi';if(a>=1e3)return f(v/1e3,0)+' mil';return String(Math.round(v))};
const pct=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:2});
const anos=n=>n+(n===1?' ano':' anos');
const T0=new Date(),Y0=T0.getFullYear(),M0=T0.getMonth();
const when=m=>{const k=M0+m;return MES[k%12].toLowerCase()+'/'+(Y0+Math.floor(k/12))};
const dur=m=>{const y=Math.floor(m/12),r=m%12,s=[];if(y)s.push(anos(y));if(r)s.push(r+(r===1?' mês':' meses'));return s.join(' e ')};
const idade=m=>Y0*12+M0+m-(1991*12+9);
const IR=a=>{const d=a*365/12;return d<=180?.225:d<=360?.2:d<=720?.175:.15};
function sim(p,M){
  const rm=Math.pow(1+p.rate/100,1/12)-1;
  let v=p.start,c=p.start,acc=0;const out=[{v,c,t:0,n:v}];
  for(let m=1;m<=M;m++){
    v=v*(1+rm)+p.monthly;c+=p.monthly;
    const a=m-1;acc+=(Math.pow(1+rm,a)-1)*IR(a);
    const t=p.start*(Math.pow(1+rm,m)-1)*IR(m)+p.monthly*acc;
    out.push({v,c,t,n:v-t});
  }
  return out;
}
const cross=(s,g)=>{for(let m=0;m<s.length;m++)if(s[m].n>=g)return m;return -1};
const parse=(s,kind)=>{s=String(s).trim();if(!s)return null;if(kind==='money'){const d=s.replace(/[^\d]/g,'');return d?+d:null}const v=parseFloat(s.replace(',','.'));return isNaN(v)||v<=-50||v>=100?null:v};
const fmtIn=(k,kind)=>kind==='money'?Math.round(P[k]).toLocaleString('pt-BR'):pct(P[k]);

function vRoad(){
  const ex=FIELDS.every(([k])=>P[k]===DEF[k]);
  return `<div class="grid"><div class="col"><div class="card"><div class="ch"><h2>Premissas</h2></div><table class="inp" id="inp">`+
  FIELDS.map(([k,l,kind])=>`<tr><td>${l}</td><td class="v">${kind==='money'?'<span>R$</span>':''}<input id="in-${k}" data-k="${k}" data-kind="${kind}" class="${kind==='money'?'':'short'}" inputmode="decimal" aria-label="${l}" value="${esc(fmtIn(k,kind))}">${kind==='pct'?'<span>%</span>':''}</td></tr>`).join('')+
  `</table><div class="foot"><span class="sub">${ex?'<span class="chip">Exemplo</span>troca pelos teus números':'Salvo no app'}</span><button class="btn ghost sm" data-a="exemplo">Voltar ao exemplo</button></div></div><div class="age" id="age"></div></div><div class="col" id="tiles"></div>`+
  `<div class="card full"><div class="ch"><h2>Patrimônio nos próximos 15 anos</h2><div class="lgd"><span><i class="bx" style="background:var(--paid)"></i>Investido</span><span><i class="bx" style="background:var(--gain)"></i>Rendimento líquido</span><span><i class="bx" style="background:var(--tax)"></i>Imposto</span><span><i class="ln" style="border-color:var(--ink)"></i>Líquido</span><span><i class="ln" style="border-color:var(--gold);border-top-style:dashed"></i>Meta</span></div></div><div class="cw"><div id="chart"></div><div id="ctip" hidden></div></div></div>`+
  `<div class="card full"><div class="ch"><h2>Ano a ano</h2></div><div class="scroll"><table class="tbl yrs" id="yrs"></table></div><p class="note">Imposto de renda se resgatar tudo naquele mês, só sobre o rendimento e contado aporte por aporte pelo tempo que cada um ficou aplicado: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima disso.</p></div></div>`;
}
function roadOut(){
  if(!$('age'))return;
  const c0=cross(sim(P,MAXM),GOAL);
  let span=Math.max(c0>0?c0+24:MAXM,60);span=Math.min(MAXM,Math.ceil(span/12)*12);
  const s=sim(P,span),c=cross(s,GOAL),h=c<0?null:s[c];
  const a=idade(Math.max(c,0)),now=Math.floor(idade(0)/12),r=a%12;
  const[u1,u2]=um();if($('kp1m')){$('kp1m').textContent=u1;$('kp1ms').textContent=u2;$('kpPat').innerHTML=bh(P.start);$('kpLv').innerHTML=lvlHTML(P.start);$('kpPats').textContent=FIELDS.every(([k])=>P[k]===DEF[k])?'com os números de exemplo':''}
  $('age').innerHTML='<h2>Minha idade no primeiro milhão</h2>'+(c<0?'<div class="bigage"><em>Não chega em 50 anos, com esses números</em></div>'
    :`<div class="bigage"><b>${Math.floor(a/12)}</b><em>anos${r?' e '+r+(r===1?' mês':' meses'):''}</em></div><div class="trk"><span>Hoje, ${now}</span><i></i><strong>${Math.floor(a/12)} em ${when(c)}</strong></div>`);
  const T=[[1,'Chega em R$ 1 mi líquido',c<0?'não chega':c===0?'já chegou':when(c),c<0?'em 50 anos, com esses números':c===0?'o valor que tenho já bate a meta':dur(c)+', já descontado o imposto'],
    [0,'Investido até lá',h?money(h.c):'-',h?'Valor que tenho mais os investimentos mensais':''],
    [0,'Rendimento até lá',h?money(h.v-h.c):'-',h?'Imposto ao resgatar: '+money(h.t)+'. Sobra '+money(h.v-h.c-h.t)+' líquido':'']];
  $('tiles').innerHTML=T.map(([m,l,b,sm])=>`<div class="card tile${m?' main':''}"><span>${l}</span><b>${b}</b><small>${sm}</small></div>`).join('');
  let y='<thead><tr><th>Mês</th><th>Idade</th><th>Investido no ano</th><th>Rendimento no ano</th><th>Bruto</th><th>Imposto ao resgatar</th><th>Líquido</th></tr></thead><tbody>';
  for(let j=1;j<=span/12;j++){const A=s[12*j],B=s[12*(j-1)],ap=A.c-B.c,hit=c>12*(j-1)&&c<=12*j;
    y+=`<tr class="${hit?'hit':''}"><td>${when(12*j)}${hit?`<span class="tag">meta em ${when(c)}</span>`:''}</td><td>${anos(Math.floor(idade(12*j)/12))}</td><td>${money(ap)}</td><td>${money(A.v-B.v-ap)}</td><td>${money(A.v)}</td><td>−${money(A.t)}</td><td>${money(A.n)}</td></tr>`}
  $('yrs').innerHTML=y+'</tbody>';
  chart();
}
function chart(){
  const el=$('chart');if(!el)return;
  const span=180,s=sim(P,span),W=el.clientWidth||700,Hh=W<560?250:340,L=W<560?50:62,R=12,T=16,B=28;
  const vb=s.map(p=>p.v),vp=s.map(p=>p.c),vn=s.map(p=>p.n);
  const top=Math.max(...vb,GOAL)*1.06,raw=top/5,p10=Math.pow(10,Math.floor(Math.log10(raw))),nn=raw/p10;
  let step=(nn<=1?1:nn<=2?2:nn<=2.5?2.5:nn<=5?5:10)*p10;
  if(top>=2*GOAL)step=GOAL*Math.ceil(top/GOAL/10);
  const ymax=Math.ceil(top/step)*step;
  const x=m=>L+m*(W-L-R)/span,y=v=>T+(ymax-Math.max(0,v))/ymax*(Hh-T-B);
  const P2=a=>a.map((v,m)=>(m?'L':'M')+x(m).toFixed(1)+' '+y(v).toFixed(1)).join(' ');
  const rev=a=>a.map((v,m)=>[m,v]).reverse().map(([m,v])=>'L'+x(m).toFixed(1)+' '+y(v).toFixed(1)).join(' ');
  const txt=(X,Y,t,c,a,w)=>`<text x="${X}" y="${Y}" text-anchor="${a||'middle'}" font-size="12" fill="${c}"${w?' font-weight="600"':''}>${t}</text>`;
  let g='';
  for(let v=0;v<=ymax+1e-6;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/>`+txt(L-8,(y(v)+4).toFixed(1),v?curto(v):'0','var(--mute)','end');
  const pxAno=(W-L-R)/15,ev=pxAno>=40?1:pxAno>=20?2:5;
  for(let j=0;j<=15;j+=ev)g+=txt(x(j*12).toFixed(1),Hh-8,String(Y0+j),'var(--mute)',j===0?'start':j===15?'end':'middle');
  const b0=y(0).toFixed(1);
  g+=`<path d="${P2(vp)} L${x(span).toFixed(1)} ${b0} L${x(0).toFixed(1)} ${b0} Z" fill="var(--paid)"/><path d="${P2(vn)} ${rev(vp)} Z" fill="var(--gain)"/><path d="${P2(vb)} ${rev(vn)} Z" fill="var(--tax)"/>`;
  const gy=y(GOAL).toFixed(1);
  g+=`<line x1="${L}" x2="${W-R}" y1="${gy}" y2="${gy}" stroke="var(--gold)" stroke-width="1.5" stroke-dasharray="5 4"/>`+txt(L+8,gy-6,'Meta','var(--gold)','start',1);
  g+=`<path d="${P2(vn)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  for(let k=1;k<=Math.max(1,Math.floor(ymax/GOAL));k++){const c=cross(s,GOAL*k);if(c<=0)continue;const cx=x(c),cy=y(vn[c]),left=cx-L>90;
    g+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`+txt((left?cx-7:cx+7).toFixed(1),(cy-8).toFixed(1),when(c),'var(--ink)',left?'end':'start',1)}
  g+=`<line id="xh" y1="${T}" y2="${Hh-B}" stroke="var(--mute)" visibility="hidden"/><rect id="hit" x="${L}" y="${T}" width="${W-L-R}" height="${Hh-T-B}" fill="transparent"/>`;
  el.innerHTML=`<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Patrimônio projetado mês a mês contra a meta">${g}</svg>`;
  const svg=el.querySelector('svg'),tip=$('ctip'),xh=svg.querySelector('#xh'),hit=svg.querySelector('#hit');
  hit.onpointermove=e=>{const r=svg.getBoundingClientRect(),m=Math.max(0,Math.min(span,Math.round((e.clientX-r.left-L)/((W-L-R)/span))));
    xh.setAttribute('x1',x(m));xh.setAttribute('x2',x(m));xh.setAttribute('visibility','visible');
    tip.innerHTML=`${when(m)}, ${m?dur(m):'hoje'}<br>Investido <b>${money(vp[m])}</b><br>Rendimento <b>${money(vb[m]-vp[m])}</b><br>Imposto <b>−${money(s[m].t)}</b><br>Líquido <b>${money(vn[m])}</b>`;
    tip.hidden=false;const px=x(m);tip.style.left=Math.max(0,px>W*.55?px-tip.offsetWidth-12:px+12)+'px'};
  hit.onpointerleave=()=>{tip.hidden=true;xh.setAttribute('visibility','hidden')};
}
let lastW=0;
const roChart=new ResizeObserver(es=>{const w=es[0].contentRect.width;if((tab==='road'||tab==='fin')&&Math.abs(w-lastW)>2){lastW=w;tab==='road'?chart():finChart()}});
roChart.observe($('view'));
function salvaRoad(){
  clearTimeout(salvaT);
  salvaT=setTimeout(async()=>{if(!db)return;try{await db.doc('config/road').set({start:P.start,monthly:P.monthly,rate:P.rate})}catch(e){erro('Não salvou as premissas ('+(e&&e.code||'erro')+').')}},700);
}
document.addEventListener('input',e=>{const el=e.target;if(!el.matches('#inp input'))return;const v=parse(el.value,el.dataset.kind);el.classList.toggle('bad',v===null);if(v!==null){P[el.dataset.k]=v;roadOut();salvaRoad()}});

/* Financiamento: tabela Price com correção pela TR. Todo mês o saldo é corrigido pela TR, os juros saem do saldo corrigido e a parcela sobe na mesma proporção.
   O saldo do mês do vencimento sai da própria parcela do banco; dali pra frente, a TR prevista é estimativa */
const FIN=[['mes','Mês da próxima parcela','month'],['saldo','Saldo devedor (R$)'],['restante','Parcelas restantes'],['parcela','Valor da parcela (R$)'],['seguro','Seguro (R$)'],['taxa','Taxa operacional (R$)']],FCT=[['jn','Juros nominais ao ano (%)'],['tr','TR prevista ao mês (%)']];
const p4=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:4})+'%';
const mesAno=k=>MESL[k%12]+' de '+Math.floor(k/12);
const trP=f=>f.tr==null?.15:+f.tr;
function finSim(f,x=0){
  const i=(+f.jn||0)/1200,tr=trP(f)/100,ex=(+f.seguro||0)+(+f.taxa||0),R=+f.restante||0,out=[];
  let pmt=(+f.parcela||0)-ex;if(!(i>0&&R>0&&pmt>0))return out;
  let s=pmt*(1-Math.pow(1+i,-R))/i;
  for(let j=0;j<R&&s>.005;j++){let cor=s*tr/(1+tr);if(j){cor=s*tr;s+=cor;pmt*=1+tr}
    const s0=s,ju=s*i,am=Math.min(s,pmt-ju);if(am<=0)break;s-=am;const e=Math.min(x,s);s-=e;out.push({s:s0,ju,am,cor,p:pmt+ex,e})}
  return out;
}
function vFin(){
  const f=fin,campo=([k,l,t])=>`<label>${l}<input name="${k}"${t?` type="${t}"`:' inputmode="decimal"'} value="${esc(t?f[k]||'':nv(f[k]==null&&k==='tr'?trP(f):f[k]))}"></label>`;
  const form=`<div class="card full"><div class="ch"><h2>Atualização mensal</h2><span class="sub">copia do app do banco quando a parcela vencer</span></div><form class="fgrid f4" data-col="config" data-id="financiamento">${FIN.map(campo).join('')}<div class="acts"><button class="btn">Salvar</button></div><details class="ctr"><summary>Juros do contrato e TR prevista</summary><div class="fgrid f4">${FCT.map(campo).join('')}</div></details></form></div>`;
  if(!(+f.saldo>0&&+f.parcela>0&&!isNaN(ym(f.mes))))return `<div class="grid"><div class="card full"><div class="vazio">${carregando('Preencha a atualização mensal embaixo.')}</div></div>${form}</div>`;
  const B=ym(f.mes);
  const hero=`<div class="age zero full"><div class="main"><h2>Road to Zero</h2><div class="bigage"><b id="zY"></b><em id="zM"></em></div><div class="trk"><span>Hoje, ${curto(+f.saldo)}</span><i></i><strong id="zT"></strong></div></div>`+
    `<div class="side"><label>Amortização extra por mês<span class="inb"><span>R$</span><input id="extraIn" inputmode="decimal" aria-label="Amortização extra por mês" value="${extraV?Math.round(extraV).toLocaleString('pt-BR'):''}" placeholder="0"></span></label>`+
    `<dl><dt>Parcelas até zerar</dt><dd id="zP"></dd><dt>Antes do contrato</dt><dd id="zA"></dd><dt>Juros a menos</dt><dd id="zJ"></dd></dl></div></div>`;
  const saldo=`<div class="card full"><div class="ch"><h2>Saldo devedor</h2><span class="sub">pelo app do banco, parcela de ${mesAno(B)}</span></div><div class="big">${bh(f.saldo)}</div>`+
    `<div class="lgd lgi">${cenarios().map(c=>`<span><i class="ln" style="border-color:${c.c}${c.d?';border-top-style:dashed':''}"></i>${c.k!=null?`R$<input class="lin" data-k="${c.k}" inputmode="decimal" aria-label="Amortização da linha ${c.k+1}" value="${Math.round(c.x).toLocaleString('pt-BR')}">por mês`:c.l}</span>`).join('')}</div>`+
    `<div class="cw"><div id="fchart"></div><div id="ftip" hidden></div></div><p class="note">Estimativa com a TR de ${p4(trP(f))} ao mês. O banco corrige o saldo pela TR todo mês e cobra os juros sobre o saldo corrigido, por isso sem amortização extra ele ainda sobe por uns anos antes de cair.</p></div>`;
  return `<div class="grid">${hero}${saldo}${form}</div>`;
}
const LCOR=['color-mix(in srgb,var(--amx) 45%,var(--card))','color-mix(in srgb,var(--amx) 72%,var(--card))','var(--amx)'];
const cenarios=()=>{const l=[{x:0,l:'Sem amortização extra',c:'var(--faint)'},...linhas.map((x,k)=>({x,k,l:'R$ '+Math.round(x).toLocaleString('pt-BR')+' por mês',c:LCOR[k]}))];
  if(extraV&&!l.some(c=>c.x===extraV))l.push({x:extraV,l:'R$ '+Math.round(extraV).toLocaleString('pt-BR')+' por mês',c:'var(--ink)',d:1});return l};
const mcurto=k=>MES[k%12].toLowerCase()+'/'+Math.floor(k/12);
function finChart(){
  const el=$('fchart'),f=fin;if(!el||isNaN(ym(f.mes)))return;
  const B=ym(f.mes),cs=cenarios().map(c=>{const S=finSim(f,c.x);return{...c,v:S.map(x=>x.s).concat(0)}});
  const span=Math.max(...cs.map(c=>c.v.length-1),1),W=el.clientWidth||700,Hh=W<560?250:330,L=W<560?50:62,R=14,T=26,Bt=28;
  const top=Math.max(...cs[0].v)*1.04,p10=Math.pow(10,Math.floor(Math.log10(top/7))),step=[1,2,2.5,5,10].map(n=>n*p10).find(st=>Math.ceil(top/st)<=7),ymax=Math.ceil(top/step)*step;
  const x=m=>L+m*(W-L-R)/span,y=v=>T+(ymax-Math.max(0,v))/ymax*(Hh-T-Bt);
  const txt=(X,Y,t,c,a,w)=>`<text x="${X}" y="${Y}" text-anchor="${a||'middle'}" font-size="12" fill="${c}"${w?' font-weight="600"':''}>${t}</text>`;
  let g='';
  for(let v=0;v<=ymax+1e-6;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/>`+txt(L-8,(y(v)+4).toFixed(1),v?curto(v):'0','var(--mute)','end');
  const y0=Math.floor(B/12),y1=Math.floor((B+span)/12),pxAno=(W-L-R)/(span/12),ev=pxAno>=34?2:5;
  for(let a=Math.ceil(y0/ev)*ev;a<=y1;a+=ev){const m=a*12-B;if(m<0||m>span)continue;g+=txt(x(m).toFixed(1),Hh-8,String(a),'var(--mute)')}
  for(const c of cs)g+=`<path d="${c.v.map((v,m)=>(m?'L':'M')+x(m).toFixed(1)+' '+y(v).toFixed(1)).join(' ')}" fill="none" stroke="${c.c}" stroke-width="2"${c.d?' stroke-dasharray="5 4"':''}/>`;
  const rows=[];
  for(const c of cs.slice().sort((p,q)=>p.v.length-q.v.length)){const m=c.v.length-1,cx=x(m),cy=y(0),k=B+m-1,t=W<560?MES[k%12].toLowerCase()+'/'+String(Math.floor(k/12)).slice(2):mcurto(k),tw=t.length*7.6,right=cx+6+tw>W-R;
    const x0=right?cx-6-tw:cx+6;let row=rows.findIndex(e=>x0>e+6);if(row<0){row=rows.length;rows.push(0)}rows[row]=x0+tw;
    g+=`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5" fill="var(--card)" stroke="${c.c}" stroke-width="2"/>`+txt((right?cx-6:cx+6).toFixed(1),(cy-9-row*16).toFixed(1),t,'var(--ink)',right?'end':'start',1)}
  g+=`<line id="fxh" y1="${T}" y2="${Hh-Bt}" stroke="var(--mute)" visibility="hidden"/><rect id="fhit" x="${L}" y="${T}" width="${W-L-R}" height="${Hh-T-Bt}" fill="transparent"/>`;
  el.innerHTML=`<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Saldo devedor mês a mês até zerar, com e sem amortização extra">${g}</svg>`;
  const svg=el.querySelector('svg'),tip=$('ftip'),xh=svg.querySelector('#fxh'),hit=svg.querySelector('#fhit');
  hit.onpointermove=e=>{const r=svg.getBoundingClientRect(),m=Math.max(0,Math.min(span,Math.round((e.clientX-r.left-L)/((W-L-R)/span))));
    xh.setAttribute('x1',x(m));xh.setAttribute('x2',x(m));xh.setAttribute('visibility','visible');
    tip.innerHTML=mesAno(B+m)+cs.map(c=>`<br>${c.l} <b>${m<c.v.length-1?money(c.v[m]):'quitado'}</b>`).join('');
    tip.hidden=false;const px=x(m);tip.style.left=Math.max(0,px>W*.55?px-tip.offsetWidth-12:px+12)+'px'};
  hit.onpointerleave=()=>{tip.hidden=true;xh.setAttribute('visibility','hidden')};
}
function finOut(){
  const f=fin;if(!$('zY')||isNaN(ym(f.mes)))return;
  const B=ym(f.mes),S0=finSim(f),S=finSim(f,extraV),f0=B+S0.length-1,f1=B+S.length-1,sj=l=>l.reduce((a,x)=>a+x.ju,0);
  $('zY').textContent=Math.floor(f1/12);
  $('zM').textContent=MESL[f1%12]+', daqui a '+(dur(Math.max(0,f1-(Y0*12+M0)))||'menos de um mês');
  $('zT').textContent='zero em '+mcurto(f1);
  $('zP').textContent=S.length+' de '+S0.length;
  $('zA').textContent=f0>f1?dur(f0-f1):'nenhum mês';
  $('zJ').innerHTML=bh(sj(S0)-sj(S));
  finChart();
}
document.addEventListener('input',e=>{const el=e.target;if(el.id!=='extraIn'&&!el.classList.contains('lin'))return;const v=el.value.trim()===''?0:parse(el.value,'money');el.classList.toggle('bad',v===null);if(v===null)return;
  if(el.id==='extraIn'){extraV=v;finOut()}else{linhas[+el.dataset.k]=v;finChart()}
  clearTimeout(salvaX);salvaX=setTimeout(async()=>{if(!db)return;try{await db.doc('config/amortiza').set({extra:extraV,linhas})}catch(err){erro('Não salvou a amortização ('+(err&&err.code||'erro')+').')}},700)});
const COR={cartoes:'pet',salario:'ver',fixos:'ter',road:'our',fin:'amx'};
function um(){const c=cross(sim(P,MAXM),GOAL),ex=FIELDS.every(([k])=>P[k]===DEF[k]);return[c<0?'não chega':c===0?'já chegou':when(c),ex?'com os números de exemplo':c>0?'daqui a '+dur(c):'']}
/* Levels de patrimônio: 50K, depois 100K e de 100K em 100K */
const lvl=v=>{const n=v<5e4?1:Math.floor(v/1e5)+2,meta=n===1?5e4:(n-1)*1e5;return{n,meta,pct:Math.min(100,v/meta*100)}};
const kfmt=v=>v>=1e6?(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+'M':Math.round(v/1e3)+'K';
const RC=2*Math.PI*26;
const lvlHTML=v=>{const L=lvl(v);return `<span class="lvt"><b>LEVEL ${L.n}</b>meta ${kfmt(L.meta)}</span><span class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="color-mix(in srgb,var(--c) 20%,var(--card))" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="var(--c)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(RC*L.pct/100).toFixed(1)} ${RC.toFixed(1)}"/></svg><span>${Math.floor(L.pct)}%</span></span>`};
function topo(){
  const s=sal(),fat=soma(doMes(ano,sel)),sobra=s.liq-somaV(manuais())-fat;
  const[u,us]=um(),ex=FIELDS.every(([k])=>P[k]===DEF[k]);
  const K=[['cartoes','Fatura de '+MESL[sel],bh(fat),''],['salario','Saldo de '+MESL[sel],bh(sobra),'',sobra<0],['road','Patrimônio atual',bh(P.start),ex?'com os números de exemplo':'','','kpPat'],['road','R$ 1 mi líquido',u,us,'','kp1m']];
  return `<div class="kp">${K.map(([t,l,v,sm,ng,id])=>`<a href="#${t}"${id==='kpPat'?' class="pat"':''} style="--c:var(--${COR[t]})"><small>${l}</small><b${id?` id="${id}"`:''} class="${ng?'neg':''}">${ok?v:'…'}</b>${id==='kpPat'?`<span id="kpLv">${lvlHTML(P.start)}</span>`:''}${id?`<i id="${id}s">${esc(sm||'')}</i>`:''}</a>`).join('')}</div>`;
}
function render(force){
  if(App.pag()==='inicio')return App.pinta();
  if(!TABS.includes(App.pag()))return;
  const a=document.activeElement;
  if(!force&&a&&$('view').contains(a)&&a.matches('input,select')){pend=true;return}
  pend=false;
  App.mes();
  const sc=[...document.querySelectorAll('.modal,.msc')].map(e=>e.scrollTop);
  $('view').innerHTML=topo()+aviso()+(tab==='salario'?vSalario():tab==='fixos'?vFixos():tab==='road'?vRoad():tab==='fin'?vFin():vCartoes());
  if(tab==='road')roadOut();
  if(tab==='fin')finOut();
  const op=modal&&tab==='cartoes';document.documentElement.style.overflow=op?'hidden':'';
  if(op)document.querySelectorAll('.modal,.msc').forEach((e,k)=>{if(sc[k])e.scrollTop=sc[k]});
}
const erro=m=>App.erro(m);
const go=()=>{if(document.activeElement)document.activeElement.blur();render(true)};

async function salvar(f){
  const col=f.dataset.col,id=f.dataset.id,d=Object.fromEntries(new FormData(f));
  if(!db)return erro('Sem conexão com os dados. Recarregue a página.');
  let o;
  if(col==='itens'){
    const t=f.dataset.t;o={tipo:t,nome:(d.nome||'').trim(),valor:num(d.valor)};
    if(!o.nome||isNaN(o.valor))return erro('Preencha nome e valor (ex.: 129,90).');
    if(t==='mensal')o.dia=+d.dia;
    if(t==='anual')o.mes=+d.mes;
    if(t==='parcela'){o.inicio=d.inicio;o.fim=d.fim;if(!(ym(o.fim)>=ym(o.inicio)))return erro('A última parcela tem que ser no mesmo mês da primeira ou depois.')}
    if(t==='avulso')o.mes=d.mes;
  }else if(col==='fixos'){
    const old=fixos.find(x=>x.id===id);o={nome:(d.nome||'').trim(),valor:num(d.valor),ordem:old?old.ordem:Date.now()};
    if(!o.nome||isNaN(o.valor))return erro('Preencha nome e valor.');
  }else{
    o={};for(const[k,v]of Object.entries(d)){if(v.trim()==='')continue;if(k==='mes'){if(isNaN(ym(v)))return erro('Mês inválido.');o[k]=v;continue}const n=num(v);if(isNaN(n))return erro('Valor inválido em '+k+'.');o[k]=n}
    if(id==='financiamento')o=Object.assign({},fin,o);
  }
  erro('');
  try{const antes=batem();id?await db.doc(col+'/'+id).set(o):await db.collection(col).add(o);acompanha(antes);ed=null;del=null;go()}
  catch(e){erro('Não salvou ('+(e&&e.code||'erro')+'). Tente de novo.')}
}
const meu=e=>e.target.closest('main .m-off, main.m-off');
document.addEventListener('submit',e=>{if(!meu(e))return;e.preventDefault();salvar(e.target)});
document.addEventListener('click',async e=>{
  const t=e.target;
  const ac=t.closest('[data-acerta]');if(ac){difs().forEach(x=>Carteira.mudaFatura(x.id,x.certo));App.pinta();return}
  if(!meu(e)){if(ed&&TABS.includes(App.pag())&&!t.closest('dialog')){ed=null;del=null;go()}return}
  if(t.closest('form'))return void(t.closest('[data-a]')&&acao(t.closest('[data-a]')));
  if(t.classList&&t.classList.contains('ov')){modal=false;ed=null;del=null;go();return}
  const m=t.closest('[data-m]');if(m){sel=+m.dataset.m;modal=true;ed=null;del=null;go();return}
  const mv=t.closest('[data-mv]');if(mv){anda(+mv.dataset.mv);return}
  const c=t.closest('[data-cad]');if(c){cad=c.dataset.cad;ed=null;del=null;go();return}
  const a=t.closest('[data-a]');if(a){acao(a);return}
  const gt=t.closest('[data-go]');if(gt){if(gt.dataset.t)cad=gt.dataset.t;ed=null;location.hash=gt.dataset.go;return}
  const x=t.closest('[data-ed]');if(x){if(x.dataset.t)cad=x.dataset.t;if(x.dataset.modal)modal=true;ed=x.dataset.ed;del=null;go();return}
  if(ed){ed=null;del=null;go()}
});
async function acao(a){
  const k=a.dataset.a;
  if(k==='cancel'){ed=null;del=null;go()}
  if(k==='modal'){modal=true;ed=null;del=null;go()}
  if(k==='fecha'){modal=false;ed=null;del=null;go()}
  if(k==='exemplo'){P={...DEF};road=null;go();salvaRoad()}
  if(k==='del'){const p=a.dataset.col+'/'+a.dataset.id;if(del!==p){del=p;go();return}try{const antes=batem();await db.doc(p).delete();acompanha(antes);ed=null;del=null;go()}catch(err){erro('Não apagou ('+(err&&err.code||'erro')+').')}}
}
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(ed){ed=null;del=null;go()}else if(modal){modal=false;go()}});
document.addEventListener('focusout',()=>setTimeout(()=>{if(pend&&!$('view').contains(document.activeElement))render()},0));
const anda=d=>{const k=ano*12+sel+d;ano=Math.floor(k/12);sel=k%12;ed=null;del=null;go()};

/* A fatura mora em dois lugares: aqui, item por item, e em Transações, na linha "Santander" do mês.
   Mês que batia antes de uma mudança feita aqui continua batendo depois. Mês que já não batia só muda no botão Acertar. */
const cent=v=>Math.round(v*100);
const fatDe=k=>cent(soma(doMes(Math.floor(ym(k)/12),ym(k)%12)));
const batem=()=>Carteira.faturas().filter(f=>f.valor===fatDe(f.ym)).map(f=>f.id);
const difs=()=>!ok?[]:Carteira.faturas().map(f=>({...f,certo:fatDe(f.ym)})).filter(f=>f.valor!==f.certo);
function acompanha(antes){for(const f of Carteira.faturas())if(antes.includes(f.id)&&f.valor!==fatDe(f.ym))Carteira.mudaFatura(f.id,fatDe(f.ym))}
function aviso(){
  const l=difs();if(!l.length)return '';
  return `<div class="avisof"><span>${l.map(f=>`A fatura de ${mesAno(ym(f.ym))} está em ${brl(f.valor/100)} em Transações e em ${brl(f.certo/100)} em Cartões.`).join('<br>')}</span><button class="btn ghost sm" data-acerta>Usar o valor de Cartões</button></div>`;
}

/* Compra rápida pelo botão Novo: à vista vira avulso, parcelada vira parcela; cai na fatura do mês que vem */
const kebab=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const dc=$('compra'),fc=$('fcompra');
function nova(){fc.reset();fc.mes.value=key(PY,PM);$('cerro').textContent='';$('cvl').textContent='Valor (R$)';dc.showModal()}
fc.parcelas.addEventListener('input',()=>{$('cvl').textContent=+fc.parcelas.value>1?'Valor de cada parcela (R$)':'Valor (R$)'});
fc.addEventListener('submit',async e=>{
  e.preventDefault();
  const nome=fc.nome.value.trim(),valor=num(fc.valor.value),n=Math.max(1,+fc.parcelas.value||1),mes=fc.mes.value;
  if(!nome||!(valor>0)||isNaN(ym(mes))){$('cerro').textContent='Preencha nome, valor (ex.: 129,90) e mês.';return}
  const k=ym(mes)+n-1,o=n>1?{nome,tipo:'parcela',valor,inicio:mes,fim:key(Math.floor(k/12),k%12)}:{nome,tipo:'avulso',valor,mes};
  const base=(n>1?'p-':'v-')+(kebab(nome)||'compra');let id=base,i=2;while(itens.some(x=>x.id===id))id=base+'-'+i++;
  try{const antes=batem();await db.doc('itens/'+id).set(o);acompanha(antes);dc.close();App.pinta()}
  catch(err){$('cerro').textContent='Não salvou ('+(err&&err.code||'erro')+'). Tente de novo.'}
});

/* Início: a próxima fatura com as cinco seguintes, e o patrimônio com o level */
function cardFatura(){
  if(!ok)return '';
  const B=PY*12+PM,ms=[0,1,2,3,4,5].map(i=>({k:B+i,v:soma(doMes(Math.floor((B+i)/12),(B+i)%12))})),mx=Math.max(...ms.map(x=>x.v),1);
  const s=Carteira.pronto()?Carteira.sobraDe(key(PY,PM))/100:null;
  return `<a class="card ini" href="#cartoes"><h2>Fatura de ${MESL[PM]}</h2><div class="big">${bh(ms[0].v)}</div><div class="bars b6">${ms.map((x,i)=>`<span class="col6${i?'':' on'}"><em>${curto(x.v)}</em><i style="height:${(x.v/mx*62).toFixed(1)}%"></i><span>${MES[x.k%12]}</span></span>`).join('')}</div>${s==null?'':`<div class="rod"><span>Sobra de ${MESL[PM]}, já lançada</span><b class="${s<0?'neg':''}">${bh(s)}</b></div>`}</a>${aviso()}`;
}
function cardPatrimonio(){
  if(!ok)return '';
  const[u,us]=um(),L=lvl(P.start),B=ym(fin.mes),S=isNaN(B)?[]:finSim(fin,extraV);
  return `<a class="card ini" href="#road"><h2>Patrimônio</h2><div class="patr"><div><div class="big">${bh(P.start)}</div><p class="sub"><b class="lv1">LEVEL ${L.n}</b> meta ${kfmt(L.meta)}</p></div>${lvlHTML(P.start).replace(/^.*?<\/span>/,'')}</div><div class="rod"><span>R$ 1 mi líquido<small>${esc(us)}</small></span><b>${u}</b></div>${S.length?`<div class="rod"><span>Casa quitada<small>${extraV?'com '+money(extraV)+' extra por mês':'sem amortização extra'}</small></span><b style="color:var(--amx)">${mcurto(B+S.length-1)}</b></div>`:''}</a>`;
}

const banco=fazBanco('office_docs');
function liga(){
  db=banco.db;banco.aoVivo();
  const fail=e=>erro('Os dados pararam de atualizar ('+(e.code||'erro')+'). Recarregue a página.');
  const foco=q=>document.activeElement&&document.activeElement.matches(q);
  db.collection('itens').onSnapshot(s=>{itens=s.docs.map(d=>Object.assign({id:d.id},d.data()));ok=true;render()},fail);
  db.collection('fixos').onSnapshot(s=>{fixos=s.docs.map(d=>Object.assign({id:d.id},d.data()));render()},fail);
  db.doc('config/salario').onSnapshot(s=>{cfg=s.exists?s.data():{};render()},fail);
  db.doc('config/amortiza').onSnapshot(s=>{if(foco('#extraIn,.lin'))return;const o=s.exists?s.data():{};extraV=+o.extra||0;if(Array.isArray(o.linhas)&&o.linhas.length===3)linhas=o.linhas.map(v=>+v||0);render()},fail);
  db.doc('config/financiamento').onSnapshot(s=>{fin=s.exists?s.data():{};render()},fail);
  db.doc('config/road').onSnapshot(s=>{road=s.exists?s.data():null;if(road&&!foco('#inp input'))FIELDS.forEach(([k])=>{if(typeof road[k]==='number')P[k]=road[k]});render()},fail);
}
return{liga,recarrega:()=>banco.recarrega(),render,nova,cardFatura,cardPatrimonio,anda,mes:()=>MESL[sel]+' '+ano,
  mostra(p){tab=p;ed=null;del=null;modal=false;document.documentElement.style.overflow='';render(true)}};
})();
