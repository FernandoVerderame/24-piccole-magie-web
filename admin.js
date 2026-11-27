const $=id=>document.getElementById(id), form=$('form');
let data=[],current=1,media=[],links=[],dirty=false,loading=false;
let plan=[];
const GAME_FIELDS={
 6:[['questions','Domande del quiz','Domanda',5],['pegs','Ruota dei pegni','Pegno',6]],
 13:[['steps','Regole della missione','Regola',5]],
 14:[['reasons','Tre motivi per cui ti amo','Motivo',3]],
 19:[['steps','Regole dell’appuntamento','Regola',4]],
 21:[['rounds','Manche della gara','Manche',3],['pegs','Ruota dei pegni','Pegno',6]],
 22:[['wishes','Tre desideri per voi','Desiderio',3]]
};
const photoOnly=()=>[5,8].includes(current);
const maxMedia=()=>photoOnly()?1:3;
function readGameFields(){
 const result={};for(const [key,,,count] of GAME_FIELDS[current]||[]){result[key]=Array.from({length:count},(_,i)=>$('game-'+key+'-'+i).value.trim())}return result;
}
function renderGameFields(d){
 const groups=GAME_FIELDS[current]||[],root=$('gameFieldList');root.replaceChildren();$('gameFields').hidden=!groups.length;
 for(const [key,title,singular,count] of groups){
  const group=document.createElement('div');group.className='game-editor-group';const h=document.createElement('h3');h.textContent=title;group.append(h);
  for(let i=0;i<count;i++){const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=singular+' '+(i+1);input.id='game-'+key+'-'+i;input.value=d.gameSettings?.[key]?.[i]||'';input.maxLength=500;input.rows=2;input.required=true;label.append(input);group.append(label)}
  root.append(group)
 }
}
function renderGamePreview(d){
 const root=$('pGame');root.replaceChildren();
 for(const [key,title] of GAME_FIELDS[current]||[]){
  const group=document.createElement('div');group.className='game-preview-group';const h=document.createElement('strong');h.textContent=title;const list=document.createElement('ol');
  for(const value of d.gameSettings[key]){const li=document.createElement('li');li.textContent=value||'…';list.append(li)}group.append(h,list);root.append(group)
 }
}
function configureDay(){
 $('actionRow').hidden=photoOnly()||current===12;
 $('actionHelp').hidden=photoOnly()||current===12;
 $('linksField').hidden=photoOnly();
 $('mediaLegend').textContent=photoOnly()?'Una sola fotografia':'Fotografie, audio e video';
 $('mediaHelp').textContent=photoOnly()?'Carica una sola fotografia (massimo 20 MB). Apparirà nella busta dopo il salvataggio e sarà scaricabile. Per sostituirla rimuovi quella selezionata.':'Scegli file dal telefono o dal computer. Fino a 3 allegati per casella, massimo 20 MB ciascuno.';
 $('file').accept=photoOnly()?'image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif':'image/jpeg,image/png,image/webp,image/gif,audio/*,video/*';
 if(current===12)$('action').value='coupon';
 if(photoOnly())$('action').value='none';
}

function renderPlan(){const root=$("planList");for(const [i,entry] of plan.entries()){const row=document.createElement("div");const n=document.createElement("b");n.textContent=String(i+1).padStart(2,"0")+" · ";const physical=document.createElement("strong");physical.textContent=entry[0];const detail=document.createElement("p");detail.textContent=entry[1];row.append(n,physical,detail);root.append(row)}}
const supportedAction=a=>['coupon','riddle'].includes(a)?a:'none';
function msg(text,error=false,id='status'){$(id).textContent=text;$(id).classList.toggle('error',error)}
function getDay(){return {kind:$('kind').value.trim(),icon:$('icon').value,title:$('title').value.trim(),text:$('text').value.trim(),action:$('action').value,button:$('action').value==='none'||current===12?'':$('button').value.trim(),coupon:$('action').value==='coupon'?$('coupon').value.trim():'',answer:$('action').value==='riddle'?$('answer').value.trim():'',media:[...media],gameSettings:readGameFields(),links:(photoOnly()?[]:links).filter(l=>l.url.trim()).map(l=>({label:l.label.trim(),url:l.url.trim()}))}}
function setDirty(v){dirty=v;$('dirty').textContent=v?'Modifiche non salvate':data[current-1]?.custom?'Personalizzata':'Testo originale';$('dirty').classList.toggle('unsaved',v)}
function mediaURL(id){return '/media/'+current+'/'+encodeURIComponent(id)}
function renderGrid(){$('daygrid').replaceChildren();for(let n=1;n<=24;n++){let b=document.createElement('button');b.type='button';b.textContent=String(n).padStart(2,'0');b.className=(n===current?'active ':'')+(data[n-1]?.custom?'custom':'');b.setAttribute('aria-label',n+' dicembre'+(data[n-1]?.custom?', personalizzata':''));b.addEventListener('click',()=>{if(loading)return;if(dirty&&!confirm('Le modifiche non salvate andranno perse. Vuoi cambiare giorno?'))return;selectDay(n)});$('daygrid').append(b)}$('modified').textContent=data.filter(x=>x.custom).length+' / 24 personalizzate'}
function addMediaView(root,item,allowVideo=true){let el;if(item.type.startsWith('image/')){el=document.createElement('img');el.alt=item.name}else if(item.type.startsWith('video/')&&allowVideo){el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata'}else if(item.type.startsWith('audio/')&&allowVideo){el=document.createElement('audio');el.controls=true;el.preload='none'}if(el){root.append(el);Advent.attachMedia(el,mediaURL(item.id))}}
function renderMaterials(){$('attachmentList').replaceChildren();for(const item of media){const row=document.createElement('div');row.className='attachment';addMediaView(row,item,false);const name=document.createElement('span');name.className='attachment-name';name.textContent=item.name;const remove=document.createElement('button');remove.type='button';remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi '+item.name);remove.onclick=()=>{media=media.filter(x=>x.id!==item.id);setDirty(true);renderMaterials();renderPreview()};row.append(name,remove);$('attachmentList').append(row)}$('file').disabled=media.length>=maxMedia()}
function renderLinks(){$('linkList').replaceChildren();for(let i=0;i<links.length;i++){let row=document.createElement('div');row.className='linkitem';const label=document.createElement('input'),url=document.createElement('input'),remove=document.createElement('button');label.placeholder='Etichetta, es. La nostra canzone';label.value=links[i].label;label.maxLength=100;label.setAttribute('aria-label','Etichetta link '+(i+1));url.type='url';url.placeholder='https://…';url.value=links[i].url;url.maxLength=2000;url.setAttribute('aria-label','URL link '+(i+1));label.oninput=()=>{links[i].label=label.value;setDirty(true);renderPreview()};url.oninput=()=>{links[i].url=url.value;setDirty(true);renderPreview()};remove.type='button';remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi link '+(i+1));remove.onclick=()=>{links.splice(i,1);setDirty(true);renderLinks();renderPreview()};row.append(label,url,remove);$('linkList').append(row)}$('addLink').disabled=links.length>=5}
function safeURL(url){try{let u=new URL(url);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
function renderPreview(){let d=getDay();$('pdate').textContent=String(current).padStart(2,'0')+' dicembre';$('picon').textContent=d.icon||'♥';$('pkind').textContent=d.kind;$('ptitle').textContent=d.title||'Il titolo della tua sorpresa';$('ptext').textContent=d.text||'Il tuo messaggio apparirà qui.';$('pcoupon').textContent=d.coupon;$('pbutton').textContent=d.button||(d.action==='coupon'?'Conserva il buono':'Scopri la soluzione');$('pbutton').hidden=current===12||d.action==='none'||(d.action==='riddle'&&[3,7,11,15,18,23].includes(current));renderGamePreview(d);$('pmedia').replaceChildren();for(const item of media)addMediaView($('pmedia'),item);for(const item of d.links){let u=safeURL(item.url);if(u){let a=document.createElement('a');a.href=u;a.textContent=item.label||'Apri contenuto';a.target='_blank';a.rel='noopener noreferrer';$('pmedia').append(a)}}}
function showAction(){const a=$('action').value;$('buttonField').hidden=a==='none'||current===12;$('button').placeholder=a==='riddle'?'Scopri la soluzione':'Conserva il buono';$('couponField').hidden=a!=='coupon';$('answerField').hidden=a!=='riddle'}
function selectDay(n){if(current!==n)Advent.releaseMedia();current=n;const d=data[n-1];if(!d)return;$('currentDay').textContent=n+' dicembre';$('dayGuide').textContent=plan[n-1][0]+' · '+plan[n-1][1];for(const k of ['kind','title','text','button','coupon','answer','action','icon']){if(k==='icon'&&!Array.from($('icon').options).some(o=>o.value===d.icon)){let option=document.createElement('option');option.value=d.icon;option.textContent=d.icon;$('icon').append(option)}$(k).value=k==='action'?supportedAction(d.action):k==='button'&&supportedAction(d.action)==='none'?'':d[k]||(k==='icon'?'♥':'')}media=structuredClone(d.media||[]);links=structuredClone(d.links||[]);configureDay();renderGameFields(d);showAction();setDirty(false);renderGrid();renderMaterials();renderLinks();renderPreview();msg('');msg('',false,'uploadStatus');$('editor').setAttribute('aria-busy','false')}
form.addEventListener('input',e=>{if(e.target.id==='file')return;if(e.target.id==='action')showAction();setDirty(true);renderPreview()})
$('addLink').onclick=()=>{if(links.length<5){links.push({label:'',url:''});setDirty(true);renderLinks();renderPreview()}}
$('file').addEventListener('change',async e=>{if(!e.target.files[0])return;const file=e.target.files[0];e.target.value='';if(media.length>=maxMedia())return;if(photoOnly()&&!file.type.startsWith('image/')){msg('Scegli soltanto una fotografia.',true,'uploadStatus');return;}if(file.size>20*1024*1024){msg('File troppo grande. Il limite è 20 MB.',true,'uploadStatus');return}loading=true;$('save').disabled=true;msg('Caricamento in corso…',false,'uploadStatus');try{const response=await Advent.api('/api/admin/upload/'+current,{method:'POST',headers:{'Content-Type':file.type,'X-File-Name':encodeURIComponent(file.name)},body:file});if(!response.ok){let err=await response.json();throw Error(err.error||'Caricamento non riuscito')}media.push(await response.json());setDirty(true);renderMaterials();renderPreview();msg('File caricato. Salva la casella per renderlo visibile.',false,'uploadStatus')}catch(err){msg(err.message,true,'uploadStatus')}finally{loading=false;$('save').disabled=false}})
form.addEventListener('submit',async e=>{e.preventDefault();if(loading)return;const d=getDay();if(!d.kind||!d.title||!d.text){msg('Compila tipo, titolo e messaggio.',true);return}if(Object.values(d.gameSettings).flat().some(x=>!x)){msg('Compila tutte le voci del gioco.',true);return}if(d.links.some(x=>!safeURL(x.url))){msg('Inserisci link HTTPS o HTTP validi.',true);return}if(d.action==='coupon'&&!d.coupon){msg('Scrivi il testo del buono.',true);return}if(d.action==='riddle'&&!d.answer){msg('Scrivi la soluzione del gioco.',true);return}loading=true;$('save').disabled=true;msg('Salvataggio…');try{const resp=await Advent.api('/api/admin/day/'+current,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});if(!resp.ok){const e=await resp.json();throw Error(e.error||'Salvataggio non riuscito')}data[current-1]=await resp.json();setDirty(false);renderGrid();msg('✓ Salvata! Il QR code già stampato mostrerà questa sorpresa.')}catch(err){msg(err.message,true)}finally{loading=false;$('save').disabled=false}})
$('preview').onclick=()=>{$('pdate').closest('.preview-side').scrollIntoView({behavior:'smooth',block:'start'})};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
async function start(){try{const r=await Advent.api('/api/admin/days',{cache:'no-store'});if(!r.ok)throw Error('Non riesco a caricare le sorprese. Controlla il login e riprova.');data=await r.json();const p=await Advent.api('/api/admin/plan');if(!p.ok)throw Error('Guida non disponibile.');plan=await p.json();renderPlan();selectDay(1)}catch(e){msg(e.message,true);$('dirty').textContent='Errore';$('save').disabled=true}}
start();

// A single global soundtrack, independent of the 24 day gifts.
const soundtrackInput=$("soundtrackFile"),soundtrackReset=$("soundtrackReset"),soundtrackPreview=$("soundtrackPreview");
function displaySoundtrack(meta){$("soundtrackName").textContent=meta.custom?"Traccia attiva: "+meta.name:"Traccia attiva: Jingle Bells (arrangiamento strumentale originale)";soundtrackReset.hidden=!meta.custom;soundtrackPreview.pause();Advent.releaseMedia("/soundtrack");Advent.attachMedia(soundtrackPreview,"/soundtrack?v="+Date.now())}
async function getSoundtrack(){try{const r=await Advent.api("/api/admin/soundtrack");if(!r.ok)throw Error("Impossibile leggere la colonna sonora.");displaySoundtrack(await r.json())}catch(e){msg(e.message,true,"soundtrackStatus")}}
function soundtrackBusy(on){soundtrackInput.disabled=on;soundtrackReset.disabled=on}
soundtrackInput.addEventListener("change",async e=>{
 const file=e.target.files[0];e.target.value="";if(!file)return;
 if(file.size>20*1024*1024||!file.size){msg("Scegli un file non vuoto di massimo 20 MB.",true,"soundtrackStatus");return}
 let type=file.type;if(!type&&/\.mp3$/i.test(file.name))type="audio/mpeg";if(!type&&/\.m4a$/i.test(file.name))type="audio/mp4";
 if(!["audio/mpeg","audio/mp4","audio/x-m4a"].includes(type)){msg("Usa un file audio MP3 o M4A.",true,"soundtrackStatus");return}
 soundtrackBusy(true);msg("Caricamento della musica…",false,"soundtrackStatus");
 try{const r=await Advent.api("/api/admin/soundtrack",{method:"POST",headers:{"Content-Type":type,"X-File-Name":encodeURIComponent(file.name)},body:file});const result=await r.json();if(!r.ok)throw Error(result.error||"Caricamento non riuscito");displaySoundtrack(result);msg("✓ Colonna sonora aggiornata. I QR code non cambiano.",false,"soundtrackStatus")}catch(e){msg(e.message,true,"soundtrackStatus")}finally{soundtrackBusy(false)}
});
soundtrackReset.addEventListener("click",async()=>{if(!confirm("Ripristinare la musica originale del calendario?"))return;soundtrackBusy(true);try{const r=await Advent.api("/api/admin/soundtrack",{method:"DELETE"});const result=await r.json();if(!r.ok)throw Error(result.error||"Ripristino non riuscito");displaySoundtrack(result);msg("✓ Sottofondo originale ripristinato.",false,"soundtrackStatus")}catch(e){msg(e.message,true,"soundtrackStatus")}finally{soundtrackBusy(false)}});
getSoundtrack();
