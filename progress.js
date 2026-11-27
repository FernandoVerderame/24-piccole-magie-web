(() => {
"use strict";
// The recipient's gift code is the identity; the owner's preview never shares that record.
// Keep a local write journal for refresh/offline recovery, but load the durable copy from Supabase.
const preview=new URLSearchParams(location.search).get("anteprima")==="1";
const path="/api/progress"+(preview?"?preview=1":"");
const cacheKey="magie-2026:progress-v1:"+new URL(Advent.root).pathname+":"+(preview?"preview":"guest");
let values={},pending={},migrated=false,initialized=false,inFlight=null,scheduled=null,failed=false;
const record=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
function restoreCache(){try{const saved=record(JSON.parse(localStorage.getItem(cacheKey)||"null"));values=record(saved.values);pending=record(saved.pending);migrated=!!saved.migrated}catch{}}
function persist(){try{localStorage.setItem(cacheKey,JSON.stringify({values,pending,migrated}))}catch{}}
function apply(changes){for(const [key,value] of Object.entries(changes)){if(value===null)delete values[key];else values[key]=copy(value)}}
function status(){
 const node=document.getElementById("progressSync");if(!node)return;
 const has=Object.keys(pending).length>0;
 node.hidden=!has&&!failed;
 node.textContent=failed?"Connessione non disponibile. Il percorso resta qui e verrà sincronizzato appena possibile.":has?"Salvataggio del percorso…":"";
}
function localJSON(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
function legacy(){
 if(preview||migrated)return {};
 const old=record(localJSON("magie-2026-mystery-v1",{})),out={};
 for(const [name,field] of [["magie-2026-opened","opened"],["magie-2026-coupons","redeemed"]]){
  const list=localJSON(name,[]);if(Array.isArray(list))for(const n of list)if(Number.isInteger(n)&&n>=1&&n<=24)out[field+":"+n]=true
 }
 for(const [name,field] of [["seals","seal"],["hints","hint"],["missions","mission"],["challenges","challenge"]]){
  const allowed={seal:[3,7,11,15,18,23],hint:[3,7,11,15,18,23],mission:[19],challenge:[6,21]}[field];for(const [n,v] of Object.entries(record(old[name])))if(allowed.includes(+n))out[field+":"+n]=v
 }
 if(Array.isArray(old.notes)&&old.notes.length)out["notes:14"]=old.notes;
 if(old.voucher)out["voucher:20"]=old.voucher;
 if(old.final)out["final:24"]=old.final;
 // Do not import stale or future local data into the gift.
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 for(const k of Object.keys(out)){const n=Number(k.split(":")[1]);if(!(+p.year>2026||+p.year===2026&&+p.month===12&&+p.day>=n)||Object.hasOwn(values,k))delete out[k]}
 return out
}
async function init(){
 restoreCache();
 try{
  const res=await Advent.api(path,{method:"GET"});
  if(!res.ok)throw Error("Percorso non disponibile.");
  values=record((await res.json()).progress);apply(pending);
  const imported=legacy();migrated=true;
  for(const [key,value] of Object.entries(imported)){values[key]=copy(value);pending[key]=copy(value)}
  initialized=true;failed=false;persist();status();
 }catch(e){
  // Never replace a cloud record with an empty offline snapshot.
  if(!Object.keys(values).length&&!Object.keys(pending).length&&!migrated)throw Error("Non riesco a recuperare il tuo percorso. Controlla la connessione e riprova.");
  apply(pending);initialized=true;failed=true;status()
 }
 if(Object.keys(pending).length)void flush();
}
function setMany(changes){
 if(!initialized)throw Error("Percorso non inizializzato.");
 let changed=false;
 for(const [key,value] of Object.entries(changes)){
  if(value===undefined||JSON.stringify(values[key]??null)===JSON.stringify(value))continue;
  if(value===null)delete values[key];else values[key]=copy(value);
  pending[key]=copy(value);changed=true
 }
 if(changed){persist();status();schedule()}
}
function schedule(){if(scheduled!==null||inFlight)return;scheduled=setTimeout(()=>{scheduled=null;void flush()},70)}
async function flush(){
 if(scheduled!==null){clearTimeout(scheduled);scheduled=null}
 if(inFlight){const ok=await inFlight;return ok&&Object.keys(pending).length?flush():ok}
 if(!Object.keys(pending).length)return true;
 const batch={};
 for(const [key,val] of Object.entries(pending)){
  batch[key]=copy(val);
  if(JSON.stringify({changes:batch}).length>40000){delete batch[key];break}
 }
 if(!Object.keys(batch).length){failed=true;status();return false}
 const work=(async()=>{
  try{
   const response=await Advent.api(path,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({changes:batch}),keepalive:true});
   if(!response.ok)throw Error("Salvataggio non riuscito");
   for(const [key,value] of Object.entries(batch))if(JSON.stringify(pending[key])===JSON.stringify(value))delete pending[key];
   failed=false;persist();return true
  }catch{failed=true;persist();return false}
 })();
 inFlight=work;
 let ok;try{ok=await work}finally{inFlight=null;status()}
 if(ok&&Object.keys(pending).length)return flush();
 return ok
}
window.addEventListener("online",()=>{if(initialized)void flush()});
window.addEventListener("pagehide",()=>{if(initialized)void flush()});
window.addEventListener("pageshow",()=>{if(initialized&&Object.keys(pending).length)void flush()});
setInterval(()=>{if(initialized&&Object.keys(pending).length)void flush()},12000);
window.AdventProgress={init,get:(key,fallback)=>copy(values[key]??fallback),snapshot:()=>copy(values),set:(key,value)=>setMany({[key]:value}),setMany,flush};
})();
