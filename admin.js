const $=id=>document.getElementById(id), form=$('form');
let data=[],current=1,media=[],links=[],dirty=false,loading=false;
let plan=[],edited=new Set(),mediaChanged=false,linksChanged=false,previewMediaKey=null;
const GAME_FIELDS={
 6:[['questions','Domande del quiz','Domanda',5],['pegs','Ruota dei pegni','Pegno',6]],
 13:[['steps','Regole della missione','Regola',5]],
 14:[['reasons','Tre motivi per cui ti amo','Motivo',3]],
 19:[['steps','Regole dell’appuntamento','Regola',4]],
 21:[['rounds','Manche della gara','Manche',3],['pegs','Ruota dei pegni','Pegno',6]],
 22:[['wishes','Tre desideri per voi','Desiderio',3]]
};
const photoOnly=()=>[5,8].includes(current);
const puzzleDays=[3,7,11,15,18,23];
const mediaSpecs={image:{legend:'Fotografie',label:'＋ Carica una foto',accept:'image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.gif,.avif,.heic,.heif'},
 audio:{legend:'Audio',label:'＋ Carica un audio',accept:'audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav,audio/aac,audio/ogg,audio/webm,.mp3,.m4a,.wav,.aac,.ogg,.flac'},
 video:{legend:'Video',label:'＋ Carica un video',accept:'video/mp4,video/quicktime,video/webm,video/x-m4v,video/3gpp,.mp4,.mov,.webm,.m4v,.3gp'}};
const intendedFamily=n=>[2,5,8].includes(n)?'image':n===4?'audio':n===17?'video':null;
const originalDay=()=>data[current-1]||{};
const family=type=>String(type||'').split('/')[0];
function mediaFamilies(){
 const planned=intendedFamily(current);
 if(planned)return [planned];
 if(current===9&&!(originalDay().links||[]).length&&!links.length&&!media.length&&!(originalDay().media||[]).length)return ['audio'];
 return [...new Set([...(originalDay().media||[]),...media].map(x=>family(x.type)).filter(x=>Object.hasOwn(mediaSpecs,x)))];
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const footerKind=d=>current===12?'none':d.action==='coupon'&&d.coupon?'coupon':d.action==='riddle'&&d.answer&&!puzzleDays.includes(current)?'riddle':'none';
const extensionTypes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',heic:'image/heic',heif:'image/heif',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',aac:'audio/aac',ogg:'audio/ogg',flac:'audio/flac',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',m4v:'video/x-m4v','3gp':'video/3gpp'};
const acceptedType=/^(image\/(jpeg|png|webp|gif|avif|heic|heif)|audio\/(mpeg|mp4|x-m4a|wav|x-wav|webm|ogg|aac|3gpp|flac|x-flac)|video\/(mp4|webm|quicktime|ogg|3gpp|x-m4v))$/;
function uploadType(file){const ext=String(file.name).split('.').pop().toLowerCase();let type=String(file.type||'').toLowerCase();if(!type||type==='application/octet-stream'||ext==='m4a'&&type==='video/mp4')type=extensionTypes[ext]||type;return type;}

const maxMedia=()=>photoOnly()?1:3;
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
  for(const value of d.gameSettings?.[key]||[]){const li=document.createElement('li');li.textContent=value||'…';list.append(li)}group.append(h,list);root.append(group)
 }
}
function configureDay(d=originalDay()){
 // Visibility derives from saved content, not from a blank template. Existing attachments and links always stay visible.
 const shownAction=(d.action==='coupon'||d.action==='riddle'&&!puzzleDays.includes(current))&&current!==12;
 $('actionRow').hidden=!shownAction;
 $('actionHelp').hidden=true;
 const families=mediaFamilies(),hasMedia=(d.media||[]).length>0||media.length>0;
 $('mediaField').hidden=!families.length&&!hasMedia;
 const needsSong=current===9&&!hasMedia&&!(d.links||[]).length;
 $('linksField').hidden=!(d.links||[]).length&&!links.length&&!needsSong;
 const single=families.length===1?families[0]:null,spec=single?mediaSpecs[single]:null;
 const context=current===4?'Messaggio vocale per il 4 dicembre':current===17?'Video per il 17 dicembre':photoOnly()?'Una sola fotografia':spec?spec.legend:'Allegati presenti';
 $('mediaLegend').textContent=context;
 $('mediaUploadLabel').textContent=spec?spec.label:'＋ Aggiungi un allegato';
 $('file').accept=families.map(f=>mediaSpecs[f].accept).join(',');
 const need=intendedFamily(current),missing=(current===4||current===17)&&!media.some(item=>family(item.type)===need);
 $('mediaHelp').textContent=missing?(current===4?'Da completare: carica la tua dedica audio (MP3 o M4A consigliati).':'Da completare: carica il tuo video (MP4 consigliato).')+' Massimo 20 MB per file. Poi premi Salva e pubblica.':photoOnly()?'Carica una sola fotografia (massimo 20 MB). Per sostituirla rimuovi prima quella selezionata.':'Gli allegati presenti rimangono disponibili. Puoi caricare file pertinenti, massimo 20 MB ciascuno.';
 $('mediaHelp').classList.toggle('missing-content',missing);
}

function renderPlan(){const root=$("planList");for(const [i,entry] of plan.entries()){const row=document.createElement("div");const n=document.createElement("b");n.textContent=String(i+1).padStart(2,"0")+" · ";const physical=document.createElement("strong");physical.textContent=entry[0];const detail=document.createElement("p");detail.textContent=entry[1];row.append(n,physical,detail);root.append(row)}}
const supportedAction=a=>['coupon','riddle'].includes(a)?a:'none';
function msg(text,error=false,id='status'){$(id).textContent=text;$(id).classList.toggle('error',error)}
function getDay(){
 // Start from the unmodified Supabase record. Only explicitly edited fields are replaced.
 const base=originalDay(),d=structuredClone(base);
 for(const k of ['kind','icon','title','text','button','coupon','answer'])if(edited.has(k))d[k]=$(k).value;
 if(edited.has('action')){
  d.action=$('action').value;
  d.button=d.action==='none'?'':$('button').value;
  d.coupon=d.action==='coupon'?$('coupon').value:'';
  d.answer=d.action==='riddle'?$('answer').value:'';
 }
 for(const [key,,,count] of GAME_FIELDS[current]||[]){
  const updates=Array.from({length:count},(_,i)=>i).filter(i=>edited.has('game-'+key+'-'+i));
  if(updates.length){d.gameSettings=structuredClone(d.gameSettings||{});const group=structuredClone(d.gameSettings[key]||Array(count).fill(''));for(const i of updates)group[i]=$('game-'+key+'-'+i).value;d.gameSettings[key]=group}
 }
 if(mediaChanged)d.media=structuredClone(media);
 if(linksChanged)d.links=links.filter(l=>l.url.trim()).map(l=>structuredClone(l));
 return d
}
function setDirty(v){dirty=v;$('dirty').textContent=v?'Modifiche non salvate':data[current-1]?.custom?'Personalizzata':'Testo originale';$('dirty').classList.toggle('unsaved',v);$('save').disabled=loading||!v}
function refreshDirty(){setDirty(!same(getDay(),originalDay()))}
function mediaURL(id){return '/media/'+current+'/'+encodeURIComponent(id)}
function renderGrid(){$('daygrid').replaceChildren();for(let n=1;n<=24;n++){let b=document.createElement('button');b.type='button';b.textContent=String(n).padStart(2,'0');b.className=(n===current?'active ':'')+(data[n-1]?.custom?'custom':'');b.setAttribute('aria-label',n+' dicembre'+(data[n-1]?.custom?', personalizzata':''));b.addEventListener('click',()=>{if(loading)return;if(dirty&&!confirm('Le modifiche non salvate andranno perse. Vuoi cambiare giorno?'))return;selectDay(n)});$('daygrid').append(b)}$('modified').textContent=data.filter(x=>x.custom).length+' / 24 personalizzate'}
function addMediaView(root,item,allowVideo=true){let el;if(item.type.startsWith('image/')){el=document.createElement('img');el.alt=item.name}else if(item.type.startsWith('video/')&&allowVideo){el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata'}else if(item.type.startsWith('audio/')&&allowVideo){el=document.createElement('audio');el.controls=true;el.preload='none'}if(el){root.append(el);Advent.attachMedia(el,mediaURL(item.id))}}
function renderMaterials(){$('attachmentList').replaceChildren();for(const item of media){const row=document.createElement('div');row.className='attachment';addMediaView(row,item,false);const name=document.createElement('span');name.className='attachment-name';name.textContent=item.name;const remove=document.createElement('button');remove.type='button';remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi '+item.name);remove.onclick=()=>{if(!confirm('Rimuovere questo allegato dalla busta? La modifica avrà effetto soltanto dopo il salvataggio.'))return;media=media.filter(x=>x.id!==item.id);mediaChanged=true;refreshDirty();renderMaterials();renderPreview()};row.append(name,remove);$('attachmentList').append(row)}$('file').disabled=media.length>=maxMedia();configureDay()}
function renderLinks(){$('linkList').replaceChildren();for(let i=0;i<links.length;i++){let row=document.createElement('div');row.className='linkitem';const label=document.createElement('input'),url=document.createElement('input'),remove=document.createElement('button');label.placeholder='Etichetta, es. La nostra canzone';label.value=links[i].label;label.maxLength=100;label.setAttribute('aria-label','Etichetta link '+(i+1));url.type='url';url.placeholder='https://…';url.value=links[i].url;url.maxLength=2000;url.setAttribute('aria-label','URL link '+(i+1));label.oninput=()=>{links[i].label=label.value;linksChanged=true;refreshDirty();renderPreview()};url.oninput=()=>{links[i].url=url.value;linksChanged=true;refreshDirty();renderPreview()};remove.type='button';remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label','Rimuovi link '+(i+1));remove.onclick=()=>{if(!confirm('Rimuovere questo link dalla busta? La modifica avrà effetto soltanto dopo il salvataggio.'))return;links.splice(i,1);linksChanged=true;refreshDirty();renderLinks();renderPreview()};row.append(label,url,remove);$('linkList').append(row)}$('addLink').disabled=links.length>=5}
function safeURL(url){try{let u=new URL(url);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
function renderPreview(){
 const d=getDay();$('pdate').textContent=String(current).padStart(2,'0')+' dicembre';$('picon').textContent=d.icon||'♥';$('pkind').textContent=d.kind||'';$('ptitle').textContent=d.title||'Il titolo della tua sorpresa';$('ptext').textContent=d.text||'Il tuo messaggio apparirà qui.';$('pcoupon').textContent=d.coupon||'';
 const action=footerKind(d);$('pbutton').textContent=d.button||(action==='coupon'?'Conserva il buono':'Scopri la soluzione');$('pbutton').hidden=action==='none';
 renderGamePreview(d);
 const key=JSON.stringify([current,d.media||[],d.links||[]]);if(key===previewMediaKey)return;previewMediaKey=key;
 $('pmedia').replaceChildren();for(const item of d.media||[])addMediaView($('pmedia'),item);
 for(const item of d.links||[]){let u=safeURL(item.url);if(u){let a=document.createElement('a');a.href=u;a.textContent=item.label||'Apri contenuto';a.target='_blank';a.rel='noopener noreferrer';$('pmedia').append(a)}}
}
function showAction(){
 const d=getDay(),a=d.action;
 $('buttonField').hidden=$('actionRow').hidden||a==='none';
 $('button').placeholder=a==='riddle'?'Scopri la soluzione':'Conserva il buono';
 $('couponField').hidden=!(current===12||a==='coupon'||d.coupon);
 $('answerField').hidden=a!=='riddle'||puzzleDays.includes(current);
}
function selectDay(n){
 if(current!==n){Advent.releaseMedia();previewMediaKey=null}
 current=n;const d=data[n-1];if(!d)return;
 edited=new Set();mediaChanged=false;linksChanged=false;
 $('currentDay').textContent=n+' dicembre';$('dayGuide').textContent=plan[n-1][0]+' · '+plan[n-1][1];
 for(const k of ['kind','title','text','button','coupon','answer','action','icon']){
  if(k==='icon'&&!Array.from($('icon').options).some(o=>o.value===d.icon)){let option=document.createElement('option');option.value=d.icon;option.textContent=d.icon;$('icon').append(option)}
  $(k).value=k==='action'?supportedAction(d.action):(d[k]??(k==='icon'?'♥':''))
 }
 media=structuredClone(d.media||[]);links=structuredClone(d.links||[]);
 configureDay(d);renderGameFields(d);showAction();setDirty(false);renderGrid();renderMaterials();renderLinks();renderPreview();msg('');msg('',false,'uploadStatus');$('editor').setAttribute('aria-busy','false')
}
form.addEventListener('input',e=>{
 const id=e.target.id;
 if(!id||id==='file'||!['kind','icon','title','text','action','button','coupon','answer'].includes(id)&&!id.startsWith('game-'))return;
 edited.add(id);if(id==='action')showAction();refreshDirty();renderPreview()
});
$('addLink').onclick=()=>{if(links.length<5){links.push({label:'',url:''});linksChanged=true;refreshDirty();renderLinks();renderPreview()}};
$('file').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file||loading)return;
 if(media.length>=maxMedia()){msg('Hai raggiunto il limite di allegati per questa busta.',true,'uploadStatus');return}
 const type=uploadType(file),families=mediaFamilies();
 if(!acceptedType.test(type)||!families.includes(family(type))){msg('Scegli un file nel formato previsto per questa busta.',true,'uploadStatus');return}
 if(!file.size||file.size>20*1024*1024){msg('Scegli un file non vuoto di massimo 20 MB.',true,'uploadStatus');return}
 loading=true;form.inert=true;$('save').disabled=true;$('file').disabled=true;msg('Caricamento in corso…',false,'uploadStatus');
 try{
  const response=await Advent.api('/api/admin/upload/'+current,{method:'POST',headers:{'Content-Type':type,'X-File-Name':encodeURIComponent(file.name)},body:file});
  if(!response.ok){const err=await response.json();throw Error(err.error||'Caricamento non riuscito')}
  media.push(await response.json());mediaChanged=true;refreshDirty();renderMaterials();renderPreview();msg('✓ File caricato. Premi Salva e pubblica per renderlo visibile.',false,'uploadStatus')
 }catch(err){msg(err.message,true,'uploadStatus')}finally{loading=false;form.inert=false;$('file').disabled=media.length>=maxMedia();refreshDirty()}
});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(loading)return;const d=getDay();
 if(!dirty||same(d,originalDay())){setDirty(false);msg('Nessuna modifica da salvare.');return}
 if(!d.kind?.trim()||!d.title?.trim()||!d.text?.trim()){msg('Compila tipo, titolo e messaggio.',true);return}
 if(Object.values(d.gameSettings||{}).flat().some(x=>typeof x!=='string'||!x.trim())){msg('Compila tutte le voci del gioco.',true);return}
 if((d.links||[]).some(x=>!safeURL(x.url))){msg('Inserisci link HTTPS o HTTP validi.',true);return}
 if(d.action==='coupon'&&!d.coupon?.trim()){msg('Scrivi il testo del buono.',true);return}
 if(d.action==='riddle'&&!d.answer?.trim()){msg('Scrivi la soluzione del gioco.',true);return}
 loading=true;form.inert=true;$('save').disabled=true;msg('Verifica e salvataggio…');
 try{
  // Refuse stale full-record writes: if another tab changed the surprise, never overwrite it blindly.
  const check=await Advent.api('/api/admin/days',{cache:'no-store'});
  if(!check.ok)throw Error('Non riesco a verificare i contenuti attuali. Nessun dato è stato modificato.');
  const latest=await check.json();
  if(!same(latest[current-1],originalDay()))throw Error('La busta è stata modificata altrove. Non ho sovrascritto i dati salvati. Ricarica la dashboard prima di riprovare.');
  const resp=await Advent.api('/api/admin/day/'+current,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
  if(!resp.ok){const err=await resp.json();throw Error(err.error||'Salvataggio non riuscito')}
  data[current-1]=await resp.json();selectDay(current);msg('✓ Salvata! Il QR code già stampato mostrerà questa sorpresa.')
 }catch(err){msg(err.message,true)}finally{loading=false;form.inert=false;setDirty(dirty)}
});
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
