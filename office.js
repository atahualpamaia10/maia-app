/* ── Cartões, Salário, Fixos, Road to 1M e Financiamento (veio do Office) ── */
const Office=(()=>{
const{esc,rs,rt,mil,curto,hl,cx,seg,kpis,li,ls,hb,lk,IC}=UI;
const MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const TIP={mensal:'Mensais',anual:'Anuais',parcela:'Parcelas',avulso:'Avulsos'};
const num=s=>{s=String(s??'').replace(/R\$|US\$|%|\s/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:NaN};
const nv=v=>v==null||v===''?'':String(v).replace('.',',');
const ym=s=>{const m=/^(\d{4})-(\d{2})$/.exec(s||'');return m?(+m[1])*12+(+m[2]-1):NaN};
const pad=n=>String(n).padStart(2,'0');
const key=(y,m)=>y+'-'+pad(m+1);
const ymTxt=k=>MES[k%12].toLowerCase()+'/'+String(Math.floor(k/12)).slice(2);
const $=id=>document.getElementById(id);
const prox=new Date(new Date().getFullYear(),new Date().getMonth()+1,1),PY=prox.getFullYear(),PM=prox.getMonth();
const poeMes=k=>{ano=Math.floor(k/12);sel=k%12;UI.guardaMes('fatura',k)};
let ano=Math.floor(UI.lembraMes('fatura',PY*12+PM)/12),sel=UI.lembraMes('fatura',PY*12+PM)%12,db=null,ok=false,del=null;
let simV=10000,itens=[],fixos=[],cfg={},road=null,fin={},extraV=0,salvaX=null,linhas=[1000,5000,10000],reais={};

/* O cadastro vale da fatura de janeiro de 2027 em diante. Antes disso conta só o total de cada fatura fechada pelo banco
   (coleção faturas, id "AAAA-MM" do vencimento: {valor, venc, fonte}); mês sem fatura guardada fica vazio */
const CAD0=2027*12;
function doMes(y,m){
  const k=y*12+m,out=[];
  if(k<CAD0){const f=reais[key(y,m)];return f?[{it:{tipo:'total'},v:+f.valor||0,k:''}]:out}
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
function sal(){
  const o=cfg,usd=+o.usd||0,tar=usd*(+o.tarifa||0)/100,bruto=(usd-tar)*(+o.cambio||0),das=bruto*(+o.imp1||0)/100,darf=+o.imp2||0,ct=+o.contab||0;
  return{o,usd,tar,bruto,das,darf,ct,liq:bruto-ct-das-darf};
}

function campos(t,it){
  it=it||{};
  const nome=`<label class="grow">Nome<input name="nome" required value="${esc(it.nome)}"></label>`,val=`<label>Valor (R$)<input name="valor" inputmode="decimal" required value="${esc(nv(it.valor))}"></label>`;
  if(t==='mensal')return nome+`<label>Dia<input name="dia" type="number" min="1" max="31" required value="${esc(it.dia)}"></label>`+val;
  if(t==='anual')return nome+`<label>Mês<select name="mes">${MESL.map((n,i)=>`<option value="${i+1}"${+it.mes===i+1?' selected':''}>${n}</option>`).join('')}</select></label>`+val;
  if(t==='parcela')return nome+`<label>Parcela (R$)<input name="valor" inputmode="decimal" required value="${esc(nv(it.valor))}"></label><label>Primeira<input name="inicio" type="month" required value="${esc(it.inicio)}"></label><label>Última<input name="fim" type="month" required value="${esc(it.fim)}"></label>`;
  return nome+`<label>Mês<input name="mes" type="month" required value="${esc(it.mes||key(ano,sel))}"></label>`+val;
}
const ordem={mensal:i=>+i.dia,anual:i=>+i.mes,parcela:i=>ym(i.fim),avulso:i=>ym(i.mes)};
/* Fixos: os dele (editáveis) + o que já é fixo no app, calculado sozinho */
function autos(){
  const men=somaV(itens.filter(i=>i.tipo==='mensal')),anu=somaV(itens.filter(i=>i.tipo==='anual'))/12;
  return[
    {g:'Do cartão',nome:'Mensais do cartão',info:'assinaturas',v:men,go:'cartoes',t:'mensal'},
    {g:'Do cartão',nome:'Anuais do cartão',info:'média por mês',v:anu,go:'cartoes',t:'anual'},
  ];
}
/* Road to 1M: meta de R$ 1 mi líquido, mês a mês, com IR regressivo aporte por aporte */
const DEF={start:100000,monthly:5000,rate:11},GOAL=1e6,MAXM=600;
const FIELDS=[['start','Valor que tenho','money'],['monthly','Investimento mensal','money'],['rate','Rendimento ao ano, bruto','pct']];
let P={...DEF},salvaT=null;
const money=mil;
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

/* Financiamento: tabela Price com correção pela TR. Todo mês o saldo é corrigido pela TR, os juros saem do saldo corrigido e a parcela sobe na mesma proporção.
   O saldo do mês do vencimento sai da própria parcela do banco; dali pra frente, a TR prevista é estimativa */
const FIN=[['mes','Mês da próxima parcela','month'],['saldo','Saldo devedor (R$)'],['restante','Parcelas restantes'],['parcela','Valor da parcela (R$)'],['seguro','Seguro (R$)'],['taxa','Taxa operacional (R$)']],FCT=[['jn','Juros nominais ao ano (%)'],['tr','TR prevista ao mês (%)']];
const p4=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:4})+'%';
const mesAno=k=>MESL[k%12]+' de '+Math.floor(k/12);
const trP=f=>f.tr==null?.15:+f.tr;
/* x: extra todo mês. u: amortização única, hoje. As duas encurtam o prazo; a parcela não muda (decisão do Maia) */
function finSim(f,x=0,u=0){
  const i=(+f.jn||0)/1200,tr=trP(f)/100,ex=(+f.seguro||0)+(+f.taxa||0),R=+f.restante||0,out=[];
  let pmt=(+f.parcela||0)-ex;if(!(i>0&&R>0&&pmt>0))return out;
  let s=pmt*(1-Math.pow(1+i,-R))/i;
  s=Math.max(0,s-u);
  for(let j=0;j<R&&s>.005;j++){let cor=s*tr/(1+tr);if(j){cor=s*tr;s+=cor;pmt*=1+tr}
    const s0=s,ju=s*i,am=Math.min(s,pmt-ju);if(am<=0)break;s-=am;const e=Math.min(x,s);s-=e;out.push({s:s0,ju,am,cor,p:pmt+ex,e})}
  return out;
}
/* Levels de patrimônio: 50K, depois 100K e de 100K em 100K */
const lvl=v=>{const n=v<5e4?1:Math.floor(v/1e5)+2,meta=n===1?5e4:(n-1)*1e5;return{n,meta,pct:Math.min(100,v/meta*100)}};
const kfmt=v=>v>=1e6?(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+'M':Math.round(v/1e3)+'K';
/* A fatura mora em dois lugares: aqui, item por item, e na Carteira, na linha "Santander" do mês.
   Mês que batia antes de uma mudança feita aqui continua batendo depois. Mês que já não batia só muda no botão Acertar. */
const cent=v=>Math.round(v*100);
const fatDe=k=>cent(soma(doMes(Math.floor(ym(k)/12),ym(k)%12)));
const batem=()=>Carteira.faturas().filter(f=>f.valor===fatDe(f.ym)).map(f=>f.id);
const difs=()=>!ok?[]:Carteira.faturas().map(f=>({...f,certo:fatDe(f.ym)})).filter(f=>f.valor!==f.certo);
function acompanha(antes){for(const f of Carteira.faturas())if(antes.includes(f.id)&&f.valor!==fatDe(f.ym))Carteira.mudaFatura(f.id,fatDe(f.ym))}

/* ── telas ── */
const CAP=t=>t[0].toUpperCase()+t.slice(1),K=()=>ano*12+sel,totDe=k=>soma(doMes(Math.floor(k/12),k%12)),anoSe=k=>Math.floor(k/12)===new Date().getFullYear()?'':' de '+Math.floor(k/12);
const erro=m=>App.erro(m),ruim=(f,m)=>{f.querySelector('.erro').textContent=m};
const QUANDO={mensal:i=>'dia '+(+i.dia),anual:i=>'todo '+MESL[(+i.mes||1)-1],parcela:i=>`${ym(i.fim)-ym(i.inicio)+1}x, de ${ymTxt(ym(i.inicio))} a ${ymTxt(ym(i.fim))}`,avulso:i=>ymTxt(ym(i.mes))};

/* Editar, sempre na janela. Excluir mora aqui dentro e pede confirmação */
const pe=(col,id)=>`<p class="erro tudo"></p><div class="fa">${id?`<button type="button" class="btn perigo" data-f="apaga" data-a="${esc(col+'/'+id)}">${del===col+'/'+id?'Confirmar exclusão':'Excluir'}</button>`:''}<i></i><button class="btn cheio">Salvar</button></div>`;
function janItem(id,t,volta){
  del=null;const it=itens.find(x=>x.id===id),tp=it?it.tipo:t;
  UI.abre({g:'din',volta,t:it?it.nome:'Novo item do cartão',s:TIP[tp].toLowerCase(),h:()=>`<form class="fo" data-col="itens" data-t="${tp}"${it?` data-id="${esc(id)}"`:''}>${campos(tp,it)}${pe('itens',it&&id)}</form>`});
}
function janFixo(id){
  del=null;const f=fixos.find(x=>x.id===id);
  UI.abre({g:'din',t:f?f.nome:'Novo gasto fixo',h:()=>`<form class="fo" data-col="fixos"${f?` data-id="${esc(id)}"`:''}><label class="grow">Nome<input name="nome" required value="${esc(f&&f.nome)}"></label><label>Valor (R$)<input name="valor" inputmode="decimal" required value="${esc(nv(f&&f.valor))}"></label>${pe('fixos',f&&id)}</form>`});
}
/* tudo que está cadastrado no cartão, por tipo */
function janCad(){
  UI.abre({g:'din',t:'Cadastro do cartão',s:'itens recorrentes e parcelados da fatura',h:()=>{
    const t=UI.s('cad','mensal'),l=itens.filter(i=>i.tipo===t).sort((a,b)=>ordem[t](a)-ordem[t](b)||String(a.nome).localeCompare(b.nome));
    return seg('cad',Object.entries(TIP).map(([k,n])=>[k,n,itens.filter(i=>i.tipo===k).length]),t,'Tipo')+`<div style="height:8px"></div>`+(l.length?ls(l.map(i=>li('',esc(i.nome),QUANDO[t](i),rs(i.valor),{f:'itemCad',a:i.id}))):UI.vz('Nenhum item cadastrado.'))+(t==='mensal'||t==='anual'?`<p class="ft"><span>Total por ${t==='mensal'?'mês':'ano'}</span><b>${rs(somaV(l))}</b></p>`:'')},
    pe:()=>`<button class="btn cheio" data-f="itemNovo">Adicionar</button>`});
}

/* em cima da barra: inteiro no Mac, encurtado no iPhone */
const NUM=v=>UI.cel()?curto(v):Math.round(v).toLocaleString('pt-BR');

/* ── Cartões ── */
/* fatura de antes do cadastro: só o total do banco, comparado com o ano */
function cardVelho(k,com){
  const f=reais[key(Math.floor(k/12),k%12)],L=(n,v,sub)=>li('',n,sub||'',v);
  if(!f)return cx('Detalhes da fatura',UI.vz(ok?'Nenhuma fatura registrada neste mês.':'Carregando…'),{cls:'hf'});
  const o=[...com].sort((a,b)=>b.v-a.v),mx=o[0],mn=o[o.length-1],med=com.reduce((a,r)=>a+r.v,0)/com.length,d=f.venc?f.venc.split('-').reverse().join('/'):'';
  return cx('Detalhes da fatura',ls([L('Valor',rs(f.valor)),L(d?'Vencimento':'Origem',d||'pagamento na Carteira'),L('Posição no ano',`${o.findIndex(r=>r.m===k%12)+1}ª maior de ${com.length}`),L('Média do ano',rs(med)),L('Maior fatura',rs(mx.v),MESL[mx.m]),L('Menor fatura',rs(mn.v),MESL[mn.m])]),{cls:'hf',q:'Valor fechado pelo banco. Os itens de cada fatura só existem a partir de janeiro de 2027.'});
}
function vCartoes(){
  const k=K(),velho=k<CAD0,tp=ano*12<CAD0?'tudo':UI.s('cT','tudo'),passa=x=>tp==='tudo'||x.it.tipo===tp,l=doMes(ano,sel),tot=soma(l),antes=totDe(k-1),dd=tot-antes;
  const ms=MES.map((_,m)=>{const x=doMes(ano,m);return{m,v:soma(x.filter(passa)),t:soma(x),p:tp==='tudo'&&ano*12>=CAD0?Object.keys(TIP).map((t,i)=>({n:TIP[t],v:soma(x.filter(y=>y.it.tipo===t)),k:UI.TOM[i]})):null}}),anoT=ms.reduce((a,r)=>a+r.v,0),com=ms.filter(r=>r.v),nM=com.length||1;
  const vis=l.filter(passa).sort((a,b)=>b.v-a.v),n=UI.s('cV','')==='1'?99:9;
  const SUB={mensal:x=>'todo dia '+(+x.it.dia),anual:()=>'uma vez por ano',parcela:x=>'parcela '+x.k.replace('/',' de '),avulso:()=>'só neste mês'};
  /* parcelas em andamento, da que acaba antes pra que acaba depois */
  const agora=PY*12+PM,par=itens.filter(i=>i.tipo==='parcela'&&ym(i.fim)>=agora).sort((a,b)=>ym(a.fim)-ym(b.fim)).map(i=>{const q=ym(i.fim)-ym(i.inicio)+1,f=Math.max(0,Math.min(q,agora-ym(i.inicio)));return{i,q,f}});
  return hl(`Fatura de ${MESL[sel]}${anoSe(k)}: ${velho&&!l.length?'sem registro':rs(tot)}`,!antes||!l.length?'':Math.abs(dd)<.005?`Igual à de ${MESL[(k-1)%12]}.`:`${UI.delta(tot,antes,{menos:1,com:'que '+MESL[(k-1)%12]})}(${rt(Math.abs(dd))})`,`<div class="dr"><button class="btn" data-f="cadastro">Cadastro</button><button class="btn" data-f="compra">Nova compra</button></div>`)+aviso()+`<div class="gd">
  ${cx('Fatura mensal em '+ano,UI.barras(ms.map(r=>({l:MES[r.m],v:r.v,p:r.p,on:r.m===sel,f:'fatMes',a:r.m,t:`${CAP(MESL[r.m])}|${rt(r.v)}${(r.p||[]).filter(q=>q.v).map(q=>`|${q.n}~${rt(q.v)}`).join('')}`})),{alt:190,fmt:NUM})+(tp==='tudo'&&ano*12>=CAD0?UI.leg(Object.keys(TIP).map((t,i)=>[TIP[t],UI.TOM[i]])):''),{cls:'hf',q:ano*12<CAD0?'Total de cada fatura fechada pelo banco, no mês do vencimento. Clique em um mês para abrir.':'Total da fatura de cada mês. Clique em um mês para abrir.',sub:`<b>${rt(anoT)}</b> no ano, <b>${rt(anoT/nM)}</b> por mês`})}
  ${velho?cardVelho(k,com)+'</div>':`  ${cx('Fatura por tipo de gasto',l.length?UI.rosca(Object.keys(TIP).map((t,i)=>({n:TIP[t],v:soma(l.filter(x=>x.it.tipo===t)),t:`${UI.pl(l.filter(x=>x.it.tipo===t).length,'item','itens')}, ${rt(soma(l.filter(x=>x.it.tipo===t)))}`,k:UI.TOM[i]})),mil(tot),'na fatura'):UI.vz(ok?'Nenhum item neste mês.':'Carregando…'),{cls:'hf'})}
  ${cx('Itens da fatura',`<div class="fl">${seg('cT',[['tudo','Tudo'],...Object.entries(TIP)],tp,'Tipo de gasto')}</div>`+(vis.length?!UI.cel()?UI.tabela([['Nome',IC.nome,'nm'],['Tipo',IC.tipo],['Quando',IC.semana,'mu'],['Valor',IC.valor,'d']],vis.slice(0,n).map(x=>({f:'item',a:x.it.id,c:[`<div><b>${esc(x.it.nome)}</b></div>`,`<span class="tg">${{mensal:'Mensal',anual:'Anual',parcela:'Parcela',avulso:'Avulso'}[x.it.tipo]}</span>`,SUB[x.it.tipo](x),rs(x.v)]}))):ls(vis.slice(0,n).map(x=>li('',esc(x.it.nome),SUB[x.it.tipo](x),rs(x.v),{f:'item',a:x.it.id}))):UI.vz(ok?'Nenhum item neste mês.':'Carregando…'))+(vis.length>9?`<p class="ft">${`<button class="lk" data-s="cV:${n===9?1:''}">${n===9?'Ver os '+vis.length:'Ver menos'}</button>`}</p>`:''),{cls:'w2',dir:`<span class="tg">${UI.pl(vis.length,'item','itens')}</span>`})}
  ${cx('Parcelas em aberto',par.length?hb(par.map(({i,q,f})=>({n:esc(i.nome),sub:`${f} de ${q} pagas`,v:'até '+ymTxt(ym(i.fim)),p:f/q,f:'item',a:i.id})))+`<p class="ft" style="margin-top:14px"><span>Redução na fatura após a quitação: <b>${rt(par.reduce((a,x)=>a+(+x.i.valor||0),0))}</b> por mês</span></p>`:UI.vz('Nenhuma parcela em aberto.'),{cls:'st',q:'Compras parceladas, em ordem de término.'})}</div>`}`;
}

/* ── Salário ── */
const sobraDe=k=>sal().liq-somaV(manuais())-totDe(k);
function vSalario(){
  const{o,usd,tar,bruto,das,darf,ct,liq}=sal(),k=K(),fat=totDe(k),fx=somaV(manuais()),sobra=liq-fx-fat,B=bruto||1,pc=UI.s('sP','rs')==='pc';
  const v=(x,m)=>pc?`${m?'−':''}${(x/B*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`:m?rs(-x):rs(x);
  let r=bruto;const tira=(n,x,sub)=>{r-=x;return{n,sub,v:v(x,1),de:Math.max(0,r)/B,p:x/B,cls:'so'}},fica=(n,x,sub)=>({n,sub,v:v(x),p:Math.max(0,x)/B,cls:'to'});
  const casc=[fica('Bruto',bruto,`US$ ${(usd-tar).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})} × ${(+o.cambio||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}`),tira('Contabilidade',ct),tira('DAS',das,nv(o.imp1||0)+'%'),tira('DARF',darf),fica('Líquido',liq),tira('Fixos',fx,'fora do cartão'),tira('Fatura de '+MESL[sel],fat),fica('Sobra',sobra)];
  const ms=Array.from({length:12},(_,i)=>PY*12+PM+i);
  return hl(`${sobra<0?'Déficit':'Sobra'} em ${MESL[sel]}${anoSe(k)}: <span class="${sobra<0?'neg':''}">${rs(Math.abs(sobra))}</span>`,`${sobra<0?'Saídas equivalem':'Equivale'} a ${Math.round((sobra<0?bruto-sobra:sobra)/B*100)}% do salário bruto.`,'<div class="dr"><button class="btn" data-f="salario">Editar valores</button></div>')+kpis([['Recebido na Wise','US$ '+(+o.usd||0).toLocaleString('pt-BR',{maximumFractionDigits:2})],['Câmbio',(+o.cambio||0).toLocaleString('pt-BR',{minimumFractionDigits:2})],['Tarifa Wise',nv(o.tarifa||0)+'%','US$ '+tar.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})],['Contabilidade',rs(ct)],['DAS',nv(o.imp1||0)+'%',rt(das)],['DARF',rs(darf)]])+`<div class="gd" style="margin-top:14px">
  ${cx('Detalhamento do salário',hb(casc),{cls:'hf',dir:seg('sP',[['rs','R$'],['pc','%']],pc?'pc':'rs','Mostrar em')})}
  ${cx('Sobra projetada, 12 meses',UI.barras(ms.map(m=>({l:MES[m%12],v:sobraDe(m),on:m===k,f:'fatMesK',a:m,t:`${mesAno(m)}|${rt(sobraDe(m))}`})),{alt:282,fmt:NUM}),{cls:'hf',q:'Projeção com o salário e os fixos atuais. Só a fatura muda de um mês para o outro.',sub:`Média de <b>${rt(ms.reduce((a,m)=>a+sobraDe(m),0)/12)}</b> por mês`})}</div>`;
}
function janSal(){
  const o=cfg,p=(n,l)=>`<label>${l}<input name="${n}" inputmode="decimal" value="${esc(nv(o[n]))}"></label>`;
  UI.abre({g:'din',t:'Valores mensais',s:'a alteração vale para todos os meses',h:()=>`<form class="fo" data-col="config" data-id="salario">${p('usd','Recebido (US$)')}${p('cambio','Câmbio')}${p('tarifa','Tarifa Wise (%)')}${p('contab','Contabilidade (R$)')}${p('imp1','DAS (%)')}${p('imp2','DARF (R$)')}${pe('config')}</form>`});
}

/* ── Fixos ── */
function vFixos(){
  const l=manuais(),a=autos(),t=somaV(l)+a.reduce((x,y)=>x+y.v,0),R=Carteira.reserva(),q=R&&t?R.saldo/t:null;
  const todos=[...l.map(f=>({n:esc(f.nome),v:+f.valor||0,f:'fixo',a:f.id})),...a.map(y=>({n:y.nome,sub:'automático, '+y.info,v:y.v,f:'cadTipo',a:y.t,au:1}))].sort((x,y)=>y.v-x.v),mx=Math.max(...todos.map(x=>x.v),1);
  return hl(`Custo fixo mensal: ${rs(t)}`,`${rt(somaV(l))} cadastrados e ${rt(a.reduce((x,y)=>x+y.v,0))} do cartão.`,'<div class="dr"><button class="btn" data-f="fixoNovo">Novo gasto fixo</button></div>')+`<div class="gd">
  ${cx('Gastos fixos',todos.length?hb(todos.map(x=>({n:x.n,sub:[Math.round(x.v/(t||1)*100)+'%',x.sub].filter(Boolean).join(', '),v:rs(x.v),p:x.v/mx,f:x.f,a:x.a,cls:x.au?'so':''}))):UI.vz(ok?'Nenhum item cadastrado.':'Carregando…'),{cls:'w2',q:'Gastos cadastrados aqui e os recorrentes do cartão, que são editados em Cartões.'})}
  ${cx('Reserva de emergência',(q!=null?`<div class="pz"><b class="vv">${UI.n1(q)} ${q>=2?'meses':'mês'}</b><span class="dl">de cobertura em ${esc(R.nome)}</span></div>`:'')+hb([3,4,5,6].map(n=>({n:`${n} meses`,sub:q!=null?(q>=n?'atingido':`faltam ${rt(t*n-R.saldo)}`):'',v:rs(t*n),p:q!=null?q/n:0}))),{cls:'st',q:'Quantos meses de custo fixo o saldo guardado paga.'})}</div>`;
}

/* ── Road to 1M ── */
const idTxt=m=>{const a=idade(m);return `${Math.floor(a/12)} anos${a%12?' e '+(a%12)+(a%12===1?' mês':' meses'):''}`};
function roadCima(){
  const s=sim(P,MAXM),c=cross(s,GOAL),h=c<0?null:s[c];
  return hl(c<0?'Meta não atingida em 50 anos':c===0?'Meta de R$ 1 milhão atingida':`Previsão de R$ 1 milhão: ${mesAno(Y0*12+M0+c)}`,c>0?`Em ${dur(c)}, aos ${idTxt(c)}. Valor líquido de imposto.`:'')+kpis([['Total investido',h?mil(h.c):'-','patrimônio atual mais aportes'],['Rendimento total',h?mil(h.v-h.c):'-',h?Math.round((h.v-h.c)/h.v*100)+'% do total':''],['Imposto no resgate',h?mil(h.t):'-',h?`rendimento líquido de ${mil(h.v-h.c-h.t)}`:'']]);
}
function roadGraf(){
  const full=sim(P,MAXM),c=cross(full,GOAL),pd=UI.s('rP','meta'),span=pd==='meta'?(c>0?Math.min(MAXM,Math.ceil((c+12)/12)*12):180):+pd*12,s=full.slice(0,span+1),liq=UI.s('rV','liq')==='liq';
  const xs=s.map((_,i)=>i/span),an=span/12,ev=Math.max(1,Math.ceil(an/(UI.cel()?4:8))),rot=[];for(let j=0;j<=an;j+=ev)rot.push([j/an,String(Y0+j)]);
  const pts=[];for(let k=1;k*GOAL<=s[span].n;k++){const q=cross(s,GOAL*k);if(q>0)pts.push({x:q/span,v:s[q].n,t:when(q)})}
  return UI.linha({xs,rot,alt:UI.cel()?210:282,min:0,ticks:5,metas:[{v:GOAL,t:'Meta de R$ 1 mi'}],pontos:pts.slice(0,3),
    series:liq?[{v:s.map(p=>p.n),area:true}]:[{v:s.map(p=>p.c),area:'color-mix(in srgb,var(--c) 34%,transparent)',so:true},{v:s.map(p=>p.n),base:s.map(p=>p.c),area:'color-mix(in srgb,var(--c) 15%,transparent)',so:true},{v:s.map(p=>p.v),base:s.map(p=>p.n),area:'color-mix(in srgb,var(--menos) 34%,transparent)',so:true},{v:s.map(p=>p.n)}],
    dica:m=>`${when(m)}, ${m?dur(m):'hoje'}${UI.d2([['Investido',mil(s[m].c)],['Rendimento',mil(s[m].v-s[m].c)],['Imposto','−'+mil(s[m].t)],['Líquido',mil(s[m].n)]])}`})+(liq?'':`<div class="lg"><span><i style="--k:34%"></i>Investido</span><span><i style="--k:15%"></i>Rendimento líquido</span><span><i style="background:color-mix(in srgb,var(--menos) 34%,var(--trk))"></i>Imposto</span></div>`);
}
/* quando o patrimônio líquido chega em cada level */
const chega=v=>{const c=cross(sim(P,MAXM),v);return c<0?'não chega em 50 anos':c===0?'já passou':`${when(c)}, daqui a ${dur(c)}`};
function roadLevel(){
  const L=lvl(P.start),ms=[5e4,...Array.from({length:10},(_,i)=>(i+1)*1e5)];
  return `<div style="display:flex;gap:16px;align-items:center">${UI.anel(L.pct/100,Math.floor(L.pct)+'%','do level')}<div><b class="vv">LEVEL ${L.n}</b><p class="dl"><b>${mil(Math.max(0,L.meta-P.start))}</b> para a meta de ${kfmt(L.meta)}</p></div></div>
  <div class="lv" role="img" aria-label="Level ${L.n} de ${ms.length}">${ms.map((m,i)=>`<i style="--p:${i+1<L.n?100:i+1===L.n?L.pct.toFixed(0):0}%" data-dica="${esc(`LEVEL ${i+1}, ${kfmt(m)}|${chega(m)}`)}"></i>`).join('')}</div><p class="ft"><span>${kfmt(L.meta)} ${P.start>=L.meta?'':'em '+chega(L.meta).split(',')[0]}</span>${lk('Ver os levels','levels')}</p>`;
}
function roadAno(){
  const full=sim(P,MAXM),c=cross(full,GOAL),N=Math.ceil(Math.min(MAXM,Math.max(c>0?c+24:MAXM,60))/12);
  let y='';for(let j=1;j<=N;j++){const A=full[12*j],B=full[12*(j-1)],ap=A.c-B.c,hit=c>12*(j-1)&&c<=12*j;y+=`<tr class="${hit?'on':''}"><td>${when(12*j)}</td><td>${Math.floor(idade(12*j)/12)}</td><td>${mil(ap)}</td><td>${mil(A.v-B.v-ap)}</td><td>${mil(A.v)}</td><td>−${mil(A.t)}</td><td>${mil(A.n)}</td></tr>`}
  return `<div class="tb_"><table><thead><tr><th>Mês</th><th>Idade</th><th>Investido no ano</th><th>Rendimento no ano</th><th>Bruto</th><th>Imposto</th><th>Líquido</th></tr></thead><tbody>${y}</tbody></table></div><p class="nota" style="margin-top:12px">Imposto de renda se resgatar tudo naquele mês, só sobre o rendimento e contado aporte por aporte: 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima disso.</p>`;
}
function vRoad(){
  const ex=FIELDS.every(([k])=>P[k]===DEF[k]),N={start:'Patrimônio atual',monthly:'Aporte mensal',rate:'Rendimento anual bruto'};
  return `<div id="rCima">${roadCima()}</div><div class="gd" style="margin-top:14px">
  ${cx('Projeção de patrimônio',`<div class="fl">${seg('rV',[['liq','Líquido'],['comp','Composição']],UI.s('rV','liq'),'O que mostrar')}</div><div id="rGraf">${roadGraf()}</div><p class="ft" style="margin-top:8px"><span>Valores líquidos de imposto</span>${lk('Projeção anual','anoAno')}</p>`,{cls:'w2',dir:seg('rP',[['meta','Até a meta'],[5,'5 anos'],[10,'10'],[15,'15']],UI.s('rP','meta'),'Período')})}
  <div class="pil">${cx('Level de patrimônio',`<div id="rLev">${roadLevel()}</div>`)}
  ${cx('Simulador',`<div class="cps" id="inp">${FIELDS.map(([k,,kind])=>`<label>${N[k]}<span class="inb">${kind==='money'?'<span>R$</span>':''}<input data-k="${k}" data-kind="${kind}" inputmode="decimal" value="${esc(fmtIn(k,kind))}">${kind==='pct'?'<span>%</span>':''}</span></label>`).join('')}</div>`,{q:'Altere um valor para recalcular a data da meta. As alterações ficam salvas.',sub:ex?'valores de exemplo':''})}</div></div>`;
}
function salvaRoad(){
  clearTimeout(salvaT);
  salvaT=setTimeout(async()=>{if(!db)return;try{await db.doc('config/road').set({start:P.start,monthly:P.monthly,rate:P.rate})}catch(e){erro('Não salvou as premissas ('+(e&&e.code||'erro')+').')}},700);
}

/* ── Financiamento ── */
const finOk=()=>+fin.saldo>0&&+fin.parcela>0&&!isNaN(ym(fin.mes));
const sj=l=>l.reduce((a,x)=>a+x.ju,0);
/* o alto da página conta a parcela mais a amortização mensal do simulador (decisão do Maia). A amortização única não entra */
function finCima(){
  const B=ym(fin.mes),A=finSim(fin),S=finSim(fin,extraV),f=B+S.length-1,so=mesAno(B+A.length-1),pr=+fin.prazo||0,re=+fin.restante||0,pg=fin.inicio?B-ym(fin.inicio):0,el=pr-re-pg; // pg: meses desde a primeira parcela; el: as que a amortização tirou do prazo
  return hl(`Quitação prevista: ${mesAno(f)}`,`Em ${dur(Math.max(0,f-(Y0*12+M0)))||'menos de um mês'}, ${extraV?`com ${mil(extraV)} por mês além da parcela. Só com a parcela: ${so}`:'pagando só a parcela'}.`,'<div class="dr"><button class="btn" data-f="finAtual">Atualizar saldo</button></div>')
    +kpis([['Saldo devedor',rs(fin.saldo),'parcela de '+ymTxt(B)],...(pg>0?[['Parcelas pagas',pg,el>0?`mais ${el} eliminada${el>1?'s':''} por amortização`:'']]:[]),['Parcelas restantes',S.length,extraV?A.length+' só com a parcela':pr?'de '+pr:''],['Juros até o fim',mil(sj(S)),extraV?mil(sj(A))+' só com a parcela':'']]);
}
const CORF=['color-mix(in srgb,var(--c) 40%,var(--trk))','color-mix(in srgb,var(--c) 70%,var(--trk))','var(--c)'];
const cen=()=>{const l=[{x:0,n:'Sem extra',c:'var(--mute)'},...linhas.map((x,k)=>({x,k,n:mil(x),c:CORF[k]}))];if(extraV&&!l.some(c=>c.x===extraV))l.push({x:extraV,n:mil(extraV),c:'var(--ink)',d:1});return l};
function finGraf(){
  const B=ym(fin.mes),so=UI.s('fV','meu')==='meu',base=so?[{x:0,n:'Sem extra',c:'var(--mute)'},...(extraV?[{x:extraV,n:'Com '+mil(extraV),c:'var(--c)'}]:[])]:cen();
  const cs=base.map(c=>({...c,v:finSim(fin,c.x).map(x=>x.s).concat(0)})),span=Math.max(...cs.map(c=>c.v.length-1),1),y0=Math.floor(B/12),y1=Math.floor((B+span)/12),ev=(y1-y0)/(UI.cel()?4:8)>3?5:(y1-y0)/(UI.cel()?4:8)>1.5?3:1,rot=[];
  for(let a=Math.ceil(y0/ev)*ev;a<=y1;a+=ev){const m=a*12-B;if(m>=0&&m<=span)rot.push([m/span,String(a)])}
  let u=9,al=0;const pts=cs.slice().sort((p,q)=>p.v.length-q.v.length).map(c=>{const x=(c.v.length-1)/span;al=Math.abs(x-u)<(UI.cel()?.2:.1)?al+1:0;u=x;return{x,v:0,c:c.c,t:ymTxt(B+c.v.length-2),dy:0,al}});
  return UI.linha({xs:Array.from({length:span+1},(_,i)=>i/span),rot,alt:UI.cel()?210:276,min:0,ticks:5,series:cs.map(c=>({c:c.c,dash:c.d,area:so&&c.x>0,v:Array.from({length:span+1},(_,i)=>i<c.v.length?c.v[i]:null)})),pontos:pts.map(p=>({...p,dy:-p.al*15})),
    dica:m=>mesAno(B+m)+UI.d2(cs.map(c=>[c.n,m<c.v.length-1?mil(c.v[m]):'quitado']))});
}
function finParc(){
  const p=finSim(fin)[0];if(!p)return '';const ex=(+fin.seguro||0)+(+fin.taxa||0);
  return `<div class="pz"><b class="vv">${rs(+fin.parcela)}</b></div>${UI.faixa([{n:'Amortização',v:p.am,t:mil(p.am)},{n:'Juros',v:p.ju,t:mil(p.ju)},{n:'Seguro e taxa',v:ex,t:mil(ex)}])}<p class="ft" style="margin-top:12px"><span><b>${Math.round(p.am/(+fin.parcela)*100)}%</b> do valor amortiza a dívida</span></p>`;
}
/* dois simuladores separados, os dois contra o contrato só com a parcela: x é o extra de todo mês, u é o valor pago uma vez, hoje */
const REF=[5000,10000,20000,30000,50000,100000];
function simula(u,x=0){
  const A=finSim(fin),N=finSim(fin,x,u),B=ym(fin.mes);
  return{A,N,meses:A.length-N.length,juros:sj(A)-sj(N),fA:mesAno(B+A.length-1),fN:N.length?mesAno(B+N.length-1):'hoje'};
}
const tempo=r=>r.meses>0?dur(r.meses):r.juros>0?'menos de 1 mês':'nenhum mês';
function finSimu(){
  const r=simula(simV);
  return kpis([['Economia de juros',mil(r.juros)],['Redução do prazo',tempo(r)]])
    +`<div class="tx cmp"><table><thead><tr><th></th><th class="d">Só a parcela</th><th class="d">Com ${mil(simV)}</th></tr></thead><tbody>${[['Quitação',r.fA,r.fN],['Parcelas restantes',r.A.length,r.N.length],['Juros até o fim',mil(sj(r.A)),mil(sj(r.N))]].map(([n,a,b])=>`<tr><td>${n}</td><td class="d mu">${a}</td><td class="d"><b>${b}</b></td></tr>`).join('')}</tbody></table></div>`;
}
function finMes(){
  const r=simula(0,extraV);
  return `<div class="rcs" style="grid-template-columns:minmax(0,1fr)">${[['Quitação',r.fN],['Redução do prazo',tempo(r)],['Economia de juros',mil(r.juros)]].map(([n,v])=>`<div><span>${n}</span><b>${v}</b></div>`).join('')}</div>`;
}
function finRef(){
  return `<div class="tx ref"><table><thead><tr><th>Amortização</th><th class="d">Prazo menor em</th><th class="d">Economia de juros</th></tr></thead><tbody>${REF.map(v=>{const r=simula(v);return `<tr data-f="simV" data-a="${v}"${v===simV?' class="on"':''}><td><button class="lk">${mil(v)}</button></td><td class="d">${tempo(r)}</td><td class="d"><b>${mil(r.juros)}</b></td></tr>`}).join('')}</tbody></table></div>`;
}
function vFin(){
  if(!finOk())return hl('Financiamento da casa',ok?'Preenche a atualização do banco pra começar.':'Carregando…','<div class="dr"><button class="btn cheio" data-f="finAtual">Preencher</button></div>');
  const so=UI.s('fV','meu')==='meu';
  return `<div id="fCima">${finCima()}</div><div class="gd" style="margin-top:14px">
  ${cx('Evolução do saldo devedor',`<div class="fl">${seg('fV',[['meu','Simulação mensal'],['comp','Comparar cenários']],so?'meu':'comp','O que mostrar')}</div>${so?'':`<div class="fl">${linhas.map((x,k)=>`<label class="inb" style="flex:1 1 130px;border-left:3px solid ${CORF[k]}"><span>R$</span><input class="lin" data-k="${k}" inputmode="decimal" aria-label="Extra por mês da linha ${k+1}" value="${Math.round(x).toLocaleString('pt-BR')}"></label>`).join('')}</div>`}<div id="fGraf">${finGraf()}</div><p class="ft" style="margin-top:8px"><span>Estimativa com a TR de ${p4(trP(fin))} ao mês</span>${lk('Metodologia do cálculo','finComo')}</p>`,{cls:'w2',q:'Saldo devedor previsto mês a mês, só com a parcela e com a amortização mensal simulada.'})}
  <div class="pil">${cx('Simulador de amortização mensal',`<label class="inb"><span>R$</span><input id="extraIn" inputmode="decimal" aria-label="Amortização extra por mês" value="${extraV?Math.round(extraV).toLocaleString('pt-BR'):''}" placeholder="0"><span>por mês</span></label><div id="fMes" style="margin-top:12px">${finMes()}</div>`,{q:'Efeito de pagar esse valor todo mês além da parcela, comparado a pagar só a parcela.'})}
  ${cx('Próxima parcela',`<div id="fParc">${finParc()}</div>`)}</div>
  ${cx('Simulador de amortização única',`<div class="fl"><label class="inb" style="flex:1 1 150px"><span>R$</span><input id="simIn" inputmode="decimal" aria-label="Valor da amortização única" value="${simV?Math.round(simV).toLocaleString('pt-BR'):''}" placeholder="0"><span>uma vez</span></label></div><div id="fSim">${finSimu()}</div>`,{cls:'hf',q:'Efeito de um único pagamento feito hoje, com redução do prazo, comparado a pagar só a parcela.'})}
  ${cx('Economia por valor',`<div id="fRef">${finRef()}</div>`,{cls:'hf',q:'Efeito de cada valor pago uma única vez, hoje. Clique em um valor para simular.'})}</div>`;
}
function janFin(){
  const f=fin,campo=([k,l,t])=>`<label>${l}<input name="${k}"${t?` type="${t}"`:' inputmode="decimal"'} value="${esc(t?f[k]||'':nv(f[k]==null&&k==='tr'?trP(f):f[k]))}"></label>`;
  UI.abre({g:'fut',t:'Atualizar saldo',s:'valores do app do banco, após o vencimento da parcela',h:()=>`<form class="fo" data-col="config" data-id="financiamento">${FIN.map(campo).join('')}<p class="nota tudo">Juros do contrato e TR prevista quase nunca mudam:</p>${FCT.map(campo).join('')}${pe('config')}</form>`});
}

/* a fatura daqui não bate com a da Carteira: aviso com botão, no Início e em Cartões */
function aviso(){
  const l=Carteira.pronto()?difs():[];if(!l.length)return '';
  return `<div class="av"><span>${l.map(f=>`A fatura de ${mesAno(ym(f.ym))} está em ${rt(f.valor/100)} na Carteira e em ${rt(f.certo/100)} em Cartões.`).join('<br>')}</span><button class="btn" data-f="acerta">Usar o valor de Cartões</button></div>`;
}

/* ── o que cada clique faz ── */
UI.faz('simV',v=>{simV=+v;salvaAmort();App.agora()});UI.faz('acerta',()=>{difs().forEach(x=>Carteira.mudaFatura(x.id,x.certo));App.pinta()});
UI.faz('item',id=>janItem(id));UI.faz('itemCad',id=>janItem(id,null,janCad));UI.faz('itemNovo',()=>janItem(null,UI.s('cad','mensal'),janCad));
UI.faz('cadastro',janCad);UI.faz('cadTipo',t=>{UI.S.cad=t;janCad()});UI.faz('compra',()=>nova());
UI.faz('fatMes',m=>{poeMes(ano*12+ +m);App.agora()});UI.faz('fatMesK',k=>{poeMes(+k);App.agora()});
UI.faz('salario',janSal);UI.faz('fixo',janFixo);UI.faz('fixoNovo',()=>janFixo());UI.faz('finAtual',janFin);
UI.faz('anoAno',()=>UI.abre({g:'fut',t:'Projeção anual',s:'com os valores atuais',h:roadAno}));
UI.faz('levels',()=>UI.abre({g:'fut',t:'Levels de patrimônio',s:'datas pelo patrimônio líquido, com os valores atuais',h:()=>{const L=lvl(P.start);return ls([5e4,...Array.from({length:10},(_,i)=>(i+1)*1e5)].map((m,i)=>li(`<span class="tg${i+1<=L.n?' bo_':''}">${i+1}</span>`,kfmt(m),i+1===L.n?'level atual':'',`<span class="dl">${i+1<L.n?'feito':chega(m)}</span>`)))}}));
UI.faz('finComo',()=>UI.abre({g:'fut',t:'Metodologia do cálculo',h:()=>`<p style="line-height:1.5">O banco corrige o saldo pela TR todo mês e cobra os juros sobre o saldo corrigido. A parcela sobe na mesma proporção. Por isso, sem amortização extra, a dívida ainda sobe por uns anos antes de cair.</p><p style="line-height:1.5;margin-top:10px">A amortização extra encurta o prazo. A TR dos próximos meses é uma previsão de ${p4(trP(fin))} ao mês, então as datas são estimativa.</p>`}));
UI.faz('apaga',async p=>{
  if(del!==p){del=p;UI.monta();return}
  try{const antes=batem();await db.doc(p).delete();acompanha(antes);del=null;UI.volta();App.pinta()}catch(e){erro('Não apagou ('+(e&&e.code||'erro')+').');UI.fecha()}
});
document.addEventListener('submit',e=>{if(!e.target.matches('form[data-col]'))return;e.preventDefault();salvar(e.target)});
/* digitar nas premissas ou na amortização refaz só o resultado, sem tirar o foco do campo */
const poe=(id,h)=>{const e=UI.$(id);if(e)e.innerHTML=h};
const salvaAmort=()=>{clearTimeout(salvaX);salvaX=setTimeout(async()=>{salvaX=null;if(!db)return;try{await db.doc('config/amortiza').set({extra:extraV,linhas,unica:simV})}catch(err){erro('Não salvou a amortização ('+(err&&err.code||'erro')+').')}},400)};
document.addEventListener('input',e=>{const el=e.target;
  if(el.matches('#inp input')){const v=parse(el.value,el.dataset.kind);el.closest('.inb').classList.toggle('bad',v===null);if(v===null)return;P[el.dataset.k]=v;poe('rCima',roadCima());poe('rGraf',roadGraf());poe('rLev',roadLevel());salvaRoad();return}
  if(el.id==='simIn'){const v=el.value.trim()===''?0:parse(el.value,'money');el.closest('.inb').classList.toggle('bad',v===null);if(v===null)return;simV=v;poe('fSim',finSimu());poe('fRef',finRef());salvaAmort();return}
  if(el.id!=='extraIn'&&!el.classList.contains('lin'))return;
  const v=el.value.trim()===''?0:parse(el.value,'money');el.closest('.inb').classList.toggle('bad',v===null);if(v===null)return;
  if(el.id==='extraIn')extraV=v;else linhas[+el.dataset.k]=v;
  poe('fCima',finCima());poe('fGraf',finGraf());poe('fMes',finMes());
  salvaAmort()});

async function salvar(f){
  const col=f.dataset.col,id=f.dataset.id,d=Object.fromEntries(new FormData(f));
  if(!db)return ruim(f,'Sem conexão com os dados. Recarregue a página.');
  let o;
  if(col==='itens'){
    const t=f.dataset.t;o={tipo:t,nome:(d.nome||'').trim(),valor:num(d.valor)};
    if(!o.nome||isNaN(o.valor))return ruim(f,'Preencha nome e valor (ex.: 129,90).');
    if(t==='mensal')o.dia=+d.dia;
    if(t==='anual')o.mes=+d.mes;
    if(t==='parcela'){o.inicio=d.inicio;o.fim=d.fim;if(!(ym(o.fim)>=ym(o.inicio)))return ruim(f,'A última parcela tem que ser no mesmo mês da primeira ou depois.')}
    if(t==='avulso')o.mes=d.mes;
  }else if(col==='fixos'){
    const old=fixos.find(x=>x.id===id);o={nome:(d.nome||'').trim(),valor:num(d.valor),ordem:old?old.ordem:Date.now()};
    if(!o.nome||isNaN(o.valor))return ruim(f,'Preencha nome e valor.');
  }else{
    o={};for(const[k,v]of Object.entries(d)){if(v.trim()==='')continue;if(k==='mes'){if(isNaN(ym(v)))return ruim(f,'Mês inválido.');o[k]=v;continue}const n=num(v);if(isNaN(n))return ruim(f,'Valor inválido em '+k+'.');o[k]=n}
    if(id==='financiamento')o=Object.assign({},fin,o);
  }
  try{const antes=batem();id?await db.doc(col+'/'+id).set(o):await db.collection(col).add(o);acompanha(antes);UI.volta();App.pinta()}
  catch(e){ruim(f,'Não salvou ('+(e&&e.code||'erro')+'). Tente de novo.')}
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

const banco=fazBanco('office_docs');
function liga(){
  db=banco.db;banco.aoVivo();
  const fail=e=>erro('Os dados pararam de atualizar ('+(e.code||'erro')+'). Recarregue a página.');
  const foco=q=>document.activeElement&&document.activeElement.matches(q);
  db.collection('itens').onSnapshot(s=>{itens=s.docs.map(d=>Object.assign({id:d.id},d.data()));ok=true;App.pinta()},fail);
  db.collection('faturas').onSnapshot(s=>{reais=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));App.pinta()},fail);
  db.collection('fixos').onSnapshot(s=>{fixos=s.docs.map(d=>Object.assign({id:d.id},d.data()));App.pinta()},fail);
  db.doc('config/salario').onSnapshot(s=>{cfg=s.exists?s.data():{};App.pinta()},fail);
  db.doc('config/amortiza').onSnapshot(s=>{if(salvaX||foco('#extraIn,.lin,#simIn'))return;const o=s.exists?s.data():{};extraV=+o.extra||0;if(typeof o.unica==='number')simV=o.unica;if(Array.isArray(o.linhas)&&o.linhas.length===3)linhas=o.linhas.map(v=>+v||0);App.pinta()},fail);
  db.doc('config/financiamento').onSnapshot(s=>{fin=s.exists?s.data():{};App.pinta()},fail);
  db.doc('config/road').onSnapshot(s=>{road=s.exists?s.data():null;if(road&&!foco('#inp input'))FIELDS.forEach(([k])=>{if(typeof road[k]==='number')P[k]=road[k]});App.pinta()},fail);
}
const VISTA={cartoes:vCartoes,salario:vSalario,fixos:vFixos,road:vRoad,fin:vFin};
return{liga,banco:()=>db,recarrega:()=>banco.recarrega(),nova,aviso,pagina:p=>VISTA[p](),mes:()=>MESL[sel]+' '+ano,
  anda:d=>poeMes(d?ano*12+sel+d:PY*12+PM)};
})();
