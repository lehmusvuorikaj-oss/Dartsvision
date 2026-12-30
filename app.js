"use strict";
const $=id=>document.getElementById(id), E=Engine;
let state=null, edit=null, multiplier=1, sound=true, stream=null, calibrating=false, points=[], mapping=null;
const X=DartExtras;
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch(e){return fallback;}}
let profiles=readLocal("dartvision-profiles",[]), archive=readLocal("dartvision-archive",[]);
function saveLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}}
function rememberGame(){if(!state||!state.turns.length)return;state.id=state.id||Date.now()+"-"+Math.random().toString(36).slice(2);const snapshot=JSON.parse(JSON.stringify(state));snapshot.savedAt=new Date().toISOString();const i=archive.findIndex(g=>g.id===state.id);if(i<0)archive.push(snapshot);else archive[i]=snapshot;saveLocal("dartvision-archive",archive);}
function renderProfiles(){const el=$("profiles");el.replaceChildren();for(const name of profiles){const b=element("button",name);b.type="button";b.onclick=()=>{const names=$("names").value.split(",").map(x=>x.trim()).filter(Boolean);if(!names.includes(name))$("names").value=[...names,name].join(", ");};el.append(b);} }
function renderArchive(){const list=$("archive");list.replaceChildren();const groups=new Map();for(const g of archive){if(g.mode==="world")continue;for(const p of X.stats(g,E)){const a=groups.get(p.name)||{darts:0,points:0,best:0,wins:0,maxes:0,games:0};a.darts+=p.darts;a.points+=p.points;a.best=Math.max(a.best,p.best);a.wins+=Number(p.won);a.maxes+=p.maxes;a.games++;groups.set(p.name,a);}}for(const [name,a] of groups){const box=element("div","","player");box.append(element("strong",name),element("p",a.games+" peliä · "+a.wins+" voittoa · 3DA "+(a.darts?a.points*3/a.darts:0).toFixed(1)+" · paras "+a.best+" · 180 × "+a.maxes));list.append(box);}for(const g of archive.slice().reverse().slice(0,30)){const e=E.evaluate(g.mode,g.names,g.doubleOut,g.turns);list.append(element("p",new Date(g.savedAt).toLocaleDateString("fi-FI")+" · "+g.mode+" · "+g.names.join(" / ")+" · "+(e.winner===null?"kesken":g.names[e.winner]+" voitti")));}if(!archive.length)list.append(element("p","Ei tallennettuja pelejä."));}
function store(){try{localStorage.setItem("dartvision-v1",JSON.stringify(state));}catch(e){}}
function speak(t){if(sound&&window.speechSynthesis){try{const u=new SpeechSynthesisUtterance(t);u.lang="fi-FI";speechSynthesis.speak(u);}catch(e){}}}
function element(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
function label(h){return !h?"–":h.n===0?"MISS":h.n===50?"BULL":h.n===25?"25":(h.m===2?"D":h.m===3?"T":"")+h.n;}
function outcome(){return E.evaluate(state.mode,state.names,state.doubleOut,state.turns);}
function preview(){return E.evaluate(state.mode,state.names,state.doubleOut,[...state.turns,{hits:state.hits}]);}
function choose(turn,index){edit={turn,index};const h=turn===null?state.hits[index]:state.turns[turn].hits[index];multiplier=h?.m||1;render();$("entry").scrollIntoView({block:"nearest",behavior:"smooth"});}
function slots(hits,turn){const box=element("div","","slots");for(let i=0;i<3;i++){const b=element("button",label(hits[i]));b.disabled=turn!==null&&!hits[i]||turn===null&&i>hits.length;b.onclick=()=>choose(turn,i);if(edit&&edit.turn===turn&&edit.index===i)b.classList.add("selected");box.append(b);}return box;}
function render(){const game=!!state;$("setup").hidden=game;$("game").hidden=!game;$("entry").hidden=!game;if(!game){$("history").replaceChildren();renderProfiles();renderArchive();$("liveStats").replaceChildren();return;}
 const e=outcome(), p=preview(), current=e.next, over=e.winner!==null;
 const route=!over&&state.mode!=="world"?X.checkout(p.scores[current],3-state.hits.length,state.doubleOut):null;$("checkout").textContent=route?"Checkout: "+route.map(X.label).join(" → "):"";
 $("liveStats").replaceChildren(...X.stats(state,E).map(a=>{const box=element("div","","player");box.append(element("strong",a.name),element("p",state.mode==="world"?a.darts+" tikkaa · "+a.points+" kohdetta":"3DA "+a.avg.toFixed(1)+" · First 9 "+a.first9.toFixed(1)+" · paras "+a.best+" · 180 × "+a.maxes+" · "+a.darts+" tikkaa"));return box;}));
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
 if(over||archive.some(g=>g.id===state.id))rememberGame();renderArchive();store();
}
function finish(){if(!state||outcome().winner!==null)return;while(state.hits.length<3&&!E.shouldEnd(state.mode,state.names,state.doubleOut,state.turns,state.hits))state.hits.push({n:0,m:1});state.turns.push({hits:state.hits});state.hits=[];if(stream&&auto){clearRequired=true;detector.wait();}const e=outcome(),r=e.results.at(-1);speak(r.bust?"Bust":r.won?state.names[r.p]+" voitti":r.total+(state.mode==="world"?" osumaa":" pistettä")+". "+state.names[e.next]);}
function add(h,fromCamera=false){if(!state)return;const wasEdit=!!edit;if(!wasEdit&&stream&&auto&&clearRequired)return;if(edit){const t=edit.turn; if(t===null){state.hits[edit.index]=h;}else{state.turns[t].hits[edit.index]=h;}edit=null;const e=outcome();if(e.winner!==null){state.turns=state.turns.slice(0,e.results.length);state.hits=[];} }else{if(outcome().winner!==null)return;state.hits.push(h);}
 if(outcome().winner===null&&E.shouldEnd(state.mode,state.names,state.doubleOut,state.turns,state.hits))finish();multiplier=1;if(stream&&auto&&!wasEdit&&!clearRequired&&!fromCamera)detector.sync();render();}
$("start").onclick=()=>{const names=$("names").value.split(",").map(x=>x.trim()).filter(Boolean);if(!names.length)return;profiles=[...new Set([...profiles,...names])];saveLocal("dartvision-profiles",profiles);state={id:Date.now()+"-"+Math.random().toString(36).slice(2),names,mode:$("mode").value,doubleOut:$("double").checked,turns:[],hits:[]};edit=null;detector.reset();clearRequired=false;cameraReference=null;lastHit=null;render();};
$("reset").onclick=()=>{if(state&&!confirm("Aloitetaanko uusi peli? Nykyinen peli tallennetaan historiaan."))return;rememberGame();state=null;edit=null;detector.reset();clearRequired=false;cameraReference=null;lastHit=null;store();render();};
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
const sample=document.createElement("canvas"),sc=sample.getContext("2d",{willReadFrequently:true});
let timer=null,stable=0,last=null,ready=false;
const detector=DartDetector.create();let lastHit=null, auto=true, clearRequired=false, cameraReference=null;
// Device orientation gives world-up in natural device coordinates; rotate into displayed rear-camera frame.
let gravity=null,gravityTime=0,lastUp=null,motionState="unknown";
function onOrientation(e){if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;const beta=e.beta*Math.PI/180,gamma=e.gamma*Math.PI/180;const x=-9.81*Math.cos(beta)*Math.sin(gamma),y=9.81*Math.sin(beta);if(Math.hypot(x,y)<3){gravity=null;return;}gravity=gravity?{x:.65*gravity.x+.35*x,y:.65*gravity.y+.35*y}:{x,y};gravityTime=performance.now();}
window.addEventListener("deviceorientation",onOrientation);
async function requestMotion(){try{if(typeof DeviceOrientationEvent==="undefined"){motionState="unavailable";return;}if(typeof DeviceOrientationEvent.requestPermission==="function"){motionState=(await DeviceOrientationEvent.requestPermission())==="granted"?"granted":"denied";}else motionState="granted";}catch(e){motionState="denied";}}
function imageUp(){if(!gravity||Math.hypot(gravity.x,gravity.y)<3)return null;const angle=Number(screen.orientation?.angle??window.orientation??0)*Math.PI/180;const x=gravity.x,y=-gravity.y;const c=Math.cos(angle),s=Math.sin(angle);const u=x*c+y*s,v=-x*s+y*c;const n=Math.hypot(u,v);return [u/n,v/n];}
function boardUp(b,up){const center=b.map(b.cx,b.cy),p=b.map(b.cx+up[0]*10,b.cy+up[1]*10);const x=p[0]-center[0],y=p[1]-center[1],n=Math.hypot(x,y);return [x/n,y/n];}
function orientPoint(p,up){return [-up[1]*p[0]+up[0]*p[1],-up[0]*p[0]-up[1]*p[1]];}

function feedback(level,t){const el=$("cameraQuality");el.hidden=false;el.dataset.level=level;el.textContent=t;}
function scan(){
 if(!stream||!video.videoWidth)return;
 const w=video.videoWidth,h=video.videoHeight,k=Math.min(1,360/Math.max(w,h));sample.width=Math.round(w*k);sample.height=Math.round(h*k);
 try{sc.drawImage(video,0,0,sample.width,sample.height);const frame=sc.getImageData(0,0,sample.width,sample.height).data;const b=BoardVision.detect(frame,sample.width,sample.height,last);
 canvas.width=w;canvas.height=h;ctx.clearRect(0,0,w,h);ctx.lineWidth=3;
 if(!b){stable=0;last=null;ready=false;mapping=null;ctx.strokeStyle="#ffffffaa";ctx.setLineDash([12,10]);ctx.beginPath();ctx.arc(w/2,h/2,Math.min(w,h)*.36,0,Math.PI*2);ctx.stroke();feedback("bad","🔴 Etsitään taulua – näytä koko taulu ja varmista valaistus.");return;}
 const moved=!last||Math.hypot(b.cx-last.cx,b.cy-last.cy)>3||Math.abs(b.a-last.a)>3||Math.abs(b.b-last.b)>3;stable=moved?0:stable+1;last=b;
 const up=imageUp(), direction=up?boardUp(b,up):null;const tiltChanged=direction&&lastUp&&direction[0]*lastUp[0]+direction[1]*lastUp[1]<.999; if(tiltChanged)stable=0;lastUp=direction; const issues=[];if(!direction)issues.push(motionState==="denied"?"salli liikeanturit selaimen asetuksista":motionState==="unavailable"?"suunta-anturia ei saatavilla":"odotetaan puhelimen suuntaa");if(b.ratio<.72)issues.push("suorista kuvakulmaa");if(b.b*2/k<250||b.fill<.40)issues.push("siirry lähemmäs");if(b.margin<.018||b.fill>.98)issues.push("siirry kauemmas tai keskitä");if(b.light<42||b.light>220)issues.push("säädä valaistusta");
 ready=!issues.length&&stable>=3;mapping=ready?(x,y)=>orientPoint(b.map(x*sample.width,y*sample.height),direction):null;
 if(ready&&state&&auto&&!edit&&outcome().winner===null){
 const ref={x:b.cx,y:b.cy,a:b.a,b:b.b,u:direction[0],v:direction[1],w:sample.width,h:sample.height};
 if(cameraReference&&(Math.hypot(ref.x-cameraReference.x,ref.y-cameraReference.y)>5||Math.abs(ref.a-cameraReference.a)>5||Math.abs(ref.b-cameraReference.b)>5||ref.u*cameraReference.u+ref.v*cameraReference.v<.996||ref.w!==cameraReference.w||ref.h!==cameraReference.h)){detector.reset();cameraReference=null;lastHit=null;clearRequired=true;}
 if(!cameraReference&&!clearRequired)cameraReference=ref;
 if(clearRequired&&!cameraReference){status("Kamera siirtyi. Tyhjennä taulu ja paina Taulu tyhjä.");}
 else {
 const r=detector.step(frame,sample.width,sample.height,(x,y)=>orientPoint(b.map(x,y),direction),performance.now(),true);
 if(r.status==="hit"&&!clearRequired){lastHit=r.hit;const h=E.point(...r.hit.point);add(h,true);if(!clearRequired)status("Tunnistettu "+label(h)+(r.hit.confidence<.35?" · tarkista osuma":""));}
 else if(r.status==="cleared"){clearRequired=false;lastHit=null;status("Taulu tyhjä. Seuraava heittovuoro valmis.");}
 else if(clearRequired||r.status==="clear")status("Poista kaikki tikat taulusta.");
 else if(r.status==="armed")status("Valmis tunnistamaan seuraavan tikan.");
 else if(r.status==="uncertain")status("Epävarma osuma. Tarkista tai kirjaa käsin.");
 else if(r.status==="obstruction")status("Odota, että taulu näkyy kokonaan.");
 }
 }else if(!ready&&state&&auto)status("Tunnistus odottaa vakaata kamerakuvaa.");
 if(lastHit){ctx.fillStyle="#ffdf68";ctx.beginPath();ctx.arc(lastHit.x/k,lastHit.y/k,Math.max(5,w*.006),0,Math.PI*2);ctx.fill();}
 ctx.strokeStyle=ready?"#a6e4b7":issues.length?"#ffb16b":"#ffffffaa";ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(b.cx/k,b.cy/k,b.a/k,b.b/k,b.theta,0,Math.PI*2);ctx.stroke();
 if(up){const cx=b.cx/k,cy=b.cy/k,l=b.b*.88/k;ctx.strokeStyle="#a6e4b7";ctx.fillStyle="#a6e4b7";ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+up[0]*l,cy+up[1]*l);ctx.stroke();ctx.font="bold "+Math.max(20,w*.035)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("20",cx+up[0]*l,cy+up[1]*l);}
 feedback(issues.length?"warn":ready?"good":"wait",(issues.length?"🟡 "+issues.join(" · "):ready?"🟢 Taulu löydetty, sijoittelu kunnossa (geometria-arvio)":"⚪ Pidä kamera paikallaan")+". "+Math.round(b.b*2/k)+" px · rengasosumat "+b.outer+"/40. Yläsuunta arvioidaan liikeanturista. Taulun 20:n on oltava fyysisesti ylhäällä.");
 }catch(e){ready=false;mapping=null;feedback("bad","Kuvaa ei voitu analysoida: "+e.message);}
}
$("auto").onclick=()=>{auto=!auto;$("auto").textContent="Automaatti: "+(auto?"päällä":"pois");detector.reset();cameraReference=null;clearRequired=auto;lastHit=null;status(auto?"Tyhjennä taulu ja paina Taulu tyhjä.":"Manuaalinen pistelaskenta.");};
$("emptyBoard").onclick=()=>{detector.reset();cameraReference=null;clearRequired=false;lastHit=null;status("Tyhjä taulu rekisteröidään seuraavista kuvista.");};
function stopCamera(){detector.reset();cameraReference=null;clearRequired=false;lastHit=null;if(timer!==null)clearInterval(timer);timer=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;mapping=null;last=null;stable=0;lastUp=null;ready=false;ctx.clearRect(0,0,canvas.width,canvas.height);$("cameraQuality").hidden=true;$("camera").textContent="Käynnistä kamera";status("Kamera pysäytetty.");}
$("camera").onclick=async()=>{if(stream){stopCamera();return;}try{await requestMotion();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});video.srcObject=stream;await video.play();$("camera").textContent="Pysäytä kamera";status("Automaattinen tunnistus käynnissä. Aloita tyhjällä taululla.");scan();timer=setInterval(scan,180);}catch(e){stopCamera();status("Kamera ei käynnistynyt: "+e.message);}};
canvas.addEventListener("pointerdown",ev=>{if(!ready||!mapping||!state||clearRequired&&!edit||auto&&!edit)return;const r=canvas.getBoundingClientRect(),[u,v]=mapping((ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height);if(Number.isFinite(u)&&Number.isFinite(v))add(E.point(u,v));});
try{state=JSON.parse(localStorage.getItem("dartvision-v1")||"null");}catch(e){}
$("saveGame").onclick=()=>{rememberGame();renderArchive();$("saveGame").textContent="Tallennettu";};
$("tvMode").onclick=()=>{document.body.classList.toggle("tv");$("tvMode").textContent=document.body.classList.contains("tv")?"Sulje TV-tila":"TV-tila";};
render();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});