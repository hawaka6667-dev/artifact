/* Galilean moons: Meeus ch.44 example, 1992-12-16 0h UT (E5, VSOP87). Page uses JPL elements, so allow 0.05 Rj. */
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const m=html.match(/\/\*MATH-START\*\/([\s\S]*?)\/\*MATH-END\*\//)[1];
const {galilean}=new Function(m+';return {galilean};')();
const want=[[-3.450168811,0.213702470,-4.818966624],[7.441869121,0.275244635,-5.747104400],[1.201111685,0.589990327,-14.940581368],[7.072022641,1.028967845,-25.224420329]];
const g=galilean(2448972.5);let worst=0;
g.moons.forEach((q,i)=>{const e=Math.max(Math.abs(q.X-want[i][0]),Math.abs(q.Y-want[i][1]),Math.abs(q.Z-want[i][2]));worst=Math.max(worst,e);});
console.log('max error (Rj):',worst.toFixed(3),worst<0.05?'OK':'FAIL');
/* periods from synodic rates */
const a=galilean(2461000),b=galilean(2461001);
const per=[1.769,3.551,7.155,16.69];
g.moons.forEach((_,i)=>{let d=((b.moons[i].L-a.moons[i].L+540)%360)-180;if(d<0)d+=360;console.log(['Io','Eu','Ga','Ca'][i],'deg/day',d.toFixed(2),'period',(360/d).toFixed(2),'~',per[i]);});
if(worst>=0.05)process.exit(1);
