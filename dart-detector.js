/* Experimental frame-difference detector. No trained model or network required. */
(function(root){
function diff(a,b,w,h,mask){const out=new Uint8Array(w*h);let count=0;for(let i=0;i<out.length;i++){if(!mask[i])continue;const j=i*4;const d=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2]);if(d>75){out[i]=1;count++;}}return {out,count};}
function components(bits,w,h){const seen=new Uint8Array(bits.length),groups=[];for(let i=0;i<bits.length;i++){if(!bits[i]||seen[i])continue;const q=[i];seen[i]=1;for(let j=0;j<q.length;j++){const p=q[j],x=p%w,y=Math.floor(p/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const k=yy*w+xx;if(bits[k]&&!seen[k]){seen[k]=1;q.push(k);}}}if(q.length>=5)groups.push(q);}return groups.sort((a,b)=>b.length-a.length);}
function estimate(bits,w,h,map){const groups=components(bits,w,h);if(!groups.length)return null;const p=groups[0].map(i=>[i%w,Math.floor(i/w)]);if(p.length<12)return null;let x=0,y=0;for(const a of p){x+=a[0];y+=a[1];}x/=p.length;y/=p.length;let xx=0,yy=0,xy=0;for(const a of p){const u=a[0]-x,v=a[1]-y;xx+=u*u;yy+=v*v;xy+=u*v;}const angle=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(angle),s=Math.sin(angle);const rows=p.map(a=>({a,t:(a[0]-x)*c+(a[1]-y)*s})).sort((a,b)=>a.t-b.t);const len=rows.at(-1).t-rows[0].t;if(len<5||len>Math.min(w,h)*.60)return null;
 // Flights tend to occupy the wider end. Use the narrower end as the tip candidate.
 const width=(lo,hi)=>{const a=rows.filter(r=>r.t>=lo&&r.t<=hi).map(r=>-(r.a[0]-x)*s+(r.a[1]-y)*c);return a.length?Math.max(...a)-Math.min(...a):0;};const low=rows[0].t,high=rows.at(-1).t;const wl=width(low,low+len*.28),wh=width(high-len*.28,high);const tip=wl<=wh?rows[0].a:rows.at(-1).a;const other=wl<=wh?rows.at(-1).a:rows[0].a;const projected=map(tip[0],tip[1]);if(!projected.every(Number.isFinite)||Math.hypot(...projected)>1.18)return null;return {x:tip[0],y:tip[1],other,confidence:Math.abs(wl-wh)/(Math.max(wl,wh,1)),point:projected};}
function create(){let base=null,empty=null,prev=null,still=0,waiting=false,mask=null,shape="",lastEvent=0;return {
 reset(){base=empty=prev=mask=null;still=0;waiting=false;shape="";lastEvent=0;},
 wait(){waiting=true;still=0;},
 sync(){base=null;prev=null;still=0;},
 step(frame,w,h,map,now,enabled){if(!enabled)return {status:"paused"};if(shape!==w+"x"+h||!mask){shape=w+"x"+h;mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=map(x,y);mask[y*w+x]=Math.hypot(...p)<1.12?1:0;}base=empty=prev=null;still=0;}
 const area=mask.reduce((a,b)=>a+b,0);if(area<100)return {status:"paused"};
 if(prev){const motion=diff(frame,prev,w,h,mask).count;still=motion<Math.max(9,area*.0015)?still+1:0;}prev=new Uint8ClampedArray(frame);
 if(still<2)return {status:waiting?"clear":"motion"};
 if(!empty){empty=base=new Uint8ClampedArray(frame);return {status:"armed"};}
 if(waiting){const changed=diff(frame,empty,w,h,mask).count;if(changed<Math.max(15,area*.002)){waiting=false;base=new Uint8ClampedArray(frame);return {status:"cleared"};}return {status:"clear"};}
 if(!base){base=new Uint8ClampedArray(frame);return {status:"armed"};}
 const delta=diff(frame,base,w,h,mask);if(delta.count<Math.max(10,area*.0005))return {status:"armed"};
 if(delta.count>area*.12)return {status:"obstruction"};
 if(now-lastEvent<650)return {status:"motion"};
 const hit=estimate(delta.out,w,h,map);if(!hit)return {status:"uncertain"};
 base=new Uint8ClampedArray(frame);lastEvent=now;still=0;return {status:"hit",hit};
 }};}
const api={diff,estimate,create};if(typeof module!=="undefined")module.exports=api;else root.DartDetector=api;
})(globalThis);