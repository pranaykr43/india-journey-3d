// camera + vehicle smoothness on screen: speed and acceleration of the look-at point relative to view width, zoom rate, rotation
import * as J from '../web/journey.js'; const c=J.cam; console.log('cam keys',Object.keys(c).map(k=>k+':'+(c[k].length??typeof c[k])).join(' '));
const jr=(a,name,norm)=>{const r=[];for(let f=3;f<a.length-3;f++){const d2=(a[f+1]-2*a[f]+a[f-1])/(norm?norm(f):1);r.push([Math.abs(d2),f]);}r.sort((x,y)=>y[0]-x[0]);console.log(name.padEnd(10),'worst accel',r.filter((q,i)=>r.slice(0,i).every(p=>Math.abs(p[1]-q[1])>20)).slice(0,6).map(q=>q[1]+':'+q[0].toExponential(1)).join('  '));};
for(const k of Object.keys(c)) if(c[k].length>100) jr(Array.from(c[k]),k);
