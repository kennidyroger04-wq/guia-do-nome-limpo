/* No ads are loaded by this file. It only returns a fail-closed eligibility decision. */
(function(){
'use strict';
function eligible(storage,session,location){
 try{
  if(location.origin!=='https://guiadonomelimpo.com.br')return false;
  const p=location.pathname.replace(/\/$/,'').replace(/\.html$/,'');
  if(['/gestor-financeiro','/calculadoras'].includes(p))return false;
  for(const s of [storage,session]){
    const length=s.length; if(!Number.isInteger(length)||length<0||length>10000)return false;
    for(let i=0;i<length;i++){const name=s.key(i);if(typeof name!=='string'||name.startsWith('gnl.'))return false;}
    if(length!==s.length)return false;
  }
  return true;
 }catch{return false;}
}
if(typeof module!=='undefined'&&module.exports){module.exports=eligible;return;}
Object.defineProperty(window,'gnlCanLoadEditorialAds',{value:()=>{try{return eligible(window.localStorage,window.sessionStorage,window.location);}catch{return false;}},writable:false,configurable:false});
})();
