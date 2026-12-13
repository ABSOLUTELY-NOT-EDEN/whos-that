// Builds the daily question schedule ahead of time (run by build.sh with Node).
// Days that already have questions are never changed, so the archive stays the same for everyone.
// Each day: 5 different categories; within a category, the question unused for longest comes next.
const fs=require('fs');
eval(fs.readFileSync(__dirname+'/engine.js','utf8')+';global.P=P;');
let n=0;const FILE=__dirname+'/schedule.json',EPOCH='2026-12-01',END='2027-12-31',GAP=21;
const old=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):{};
const today=new Date().toISOString().slice(0,10);
function rng(s){let h=1779033703^s.length;for(const c of s)h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;
 return()=>(h=Math.imul(h^h>>>16,2246822507),h=Math.imul(h^h>>>13,3266489909),((h^=h>>>16)>>>0)/4294967296)}
const out={},last={},groups=[...new Set(P.map(p=>p.g))];
for(let d=new Date(EPOCH+'T12:00Z');d.toISOString().slice(0,10)<=END;d.setUTCDate(d.getUTCDate()+1)){
 const day=d.toISOString().slice(0,10);let ids;n=n||0;
 if(old[day]&&day<=today)ids=old[day]; // published days are frozen
 else{const r=rng('whos-that:'+day),gs=[...groups];
  for(let i=gs.length-1;i>0;i--){const j=r()*(i+1)|0;[gs[i],gs[j]]=[gs[j],gs[i]]}
  // in each chosen category, use the question that has waited longest (random among ties)
  ids=gs.slice(0,5).map(g=>{const all=P.filter(p=>p.g==g&&!p.off),oldest=Math.min(...all.map(p=>last[p.id]??-1)),o=all.filter(p=>(last[p.id]??-1)==oldest);return o[r()*o.length|0].id})}
 out[day]=ids;ids.forEach(i=>last[i]=n++)}
fs.writeFileSync(FILE,JSON.stringify(out));
// compact form for the page: 2 base-36 characters per question = 10 per day
const idx=Object.fromEntries(P.map((p,i)=>[p.id,i.toString(36).padStart(2,'0')]));
process.stdout.write(Object.values(out).map(ids=>ids.map(i=>idx[i]).join('')).join(''));
