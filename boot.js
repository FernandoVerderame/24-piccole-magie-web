(async()=>{
 const A=window.Advent, kind=document.documentElement.dataset.page, r=A.role();
 const form=document.querySelector("form");
 const gatePage=kind==="gate"||kind==="admin-gate";
 const destination=()=>A.root+(r==="admin"&&!new URLSearchParams(location.search).has("anteprima")?"admin.html":"calendar.html")+A.dayQuery();
 const error=(message)=>{const area=document.querySelector(".error");if(area)area.textContent=message;else{document.body.replaceChildren();const main=document.createElement("main");main.style.padding="2rem";const p=document.createElement("p");p.textContent=message;const a=document.createElement("a");a.href=location.href;a.textContent="Riprova";main.append(p,a);document.body.append(main)}};
 const reveal=()=>document.documentElement.removeAttribute("data-auth-pending");
 function load(name){return new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=A.root+name;script.onload=resolve;script.onerror=()=>reject(Error("Impossibile caricare il calendario."));document.head.append(script)})}
 if(gatePage){
  // The gift's root also handles QR and owner preview deep links.
  if(kind==="gate"&&r==="admin"){location.replace(A.root+"admin-login.html"+A.dayQuery());return}
  const code=document.getElementById("accessCode"),show=document.getElementById("showCode");
  show.onclick=()=>{const visible=code.type==="password";code.type=visible?"text":"password";show.textContent=visible?"Nascondi":"Mostra";show.setAttribute("aria-label",visible?"Nascondi codice":"Mostra codice")};
  form.addEventListener("submit",async e=>{e.preventDefault();const button=form.querySelector("button[type=submit]");button.disabled=true;error("");try{await A.login(code.value,r);code.value="";location.replace(destination())}catch(e){error(e.message||"Accesso non riuscito.");button.disabled=false}});
  try{if(await A.authenticated(r)){location.replace(destination());return}}catch(e){error(e.message)}
  reveal();return;
 }
 try{
  if(!await A.authenticated(r)){location.replace(A.gate(r));return}
  // Admin-page logout is a separate form; the editor remains unchanged.
  document.querySelectorAll("form[data-logout]").forEach(f=>f.addEventListener("submit",async e=>{e.preventDefault();const button=f.querySelector("button");if(button)button.disabled=true;try{if(window.AdventProgress&&!(await window.AdventProgress.flush())&&!confirm("Alcune scelte non sono ancora sincronizzate. Vuoi uscire comunque? Potrai recuperarle su questo browser."))return;A.forget(r);location.replace(A.root+(r==="admin"?"admin-login.html":""))}finally{if(button)button.disabled=false}}));
  window.addEventListener("pageshow",async event=>{
   if(!event.persisted)return;document.documentElement.setAttribute("data-auth-pending","");
   try{if(!await A.authenticated(r)){location.replace(A.gate(r));return}reveal()}catch(e){error(e.message);reveal()}
  });
  if(kind==="calendar"){await load("progress.js");await window.AdventProgress.init();await load("mystery.js");await load("app.js")}else await load("admin.js");
  reveal();
 }catch(e){error(e.message||"Un piccolo imprevisto. Riprova.");reveal()}
})();
