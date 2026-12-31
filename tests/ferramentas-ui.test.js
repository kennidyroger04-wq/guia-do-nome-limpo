'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(__dirname,'../ferramentas-app/public');
class E {
 constructor(tag='div'){this.tag=tag;this.children=[];this.handlers={};this.value='';this.hidden=false;this.disabled=false;this.textContent='';this.classList={toggle(){},add(){},remove(){}};this.files=[];}
 append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}setAttribute(k,v){this[k]=v;}addEventListener(n,fn){this.handlers[n]=fn;}focus(){}click(){if(this.disabled)return;return this.fire('click');}
 fire(n){return this.handlers[n]?.({target:this,preventDefault(){}});}
}
class Store{constructor(){this.map=new Map;} getItem(k){return this.map.get(k)??null;}setItem(k,v){this.map.set(k,v);}removeItem(k){this.map.delete(k);}}
const flatten=e=>[e,...(e.children||[]).flatMap(flatten)];
function harness(tool,storage=new Store(),origin='https://ferramentas.guiadonomelimpo.com.br'){
 const html=fs.readFileSync(path.join(root,tool+'.html'),'utf8'), nodes={};
 for(const m of html.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){nodes[m[2]]=new E(m[1]);nodes[m[2]].hidden=/\bhidden\b/.test(m[0]);}
 const events={},blobs=[],dialogs={confirm:true,prompt:'APAGAR'};
 const win={localStorage:storage,addEventListener:(name,fn)=>events[name]=fn};
 const doc={body:{dataset:{tool}},getElementById:id=>nodes[id]||null,createElement:tag=>new E(tag),createTextNode:txt=>Object.assign(new E('text'),{textContent:txt})};
 let count=0;
 const sandbox={window:win,document:doc,location:{origin},crypto:{randomUUID:()=>String(++count)+'-'+Math.random().toString(36).slice(2)},confirm:()=>dialogs.confirm,prompt:()=>dialogs.prompt,Blob,URL:{createObjectURL:x=>{blobs.push(x);return 'blob:test'},revokeObjectURL(){}},setTimeout(){}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'assets/tools.js'),'utf8'),sandbox);
 return {nodes,storage,blobs,dialogs,events,open(){nodes.new.click();},set(id,value){nodes[id].value=value;},submit(){nodes['entry-form'].fire('submit');},get rows(){return JSON.parse(storage.getItem('gnl.tools.'+tool+'.v1')||'{"rows":[]}').rows;},button(txt){return flatten(nodes.entries).find(x=>x.tag==='button'&&x.textContent===txt);},text(id){return flatten(nodes[id]).map(x=>x.textContent).join('|');}};
}
test('calendário: criar recorrência, mês, pagar, editar, reload, excluir',()=>{
 const t=harness('calendario-contas');t.open();t.set('name','Energia');t.set('amount','150,50');t.set('date','2027-01-31');t.set('repeat','monthly');t.submit();assert.equal(t.rows.length,12);
 t.set('month-filter','2027-02');t.nodes['month-filter'].fire('change');assert(t.text('entries').includes('28/02/2027'));t.button('Marcar paga').click();assert(t.rows[1].paid);
 t.button('Editar').click();assert(t.nodes.repeat.disabled);t.set('amount','180,50');t.submit();assert.equal(t.rows[1].amount,18050);
 const reload=harness('calendario-contas',t.storage);reload.set('month-filter','2027-02');reload.nodes['month-filter'].fire('change');assert(reload.button('Desmarcar paga'));reload.button('Excluir').click();assert.equal(reload.rows.length,11);
});
test('diário: entrada e saída, categoria, filtro e validação',()=>{
 const t=harness('diario-gastos');t.open();t.set('name','Mercado');t.set('amount','80,25');t.set('date','2027-01-02');t.set('kind','expense');t.set('category','Alimentação');t.submit();
 t.open();t.set('name','Salário');t.set('amount','1000');t.set('date','2027-01-03');t.set('kind','income');t.set('category','Salário');t.submit();
 t.set('month-filter','2027-01');t.nodes['month-filter'].fire('change');assert(t.text('summary').includes('919,75'));assert(t.text('summary').includes('Alimentação'));t.open();t.set('amount','-1');t.submit();assert(t.nodes['form-error'].textContent);assert.equal(t.rows.length,2);
});
test('metas: progresso, edição, cancelamento do apagamento',()=>{
 const t=harness('metas-economia');t.open();t.set('name','Reserva');t.set('amount','1000');t.set('saved','200');t.set('date','');t.submit();assert.equal(t.rows[0].saved,20000);t.button('Editar').click();t.set('saved','500');t.submit();assert.equal(t.rows[0].saved,50000);assert(t.text('entries').includes('500,00'));
 t.dialogs.prompt='';t.nodes.clear.click();assert.equal(t.rows.length,1);t.dialogs.prompt='APAGAR';t.nodes.clear.click();assert.equal(t.rows.length,0);
});
test('export/import: formato correto, confirmação e rejeição de ferramenta diferente',async()=>{
 const t=harness('diario-gastos');t.open();t.set('name','Mercado');t.set('amount','10,25');t.set('date','2027-01-02');t.set('kind','expense');t.set('category','Alimentação');t.submit();t.nodes.export.click();assert.equal(t.blobs.length,1);const s=await t.blobs[0].text();assert.equal(JSON.parse(s).rows[0].amount,1025);
 const copy=harness('diario-gastos');copy.nodes.file.files=[{size:s.length,text:async()=>s}];copy.dialogs.confirm=false;await copy.nodes.file.fire('change');assert.equal(copy.rows.length,0);copy.dialogs.confirm=true;await copy.nodes.file.fire('change');assert.equal(copy.rows.length,1);
 const cross=harness('metas-economia');cross.nodes.file.files=[{size:s.length,text:async()=>s}];await cross.nodes.file.fire('change');assert(cross.nodes['backup-error'].textContent);assert.equal(cross.rows.length,0);
});
test('origem incorreta bloqueia a tela e não grava nada',()=>{
 const t=harness('diario-gastos',new Store(),'https://guiadonomelimpo.com.br');assert(t.text('conteudo').includes('Área não autorizada'));assert(!t.nodes.new.handlers.click);assert.equal(t.storage.map.size,0);
});
test('migração legada: nunca apaga sem exportar, confirmar e digitar frase',async()=>{
 const storage=new Store(),raw='{"version":1,"debts":[],"payments":[],"budgets":{}}';storage.setItem('gnl.gestor.v1',raw);storage.setItem('other','preserve');
 const nodes={'storage-status':new E(),export:new E('button'),reset:new E('button')},blobs=[],dialogs={confirm:false,prompt:'APAGAR'};
 vm.runInNewContext(fs.readFileSync(path.join(root,'../../assets/js/gestor-migracao.js'),'utf8'),{document:{getElementById:id=>nodes[id],createElement:tag=>new E(tag)},localStorage:storage,window:{addEventListener(){}},Blob,URL:{createObjectURL:b=>{blobs.push(b);return 'blob:test';},revokeObjectURL(){}},setTimeout(){},confirm:()=>dialogs.confirm,prompt:()=>dialogs.prompt});
 assert(nodes.reset.disabled);nodes.reset.click();assert.equal(storage.getItem('gnl.gestor.v1'),raw);
 nodes.export.click();assert.equal(await blobs[0].text(),raw);assert(!nodes.reset.disabled);
 nodes.reset.click();assert.equal(storage.getItem('gnl.gestor.v1'),raw);
 dialogs.confirm=true;dialogs.prompt='';nodes.reset.click();assert.equal(storage.getItem('gnl.gestor.v1'),raw);
 dialogs.prompt='APAGAR';storage.setItem('gnl.gestor.v1',raw+' ');nodes.reset.click();assert.equal(storage.getItem('gnl.gestor.v1'),raw+' ');assert(nodes.reset.disabled);
 nodes.export.click();nodes.reset.click();assert.equal(storage.getItem('gnl.gestor.v1'),null);assert.equal(storage.getItem('other'),'preserve');
});
