(function(){
'use strict';
const KEY='gnl.gestor.v1',status=document.getElementById('storage-status'),download=document.getElementById('export'),erase=document.getElementById('reset');
let exported=null;
function show(){
 try{
  const raw=localStorage.getItem(KEY);
  download.disabled=raw===null;erase.disabled=raw===null||exported!==raw;
  status.textContent=raw===null?'Não há controle anterior neste navegador. Abra o novo gestor para começar.':'Controle antigo encontrado. Exporte o arquivo e restaure no novo gestor. A cópia antiga continua aqui até você decidir removê-la.';
 }catch{download.disabled=true;erase.disabled=true;status.textContent='Não foi possível acessar os dados neste navegador. Não fizemos nenhuma alteração.';}
}
download.addEventListener('click',()=>{
 try{
  const raw=localStorage.getItem(KEY);if(raw===null){show();return;}
  const u=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='guia-nome-limpo-controle-anterior.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);exported=raw;show();
 }catch{status.textContent='Não foi possível criar o backup. Os dados anteriores continuam intactos.';}
});
erase.addEventListener('click',()=>{
 if(!confirm('Você já importou e conferiu o backup no novo gestor?'))return;
 if(prompt('Para remover somente a cópia antiga, digite APAGAR.')!=='APAGAR')return;
 try{const raw=localStorage.getItem(KEY);if(raw===null||raw!==exported){status.textContent='Os registros mudaram. Exporte novamente antes de apagar.';show();return;}localStorage.removeItem(KEY);exported=null;show();}
 catch{status.textContent='Não foi possível apagar. Nenhuma outra informação foi alterada.';}
});
window.addEventListener('storage',show);show();
})();
