/* Local game analytics and finish suggestions, no services. */
(function(root){
const singles=Array.from({length:20},(_,i)=>({n:i+1,m:1})), doubles=singles.map(h=>({...h,m:2})),triples=singles.map(h=>({...h,m:3})),bull={n:50,m:1},outer={n:25,m:1};
const val=h=>h.n*h.m,label=h=>h.n===50?"BULL":h.n===25?"25":h.n===0?"MISS":(h.m===2?"D":h.m===3?"T":"")+h.n;
const shots=[...triples.slice().reverse(),...singles.slice().reverse(),outer,...doubles.slice().reverse(),bull];
function checkout(score,darts=3,doubleOut=true){
 if(!Number.isInteger(score)||score<=0||score>180||darts<1)return null;
 const finishes=doubleOut?[...doubles,bull]:shots;
 const preference=h=>h.n===16&&h.m===2?100:h.n===20&&h.m===2?95:h.n===18&&h.m===2?90:h.n===8&&h.m===2?85:h.n===12&&h.m===2?80:h.n===50?1:h.m===2?50+h.n:10+h.n;
 const sorted=finishes.slice().sort((a,b)=>preference(b)-preference(a));
 function search(left,k){if(k===1){const h=sorted.find(h=>val(h)===left);return h?[h]:null;}for(const h of shots){const n=left-val(h);if(n<=0)continue;const tail=search(n,k-1);if(tail)return [h,...tail];}return null;}
 for(let k=1;k<=Math.min(darts,3);k++){const route=search(score,k);if(route)return route;}return null;
}
function stats(game,E){const e=E.evaluate(game.mode,game.names,game.doubleOut,game.turns);return game.names.map((name,i)=>{const visits=e.results.map((r,j)=>({...r,hits:game.turns[j].hits.slice(0,r.used)})).filter(r=>r.p===i);const darts=visits.reduce((a,r)=>a+r.used,0),points=visits.reduce((a,r)=>a+r.total,0);let first9=0,firstCount=0;for(const r of visits){const k=Math.min(r.used,9-firstCount);if(k<=0)break;firstCount+=k;if(!r.bust)first9+=game.mode==="world"?r.total:r.hits.slice(0,k).reduce((a,h)=>a+val(h),0);}return {name,darts,points,avg:darts?points*3/darts:0,first9:firstCount?first9*3/firstCount:0,best:Math.max(0,...visits.map(r=>r.total)),hundreds:visits.filter(r=>r.total>=100).length,maxes:visits.filter(r=>r.total===180).length,won:e.winner===i,checkout:visits.find(r=>r.won)?.before||0,visits:visits.length};});}
const api={checkout,stats,label};if(typeof module!=="undefined")module.exports=api;else root.DartExtras=api;
})(globalThis);