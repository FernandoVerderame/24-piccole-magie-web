(() => {
 "use strict";
 const config=window.ADVENT_CONFIG||{},base=new URL("./",location.href);
 const root=base.href, sessionPrefix="magie-2026:"+base.pathname+":";
 const role=()=>/(admin\.html|admin-login\.html)$/.test(location.pathname)||new URLSearchParams(location.search).get("anteprima")==="1"?"admin":"guest";
 const storage=r=>r==="admin"?sessionStorage:localStorage;
 const token=r=>{try{return storage(r).getItem(sessionPrefix+r)||""}catch{return ""}};
 const remember=(r,value)=>{try{storage(r).setItem(sessionPrefix+r,value)}catch{throw Error("Consenti la memoria del browser per accedere.")}};
 const forget=r=>{try{storage(r).removeItem(sessionPrefix+r)}catch{}};
 const dayQuery=()=>{const q=new URLSearchParams(location.search),out=new URLSearchParams();if(q.get("anteprima")==="1")out.set("anteprima","1");let d=Number(q.get("giorno"));if(Number.isInteger(d)&&d>=1&&d<=24)out.set("giorno",String(d));return out.size?"?"+out:""};
 const gate=(r=role())=>root+(r==="admin"?"admin-login.html":"")+dayQuery();
 const relogin=(r=role())=>{forget(r);location.replace(gate(r))};
 function endpoint(path){
  let url;
  try{url=new URL(config.supabaseUrl)}catch{}
  if(!url||url.protocol!=="https:"||!(/^[a-z0-9]+\.supabase\.co$/i.test(url.hostname))||url.hostname.includes("YOUR_PROJECT_REF".toLowerCase())||url.pathname!=="/"||url.search||url.hash||url.username||url.password||url.port||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey||"")||config.publishableKey.includes("REPLACE_ME"))throw Error("Configurazione mancante: completa config.js con URL e chiave publishable di Supabase.");
  if(!/^\/(?:access$|admin\/login$|api\/|media\/|soundtrack(?:\?|$))/.test(path))throw Error("Percorso non valido");
  return url.origin+"/functions/v1/advent"+path;
 }
 async function api(path,options={},opts={}){
  const r=opts.role||role(), headers=new Headers(options.headers||{});
  headers.set("apikey",config.publishableKey||"");
  if(!opts.anonymous&&token(r))headers.set(r==="admin"?"X-Advent-Admin":"X-Advent-Access",token(r));
  const response=await fetch(endpoint(path),{...options,headers,mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
  if(response.status===401&&!opts.anonymous&&!opts.noRedirect)relogin(r);
  return response;
 }
 async function authenticated(r=role()){
  if(!token(r))return false;
  const result=await api("/api/session",{}, {role:r,noRedirect:true});
  if(result.status===401){forget(r);return false}
  if(!result.ok)throw Error("Il calendario non è raggiungibile. Riprova tra poco.");
  return (await result.json()).role===r;
 }
 async function login(code,r=role()){
  const response=await api(r==="admin"?"/admin/login":"/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})},{role:r,anonymous:true});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.role!==r||!result.token)throw Error(result.error||"Accesso non riuscito.");
  remember(r,result.token);
 }
 // Use authenticated blob URLs rather than private storage URLs or third-party cookies.
 const media=new Map();
 function mediaURL(path){
  if(media.has(path))return media.get(path).promise;
  const entry={cancelled:false,url:null};
  entry.promise=(async()=>{const response=await api(path);if(!response.ok)throw Error("File non disponibile.");const blob=await response.blob();if(entry.cancelled)throw Error("File chiuso.");entry.url=URL.createObjectURL(blob);return entry.url})().catch(e=>{if(media.get(path)===entry)media.delete(path);throw e});
  media.set(path,entry);return entry.promise;
 }
 function releaseMedia(prefix="/media/"){
  for(const [path,entry] of media)if(path.startsWith(prefix)){entry.cancelled=true;if(entry.url)URL.revokeObjectURL(entry.url);media.delete(path)}
 }
 function attachMedia(node,path,ready){mediaURL(path).then(url=>{if(node.isConnected){node.src=url;ready?.(url)}}).catch(()=>{if(node.isConnected){node.setAttribute("title","File non disponibile");node.setAttribute("aria-label","File non disponibile")}})}
 window.addEventListener("pagehide",e=>{if(!e.persisted)releaseMedia("/")});
 window.Advent={api,authenticated,login,role,gate,relogin,root,dayQuery,forget,mediaURL,attachMedia,releaseMedia};
})();
