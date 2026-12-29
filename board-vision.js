/* Experimental, local color-ring detector for standard red/green sisal boards. */
(function(root){
function detect(data,w,h){
 const pts=[];let light=0,edge=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];light+=(r+g+b)/3;edge+=Math.abs(r-data[i-4])+Math.abs(g-data[i-4+1]);if((r>48&&r>g*1.35&&r>b*1.3)||(g>42&&g>r*1.22&&g>b*1.18))pts.push([x,y]);}
 if(pts.length<Math.max(90,w*h*.004)||pts.length>w*h*.35)return null;
 let cx=0,cy=0;for(const [x,y] of pts){cx+=x;cy+=y;}cx/=pts.length;cy/=pts.length;
 let xx=0,yy=0,xy=0;for(const [x,y] of pts){xx+=(x-cx)**2;yy+=(y-cy)**2;xy+=(x-cx)*(y-cy);}xx/=pts.length;yy/=pts.length;xy/=pts.length;
 const d=Math.hypot(xx-yy,2*xy),l1=(xx+yy+d)/2,l2=(xx+yy-d)/2;if(l2<4)return null;
 const theta=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(theta),s=Math.sin(theta);
 const raw=(x,y)=>{const a=x-cx,b=y-cy;return [(a*c+b*s)/Math.sqrt(l1),(-a*s+b*c)/Math.sqrt(l2)];};
 const radii=pts.map(([x,y])=>Math.hypot(...raw(x,y))).sort((a,b)=>a-b);
 const scale=radii[Math.floor(radii.length*.97)];if(!scale)return null;
 let outer=0,inner=0,other=0;const bins=new Set();
 for(const [x,y] of pts){const [u,v]=raw(x,y),r=Math.hypot(u,v)/scale;if(r>.90&&r<1.09){outer++;bins.add(Math.floor((Math.atan2(v,u)+Math.PI)*12/Math.PI)%24);}else if(r>.53&&r<.69)inner++;else if(r>.13)other++;}
 const coverage=bins.size/24,fit=(outer+inner)/pts.length;
 if(coverage<.70||fit<.65||inner<pts.length*.12||outer<pts.length*.20)return null;
 const a=Math.sqrt(l1)*scale,b=Math.sqrt(l2)*scale,rx=Math.hypot(a*c,b*s),ry=Math.hypot(a*s,b*c);
 const margin=Math.min(cx-rx,w-cx-rx,cy-ry,h-cy-ry)/Math.min(w,h);
 // Symmetric whitening keeps screen-up approximately board-up. Actual 20 orientation is not detected.
 const map=(x,y)=>{const [u,v]=raw(x,y);return [(u*c-v*s)/scale,(u*s+v*c)/scale];};
 return {cx,cy,a,b,theta,ratio:b/a,margin,fill:2*a/Math.min(w,h),fit,coverage,light:light/((w-2)*(h-2)),edge:edge/((w-2)*(h-2)),map};
}
const api={detect};if(typeof module!=="undefined")module.exports=api;else root.BoardVision=api;
})(globalThis);