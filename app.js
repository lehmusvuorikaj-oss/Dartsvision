"use strict";
const $=id=>document.getElementById(id), E=Engine;
let state=null, edit=null, multiplier=1, sound=true, stream=null, calibrating=false, points=[], mapping=null;
function store(){try{localStorage.setItem("dartvision-v1",JSON.stringify(state));}catch(e){}}
function speak(t){if(sound&&window.speechSynthesis){try{const u=new SpeechSynthesisUtterance(t);u.lang="fi-FI";speechSynthesis.speak(u);}catch(e){}}}
function element(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
function label(h){return !h?"–":h.n===0?"MISS":h.n===50?"BULL":h.n===25?"25":(h.m===2?"D":h.m===3?"T":"")+h.n;}
function outcome(){return E.evaluate(state.mode,state.names,state.doubleOut,state.turns);}
function preview(){return E.evaluate(state.mode,state.names,state.doubleOut,[...state.turns,{hits:state.hits}]);}
function choose(turn,index){edit={turn,index};const h=turn===null?state.hits[index]:state.turns[turn].hits[index];multiplier=h?.m||1;render();}
function slots(hits,turn){const box=element("div","","slots");for(let i=0;i<3;i++){const b=element("button",label(hits[i]));b.disabled=turn!==null&&!hits[i]||turn===null&&i>hits.length;b.onclick=()=>choose(turn,i);if(edit&&edit.turn===turn&&edit.index===i)b.classList.add("selected");box.append(b);}return box;}
function render(){const game=!!state;$("setup").hidden=game;$("game").hidden=!game;$("entry").hidden=!game;if(!game){$("history").replaceChildren();return;}
 const e=outcome(), p=preview(), current=e.next, over=e.winner!==null;
 $("players").replaceChildren(...state.names.map((name,i)=>{const a=element("div","", "player"+(!over&&i===current?" active":""));a.append(element("div",name),element("div",state.mode==="world"?(p.scores[i]>20?"VALMIS":"#"+p.scores[i]):String(p.scores[i]),"score"));return a;}));
 $("status").textContent=over?state.names[e.winner]+" voitti!":state.names[current]+" · heittovuoro "+(Math.floor(state.turns.length/state.names.length)+1);
 $("slots").replaceChildren(...slots(state.hits,null).children);
 $("total").textContent=state.hits.length+" / 3 · "+state.hits.reduce((s,h)=>s+h.n*h.m,0)+" pistettä";
 $("previous").replaceChildren();
 if(state.turns.length){const i=state.turns.length-1,r=e.results[i];if(r){$("previous").append(element("h2","Edellinen: "+state.names[r.p]+(r.bust?" · BUST":" · "+r.total+(state.mode==="world"?" osumaa":" p"))),slots(state.turns[i].hits,i));}}
 $("history").replaceChildren(...e.results.map((r,i)=>{const box=element("div","");const title=element("p",(i+1)+". "+state.names[r.p]+" · "+(r.bust?"BUST":r.total+"")+(r.won?" · Voitto":""));box.append(title,slots(state.turns[i].hits,i));return box;}).reverse());
 $("entryTitle").textContent=edit?"Korjaa tikka "+(edit.index+1):"Kirjaa osuma";$("cancel").hidden=!edit;
 $("entry").hidden=over&&!edit;$("finish").disabled=over;$("undo").disabled=!state.turns.length&&!state.hits.length;
 document.querySelectorAll("[data-m]").forEach(b=>b.classList.toggle("selected",Number(b.dataset.m)===multiplier));
 store();
}
function finish(){if(!state||outcome().winner!==null)return;while(state.hits.length<3&&!E.shouldEnd(state.mode,state.names,state.doubleOut,state.turns,state.hits))state.hits.push({n:0,m:1});state.turns.push({hits:state.hits});state.hits=[];const e=outcome(),r=e.results.at(-1);speak(r.bust?"Bust":r.won?state.names[r.p]+" voitti":r.total+(state.mode==="world"?" osumaa":" pistettä")+". "+state.names[e.next]);}
function add(h){if(!state)return;if(edit){const t=edit.turn; if(t===null){state.hits[edit.index]=h;}else{state.turns[t].hits[edit.index]=h;}edit=null;const e=outcome();if(e.winner!==null){state.turns=state.turns.slice(0,e.results.length);state.hits=[];} }else{if(outcome().winner!==null)return;state.hits.push(h);}
 if(outcome().winner===null&&E.shouldEnd(state.mode,state.names,state.doubleOut,state.turns,state.hits))finish();multiplier=1;render();}
$("start").onclick=()=>{const names=$("names").value.split(",").map(x=>x.trim()).filter(Boolean);if(!names.length)return;state={names,mode:$("mode").value,doubleOut:$("double").checked,turns:[],hits:[]};edit=null;render();};
$("reset").onclick=()=>{if(state&&!confirm("Aloitetaanko uusi peli? Nykyinen peli poistuu."))return;state=null;edit=null;store();render();};
$("undo").onclick=()=>{if(!state)return;edit=null;if(!state.hits.length&&state.turns.length)state.hits=state.turns.pop().hits;state.hits.pop();render();};
$("finish").onclick=()=>{edit=null;finish();render();};
$("cancel").onclick=()=>{edit=null;render();};
$("sound").onclick=()=>{sound=!sound;$("sound").textContent="Ääni: "+(sound?"päällä":"pois");if(!sound)window.speechSynthesis?.cancel();};
document.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{multiplier=Number(b.dataset.m);render();});
document.querySelectorAll("[data-special]").forEach(b=>b.onclick=()=>add({n:Number(b.dataset.special),m:1}));
for(let n=1;n<=20;n++){const b=element("button",String(n));b.onclick=()=>add({n,m:multiplier});$("numbers").append(b);}
const video=$("video"),canvas=$("overlay"),ctx=canvas.getContext("2d");
function status(t){$("cameraStatus").textContent=t;}

// Setup quality is a geometric estimate, not a measured recognition success rate.
function quality(){
 const el=$("cameraQuality");if(!stream||!video.videoWidth){el.hidden=true;return;}
 el.hidden=false;
 if(points.length!==4){el.dataset.level="wait";el.textContent="⚪ Kohdista koko taulu ohjausrenkaaseen ja kalibroi ( "+points.length+"/4 ).";return;}
 const w=video.videoWidth,h=video.videoHeight;
 const [a,b,c,d]=points.map(([x,y])=>[x*w,y*h]);
 const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const v=dist(a,c),u=dist(b,d),major=Math.max(u,v),minor=Math.min(u,v),ratio=minor/major;
 const fraction=major/Math.min(w,h);
 const edge=Math.min(...points.flatMap(([x,y])=>[x,1-x,y,1-y]));
 const dot=Math.abs(((c[0]-a[0])*(d[0]-b[0])+(c[1]-a[1])*(d[1]-b[1]))/(u*v));
 const problems=[];
 if(!Number.isFinite(ratio)||ratio<.65||dot>.35)problems.push("Käännä kameraa suorempaan taulua kohti");
 else if(ratio<.82||dot>.18)problems.push("Kuvakulmaa kannattaa suoristaa");
 if(minor<320||fraction<.48)problems.push("Siirrä kameraa lähemmäs");
 if(edge<.035||fraction>.94)problems.push("Siirrä kameraa kauemmas tai keskitä taulu");
 const severe=!Number.isFinite(ratio)||ratio<.65||dot>.35||minor<240||edge<.015;
 el.dataset.level=severe?"bad":problems.length?"warn":"good";
 el.textContent=(severe?"🔴 Korjaa kameran sijaintia":problems.length?"🟡 Kuvakulma tai etäisyys vaatii säätöä":"🟢 Geometria kunnossa")+(problems.length?" — "+problems.join(". "):"")+". Taulun pienempi halkaisija "+Math.round(minor)+" px. Arvio, ei tunnistustakuu. Kalibroi uudelleen, jos kamera liikkuu.";
}

function draw(){quality();if(!video.videoWidth)return;canvas.width=video.videoWidth;canvas.height=video.videoHeight;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.strokeStyle="#a6e4b7";ctx.fillStyle="#a6e4b7";ctx.lineWidth=3;if(points.length<4){ctx.save();ctx.setLineDash([12,10]);ctx.strokeStyle="#ffffffaa";ctx.beginPath();ctx.arc(canvas.width/2,canvas.height/2,Math.min(canvas.width,canvas.height)*.36,0,Math.PI*2);ctx.stroke();ctx.restore();}for(const [x,y] of points){ctx.beginPath();ctx.arc(x*canvas.width,y*canvas.height,7,0,2*Math.PI);ctx.stroke();}if(points.length===4){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x*canvas.width,y*canvas.height):ctx.moveTo(x*canvas.width,y*canvas.height));ctx.closePath();ctx.stroke();}}
$("camera").onclick=async()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;mapping=null;points=[];ctx.clearRect(0,0,canvas.width,canvas.height);$("camera").textContent="Käynnistä kamera";status("Kamera pysäytetty.");quality();return;}try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});video.srcObject=stream;await video.play();$("camera").textContent="Pysäytä kamera";status("Kamera valmis. Kalibroi taulu.");draw();}catch(e){status("Kamera ei käynnistynyt: "+e.message);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;}};
$("calibrate").onclick=()=>{if(!stream){status("Käynnistä kamera ensin.");return;}points=[];mapping=null;calibrating=true;draw();status("Napauta tuplarenkaan ulkoreunaa keskeltä numeroa 20 (ylhäällä).");};
canvas.addEventListener("pointerdown",ev=>{if(!stream)return;const r=canvas.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;if(calibrating){points.push([x,y]);draw();const prompts=["oikealta, numeron 6 keskeltä","alhaalta, numeron 3 keskeltä","vasemmalta, numeron 11 keskeltä"];if(points.length<4){status("Napauta tuplarenkaan ulkoreunaa "+prompts[points.length-1]+".");return;}try{mapping=E.transform(points);calibrating=false;quality();status("Kalibroitu. Napauta tikan kärjen osumakohtaa kuvassa kirjataaksesi pisteet.");}catch(e){calibrating=false;points=[];draw();status("Kalibrointi epäonnistui. Yritä uudelleen.");}return;}if(mapping&&state){const [u,v]=mapping(x,y);if(Number.isFinite(u)&&Number.isFinite(v))add(E.point(u,v));}});
try{state=JSON.parse(localStorage.getItem("dartvision-v1")||"null");}catch(e){}
video.addEventListener("loadedmetadata",draw);render();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});