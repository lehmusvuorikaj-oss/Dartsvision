/* Dartboard detector: local search for alternating red/green concentric scoring rings. */
(function(root){
function detect(data,w,h,previous){
 const colors=new Int8Array(w*h);let light=0;const colored=[];
 for(let i=0;i<colors.length;i++){const j=i*4,r=data[j],g=data[j+1],b=data[j+2];light+=(r+g+b)/3;if(r>35&&r-g>10&&r-b>9&&r>g*1.14)colors[i]=1;else if(g>30&&g-r>7&&g-b>5&&g>r*1.10)colors[i]=-1;if(colors[i])colored.push([i%w,Math.floor(i/w)]);}
 const get=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&x<w&&y>=0&&y<h?colors[y*w+x]:0;};
 const angles=Array.from({length:40},(_,i)=>[Math.cos(i*Math.PI/20),Math.sin(i*Math.PI/20)]);
 function score(cx,cy,a,b,theta,full=false){
  if(b<12||a<12)return null;const c=Math.cos(theta),s=Math.sin(theta),rx=Math.hypot(a*c,b*s),ry=Math.hypot(a*s,b*c);
  if(cx-rx<0||cx+rx>=w||cy-ry<0||cy+ry>=h)return null;
  let outer=0,inner=0,match=0,between=0,reds=0,greens=0;const signs=[];
  for(const [u,v] of angles){const x=a*u*c-b*v*s,y=a*u*s+b*v*c;
   const o=get(cx+x*.975,cy+y*.975)||get(cx+x*.95,cy+y*.95)||get(cx+x,cy+y);
   const t=get(cx+x*.605,cy+y*.605)||get(cx+x*.58,cy+y*.58)||get(cx+x*.63,cy+y*.63);
   if(o)outer++;if(t)inner++;if(o&&o===t)match++;if(o===1)reds++;if(o===-1)greens++;signs.push(o);
   if(get(cx+x*.78,cy+y*.78))between++;
  }
  let transitions=0;for(let i=0;i<40;i++){const p=signs[i],q=signs[(i+1)%40];if(p&&q&&p!==q)transitions++;}
  const value=(outer+inner+match*.7-between*.8+Math.min(reds,greens)*.5+transitions*.5)/108;
  return {cx,cy,a,b,theta,value,outer,inner,match,reds,greens,transitions,margin:Math.min(cx-rx,w-cx-rx,cy-ry,h-cy-ry)/Math.min(w,h)};
 }
 let best=null;function tryIt(x,y,a,b,t){const r=score(x,y,a,b,t);if(r&&(!best||r.value>best.value))best=r;}
 const min=Math.min(w,h);
 // Use colored ring pixels to seed an ellipse regardless of its position in the frame.
 if(colored.length>50){
 let mx=0,my=0;for(const [x,y] of colored){mx+=x;my+=y;}mx/=colored.length;my/=colored.length;
 let xx=0,yy=0,xy=0;for(const [x,y] of colored){xx+=(x-mx)**2;yy+=(y-my)**2;xy+=(x-mx)*(y-my);}xx/=colored.length;yy/=colored.length;xy/=colored.length;
 const d=Math.hypot(xx-yy,2*xy),a=Math.sqrt((xx+yy+d)/2),b=Math.sqrt((xx+yy-d)/2),t=.5*Math.atan2(2*xy,xx-yy);
 if(b>3)for(const k of [1.35,1.45,1.55,1.65,1.75,1.85])for(const dx of [-3,0,3])for(const dy of [-3,0,3])tryIt(mx+dx,my+dy,a*k,b*k,t);
 }

 if(previous){for(const dx of [-5,0,5])for(const dy of [-5,0,5])for(const k of [.94,1,1.06])tryIt(previous.cx+dx,previous.cy+dy,previous.a*k,previous.b*k,previous.theta);}
 // Search image center and nearby regions, not all colored objects in the whole frame.
 if(!best||best.value<.65){
 const step=Math.max(7,Math.round(min/14));
 for(let y=h*.08;y<h*.95;y+=step)for(let x=w*.08;x<w*.95;x+=step){
  for(let a=min*.12;a<min*.68;a+=min*.035)for(const ratio of [1,.83,.68])for(const theta of (ratio===1?[0]:[0,Math.PI/4,Math.PI/2,3*Math.PI/4]))tryIt(x,y,a,a*ratio,theta);
 }
 }
 if(!best)return null;
 for(let pass=0;pass<3;pass++){const q=best,step=pass===0?4:pass===1?2:1;for(const dx of [-step,0,step])for(const dy of [-step,0,step])for(const da of [-step,0,step])for(const db of [-step,0,step])for(const dt of [-.08,0,.08])tryIt(q.cx+dx,q.cy+dy,q.a+da,q.b+db,q.theta+dt);}
 if(best.outer<20||best.inner<16||best.match<10||best.reds<5||best.greens<5||best.transitions<3||best.value<.44)return null;
 let {cx,cy,a,b,theta}=best;if(b>a){[a,b]=[b,a];theta+=Math.PI/2;}const c=Math.cos(theta),s=Math.sin(theta);
 const map=(x,y)=>{const u=((x-cx)*c+(y-cy)*s)/a,v=(-(x-cx)*s+(y-cy)*c)/b;return [u*c-v*s,u*s+v*c];};
 return {...best,a,b,theta,ratio:b/a,fill:2*a/min,light:light/colors.length,fit:best.value,map};
}
const api={detect};if(typeof module!=="undefined")module.exports=api;else root.BoardVision=api;
})(globalThis);