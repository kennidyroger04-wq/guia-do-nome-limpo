(function () {
  "use strict";
  const KEY="gnl.gestor.v1", MAX=100000000000, MAX_ROWS=5000;
  const empty=()=>({version:1,debts:[],payments:[],budgets:{}});
  const money=v=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(v/100);
  const inputMoney=v=>(v/100).toFixed(2).replace(".",",");
  const pad=n=>String(n).padStart(2,"0");
  const localDate=(d=new Date())=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const validMonth=v=>typeof v==="string"&&/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(v);
  function validDate(v){
    if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!validMonth(v.slice(0,7)))return false;
    const [y,m,d]=v.split("-").map(Number);
    return d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate();
  }
  function cents(v,optional=false){
    let s=String(v??"").trim().replace(/^R\$\s*/i,"").trim();
    if(!s&&optional)return 0;
    if(/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(s))s=s.replace(/\./g,"").replace(",",".");
    else if(!/^\d+\.\d{1,2}$/.test(s))throw Error("Digite um valor válido, como 150,50.");
    const n=Math.round(Number(s)*100);
    if(!Number.isSafeInteger(n)||n<0||n>MAX)throw Error("Valor fora do intervalo permitido.");
    return n;
  }
  const isMoney=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX;
  const validId=v=>typeof v==="string"&&/^[a-zA-Z0-9-]{1,80}$/.test(v);
  function clean(raw) {
    if(!raw||raw.version!==1||!Array.isArray(raw.debts)||!Array.isArray(raw.payments)||!raw.budgets||typeof raw.budgets!=="object"||Array.isArray(raw.budgets))throw Error("Este não é um backup válido do gestor.");
    if(raw.debts.length>MAX_ROWS||raw.payments.length>MAX_ROWS||Object.keys(raw.budgets).length>240)throw Error("Backup maior que o limite permitido.");
    const ids=new Set(),pids=new Set();
    const debts=raw.debts.map(d=>{
      if(!d||!validId(d.id)||ids.has(d.id)||typeof d.name!=="string"||!d.name.trim()||d.name.length>80||!isMoney(d.balance)||!isMoney(d.installment)||!(d.due===""||validDate(d.due))||typeof d.paid!=="boolean"||(d.paid&&d.balance!==0))throw Error("Cadastro de dívida inválido ou duplicado.");
      ids.add(d.id);return {id:d.id,name:d.name.trim(),balance:d.balance,installment:d.installment,due:d.due,paid:d.paid};
    });
    const payments=raw.payments.map(p=>{
      if(!p||!validId(p.id)||pids.has(p.id)||!ids.has(p.debtId)||!isMoney(p.amount)||p.amount<=0||!validDate(p.date))throw Error("Registro de pagamento inválido ou sem dívida associada.");
      pids.add(p.id);return {id:p.id,debtId:p.debtId,amount:p.amount,date:p.date};
    });
    const budgets={};
    for(const [m,b] of Object.entries(raw.budgets)){
      if(!validMonth(m)||!b||!["income","essential","other","reserve"].every(k=>isMoney(b[k])))throw Error("Orçamento inválido.");
      budgets[m]={income:b.income,essential:b.essential,other:b.other,reserve:b.reserve};
    }
    return {version:1,debts,payments,budgets};
  }
  function summary(state,month){
    const active=state.debts.filter(d=>!d.paid);
    const due=active.filter(d=>d.due.startsWith(month+"-")&&d.installment>0);
    const payments=state.payments.filter(p=>p.date.startsWith(month+"-"));
    const sum=(rows,field)=>rows.reduce((acc,r)=>acc+r[field],0);
    const installments=sum(due,"installment"),budget=state.budgets[month];
    return {balance:sum(active,"balance"),installments,paid:sum(payments,"amount"),dueCount:due.length,due:active.filter(d=>d.due&&d.installment>0).sort((a,b)=>a.due.localeCompare(b.due)),payments:payments.sort((a,b)=>b.date.localeCompare(a.date)),budget,available:budget?budget.income-budget.essential-budget.other-budget.reserve-installments:null};
  }
  if(typeof module!=="undefined"&&module.exports){module.exports={empty,cents,clean,summary,validDate,validMonth};return;}
  if(location.origin!=="https://ferramentas.guiadonomelimpo.com.br"){document.getElementById("conteudo").replaceChildren(document.createTextNode("Área não autorizada para dados financeiros. Acesse o domínio oficial de ferramentas."));return;}
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const button=(text,handler,cls="secondary")=>{const b=el("button",text,"button "+cls);b.type="button";b.addEventListener("click",handler);return b;};
  const clone=value=>JSON.parse(JSON.stringify(value));
  const newId=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
  const formatDate=s=>s?s.split("-").reverse().join("/"):"Não informado";
  let state=empty(),storageOK=true,corrupt=false,editing=null;
  function setStorage(msg,bad=false){$("storage-status").textContent=msg;$("storage-status").classList.toggle("bad",bad);}
  try {
    const saved=localStorage.getItem(KEY);
    if(saved){try{state=clean(JSON.parse(saved));}catch(e){corrupt=true;throw Error("Dados anteriores inválidos. Restaure um backup antes de salvar ou escolha Apagar controle.");}}
    const test=KEY+".test";localStorage.setItem(test,"1");localStorage.removeItem(test);
  } catch(e){storageOK=false;setStorage(corrupt?e.message:"Armazenamento indisponível. O controle não poderá salvar mudanças persistentes; verifique as permissões do navegador.",true);}
  if(storageOK)setStorage("Controle privado neste navegador. Nenhum valor foi enviado pelo gestor.");
  function commit(next,allowRestore=false){
    const normalized=clean(next);
    if(!storageOK&&!allowRestore)throw Error("Não foi possível salvar neste navegador. Restaure um backup ou verifique armazenamento.");
    try{localStorage.setItem(KEY,JSON.stringify(normalized));}
    catch(e){setStorage("Não foi possível salvar. Os dados anteriores foram mantidos.",true);throw Error("Não foi possível gravar; seus dados anteriores foram mantidos.");}
    state=normalized;storageOK=true;corrupt=false;setStorage("Alterações salvas neste navegador.");render();
  }
  function fail(id,e){$(id).textContent=e.message||"Erro inesperado.";}
  function clearError(id){$(id).textContent="";}
  const today=localDate();
  $("month").value=today.slice(0,7);
  $("payment-date").value=today;
  function month(){return validMonth($("month").value)?$("month").value:today.slice(0,7);}
  function renderBudgetInputs(){
    const b=state.budgets[month()];
    for(const key of ["income","essential","other","reserve"]){$("budget-"+key).value=b?inputMoney(b[key]):"";}
  }
  function openDebt(d=null){
    editing=d?.id??null;
    $("debt-form-title").textContent=d?"Editar dívida":"Cadastrar dívida";
    $("debt-name").value=d?.name??"";
    $("debt-balance").value=d?inputMoney(d.balance):"";
    $("debt-installment").value=d?inputMoney(d.installment):"";
    $("debt-due").value=d?.due??"";
    clearError("debt-error");$("debt-form").hidden=false;$("debt-name").focus();
  }
  function closeDebt(){editing=null;$("debt-form").hidden=true;clearError("debt-error");}
  function render(){
    const m=month(),s=summary(state,m),now=localDate();
    $("total-debt").textContent=money(s.balance);
    $("total-installments").textContent=money(s.installments);
    $("installment-count").textContent=s.dueCount+" vencimento(s) registrados no mês";
    $("total-payments").textContent=money(s.paid);
    $("budget-balance").textContent=s.available===null?"Não preenchido":money(s.available);
    $("budget-balance").classList.toggle("negative",s.available!==null&&s.available<0);
    const alert=$("budget-alert");alert.className="notice";
    if(s.available===null) alert.textContent="Preencha o orçamento do mês para calcular seu saldo previsto.";
    else if(s.available<0){alert.classList.add("bad");alert.textContent="A previsão tem um déficit de "+money(-s.available)+". Revise as despesas e as datas registradas antes de aceitar novos compromissos.";}
    else{alert.classList.add("good");alert.textContent="Saldo previsto de "+money(s.available)+". Confira se todas as próximas parcelas foram incluídas; a ferramenta não projeta débitos futuros automaticamente.";}
    const due=$("due-list");due.replaceChildren();
    if(!s.due.length)due.append(el("div","Nenhuma próxima parcela cadastrada.","empty"));
    else for(const d of s.due.slice(0,12)){
      const row=el("div",undefined,"due-row"),left=el("div"),label=el("b",d.name);left.append(label,el("div",formatDate(d.due),"muted"));
      const right=el("div");right.append(el("strong",money(d.installment)),el("div",d.due<now?"Data já passou":d.due===now?"Hoje":"Previsto",d.due<now?"pill overdue":"pill"));
      row.append(left,right);due.append(row);
    }
    const debts=$("debt-list");debts.replaceChildren();
    if(!state.debts.length)debts.append(el("div","Seu controle está vazio. Cadastre sua primeira dívida para começar.","empty"));
    for(const d of state.debts){
      const card=el("article",undefined,"debt-card"),line=el("div",undefined,"row");
      line.append(el("h3",d.name),el("span",d.paid?"Quitada":"Em aberto",d.paid?"pill paid":"pill"));
      card.append(line,el("span","Saldo informado","muted"),el("strong",money(d.balance),"money"),el("div","Próxima parcela: "+money(d.installment)+" · "+formatDate(d.due),"muted"));
      const actions=el("div",undefined,"form-actions");
      actions.append(button("Editar",()=>openDebt(d)));
      if(!d.paid)actions.append(button("Marcar quitada",()=>{
        if(!confirm("Confirma que o saldo foi quitado conforme o credor? O histórico será preservado."))return;
        try{const next=clone(state),v=next.debts.find(x=>x.id===d.id);v.paid=true;v.balance=0;v.installment=0;v.due="";commit(next);}catch(e){setStorage(e.message,true);}
      }));
      if(!state.payments.some(p=>p.debtId===d.id))actions.append(button("Excluir",()=>{
        if(!confirm("Excluir esta dívida do controle local?"))return;
        try{const next=clone(state);next.debts=next.debts.filter(x=>x.id!==d.id);commit(next);}catch(e){setStorage(e.message,true);}
      },"danger"));
      card.append(actions);debts.append(card);
    }
    const select=$("payment-debt"),prev=select.value;select.replaceChildren(el("option","Selecione uma dívida"));select.options[0].value="";
    for(const d of state.debts){const op=el("option",d.name);op.value=d.id;select.append(op);}
    if(state.debts.some(d=>d.id===prev))select.value=prev;
    const list=$("payment-list");list.replaceChildren();
    if(!s.payments.length)list.append(el("div","Nenhum pagamento registrado neste mês.","empty"));
    else for(const p of s.payments){
      const row=el("div",undefined,"payment-row"),label=el("div"),d=state.debts.find(v=>v.id===p.debtId);
      label.append(el("b",d.name),el("div",formatDate(p.date),"muted"));
      const right=el("div");right.append(el("strong",money(p.amount)),button("Excluir registro",()=>{
        if(!confirm("Excluir este registro de pagamento?"))return;
        try{const next=clone(state);next.payments=next.payments.filter(v=>v.id!==p.id);commit(next);}catch(e){setStorage(e.message,true);}
      },"danger"));row.append(label,right);list.append(row);
    }
    const detail=$("budget-detail");detail.replaceChildren();
    if(s.budget){const dl=el("dl");for(const [label,value] of [["Renda",s.budget.income],["Essenciais",s.budget.essential],["Outras despesas",s.budget.other],["Reserva",s.budget.reserve],["Parcelas com vencimento cadastrado",s.installments],["Saldo previsto",s.available]])dl.append(el("dt",label),el("dd",money(value)));detail.append(dl);}
  }
  $("new-debt").addEventListener("click",()=>openDebt());
  $("cancel-debt").addEventListener("click",closeDebt);
  $("month").addEventListener("change",()=>{if(!validMonth($("month").value))$("month").value=today.slice(0,7);renderBudgetInputs();render();});
  $("debt-form").addEventListener("submit",e=>{
    e.preventDefault();clearError("debt-error");
    try{
      const name=$("debt-name").value.trim();if(!name||name.length>80)throw Error("Digite um apelido de até 80 caracteres.");
      const balance=cents($("debt-balance").value),installment=cents($("debt-installment").value,true),due=$("debt-due").value;
      if(due&&!validDate(due))throw Error("Data inválida.");
      if(installment>0&&!due)throw Error("Informe a data da próxima parcela para incluí-la no orçamento.");
      if(balance===0&&installment>0)throw Error("Uma dívida sem saldo não deve ter parcela prevista.");
      const next=clone(state),d={id:editing||newId(),name,balance,installment:balance===0?0:installment,due:balance===0?"":due,paid:balance===0};
      if(editing){const pos=next.debts.findIndex(x=>x.id===editing);if(pos<0)throw Error("Dívida não encontrada.");next.debts[pos]=d;}else next.debts.push(d);
      commit(next);closeDebt();
    }catch(err){fail("debt-error",err);}
  });
  $("budget-form").addEventListener("submit",e=>{
    e.preventDefault();clearError("budget-error");try{
      const next=clone(state);next.budgets[month()]={income:cents($("budget-income").value),essential:cents($("budget-essential").value),other:cents($("budget-other").value,true),reserve:cents($("budget-reserve").value,true)};
      commit(next);renderBudgetInputs();
    }catch(err){fail("budget-error",err);}
  });
  $("payment-form").addEventListener("submit",e=>{
    e.preventDefault();clearError("payment-error");try{
      const debtId=$("payment-debt").value,amount=cents($("payment-amount").value),date=$("payment-date").value;
      if(!state.debts.some(d=>d.id===debtId))throw Error("Selecione uma dívida.");
      if(amount<=0)throw Error("O pagamento deve ser maior que zero.");
      if(!validDate(date)||date>localDate())throw Error("Informe uma data de pagamento válida, até hoje.");
      const next=clone(state);next.payments.push({id:newId(),debtId,amount,date});commit(next);$("payment-amount").value="";
    }catch(err){fail("payment-error",err);}
  });
  $("export").addEventListener("click",()=>{
    clearError("backup-error");if(corrupt){fail("backup-error",Error("Os dados salvos anteriores estão inválidos; não exportaremos uma cópia vazia."));return;}
    const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="guia-nome-limpo-backup-"+localDate()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $("import").addEventListener("click",()=>$("backup-file").click());
  $("backup-file").addEventListener("change",async e=>{
    clearError("backup-error");try{
      const f=e.target.files[0];if(!f)return;if(f.size>2000000)throw Error("Arquivo maior que 2 MB.");
      const next=clean(JSON.parse(await f.text()));
      if(!confirm("Restaurar "+next.debts.length+" dívida(s) e "+next.payments.length+" pagamento(s)? Isso substituirá o controle atual neste navegador."))return;
      commit(next,true);renderBudgetInputs();closeDebt();
    }catch(err){fail("backup-error",err);}finally{e.target.value="";}
  });
  $("reset").addEventListener("click",()=>{
    clearError("backup-error");if(prompt("Para apagar o controle local, digite APAGAR. Essa ação não pode ser desfeita sem backup.")!=="APAGAR")return;
    try{commit(empty(),true);renderBudgetInputs();closeDebt();}catch(err){fail("backup-error",err);}
  });
  renderBudgetInputs();render();
})();
