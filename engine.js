/* DartVision game engine: deterministic replay for corrections. */
(function(root){
function evaluate(mode, names, doubleOut, turns){
 const world=mode==="world", start=world?1:Number(mode);
 const scores=names.map(()=>start), results=[]; let winner=null, next=0;
 for(const turn of turns){
  if(winner!==null)break;
  const p=next, before=scores[p]; let after=before, bust=false, won=false, used=0;
  for(const h of turn.hits){
   used++;
   if(world){if(h.n===after)after++;if(after===21){won=true;break;}}
   else {after-=h.n*h.m; if(after<0||(doubleOut&&(after===1||(after===0&&h.m!==2&&h.n!==50)))){bust=true;after=before;break;} if(after===0){won=true;break;}}
  }
  scores[p]=after; results.push({p,before,after,bust,won,used,total:world?after-before:before-after});
  if(won)winner=p; else next=(p+1)%names.length;
 }
 return {scores,results,next,winner};
}
function shouldEnd(mode,names,doubleOut,turns,hits){
 if(!hits.length)return false;
 const e=evaluate(mode,names,doubleOut,[...turns,{hits}]);const r=e.results.at(-1);
 return hits.length>=3||r?.bust||r?.won;
}
function point(x,y){const r=Math.hypot(x,y);if(r>1)return {n:0,m:1};if(r<=6.35/170)return {n:50,m:1};if(r<=15.9/170)return {n:25,m:1};const angle=(Math.atan2(x,-y)*180/Math.PI+360)%360;const n=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5][Math.floor((angle+9)/18)%20];return {n,m:r>=162/170?2:r>=99/170&&r<=107/170?3:1};}
function transform(src){ // map four clicked outer double-ring cardinal points to canonical coordinates
 const dst=[[0,-1],[1,0],[0,1],[-1,0]], a=[];
 src.forEach(([x,y],i)=>{const [u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);});
 for(let c=0;c<8;c++){let k=c;for(let j=c+1;j<8;j++)if(Math.abs(a[j][c])>Math.abs(a[k][c]))k=j;[a[c],a[k]]=[a[k],a[c]];let d=a[c][c];if(Math.abs(d)<1e-10)throw Error("Virheellinen kalibrointi");a[c]=a[c].map(v=>v/d);for(let j=0;j<8;j++)if(j!==c){d=a[j][c];a[j]=a[j].map((v,i)=>v-d*a[c][i]);}}
 const h=a.map(r=>r[8]);return (x,y)=>{const d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};
}
const api={evaluate,shouldEnd,point,transform};if(typeof module!=="undefined")module.exports=api;else root.Engine=api;
})(globalThis);