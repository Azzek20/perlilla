/* ===== utilidades comunes (móvil y pantalla principal) ===== */
(function(){
var CFG=window.PN_CONFIG||{};
var $=function(id){return document.getElementById(id)};
function configured(){return CFG.url&&CFG.key&&CFG.url.indexOf("TU-PROYECTO")<0&&CFG.key.indexOf("TU-CLAVE")<0}
/* llamada a una función del servidor (Supabase RPC). Lanza si no hay red. */
function rpc(fn,args,timeoutMs,keep){
  var ctl=typeof AbortController!=="undefined"?new AbortController():null,t=ctl&&setTimeout(function(){ctl.abort()},timeoutMs||12000);
  var h={"Content-Type":"application/json",apikey:CFG.key};
  if(/^eyJ/.test(CFG.key))h.Authorization="Bearer "+CFG.key;
  return fetch(CFG.url.replace(/\/$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",headers:h,body:JSON.stringify(args||{}),keepalive:!!keep,signal:ctl?ctl.signal:undefined})
   .then(function(r){clearTimeout(t);if(!r.ok)throw new Error("http "+r.status);return r.json()})
   .catch(function(e){clearTimeout(t);throw e});
}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
function pad(n){return n<10?"0"+n:""+n}
var PN=window.PN,CHAR={},NOM={},CAT={};
PN.P.forEach(function(p){CHAR[p[0]]=p});
PN.CATS.forEach(function(c){CAT[c.id]=c;c.noms.forEach(function(n){NOM[n.id]=n;n.cat=c.id})});
function src(p){return "p"+pad(p[2])+".jpg"}
function faceAvatar(p){var av=el("span","av"),im=document.createElement("img");im.alt="";im.src=src(p);var H=p[3]==="3/4"?3.333:3.75;im.style.top=((0.5-0.2*H)*100)+"%";av.appendChild(im);return av}
function avatars(ppl,cls){var w=el("span",cls||"avs");ppl.slice(0,4).forEach(function(id){var p=CHAR[id];if(p)w.appendChild(faceAvatar(p))});return w}
function toast(msg,ms){var t=$("toast");if(!t){t=el("div");t.id="toast";document.body.appendChild(t)}t.textContent=msg;t.style.display="block";clearTimeout(t._h);t._h=setTimeout(function(){t.style.display="none"},ms||3500)}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function rnd(n){var a=new Uint8Array(n);(window.crypto||window.msCrypto).getRandomValues(a);return Array.prototype.map.call(a,function(b){return("0"+b.toString(16)).slice(-2)}).join("")}

/* ---- mantener pulsado (táctil y ratón) y visor de multimedia ---- */
var HOLD_MS=450;
function bindHold(node,onTap,onHold,holdable){
  var t=null,sx=0,sy=0,held=false,down=false;
  function cancel(){clearTimeout(t);t=null}
  node.addEventListener("contextmenu",function(e){e.preventDefault()});
  node.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"&&e.button!==0)return;
    down=true;held=false;sx=e.clientX;sy=e.clientY;cancel();
    if(holdable)t=setTimeout(function(){t=null;held=true;try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}onHold()},HOLD_MS);
  });
  node.addEventListener("pointermove",function(e){if(down&&t&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>12)cancel()});
  ["pointerup","pointercancel","pointerleave"].forEach(function(ev){node.addEventListener(ev,function(){down=false;cancel()})});
  node.addEventListener("click",function(e){if(held){held=false;e.preventDefault();return}onTap&&onTap()});
}
var viewerAt=0;
function ensureViewer(){
  if($("viewer"))return;
  var v=el("div");v.id="viewer";v.innerHTML='<button id="vx" type="button" aria-label="Cerrar">✕</button><div id="vbody"></div><div id="vcap"></div>';document.body.appendChild(v);
  $("vx").onclick=function(e){e.stopPropagation();closeViewer()};
  v.addEventListener("click",function(e){if(Date.now()-viewerAt<700)return;if(e.target===v||e.target===$("vbody"))closeViewer()});
  v.addEventListener("contextmenu",function(e){e.preventDefault()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeViewer()});
}
function openViewer(n){
  ensureViewer();var body=$("vbody");body.innerHTML="";var L=n.mediaList&&n.mediaList.length?n.mediaList:[],multi=L.length>1;
  body.style.cssText=multi?"flex-direction:column;justify-content:flex-start;overflow-y:auto;gap:10px":"";
  L.forEach(function(it,k){var m;
    if(it.type==="video"){m=document.createElement("video");m.src=it.url;m.autoplay=k===0;m.playsInline=true;m.controls=true;m.setAttribute("playsinline","");
      if(k===0){var pr=m.play();if(pr&&pr.catch)pr.catch(function(){m.muted=true;var q=m.play();if(q&&q.catch)q.catch(function(){})})}}
    else{m=document.createElement("img");m.src=it.url;m.alt=n.titulo}
    m.className="vmedia";if(multi)m.style.cssText="max-height:62vh;flex:none";body.appendChild(m)});
  if(!L.length&&n.descripcion){var d=el("div","","📝 "+n.descripcion);d.style.cssText="font-size:20px;line-height:1.5;max-width:560px;text-align:center;padding:20px";body.appendChild(d)}
  $("vcap").textContent=L.length&&n.descripcion?n.titulo+" — "+n.descripcion:n.titulo;
  viewerAt=Date.now();$("viewer").style.display="flex";
}
function closeViewer(){var v=$("viewer");if(!v||v.style.display!=="flex")return;v.querySelectorAll("video").forEach(function(m){m.pause();m.removeAttribute("src");m.load()});$("vbody").innerHTML="";v.style.display="none"}

window.PNU={$:$,rpc:rpc,el:el,pad:pad,CHAR:CHAR,NOM:NOM,CAT:CAT,src:src,faceAvatar:faceAvatar,avatars:avatars,toast:toast,esc:esc,sleep:sleep,ls:ls,rnd:rnd,bindHold:bindHold,openViewer:openViewer,closeViewer:closeViewer,configured:configured};
})();
