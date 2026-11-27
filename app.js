const YEAR=2026;
const days=Array.from({length:24});

const colors=["tone-red","tone-green","tone-ivory","tone-kraft","tone-green","tone-red","tone-ivory","tone-red","tone-green","tone-kraft","tone-ivory","tone-green","tone-red","tone-kraft","tone-green","tone-ivory","tone-red","tone-green","tone-kraft","tone-red","tone-ivory","tone-green","tone-red","tone-kraft"];const preview=new URLSearchParams(location.search).get("anteprima")==="1";
const progress=window.AdventProgress;
const opened=new Set(),redeemed=new Set(),revealedRiddles=new Set();
for(let n=1;n<=24;n++){if(progress.get("opened:"+n,false))opened.add(n);if(progress.get("redeemed:"+n,false))redeemed.add(n);if(progress.get("revealed:"+n,false))revealedRiddles.add(n)}
const $=id=>document.getElementById(id);
function todayItaly(){let p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {year:+p.year,month:+p.month,day:+p.day}}
function available(n){let d=todayItaly();return preview||d.year>YEAR||d.year===YEAR&&(d.month>12||d.month===12&&d.day>=n)}
function dayCount(n){const d=todayItaly();return Math.max(0,Math.round((Date.UTC(YEAR,11,n)-Date.UTC(d.year,d.month-1,d.day))/864e5))}
const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="11" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
function render(){let d=todayItaly();$("grid").innerHTML=days.map((it,i)=>{const n=i+1,ready=available(n),seen=opened.has(n);return '<button class="door '+colors[i]+(n===24?' final':'')+(seen?' opened':'')+(d.month===12&&d.year===YEAR&&d.day===n?' today':'')+'" data-day="'+n+'" aria-label="'+n+' dicembre: '+(ready?(seen?'già aperto':'apri sorpresa'):'bloccato')+'"><span class="deco" aria-hidden="true">'+(n===24?'✦':["❄","✧","✿","✶","♥","✦","❦","✵"][i%8])+'</span><span class="num">'+String(n).padStart(2,"0")+'</span><span class="state">'+(seen?'✓ Aperto':ready?'Apri':lock+' Attendi')+'</span></button>'}).join("");document.querySelectorAll(".door").forEach(b=>b.addEventListener("click",()=>openDay(+b.dataset.day)));$("progressCount").textContent=opened.size+" / 24";$("progressFill").style.width=opened.size/24*100+"%";document.querySelector(".progress-track").setAttribute("aria-valuenow",opened.size);let start=dayCount(1);if(start>0){$("countText").textContent=start===1?"Domani si comincia!":start+" giorni al via";$("countSub").textContent="Ci vediamo il 1 dicembre"}else if(d.year===YEAR&&d.month===12&&d.day<24){$("countText").textContent=dayCount(24)+" giorni alla vigilia";$("countSub").textContent="È il "+d.day+" dicembre"}else{$("countText").textContent="Buone feste, amore!";$("countSub").textContent="Tutte le magie sono pronte"}}
// Keep the viewport exactly where it was from the opening animation until the letter closes.
let pageScrollState=null;
function lockPageScroll(){
 if(pageScrollState)return;
 const root=document.documentElement,body=document.body;
 const keys=["position","top","left","width","overflow","paddingRight"];
 const rootKeys=["overflow","overscrollBehavior","scrollBehavior"];
 const styles=Object.fromEntries(keys.map(k=>[k,body.style[k]]));
 const rootStyles=Object.fromEntries(rootKeys.map(k=>[k,root.style[k]]));
 const x=window.scrollX,y=window.scrollY,focus=document.activeElement;
 const gap=Math.max(0,window.innerWidth-root.clientWidth);
 const padding=parseFloat(getComputedStyle(body).paddingRight)||0;
 pageScrollState={x,y,styles,rootStyles,focus,focusDay:focus?.dataset?.day||null};
 body.style.position="fixed";body.style.top=(-y)+"px";body.style.left=(-x)+"px";
 body.style.width="100%";body.style.overflow="hidden";
 if(gap)body.style.paddingRight=(padding+gap)+"px";
 root.style.overflow="hidden";root.style.overscrollBehavior="none";root.style.scrollBehavior="auto";
 root.classList.add("page-scroll-locked");
}
function unlockPageScroll(){
 if(!pageScrollState)return;
 const state=pageScrollState;pageScrollState=null;
 const root=document.documentElement,body=document.body;
 root.classList.remove("page-scroll-locked");
 Object.assign(body.style,state.styles);
 Object.assign(root.style,state.rootStyles);
 // Restore without the page's normal smooth-scroll animation.
 root.style.scrollBehavior="auto";window.scrollTo(state.x,state.y);
 const focus=state.focusDay?document.querySelector('.door[data-day="'+state.focusDay+'"]'):state.focus;
 if(focus&&focus!==body&&focus.isConnected){try{focus.focus({preventScroll:true})}catch{}}
 window.scrollTo(state.x,state.y);root.style.scrollBehavior=state.rootStyles.scrollBehavior;
}
const modal=$("modal");let activeDay=0;let audio=null,playing=false;
function stopMusic(){const wasPlaying=playing;if(audio){try{audio.close()}catch{}audio=null}playing=false;if(wasPlaying)playBackground()}
let activeContent=null,loadSequence=0;
// Downloadable keepsake: a simple print-quality PNG, generated locally without exposing private text elsewhere.
function downloadVoucher(text,day){
 const c=document.createElement("canvas");c.width=1200;c.height=720;const g=c.getContext("2d");if(!g)return;
 g.fillStyle="#fff5e3";g.fillRect(0,0,c.width,c.height);
 g.strokeStyle="#a3834f";g.lineWidth=5;g.strokeRect(34,34,1132,652);g.lineWidth=2;g.strokeRect(49,49,1102,622);
 g.textAlign="center";g.fillStyle="#254638";g.font="bold 28px Georgia";g.fillText("24 PICCOLE MAGIE · NATALE 2026",600,125);
 g.fillStyle="#842f40";g.font="italic 68px Georgia";g.fillText("Un buono per te",600,218);
 g.fillStyle="#a3834f";g.font="32px Georgia";g.fillText("♥",600,276);
 const words=String(text||"").split(/\s+/);let size=52,lines=[];
 do{g.font="bold "+size+"px Georgia";lines=[];let line="";
 for(const word of words){if(line&&g.measureText(line+" "+word).width>970){lines.push(line);line=word}else line+=(line?" ":"")+word}if(line)lines.push(line);
 if(lines.length<=4&&lines.every(l=>g.measureText(l).width<=970))break;size-=3;
 }while(size>=22);
 g.fillStyle="#254638";g.font="bold "+size+"px Georgia";
 const step=size*1.2,start=405-(lines.length-1)*step/2;lines.forEach((l,i)=>g.fillText(l,600,start+i*step,970));
 g.fillStyle="#842f40";g.font="italic 32px Georgia";g.fillText("Valido quando vuoi, con amore.",600,572);
 g.fillStyle="#755e40";g.font="22px Georgia";g.fillText(String(day).padStart(2,"0")+" DICEMBRE 2026",600,624);
 const a=document.createElement("a");a.download="Buono-"+String(day).padStart(2,"0")+"-dicembre.png";a.href=c.toDataURL("image/png");document.body.append(a);a.click();a.remove();
}
window.downloadVoucher=downloadVoucher;
function voucherDownloadButton(text,n){
 const b=document.createElement("button");b.type="button";b.className="gift-download";b.textContent="Scarica il buono";b.onclick=()=>downloadVoucher(text,n);return b;
}
function mediaElements(it){const list=document.createElement("div");list.className="media";
 for(const item of it.media||[]){const u='/media/'+activeDay+'/'+encodeURIComponent(item.id);let el;
 if(item.type.startsWith('image/')){el=document.createElement('img');el.alt=item.name||'Una foto per te';el.loading='lazy'}
 else if(item.type.startsWith('audio/')){el=document.createElement('audio');el.controls=true;el.preload='metadata'}
 else if(item.type.startsWith('video/')){el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='metadata'}
 if(el){trackForeground(el);list.append(el);Advent.attachMedia(el,u);if(item.name){let lab=document.createElement('label');lab.textContent=item.name;list.append(lab)}
 const dl=document.createElement("a");dl.className="gift-download";dl.href="#";dl.addEventListener("click",async e=>{if(dl.href.startsWith("blob:"))return;e.preventDefault();try{dl.href=await Advent.mediaURL(u);dl.click()}catch{dl.textContent="File non disponibile · riprova"}});Advent.mediaURL(u).then(url=>{if(dl.isConnected)dl.href=url}).catch(()=>{});dl.download=item.name||"";dl.textContent=item.type.startsWith("image/")?"Scarica la foto":item.type.startsWith("audio/")?"Scarica l’audio":"Scarica il video";dl.setAttribute("aria-label",dl.textContent+(item.name?" · "+item.name:""));list.append(dl)}}
 for(const link of it.links||[]){let a=document.createElement('a');a.href=link.url;a.textContent=link.label||'Apri il contenuto';a.rel='noopener noreferrer';a.target='_blank';list.append(a)}
 if(list.childElementCount)$("extra").append(list);
}
function functionalAction(it,n){
 if(n===12)return "none";
 if(it.action==="coupon"&&it.coupon)return "coupon";
 if(it.action==="riddle"&&it.answer&&it.game?.type!=="puzzle")return "riddle";
 return "none";
}
function fillDay(n,it,ready,error=false){
 activeContent=it;$("message").hidden=false;const top=$("surpriseTop");top.classList.toggle("locked",!ready);
 $("daystamp").textContent=String(n).padStart(2,"0")+" dicembre";$("art").textContent=ready?it.icon||"♥":"🎁";$("extra").replaceChildren();$("miniStatus").textContent="";
 $("label").textContent=ready?it.kind:"Una sorpresa segreta";$("modalTitle").textContent=ready?it.title:error?"Un piccolo imprevisto":"Non è ancora il momento!";
 const d=dayCount(n);$("message").textContent=ready?it.text:error?"Non è stato possibile caricare la sorpresa. Riprova tra poco.":"La magia di questo sacchetto si sblocca il "+n+" dicembre. "+(d===1?"Manca solo un giorno.":d>1?"Mancano "+d+" giorni.":"Torna il giorno giusto.")+" Conserva il tuo QR e torna qui quel giorno. ♥";
 // The X closes every letter. Only meaningful actions (and retry after an error) belong in its footer.
 const action=$("action"),kind=ready?functionalAction(it,n):"none";
 action.hidden=!error&&kind==="none";
 action.textContent=error?"Riprova":kind==="coupon"?(it.button||"Conserva il buono"):kind==="riddle"?(it.button||"Scopri la soluzione"):"";
 action.classList.remove("alt");action.onclick=error?()=>openDayContent(n):kind!=="none"?()=>act(it,n):null;
 if(ready){opened.add(n);progress.set("opened:"+n,true);render();if(kind==="riddle"&&revealedRiddles.has(n)){$("miniStatus").textContent=it.answer;action.textContent="Soluzione svelata"}mediaElements(it);if(it.game)window.Mystery.render(n,it.game,it);if(it.coupon){const box=document.createElement("div");box.className="coupon";const strong=document.createElement("strong");strong.textContent=it.coupon;const small=document.createElement("small");small.textContent="VALIDO QUANDO VUOI · CON AMORE";box.append(strong,small,voucherDownloadButton(it.coupon,n));$("extra").append(box);if(kind==="coupon"&&redeemed.has(n)){$("action").textContent="✓ Buono conservato";$("miniStatus").textContent="Il tuo buono è conservato."}}}
}
async function openDayContent(n){if(!Number.isInteger(n)||n<1||n>24)return;stopMusic();if(activeDay!==n)Advent.releaseMedia();activeDay=n;const seq=++loadSequence;
 $("daystamp").textContent=String(n).padStart(2,"0")+" dicembre";$("art").textContent="✦";$("label").textContent="";$("modalTitle").textContent="Un momento di magia…";$("message").hidden=false;$("message").textContent="";$("extra").replaceChildren();$("miniStatus").textContent="";$("action").hidden=true;$("action").textContent="";$("action").onclick=null;if(!modal.open)modal.showModal();modal.scrollTop=0;
 if(!available(n)){fillDay(n,null,false);return}
 try{const response=await Advent.api('/api/day/'+n+(preview?'?preview=1':''),{cache:'no-store'});if(seq!==loadSequence||!modal.open)return;if(response.status===401){Advent.relogin();return}if(response.status===423){fillDay(n,null,false);return}if(!response.ok)throw Error();const it=await response.json();fillDay(n,it,true)}catch{if(seq===loadSequence&&modal.open)fillDay(n,null,false,true)}
}

function act(it,n){if(it.action==="heart"){burst();$("miniStatus").textContent="Un pezzetto di cuore, tutto per te. ♥"}else if(it.action==="coupon"){redeemed.add(n);progress.set("redeemed:"+n,true);$("action").textContent="✓ Buono conservato";$("miniStatus").textContent="Buono conservato. Mostramelo quando vorrai usarlo.";burst()}else if(it.action==="riddle"){revealedRiddles.add(n);progress.set("revealed:"+n,true);$("miniStatus").textContent=it.answer;$("action").textContent="Soluzione svelata"}else if(it.action==="music"){if(playing){stopMusic();$("action").textContent=it.button;$("miniStatus").textContent="Melodia in pausa.";return}melody(n)}else if(it.action==="candle"){$("art").innerHTML='<svg viewBox="0 0 150 110"><defs><radialGradient id="cglow"><stop stop-color="#fff3ae"/><stop offset="1" stop-color="#edd292" stop-opacity="0"/></radialGradient></defs><circle cx="75" cy="27" r="39" fill="url(#cglow)"/><rect x="48" y="52" width="54" height="55" rx="5" fill="#c25850" stroke="#eecfa1"/><ellipse cx="75" cy="52" rx="27" ry="6" fill="#e9d5a9"/><path d="M75 51V35" stroke="#44301c" stroke-width="2"/><path d="M75 40q-15-12 2-30 12 20-2 30" fill="#fff0a9"/><path d="M75 40q-6-8 2-15 6 9-2 15" fill="#fffbe4"/><path d="M75 71c-16-13-22 9 0 22 22-13 16-35 0-22Z" fill="#f5d895"/></svg>';$("action").textContent="La tua luce è accesa";$("miniStatus").textContent="Prenditi un momento di pace, amore."}}
function burst(){const rect=($("action").hidden?$("modalTitle"):$("action")).getBoundingClientRect();for(let i=0;i<21;i++){const e=document.createElement("span");e.className="heart-burst";e.textContent=i%3===0?"✦":"♥";e.style.left=rect.left+rect.width/2+"px";e.style.top=rect.top+"px";e.style.setProperty("--dx",(Math.random()-.5)*300+"px");e.style.setProperty("--dy",(-55-Math.random()*170)+"px");e.style.setProperty("--rot",(Math.random()-.5)*140+"deg");document.body.append(e);setTimeout(()=>e.remove(),1300)}}
function melody(n){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error();audio=new Audio();audio.resume();playing=true;suspendBackground();$("action").textContent="Ferma la melodia";$("miniStatus").textContent="Una piccola melodia strumentale, composta per questa sorpresa.";const context=audio,notes=n===5?[60,64,67,72,71,67,64,62,65,69,74,72,69,65,64,67,72,76,74,72,67,64,62,60]:[57,60,64,69,67,64,60,62,65,69,72,71,69,65,64,62,60,64,67,72,71,67,64,60];const t0=context.currentTime+.05;notes.forEach((m,i)=>{const t=t0+i*.39;[1,2].forEach((harmonic)=>{const o=context.createOscillator(),g=context.createGain();o.type="sine";o.frequency.value=440*Math.pow(2,(m-69)/12)*harmonic;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(harmonic===1?.12:.024,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(g).connect(context.destination);o.start(t);o.stop(t+.72)})});setTimeout(()=>{if(audio===context){stopMusic();$("action").textContent=activeContent?.button||"Ascolta la melodia";$("miniStatus").textContent="La melodia è finita. ♥"}},(notes.length*.39+.8)*1000)}catch{$("miniStatus").textContent="L'audio non è supportato su questo dispositivo.";stopMusic()}}
$("close").addEventListener("click",()=>modal.close());modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});modal.addEventListener("close",()=>{window.Mystery?.cleanup();loadSequence++;Advent.releaseMedia();for(const element of $("extra").querySelectorAll("audio,video"))element.pause();foregroundSound=null;stopMusic();playBackground();unlockPageScroll();const u=new URL(location.href);u.searchParams.delete("giorno");history.replaceState(null,"",u);});
if(preview)$("previewBadge").classList.remove("hidden");
// Layered snowfall, with near-camera optical blur, drift and different speeds.
const canvas=$("snow");const ctx=canvas.getContext("2d");let width=0,height=0,particles=[];let last=0;const motion=matchMedia("(prefers-reduced-motion: reduce)");
function resizeSnow(){const ratio=Math.min(devicePixelRatio||1,2);width=canvas.clientWidth;height=canvas.clientHeight;canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);particles=Array.from({length:Math.min(125,Math.round(width/8))},()=>snowParticle(true))}function snowParticle(randomY){const z=Math.random();return{x:Math.random()*width,y:randomY?Math.random()*height:-15-z*20,z,r:.65+z*z*4,v:9+z*z*43,drift:Math.random()*13-6,phase:Math.random()*6.28}}
function snowFrame(t){const dt=Math.min(.04,(t-(last||t))/1000);last=t;ctx.clearRect(0,0,width,height);for(let i=0;i<particles.length;i++){let p=particles[i];p.y+=p.v*dt;p.x+=(p.drift+Math.sin(t/2300+p.phase)*(5+10*p.z))*dt;if(p.y>height+20||p.x>width+20||p.x< -20){particles[i]=snowParticle(false);continue}let gradient=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*(p.z>.75?1.9:1.4));gradient.addColorStop(0,"rgba(255,250,238,"+(.24+.55*p.z)+")");gradient.addColorStop(.4,"rgba(255,250,238,"+(.11+.32*p.z)+")");gradient.addColorStop(1,"rgba(255,250,238,0)");ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(p.x,p.y,p.r*2,0,Math.PI*2);ctx.fill()}if(!motion.matches)requestAnimationFrame(snowFrame)}
if(ctx){resizeSnow();window.addEventListener("resize",resizeSnow);if(!motion.matches)requestAnimationFrame(snowFrame)}
// Each date has its own choreography: a different arrival, letter trajectory and ambient accent.
const mailChoreographies=[
 {name:"Il primo sigillo",arrival:"translateY(70px) scale(.88) rotate(-4deg)",letter:["translateY(-34%) rotate(-2deg) scale(.98)","translateY(-63%) rotate(0deg) scale(1.06)"],effect:"gold",seal:"left"},
 {name:"Una lettera nel vento",arrival:"translateX(-120px) translateY(30px) rotate(-13deg)",letter:["translate(-14%,-38%) rotate(-14deg) scale(1)","translate(5%,-63%) rotate(4deg) scale(1.07)","translate(0,-64%) rotate(0) scale(1.04)"],effect:"snow",seal:"right"},
 {name:"La luce di dicembre",arrival:"scale(.7) translateY(45px)",letter:["translateY(-32%) scale(.92) rotateX(10deg)","translateY(-63%) scale(1.1) rotateX(0deg)","translateY(-64%) scale(1.04)"],effect:"candle",seal:"down"},
 {name:"Un piccolo segreto",arrival:"translate(115px,55px) rotate(15deg)",letter:["translate(25%,-33%) rotate(11deg)","translate(-12%,-55%) rotate(-6deg)","translateY(-64%) rotate(0deg) scale(1.03)"],effect:"heart",seal:"left"},
 {name:"Note di Natale",arrival:"translate(-50px,-55px) rotate(-20deg) scale(.88)",letter:["translate(-8%,-35%) rotate(-9deg)","translate(12%,-48%) rotate(7deg)","translate(-5%,-60%) rotate(-4deg)","translateY(-64%) rotate(0deg)"],effect:"music",seal:"right"},
 {name:"Un ricordo custodito",arrival:"rotateY(42deg) translateX(60px) scale(.9)",letter:["translateY(-31%) scale(.95) rotateY(-23deg)","translateY(-61%) rotateY(18deg) scale(1.05)","translateY(-64%) rotateY(0deg) scale(1.04)"],effect:"frost",seal:"up"},
 {name:"Un cuore di carta",arrival:"translateY(90px) rotate(7deg) scale(.76)",letter:["translateY(-35%) scale(.9)","translateY(-58%) scale(1.15)","translateY(-64%) scale(1)","translateY(-64%) scale(1.06)"],effect:"heart",seal:"down"},
 {name:"Sotto la neve",arrival:"translateY(-95px) rotate(-8deg)",letter:["translateY(-38%) rotate(-6deg)","translate(12%,-51%) rotate(9deg)","translate(-9%,-60%) rotate(-6deg)","translateY(-64%) rotate(0deg)"],effect:"snow",seal:"right"},
 {name:"Un bagliore d’oro",arrival:"scale(.65) rotateY(-50deg) translateY(25px)",letter:["translateY(-38%) scaleX(.7)","translateY(-61%) scaleX(1.13)","translateY(-64%) scaleX(1) scale(1.05)"],effect:"gold",seal:"left"},
 {name:"Un indizio prezioso",arrival:"rotateX(40deg) translateY(70px) scale(.8)",letter:["translateY(-30%) rotateX(28deg)","translateY(-60%) rotateX(-20deg)","translateY(-64%) rotateX(0deg) scale(1.05)"],effect:"stars",seal:"up"},
 {name:"Una carezza",arrival:"translateX(-100px) rotate(-4deg) scale(.93)",letter:["translate(-24%,-27%) rotate(-11deg)","translate(-15%,-54%) rotate(-5deg)","translateY(-64%) rotate(0)"],effect:"ribbon",seal:"down"},
 {name:"Una dolce sorpresa",arrival:"translateY(65px) scale(.77) rotate(19deg)",letter:["translateY(-27%) rotate(16deg) scale(.78)","translateY(-48%) rotate(-7deg) scale(1.02)","translateY(-64%) rotate(0deg) scale(1.05)"],effect:"gold",seal:"right"},
 {name:"Una notte di stelle",arrival:"translate(50px,-80px) rotate(11deg)",letter:["translate(22%,-26%) rotate(17deg)","translate(7%,-50%) rotate(4deg)","translateY(-64%) rotate(-3deg)","translateY(-64%) rotate(0deg)"],effect:"stars",seal:"left"},
 {name:"Il filo dei ricordi",arrival:"rotate(-23deg) scale(.83) translateY(30px)",letter:["translateY(-38%) rotate(-15deg)","translateY(-57%) rotate(9deg)","translateY(-64%) rotate(-4deg)","translateY(-64%) rotate(0deg)"],effect:"ribbon",seal:"up"},
 {name:"Un piccolo valzer",arrival:"translateX(85px) rotate(30deg) scale(.91)",letter:["translate(12%,-30%) rotate(16deg)","translate(-15%,-47%) rotate(-20deg)","translate(8%,-59%) rotate(8deg)","translateY(-64%) rotate(0deg)"],effect:"music",seal:"right"},
 {name:"Un desiderio luminoso",arrival:"rotateY(-55deg) translateX(-70px)",letter:["translateY(-36%) rotateY(32deg)","translateY(-58%) rotateY(-24deg)","translateY(-64%) rotateY(0deg) scale(1.06)"],effect:"stars",seal:"left"},
 {name:"Una magia da scoprire",arrival:"translate(100px,-50px) scale(.74) rotate(-15deg)",letter:["translate(-22%,-28%) rotate(-13deg)","translate(19%,-50%) rotate(13deg)","translateY(-64%) rotate(0deg) scale(1.04)"],effect:"frost",seal:"down"},
 {name:"Un nastro da sciogliere",arrival:"translate(-80px,45px) rotate(12deg)",letter:["translateY(-38%) rotateZ(18deg) scale(.91)","translateY(-61%) rotateZ(-12deg) scale(1.02)","translateY(-64%) rotateZ(0deg) scale(1.05)"],effect:"ribbon",seal:"up"},
 {name:"Le luci più belle",arrival:"translateY(-70px) scale(.8) rotateX(30deg)",letter:["translateY(-28%) scale(.85)","translateY(-47%) scale(1.02) rotate(3deg)","translateY(-64%) scale(1.12) rotate(-2deg)","translateY(-64%) scale(1.04)"],effect:"candle",seal:"right"},
 {name:"Carta da dispiegare",arrival:"scaleX(.62) translateY(60px) rotate(-6deg)",letter:["translateY(-34%) scaleY(.52)","translateY(-48%) scaleY(.88)","translateY(-64%) scaleY(1.06)","translateY(-64%) scaleY(1)"],effect:"gold",seal:"down"},
 {name:"Un pensiero prezioso",arrival:"translateY(55px) scale(.86) rotateX(-29deg)",letter:["translate(-6%,-35%) skewY(-7deg)","translate(5%,-57%) skewY(5deg)","translateY(-64%) skewY(0) scale(1.05)"],effect:"heart",seal:"left"},
 {name:"Un fiocco nel vento",arrival:"translate(-70px,-30px) rotate(-17deg) scale(.9)",letter:["translate(24%,-31%) rotate(18deg)","translate(-24%,-46%) rotate(-17deg)","translate(10%,-57%) rotate(8deg)","translateY(-64%) rotate(0deg)"],effect:"snow",seal:"up"},
 {name:"L’attesa della vigilia",arrival:"translateY(100px) scale(.68) rotateY(28deg)",letter:["translateY(-30%) rotateX(-32deg) scale(.88)","translateY(-57%) rotateX(13deg) scale(1.04)","translateY(-64%) rotateX(0deg) scale(1.06)"],effect:"candle",seal:"right"},
 {name:"La magia del Natale",arrival:"scale(.6) translateY(80px) rotate(-12deg)",letter:["translateY(-30%) rotate(-10deg) scale(.84)","translateY(-50%) rotate(7deg) scale(1.04)","translateY(-67%) rotate(-3deg) scale(1.15)","translateY(-64%) rotate(0deg) scale(1.07)"],effect:"finale",seal:"up"}
];
let mailInProgress=false;
const particleStyles={
 gold:{symbols:["✦","·","✧"],color:"#f0c777",count:10,radius:1},
 snow:{symbols:["❄","✧","·"],color:"#e9f0e6",count:12,radius:1.15},
 candle:{symbols:["✦","·","◦"],color:"#f9bd70",count:9,radius:.8},
 heart:{symbols:["♥","·","✧"],color:"#e6a8a7",count:8,radius:.9},
 music:{symbols:["♪","♫","·"],color:"#edce96",count:7,radius:.92},
 frost:{symbols:["❄","✧","⋆"],color:"#e0e9dd",count:9,radius:.97},
 ribbon:{symbols:["〰","✦","·"],color:"#e5bb83",count:8,radius:1.08},
 stars:{symbols:["✧","✦","⋆"],color:"#f2dda3",count:12,radius:.97},
 finale:{symbols:["✦","❄","♥","✧","·"],color:"#f5d899",count:22,radius:1.35}
};
function showEnvelopeAnimation(n,ready){
 if(!Element.prototype.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return Promise.resolve();
 const c=mailChoreographies[n-1],stage=$("mailStage"),prop=$("mailProp"),letter=$("mailLetter"),flap=$("mailFlap"),seal=$("mailSeal"),effects=$("mailEffect"),cover=prop.querySelector(".mail-cover"),address=prop.querySelector(".mail-address");
 prop.className="mail-prop "+colors[n-1];$("mailCaption").textContent=ready?c.name:n+" dicembre";$("mailHint").textContent=ready?"Una piccola sorpresa, solo per te.":"La tua busta è ancora sigillata.";$("mailLetterDay").textContent=n+" dicembre";$("mailNumber").textContent=String(n).padStart(2,"0");seal.querySelector("span").textContent=["❄","✧","✿","✶","♥","✦","❦","✵"][(n-1)%8];effects.replaceChildren();letter.style.zIndex="1";cover.style.opacity="1";address.style.opacity="1";stage.classList.remove("hidden");
 let anims=[],timers=[],done=false;
 return new Promise(resolve=>{
  const anim=(el,frames,opt)=>{let a=el.animate(frames,{fill:"both",easing:"cubic-bezier(.18,.68,.25,1)",...opt});anims.push(a);return a};
  const later=(cb,ms)=>timers.push(setTimeout(()=>{if(!done)cb()},ms));
  const finish=()=>{if(done)return;done=true;timers.forEach(clearTimeout);anims.forEach(a=>a.cancel());effects.replaceChildren();stage.classList.add("hidden");$("mailSkip").onclick=null;document.removeEventListener("keydown",escape);resolve()};
  const escape=e=>{if(e.key==="Escape"){e.preventDefault();finish()}};document.addEventListener("keydown",escape);
  $("mailSkip").onclick=finish;$("mailSkip").focus({preventScroll:true});
  anim(prop,[{transform:c.arrival,opacity:0},{transform:"translate(0,0) scale(1) rotate(0deg)",opacity:1}],{duration:ready?390:430});
  if(!ready){later(()=>anim(seal,[{transform:"translate(-50%,-50%) rotate(-7deg) scale(1)"},{transform:"translate(-50%,-50%) rotate(4deg) scale(1.12)"},{transform:"translate(-50%,-50%) rotate(-7deg) scale(1)"}],{duration:330}),320);later(finish,840);return}
  const routes={left:"translate(-230%,-35%) rotate(-65deg) scale(.6)",right:"translate(100%,-60%) rotate(43deg) scale(.6)",up:"translate(-50%,-210%) rotate(30deg) scale(.65)",down:"translate(-40%,95%) rotate(-35deg) scale(.58)"};
  later(()=>{
   anim(seal,[{transform:"translate(-50%,-50%) rotate(-7deg) scale(1)",opacity:1},{transform:"translate(-50%,-57%) rotate(8deg) scale(1.08)",opacity:1},{transform:routes[c.seal],opacity:0}],{duration:390,easing:"cubic-bezier(.4,.2,.45,1)"});
   anim(address,[{opacity:1},{opacity:0}],{duration:220,delay:110});
   anim(cover,[{opacity:1},{opacity:0}],{duration:160,delay:210});
   anim(flap,[{transform:"rotateX(0deg)"},{transform:"rotateX(-176deg)"}],{duration:500,delay:160,easing:"cubic-bezier(.25,.6,.15,1)"});
  },350);
  later(()=>{
   const frames=[{transform:"translateY(5%) scale(.94)",opacity:0},{transform:"translateY(-25%) scale(.97)",opacity:1,offset:.19},...c.letter.map(transform=>({transform,opacity:1}))];
   anim(letter,frames,{duration:n===24?1100:850,easing:"cubic-bezier(.18,.63,.22,1)"});
   later(()=>{letter.style.zIndex="8"},270);
   const st=particleStyles[c.effect];for(let i=0;i<st.count;i++){
    const e=document.createElement("i");e.className="mail-particle";e.textContent=st.symbols[i%st.symbols.length];e.style.color=st.color;e.style.fontSize=(9+(i%5)*3)+"px";e.style.fontStyle="normal";effects.append(e);
    const angle=(i/st.count)*Math.PI*2+(n*.37);const radius=(55+Math.random()*115)*st.radius;const x=Math.cos(angle)*radius,y=-55+Math.sin(angle)*radius*.65;
    anim(e,[{opacity:0,transform:"translate(-50%,-50%) scale(.3)"},{opacity:.9,offset:.27,transform:"translate("+x*.4+"px,"+y*.4+"px) scale(1)"},{opacity:0,transform:"translate("+x+"px,"+y+"px) rotate("+((i%2?-1:1)*45)+"deg) scale(.75)"}],{duration:800+i%3*100,delay:i%4*65,easing:"ease-out"});
   }
  },840);
  later(finish,n===24?2020:1830);
 });
}
async function openDay(n){
 if(!Number.isInteger(n)||n<1||n>24||mailInProgress||modal.open)return;
 mailInProgress=true;const dateURL=new URL(location.href);dateURL.searchParams.set("giorno",String(n));history.replaceState(null,"",dateURL);lockPageScroll();
 try{
  await showEnvelopeAnimation(n,available(n));
  await openDayContent(n);
 }finally{
  mailInProgress=false;
  if(!modal.open)unlockPageScroll();
 }
}

// One continuous background track, without sound effects or audible opening cues.
// Try autoplay, and start on an ordinary interaction when the browser requires it.
const soundtrack=$("backgroundSoundtrack"),MUSIC_LEVEL=.17;
try{soundtrack.volume=MUSIC_LEVEL}catch{}
let foregroundSound=null,musicContext=null,musicResume=null,musicGain=null,mediaSource=null;
function setupMusicMix(){
 if(!musicContext||musicContext.state!=="running"||mediaSource)return;
 try{
  const gain=musicContext.createGain();gain.gain.value=MUSIC_LEVEL;gain.connect(musicContext.destination);
  mediaSource=musicContext.createMediaElementSource(soundtrack);mediaSource.connect(gain);musicGain=gain;
  try{soundtrack.volume=1}catch{}
 }catch{}
}
function ensureMusicMix(){
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve();
 if(!musicContext)musicContext=new Audio();
 if(musicContext.state==="running"){setupMusicMix();return Promise.resolve()}
 if(!musicResume)musicResume=musicContext.resume().then(setupMusicMix).catch(()=>{}).finally(()=>{musicResume=null});
 return musicResume;
 }catch{return Promise.resolve()}
}
function playBackground(){
 if(playing||foregroundSound||document.hidden||!soundtrack.paused||!soundtrack.getAttribute("src"))return;
 try{soundtrack.play().catch(()=>{})}catch{}
}
function suspendBackground(){try{soundtrack.pause()}catch{}}
function audioGesture(e){if(!e.isTrusted)return;playBackground();ensureMusicMix()}
for(const name of ["click","pointerup","keydown"])document.addEventListener(name,audioGesture,{capture:true,passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden)suspendBackground();else playBackground()});
window.addEventListener("pageshow",playBackground);
Advent.attachMedia(soundtrack,"/soundtrack",playBackground);
function trackForeground(el){
 if(!["AUDIO","VIDEO"].includes(el.tagName))return;
 el.addEventListener("play",()=>{foregroundSound=el;suspendBackground()});
 const done=()=>{if(foregroundSound===el){foregroundSound=null;playBackground()}};
 for(const event of ["pause","ended","error"])el.addEventListener(event,done);
}
// QR links lead directly to the intended date.
const qrEntry=$("qrEntry");
function promptQr(n){
 $("qrNumber").textContent=String(n).padStart(2,"0");
 $("qrTitle").textContent=n+" dicembre";
 lockPageScroll();qrEntry.showModal();$("qrOpen").focus({preventScroll:true});
 let opening=false;
 $("qrOpen").onclick=()=>{opening=true;qrEntry.close();openDay(n)};
 $("qrBack").onclick=()=>qrEntry.close();
 qrEntry.addEventListener("close",()=>{if(!opening)unlockPageScroll()},{once:true});
}
render();window.Mystery.init({preview,openDay,available,fillDay,modal,burst});const urlDay=Number(new URLSearchParams(location.search).get("giorno"));
if(Number.isInteger(urlDay)&&urlDay>=1&&urlDay<=24){if(available(urlDay))promptQr(urlDay);else openDay(urlDay)}
setInterval(render,60000);
