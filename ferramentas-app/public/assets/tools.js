(function(){
'use strict';
const TOOLS=['calendario-contas','diario-gastos','metas-economia'];
const CAP=100000000000, LIMIT=3000;
const pad=n=>String(n).padStart(2,'0');
const today=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const validMonth=m=>typeof m==='string'&&/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(m);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&validMonth(d.slice(0,7))&&+d.slice(8)>=1&&+d.slice(8)<=new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).getUTCDate();
const isMoney=n=>Number.isSafeInteger(n)&&n>=0&&n<=CAP;
function cents(s,optional=false){
 s=String(s??'').trim();
 if(!s&&optional)return 0;
 if(/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(s))s=s.replace(/\./g,'').replace(',','.');
 else if(!/^\d+\.\d{1,2}$/.test(s))throw Error('Digite um valor válido, como 150,50.');
 const n=Math.round(Number(s)*100);if(!isMoney(n))throw Error('Valor fora do limite.');return n;
}
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n/100);
const input=n=>(n/100).toFixed(2).replace('.',',');
const categories=['Alimentação','Moradia','Transporte','Saúde','Educação','Lazer','Salário','Outros'];
const validID=s=>typeof s==='string'&&/^[\w-]{1,80}$/.test(s);
const empty=tool=>({version:1,tool,rows:[]});
function clean(raw,tool){
 if(!TOOLS.includes(tool)||!raw||raw.version!==1||raw.tool!==tool||!Array.isArray(raw.rows)||raw.rows.length>LIMIT)throw Error('Backup incompatível ou maior que o limite.');
 const ids=new Set();
 const rows=raw.rows.map(r=>{
   if(!r||!validID(r.id)||ids.has(r.id)||typeof r.name!=='string'||!r.name.trim()||r.name.length>80||!isMoney(r.amount)||r.amount<=0)throw Error('Registro inválido ou duplicado.');
   ids.add(r.id);const base={id:r.id,name:r.name.trim(),amount:r.amount};
   if(tool==='calendario-contas'){
     if(!validDate(r.date)||typeof r.paid!=='boolean')throw Error('Conta inválida.');
     return {...base,date:r.date,paid:r.paid};
   }
   if(tool==='diario-gastos'){
     if(!validDate(r.date)||!['expense','income'].includes(r.kind)||!categories.includes(r.category))throw Error('Lançamento inválido.');
     return {...base,date:r.date,kind:r.kind,category:r.category};
   }
   if(!isMoney(r.saved)||!(r.date===''||validDate(r.date)))throw Error('Meta inválida.');
   return {...base,saved:r.saved,date:r.date};
 });return {version:1,tool,rows};
}
const sum=(r,k)=>r.reduce((a,x)=>a+x[k],0);
function addMonth(d,n){
 if(!validDate(d)||!Number.isInteger(n)||n<0||n>120)throw Error('Data inválida.');
 const y=+d.slice(0,4), m=+d.slice(5,7), day=+d.slice(8);
 const t=new Date(Date.UTC(y,m-1+n,1)), Y=t.getUTCFullYear(), M=t.getUTCMonth()+1;
 if(Y>9999)throw Error('Prazo fora do limite.');
 return Y+'-'+pad(M)+'-'+pad(Math.min(day,new Date(Date.UTC(Y,M,0)).getUTCDate()));
}
function expand(row,count,id){
 if(![1,12].includes(count))throw Error('Recorrência inválida.');
 return Array.from({length:count},(_,i)=>({...row,id:id(),date:addMonth(row.date,i)}));
}
function summarize(state,month,now){
 const rows=state.tool==='metas-economia'?state.rows:state.rows.filter(r=>r.date.startsWith(month+'-'));
 if(state.tool==='calendario-contas')return {rows,metrics:[['Total do mês',sum(rows,'amount')],['Pagas',sum(rows.filter(r=>r.paid),'amount')],['A pagar',sum(rows.filter(r=>!r.paid),'amount')],['Em atraso',sum(rows.filter(r=>!r.paid&&r.date<now),'amount')]]};
 if(state.tool==='diario-gastos'){
   const income=sum(rows.filter(r=>r.kind==='income'),'amount'), expense=sum(rows.filter(r=>r.kind==='expense'),'amount');
   const byCategory=categories.map(k=>[k,sum(rows.filter(r=>r.kind==='expense'&&r.category===k),'amount')]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
   return {rows,metrics:[['Receitas',income],['Despesas',expense],['Saldo',income-expense]],byCategory};
 }
 return {rows,metrics:[['Objetivos',sum(rows,'amount')],['Já guardado',sum(rows,'saved')],['Falta guardar',rows.reduce((a,r)=>a+Math.max(0,r.amount-r.saved),0)]]};
}
function getStore(storage,tool){
 const key='gnl.tools.'+tool+'.v1';let raw=null,state=empty(tool),ok=true,corrupt=false;
 try{raw=storage.getItem(key);if(raw!==null){try{state=clean(JSON.parse(raw),tool);}catch(e){corrupt=true;throw e;}}}catch(e){ok=false;}
 return {
   get state(){return state;}, get ok(){return ok;},get corrupt(){return corrupt;},
   commit(next,restore=false){
     if(!ok&&!restore)throw Error('Armazenamento indisponível ou inválido. Restaure um backup.');
     const normalized=clean(next,tool);const current=storage.getItem(key);
     if(current!==raw)throw Error('Os dados mudaram em outra aba. Recarregue antes de continuar.');
     const after=JSON.stringify(normalized);storage.setItem(key,after);
     state=normalized;raw=after;ok=true;corrupt=false;return state;
   },
   reset(){if(storage.getItem(key)!==raw)throw Error('Dados alterados em outra aba. Recarregue.');storage.removeItem(key);raw=null;state=empty(tool);ok=true;corrupt=false;},
   key
 };
}
if(typeof module!=='undefined'&&module.exports){module.exports={TOOLS,empty,clean,cents,validDate,validMonth,addMonth,expand,summarize,getStore};return;}
const $=id=>document.getElementById(id);
if(location.origin!=='https://ferramentas.guiadonomelimpo.com.br'){ $('conteudo').replaceChildren(document.createTextNode('Área não autorizada para dados financeiros. Acesse o domínio oficial de ferramentas.'));return;}
const tool=document.body.dataset.tool;
if(!TOOLS.includes(tool))return;
let storage;try{storage=window.localStorage;}catch{storage={getItem(){throw Error('Armazenamento indisponível.');}}}
const store=getStore(storage,tool), now=today();
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const b=(txt,action,kind='secondary')=>{const e=el('button',txt,'button '+kind);e.type='button';e.addEventListener('click',action);return e;};
const uid=()=>crypto.randomUUID();
const format=d=>d?d.split('-').reverse().join('/'):'Sem prazo';
const clone=()=>JSON.parse(JSON.stringify(store.state));
const month=()=>validMonth($('month-filter')?.value)?$('month-filter').value:now.slice(0,7);
let editing=null;
function status(msg,bad=false){$('status').textContent=msg;$('status').classList.toggle('bad',bad);}
function save(next,restore=false){store.commit(next,restore);status('Registros salvos neste navegador.');render();}
function open(r=null){
 editing=r?.id||null;$('form-title').textContent=r?'Editar registro':'Novo registro';$('entry-form').hidden=false;
 $('name').value=r?.name||'';$('amount').value=r?input(r.amount):'';$('date').value=r?.date??(tool==='metas-economia'?'':now);
 if($('repeat')){$('repeat').value='no';$('repeat').disabled=!!r;}
 if($('kind'))$('kind').value=r?.kind||'expense';if($('category'))$('category').value=r?.category||'Alimentação';
 if($('saved'))$('saved').value=r?input(r.saved):'';
 $('form-error').textContent='';$('name').focus();
}
function close(){editing=null;$('entry-form').hidden=true;$('form-error').textContent='';}
function change(fn){try{const next=clone();fn(next);save(next);}catch(e){status(e.message,true);}}
function render(){
 const s=summarize(store.state,month(),now), sumEl=$('summary'), list=$('entries');
 sumEl.replaceChildren();list.replaceChildren();
 for(const [label,value] of s.metrics){const m=el('article',undefined,'metric');m.append(el('span',label),el('strong',money(value)));sumEl.append(m);}
 if(s.byCategory?.length){const c=el('article',undefined,'card');c.append(el('h3','Despesas por categoria'));for(const [k,v] of s.byCategory)c.append(el('p',k+': '+money(v),'muted'));sumEl.append(c);}
 if(!s.rows.length){list.append(el('p','Nenhum registro para mostrar. Use “Novo registro” para começar.','empty'));return;}
 for(const r of s.rows.slice().sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'))){
   const row=el('article',undefined,'rowdata'), d=el('div'), actions=el('div',undefined,'form-actions');
   d.append(el('strong',r.name),el('p',money(r.amount)+' · '+format(r.date),'muted'));
   if(tool==='calendario-contas'){d.append(el('span',r.paid?'Paga':r.date<now?'Vencida':'A pagar','pill '+(r.paid?'paid':r.date<now?'overdue':'')));actions.append(b(r.paid?'Desmarcar paga':'Marcar paga',()=>change(n=>{n.rows.find(x=>x.id===r.id).paid=!r.paid;})));}
   if(tool==='diario-gastos')d.append(el('span',(r.kind==='expense'?'Despesa':'Receita')+' · '+r.category,'pill'));
   if(tool==='metas-economia'){
     d.append(el('p','Guardado: '+money(r.saved)+' · Falta: '+money(Math.max(0,r.amount-r.saved)),'muted'));
     const p=el('progress',undefined,'progress');p.max=r.amount;p.value=Math.min(r.saved,r.amount);p.setAttribute('aria-label',Math.min(100,Math.floor(r.saved/r.amount*100))+'% da meta');d.append(p);
   }
   actions.append(b('Editar',()=>open(r)),b('Excluir',()=>{if(confirm('Excluir este registro?'))change(n=>{n.rows=n.rows.filter(x=>x.id!==r.id);});},'danger'));
   row.append(d,actions);list.append(row);
 }
}
if($('month-filter')){$('month-filter').value=now.slice(0,7);$('month-filter').addEventListener('change',render);}
$('new').addEventListener('click',()=>open());$('cancel').addEventListener('click',close);
$('entry-form').addEventListener('submit',e=>{
 e.preventDefault();$('form-error').textContent='';
 try{
   const next=clone(), old=next.rows.find(x=>x.id===editing);
   if(editing&&!old)throw Error('Registro não encontrado.');
   const name=$('name').value.trim(),amount=cents($('amount').value),date=$('date').value;
   const row={id:old?.id||uid(),name,amount,date};
   if(tool==='calendario-contas')row.paid=old?.paid||false;
   if(tool==='diario-gastos'){row.kind=$('kind').value;row.category=$('category').value;}
   if(tool==='metas-economia')row.saved=cents($('saved').value,true);
   if(old)next.rows[next.rows.findIndex(x=>x.id===editing)]=row;
   else if(tool==='calendario-contas'&&$('repeat').value==='monthly'){
     if(!confirm('Criar 12 vencimentos mensais, incluindo este? Cada mês poderá ser editado separadamente.'))return;
     next.rows.push(...expand(row,12,uid));
   }else next.rows.push(row);
   save(next);close();
 }catch(err){$('form-error').textContent=err.message;}
});
$('export').addEventListener('click',()=>{
 $('backup-error').textContent='';
 if(!store.ok){$('backup-error').textContent='Não exportaremos dados vazios no lugar de registros inválidos.';return;}
 const url=URL.createObjectURL(new Blob([JSON.stringify(store.state,null,2)],{type:'application/json'}));
 const a=el('a');a.href=url;a.download='guia-'+tool+'-'+now+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('import').addEventListener('click',()=>$('file').click());
$('file').addEventListener('change',async e=>{
 $('backup-error').textContent='';try{const f=e.target.files[0];if(!f)return;if(f.size>2000000)throw Error('Arquivo maior que 2 MB.');const next=clean(JSON.parse(await f.text()),tool);if(confirm('Substituir os registros atuais por '+next.rows.length+' registros do backup?')){save(next,true);close();}}catch(err){$('backup-error').textContent=err.message;}finally{e.target.value='';}
});
$('clear').addEventListener('click',()=>{if(prompt('Digite APAGAR para excluir os registros locais desta ferramenta.')!=='APAGAR')return;try{store.reset();status('Registros apagados.');close();render();}catch(e){status(e.message,true);}});
window.addEventListener('storage',e=>{if(e.key===store.key||e.key===null)status('Registros alterados em outra aba. Recarregue antes de editar.',true);});
status(store.ok?'Controle privado neste navegador. Nenhum valor é enviado.':'Armazenamento indisponível ou inválido. Restaure um backup antes de salvar.',!store.ok);render();
})();
