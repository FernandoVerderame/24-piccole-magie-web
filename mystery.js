(() => {
"use strict";
const puzzleDays=[3,7,11,15,18,23];
const fresh=()=>({seals:{},hints:{},missions:{},challenges:{},drafts:{},timers:{},notes:[],voucher:null,voucherPending:null,final:null,finalDraft:null});
let state=fresh(),hooks=null,cleanups=[],epoch=0;
const $=id=>document.getElementById(id);
function el(tag,cls="",txt=""){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined&&txt!==null)node.textContent=txt;return node}
function btn(txt,fn,cls="game-btn"){const b=el("button",cls,txt);b.type="button";b.addEventListener("click",fn);return b}
function add(root,...items){root.append(...items.filter(Boolean));return root}
const groupFields={seals:"seal",hints:"hint",missions:"mission",challenges:"challenge",drafts:"draft",timers:"timer"};
const singleFields={notes:"notes:14",voucher:"voucher:20",voucherPending:"voucherPending:20",final:"final:24",finalDraft:"finalDraft:24"};
let lastSaved={};
function flatState(){
 const flat={};for(const [group,field] of Object.entries(groupFields))for(const [n,value] of Object.entries(state[group]))flat[field+":"+n]=value;
 for(const [name,key] of Object.entries(singleFields))if(state[name]!==null&&(name!=="notes"||state.notes.length))flat[key]=state[name];
 return flat
}
function save(){
 const current=flatState(),changes={};
 for(const key of new Set([...Object.keys(lastSaved),...Object.keys(current)])){
  const prev=lastSaved[key],next=JSON.stringify(current[key]);if(prev!==next)changes[key]=current[key]??null
 }
 window.AdventProgress.setMany(changes);
 lastSaved=Object.fromEntries(Object.entries(current).map(([k,v])=>[k,JSON.stringify(v)]))
}
function load(){
 state=fresh();const data=window.AdventProgress.snapshot();
 for(const [group,field] of Object.entries(groupFields))for(const [key,value] of Object.entries(data)){if(key.startsWith(field+":"))state[group][key.split(":")[1]]=value}
 for(const [name,key] of Object.entries(singleFields))if(data[key]!==undefined)state[name]=data[key];
 lastSaved=Object.fromEntries(Object.entries(flatState()).map(([k,v])=>[k,JSON.stringify(v)]))
}
function updateDiary(){
 const count=puzzleDays.filter(n=>state.seals[n]).length;
 $("sealCount").textContent=count+" / 6 sigilli conquistati";
 const grid=$("sealGrid");grid.replaceChildren();
 for(const [i,n] of puzzleDays.entries()){
  const solved=state.seals[n],b=btn("",()=>hooks.openDay(n),"seal-tile"+(solved?" earned":""));
  b.setAttribute("aria-label",solved?solved.symbolName+", "+solved.word:"Sigillo "+(i+1)+", "+n+" dicembre");
  add(b,el("span","seal-icon",solved?solved.symbol:"✦"),el("strong","seal-word",solved?solved.word:"Segreto "+(i+1)),el("small","seal-date",n+" dic."));
  grid.append(b);
 }
 $("finalDoor").textContent=state.final?"♥ La magia è stata svelata":hooks.available(24)?"✦ Entra nella camera segreta":"✦ La camera segreta · 24 dicembre";
}
function init(config){hooks=config;load();updateDiary();$("finalDoor").onclick=()=>hooks.openDay(24)}
function cleanup(){epoch++;for(const f of cleanups.splice(0)){try{f()}catch{}}}
async function api(type,n,data){
 const response=await Advent.api("/api/game/"+type+"/"+n+(hooks.preview?"?preview=1":""),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"});
 if(response.status===401){Advent.relogin();throw Error("Il codice segreto è scaduto.")}
 const body=await response.json();if(!response.ok)throw Error(body.error||"Un piccolo imprevisto. Riprova.");return body;
}
function section(title,kicker="UN PICCOLO GIOCO"){return add(el("section","game-card"),el("small","game-kicker",kicker),el("h3","game-title",title))}
function status(){const s=el("p","game-status");s.setAttribute("role","status");s.setAttribute("aria-live","polite");return s}
function letterBoard(root,game,input,draft){
 const chosen=Array.isArray(draft.tiles)?[...new Set(draft.tiles.filter(x=>Number.isInteger(x)&&x>=0&&x<game.letters.length))]:[],tiles=game.letters.map((x,i)=>({letter:x,id:i})),tray=el("div","tile-pool"),row=el("div","tile-result");
 row.setAttribute("aria-label","Lettere scelte");row.addEventListener("dragover",e=>e.preventDefault());row.addEventListener("drop",e=>{e.preventDefault();const id=Number(e.dataTransfer.getData("text/plain"));if(tiles.some(x=>x.id===id)&&!chosen.includes(id)){chosen.push(id);changed()}});
 function draw(){
  tray.replaceChildren();row.replaceChildren();
  for(const t of tiles){const used=chosen.includes(t.id),b=btn(t.letter,()=>{if(!used){chosen.push(t.id);changed()}},"letter-tile");b.disabled=used;b.draggable=!used;b.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",String(t.id)));tray.append(b)}
  for(const [i,id] of chosen.entries()){
   const t=tiles.find(a=>a.id===id),b=btn(t.letter,()=>{chosen.splice(i,1);changed()},"letter-tile selected");b.title="Tocca per rimuovere";b.draggable=true;b.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",String(id)));b.addEventListener("dragover",e=>e.preventDefault());b.addEventListener("drop",e=>{e.preventDefault();e.stopPropagation();const from=chosen.indexOf(Number(e.dataTransfer.getData("text/plain")));if(from>=0){const x=chosen.splice(from,1)[0];chosen.splice(i,0,x);changed()}});
   row.append(b)
  }
  for(let i=chosen.length;i<tiles.length;i++)row.append(el("span","letter-empty","·"));
  input.value=chosen.map(id=>tiles.find(t=>t.id===id).letter).join("");
 }
 function changed(){draw();draft.tiles=[...chosen];draft.answer=input.value;save()}
 add(root,el("p","game-instruction","Tocca le tessere per comporre la parola; toccale di nuovo per toglierle."),tray,row,btn("Ricomincia",()=>{chosen.length=0;changed()},"game-text-btn"));draw()
}
function interactive(root,game,input,draft){
 if(game.kind==="anagram")return letterBoard(root,game,input,draft);
 if(game.kind==="rebus"){
  const selection=game.parts.map((parts,i)=>parts.includes(draft.rebus?.[i])?draft.rebus[i]:null),groups=el("div","rebus-groups");
  game.parts.forEach((parts,i)=>{const group=el("div","choice-group");group.append(el("small","game-instruction",i?"Seconda parte":"Prima parte"));for(const part of parts){const b=btn(part,()=>{selection[i]=part;for(const other of group.querySelectorAll("button"))other.setAttribute("aria-pressed",String(other===b));input.value=selection.filter(Boolean).join("").replace(/[’']/g,"");draft.rebus=[...selection];draft.answer=input.value;save()},"game-chip");b.setAttribute("aria-pressed",String(selection[i]===part));group.append(b)}groups.append(group)});root.append(groups);input.value=selection.filter(Boolean).join("").replace(/[’']/g,"")
 }
 if(game.kind==="cards"){
  const flipped=new Set(Array.isArray(draft.cards)?draft.cards:[]),cards=el("div","clue-cards");
  for(const [i,pair] of game.cards.entries()){
   const b=btn("✦",()=>{flipped.add(i);draft.cards=[...flipped];show();save()},"clue-card");
   function show(){b.classList.add("flipped");b.replaceChildren(el("span","clue-icon",pair[0]),el("small","",pair[1]));b.setAttribute("aria-label",pair[1]);b.setAttribute("aria-pressed","true")}
   b.setAttribute("aria-label","Gira carta "+(i+1));b.setAttribute("aria-pressed","false");if(flipped.has(i))show();cards.append(b)
  }root.append(cards)
 }
 if(game.kind==="cipher"){
  let shift=Number.isInteger(draft.shift)?Math.max(-13,Math.min(13,draft.shift)):0;const code=el("div","cipher-code",game.cipher.split("").join(" ")),dial=el("div","cipher-dial"),label=el("strong","", "0"),out=el("div","cipher-output",game.cipher);
  function refresh(){label.textContent=(shift>0?"+":"")+shift;const value=Array.from(game.cipher,x=>String.fromCharCode(65+(x.charCodeAt(0)-65+shift+26)%26)).join("");out.textContent=value.split("").join(" ");input.value=value}
  function changed(){refresh();draft.shift=shift;draft.answer=input.value;save()}
  add(dial,btn("−",()=>{shift=Math.max(-13,shift-1);changed()},"dial-button"),label,btn("+",()=>{shift=Math.min(13,shift+1);changed()},"dial-button"));add(root,code,el("p","game-instruction","Sposta le lettere con la ghiera."),dial,out);refresh()
 }
 if(game.kind==="acrostic"){
  const poem=el("div","acrostic-poem"),selected=Array.isArray(draft.acrostic)?draft.acrostic.filter(x=>typeof x==="string").slice(0,80):[],chars=new Map();
  function changed(){input.value=selected.map(key=>chars.get(key)||"").join("");draft.acrostic=[...selected];draft.answer=input.value;save()}
  game.lines.forEach((line,row)=>{const p=el("p");for(const [i,ch] of Array.from(line).entries()){if(/[A-Za-zÀ-ÿ]/.test(ch)){const key=row+":"+i;chars.set(key,ch);const b=btn(ch,()=>{if(selected.length>=80)return;selected.push(key);b.classList.add("selected-char");changed()},"poem-letter");if(selected.includes(key))b.classList.add("selected-char");b.setAttribute("aria-label","Lettera "+ch);p.append(b)}else p.append(document.createTextNode(ch))}poem.append(p)});
  input.value=selected.map(key=>chars.get(key)||"").join("");
  add(root,poem,btn("Cancella lettere selezionate",()=>{selected.length=0;input.value="";poem.querySelectorAll(".selected-char").forEach(b=>b.classList.remove("selected-char"));changed()},"game-text-btn"))
 }

}
function solvedSeal(root,seal){root.replaceChildren(el("small","game-kicker","SIGILLO CONQUISTATO"),el("div","seal-earned-icon",seal.symbol),el("h3","game-title",seal.word),el("p","game-status","Conserva il cartoncino fisico. Il suo segreto si svelerà alla Vigilia."))}
function renderPuzzle(n,game){
 const root=section(game.title,"ENIGMA · SIGILLO "+(puzzleDays.indexOf(n)+1)+" DI 6");
 if(state.seals[n]){solvedSeal(root,state.seals[n]);return root}
 root.append(el("p","game-copy",game.prompt));
 const form=el("form","game-form"),input=el("input","answer-input");input.type="text";input.placeholder="La tua parola segreta";input.autocomplete="off";input.maxLength=80;input.required=true;input.setAttribute("aria-label","La tua parola segreta");input.setAttribute("autocapitalize","characters");
 const draft=state.drafts[n]||(state.drafts[n]={});const savedAnswer=draft.answer;
 interactive(root,game,input,draft);if(typeof savedAnswer==="string")input.value=savedAnswer;
 input.addEventListener("input",()=>{draft.answer=input.value.slice(0,80);save()});
 const submit=el("button","game-main-btn","Verifica la risposta");submit.type="submit";add(form,input,submit);
 const info=status(),hintBox=el("div","hint-box"),hintBtn=btn("Un piccolo indizio",()=>{state.hints[n]=Math.min(game.hints.length,(state.hints[n]||0)+1);save();drawHints()},"game-text-btn"),reveal=btn("Svelami la soluzione",()=>check("reveal"),"game-text-btn");
 const controls=add(el("div","game-linkrow"),hintBtn,reveal);
 function drawHints(){hintBox.replaceChildren();const used=state.hints[n]||0;for(let i=0;i<used;i++)hintBox.append(el("p","hint-line","✦ "+game.hints[i]));hintBtn.disabled=used>=game.hints.length;hintBtn.textContent=used===0?"Un piccolo indizio":used<game.hints.length?"Un altro indizio":"Indizi svelati"}
 async function check(type){
  if(type==="answer"&&!input.value.trim())return;
  if(type==="answer"){draft.answer=input.value.slice(0,80);save()}
  submit.disabled=true;reveal.disabled=true;info.textContent="Un istante…";
  try{const r=await api(type,n,{answer:input.value,hints:state.hints[n]||0});if(!r.correct){info.textContent=r.message;return}
   state.seals[n]=r.seal;delete state.drafts[n];save();updateDiary();if(root.isConnected){solvedSeal(root,r.seal);root.classList.add("seal-celebrate")}
  }catch(e){info.textContent=e.message}finally{submit.disabled=false;reveal.disabled=false}
 }
 form.addEventListener("submit",e=>{e.preventDefault();check("answer")});
 add(root,form,controls,hintBox,info);drawHints();return root
}
function showTimer(n,root,game){
 if(!game.timer)return;
 let interval=null,deadline=state.timers[n]||0;
 const clock=el("strong","timer-face",game.timer+":00"),start=btn("Avvia timer facoltativo",()=>{
  if(deadline)return;deadline=Date.now()+game.timer*60000;state.timers[n]=deadline;save();refresh();if(deadline>Date.now())interval=setInterval(refresh,1000)
 });
 function refresh(){
  if(!deadline)return;const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  clock.textContent=remaining?Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0"):"♥";
  start.disabled=true;if(!remaining){clearInterval(interval);interval=null;start.textContent="Timer completato"}
 }
 root.append(add(el("div","timer-panel"),clock,start));refresh();if(deadline>Date.now())interval=setInterval(refresh,1000);cleanups.push(()=>clearInterval(interval))
}
function rules(n,game){
 const root=section(game.title,"LE REGOLE DEL NOSTRO MOMENTO"),list=el("ol","rules-list");
 for(const step of game.steps)list.append(el("li","rule-card",step));
 root.append(list);showTimer(n,root,game);return root
}
function mission(n,game){
 const root=section(game.title,"MISSIONE PER DUE"),signature=JSON.stringify(game.steps);
 let m=state.missions[n];if(!m||m.signature&&m.signature!==signature)m=state.missions[n]={steps:[],done:false,signature};else if(!m.signature)m.signature=signature;
 const list=el("div","mission-list");
 game.steps.forEach((step,i)=>{const label=el("label","mission-step"),box=el("input");box.type="checkbox";box.checked=!!m.steps[i];box.disabled=m.done;box.addEventListener("change",()=>{m.steps[i]=box.checked;save();complete.disabled=!game.steps.every((_,j)=>m.steps[j])});add(label,box,el("span","",step));list.append(label)});
 const info=status(),complete=btn(m.done?"✓ Missione compiuta":"Missione compiuta!",()=>{m.done=true;save();complete.disabled=true;complete.textContent="✓ Missione compiuta";list.querySelectorAll("input").forEach(x=>x.disabled=true);info.textContent="Un altro ricordo tutto vostro. ♥"},"game-main-btn");complete.disabled=m.done||!game.steps.every((_,i)=>m.steps[i]);root.append(list);
 showTimer(n,root,game);if(m.done)info.textContent="Un altro ricordo tutto vostro. ♥";add(root,complete,info);return root
}
function wishes(game){
 const root=section(game.title,"TRE PICCOLI DESIDERI"),list=el("ol","rules-list wish-list");
 for(const wish of game.wishes)list.append(el("li","rule-card",wish));
 return add(root,list)
}
function notes(n,game,it){
 const root=section(game.title,"UNA DEDICA DA SCOPRIRE"),lines=game.reasons||String(it.text||"").split(/\n+/).map(x=>x.trim()).filter(Boolean).slice(0,game.count||3),wrap=el("div","note-stack");
 for(const [i,line] of lines.entries()){const b=btn(state.notes.includes(i)?line:"Apri il motivo "+(i+1)+"  ♥",()=>{if(!state.notes.includes(i))state.notes.push(i);save();b.textContent=line;b.classList.add("revealed")},"note-button"+(state.notes.includes(i)?" revealed":""));wrap.append(b)}
 add(root,el("p","game-copy","Una piccola ragione alla volta. Tocca ogni biglietto."),wrap);return root
}
function voucher(n,game){
 const root=section(game.title,"BUONO SPECIALE"),chosen=state.voucher,wrap=el("div","voucher-list"),info=status();let pending=chosen||(game.options.includes(state.voucherPending)?state.voucherPending:null);
 const download=btn("Scarica il buono",()=>window.downloadVoucher(pending,n),"game-btn");download.hidden=!chosen;
 const confirm=btn(chosen?"✓ Buono conservato":"Conserva il buono",()=>{if(!pending||state.voucher)return;state.voucher=pending;state.voucherPending=null;save();download.hidden=false;confirm.textContent="✓ Buono conservato";confirm.disabled=true;wrap.querySelectorAll("button").forEach(b=>b.disabled=true);info.textContent="Valido quando vuoi, con amore. ♥"},"game-main-btn");confirm.disabled=!pending||!!chosen;
 for(const option of game.options){const b=btn(option,()=>{pending=option;state.voucherPending=option;save();wrap.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));confirm.disabled=false},"voucher-option");b.setAttribute("aria-pressed",String(option===pending));b.disabled=!!chosen;wrap.append(b)}
 if(chosen)info.textContent="Hai scelto: "+chosen;add(root,wrap,confirm,download,info);return root
}
function winner(score){return score[0]===score[1]?"Pareggio! Avete vinto entrambi.":score[0]>score[1]?"Hai vinto tu! 🏆":"Ha vinto lui! 🏆"}
function scoreboard(score){const root=el("div","scoreboard");for(let i=0;i<2;i++)root.append(add(el("div","score-player"),el("small","",i?"Lui":"Tu"),el("strong","",score[i])));return root}
function pegWheel(pegs,data){
 const root=el("div","peg-card"),title=el("h4","","La ruota dei pegni"),circle=el("div","peg-wheel"),pointer=el("div","peg-pointer","▼"),result=status();let angle=0,busy=false,timeout=null;
 const showResult=peg=>{result.textContent=peg.text+". Solo se vi va a entrambi! ♥"};
 if(data.peg&&Number.isInteger(data.peg.index)&&typeof data.peg.text==="string"){angle=(360-((data.peg.index+.5)*60))%360;circle.style.transform="rotate("+angle+"deg)";showResult(data.peg)}
 for(let i=0;i<6;i++){const wedge=el("span","wheel-number",String(i+1));wedge.style.setProperty("--i",i);circle.append(wedge)}
 const spin=btn("Gira la ruota",()=>{if(busy)return;busy=true;spin.disabled=true;const n=Math.floor(Math.random()*6);data.peg={index:n,text:pegs[n]};save();const next=(360-((n+.5)*60))%360;angle+=360*4+(next-(angle%360)+360)%360;circle.style.transform="rotate("+angle+"deg)";result.textContent="La ruota sta scegliendo…";timeout=setTimeout(()=>{busy=false;spin.disabled=false;showResult(data.peg)},matchMedia("(prefers-reduced-motion: reduce)").matches?50:1500)},"game-main-btn");cleanups.push(()=>clearTimeout(timeout));add(root,title,el("p","game-copy","Il perdente può scegliere di accettare un piccolo pegno, oppure semplicemente ridere e riprovare."),pointer,circle,spin,result);return root
}
function quiz(n,game){
 const root=section(game.title,"SFIDA DI COPPIA"),data=state.challenges[n]||(state.challenges[n]={turn:0,scores:[0,0]}),body=el("div");root.append(body);
 function draw(){body.replaceChildren(scoreboard(data.scores));if(data.turn>=10){add(body,el("h4","game-winner",winner(data.scores)),pegWheel(game.pegs,data),btn("Rigiocate",()=>{state.challenges[n]={turn:0,scores:[0,0]};save();root.replaceWith(quiz(n,game))},"game-text-btn"));return}
  const player=data.turn%2,q=Math.floor(data.turn/2);add(body,el("p","game-kicker","DOMANDA "+(q+1)+" / 5 · TOCCA A "+(player?"LUI":"TE")),el("p","quiz-question",game.questions[q]),el("p","game-instruction",(player?"Lui":"Tu")+" risponde pensando all’altro. L’altro conferma la risposta."));const answer=(ok)=>{if(ok)data.scores[player]++;data.turn++;save();draw()};add(body,add(el("div","game-linkrow"),btn("✓ Corretta",()=>answer(true),"game-main-btn"),btn("Non proprio",()=>answer(false),"game-btn")))}
 draw();return root
}
function race(n,game){
 const root=section(game.title,"SFIDA A TEMPO"),data=state.challenges[n]||(state.challenges[n]={turn:0,scores:[0,0]}),body=el("div");root.append(body);let interval=null;cleanups.push(()=>clearInterval(interval));
 function draw(){clearInterval(interval);interval=null;body.replaceChildren(scoreboard(data.scores));
  if(data.turn>=6){add(body,el("h4","game-winner",winner(data.scores)),pegWheel(game.pegs,data),btn("Rigiocate",()=>{state.challenges[n]={turn:0,scores:[0,0]};save();root.replaceWith(race(n,game))},"game-text-btn"));return}
  const player=data.turn%2,round=Math.floor(data.turn/2);
  let active=data.active?.turn===data.turn?data.active:null;
  const clock=el("strong","timer-face","1:00"),counter=el("strong","race-count",String(active?.count||0));
  const updateCount=delta=>{if(!active||active.finished||active.deadline<=Date.now()){refresh();return}active.count=Math.max(0,active.count+delta);counter.textContent=String(active.count);save()};
  const increment=btn("+1",()=>updateCount(1),"game-main-btn"),minus=btn("−1",()=>updateCount(-1),"game-btn");
  const next=btn("Conferma punteggio",()=>{if(!active?.finished)return;data.scores[player]+=active.count;data.turn++;delete data.active;save();draw()},"game-main-btn");
  const finish=()=>{if(!active||active.finished)return;active.finished=true;clearInterval(interval);interval=null;save();refresh()};
  const start=btn("Via!",()=>{if(active)return;active=data.active={turn:data.turn,count:0,deadline:Date.now()+game.seconds*1000,finished:false};save();refresh();if(!active.finished)interval=setInterval(refresh,250)},"game-main-btn"),end=btn("Termina turno",finish,"game-text-btn");
  function refresh(){
   if(active&&!active.finished&&active.deadline<=Date.now()){finish();return}
   const live=!!active&&!active.finished,remaining=live?Math.max(0,Math.ceil((active.deadline-Date.now())/1000)):game.seconds;
   clock.textContent=active?.finished?"Tempo!":Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0");
   start.disabled=!!active;end.disabled=increment.disabled=minus.disabled=!live;next.disabled=!active?.finished;counter.textContent=String(active?.count||0)
  }
  refresh();if(active&&!active.finished)interval=setInterval(refresh,250);

  add(body,el("p","game-kicker","MANCHE "+(round+1)+" / 3 · "+(player?"LUI":"TU")),el("p","quiz-question",game.rounds[round]),el("p","game-instruction","Nomina più risposte possibili: l’altro segna ogni risposta valida."),add(el("div","timer-panel"),clock,start,end),add(el("div","race-counter"),minus,counter,increment),next)
 }
 draw();return root
}
function celebrateFinal(content,phrase,icon){
 hooks.fillDay(24,content,true);const top=el("div","final-reveal");add(top,el("small","game-kicker","IL SEGRETO DELLE 24 MAGIE"),el("div","final-heart",icon),el("strong","final-phrase",phrase),el("p","", "Hai conquistato tutti i segreti del Natale. La mia lettera per te è finalmente svelata qui sotto. ♥"));$("extra").prepend(top);try{hooks.burst()}catch{}
}
function finalGame(game){
 const draft=state.finalDraft||(state.finalDraft={});
 const root=section(game.title,"24 DICEMBRE · CAMERA SEGRETA"),info=status(),count=puzzleDays.filter(n=>state.seals[n]).length;
 root.append(el("p","game-copy",count===6?"Tutte e sei le parole sono nel tuo diario. Prendi i cartoncini e scopri il loro ordine.":"Hai conquistato "+count+" sigilli su 6. Puoi recuperare gli altri dal diario prima del finale, oppure tentare la soluzione."));
 const mini=el("div","final-seals");for(const n of puzzleDays){const s=state.seals[n];add(mini,add(el("div","final-seal"),el("span","",s?s.symbol:"✦"),el("strong","",s?s.word:n+" dic.")))}root.append(mini);
 const poem=el("div","final-clue");for(const line of game.orderClue||[])poem.append(el("p","",line));add(root,poem,el("p","game-copy",game.rule||"Il messaggio segreto ti aspetta."));
 const recovery=el("details","recovery"),summary=el("summary","","Hai perso un cartoncino?");recovery.append(summary);const recover=el("div","recover-grid");for(const [i,card] of (game.recovery||[]).entries()){const opened=Array.isArray(draft.recovered)&&draft.recovered.includes(i);const b=btn(card.symbol+" "+(opened?card.number:card.name),()=>{draft.recovered=[...new Set([...(draft.recovered||[]),i])];save();b.textContent=card.symbol+" "+card.number;b.disabled=true},"game-chip");b.disabled=opened;recover.append(b)}recovery.append(recover);root.append(recovery);
 const form=el("form","game-form"),input=el("input","answer-input");input.placeholder="La frase segreta";input.required=true;input.maxLength=60;input.autocomplete="off";input.setAttribute("aria-label","Frase finale");
 input.value=draft.answer||"";input.addEventListener("input",()=>{draft.answer=input.value.slice(0,60);save()});
 let selected=draft.selected||null;const symbols=el("div","symbol-choices");for(const [id,icon] of [["star","⭐"],["bell","🔔"],["heart","❤️"],["tree","🎄"]]){const b=btn(icon,()=>{selected=id;draft.selected=id;save();symbols.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))},"symbol-option");b.setAttribute("aria-label",({star:"Stella",bell:"Campana",heart:"Cuore",tree:"Albero"})[id]);b.setAttribute("aria-pressed",String(selected===id));symbols.append(b)}
 const submit=el("button","game-main-btn","Svela il segreto");submit.type="submit";add(form,input,el("p","game-instruction","Scegli il simbolo dell’ultimo sigillo."),symbols,submit);add(root,form,info);
 const token=epoch;
 async function validate(answer,icon){submit.disabled=true;info.textContent="Un attimo di magia…";try{const r=await api("final",24,{answer,icon});if(!r.correct){info.textContent=r.message;return}state.final={answer,icon};state.finalDraft=null;save();updateDiary();if(token===epoch&&root.isConnected)celebrateFinal(r.content,r.phrase,r.icon)}catch(e){info.textContent=e.message}finally{submit.disabled=false}}
 form.addEventListener("submit",e=>{e.preventDefault();if(!selected){info.textContent="Scegli anche il simbolo finale.";return}validate(input.value,selected)});
 if(state.final){setTimeout(()=>{if(root.isConnected)validate(state.final.answer,state.final.icon)},0)}
 return root
}
function render(n,game,it){cleanup();let root;if(game.type==="puzzle")root=renderPuzzle(n,game);else if(game.type==="final")root=finalGame(game);else if(game.kind==="mission")root=mission(n,game);else if(game.kind==="rules")root=rules(n,game);else if(game.kind==="wishes")root=wishes(game);else if(game.kind==="notes")root=notes(n,game,it);else if(game.kind==="voucher")root=voucher(n,game);else if(game.kind==="quiz")root=quiz(n,game);else if(game.kind==="race")root=race(n,game);if(root)$("extra").append(root)}
window.Mystery={init,render,cleanup};
})();
