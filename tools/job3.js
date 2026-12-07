// Runs inside the engine scope: new Function(engineSource + '\n' + this)().
// 1) Re-scores existing Rookie/Skilled examples after the stricter household-name rule.
// 2) Builds examples for the batch-3 questions from self.__C3 (tools/cands3.js).
// Progress is kept in localStorage('__job3') so a reload can resume.
self.__J=self.__J||JSON.parse(localStorage.getItem('__job3')||'null')||{rs:{},res:{},log:[]};
const J=self.__J,T=['God','Veteran','Pro','Skilled','Rookie'];
const to=(pr,ms)=>Promise.race([pr,new Promise((_,j)=>setTimeout(()=>j(Error('timeout')),ms))]);
const keep=()=>{try{localStorage.setItem('__job3',JSON.stringify({rs:J.rs,res:J.res,log:J.log.slice(-200)}))}catch{}};
async function rar(c,p){for(let i=0;i<4;i++){const r=await to(rarity(c,p),25e3);if(c.al||r.lead!==undefined)return r;await sleep(2500)}throw Error('wdqs busy')}
async function rescore(){
 const E=self.WT_EX,items=[];for(const pid in E)for(const x of E[pid])if((x.t=='Rookie'||x.t=='Skilled')&&/^Q\d+$/.test(x.i)&&!((pid+'|'+x.i) in J.rs))items.push([pid,x]);
 const ids=[...new Set(items.map(a=>a[1].i))],C={};
 for(let i=0;i<ids.length;i+=45){try{const e=await ents(ids.slice(i,i+45),'labels|aliases|sitelinks|descriptions');
  for(const k in e){const x=e[k];C[k]={id:k,name:x.labels?.en?.value||'',alias:(x.aliases?.en||[]).map(a=>a.value),desc:x.descriptions?.en?.value||'',wp:x.sitelinks?.enwiki?.title,fame:fameOf(x)}}}catch(e){J.log.push('ents '+e.message)}}
 for(const[pid,x]of items){J.cur='rescore '+pid+' '+x.n;const p=P.find(q=>q.id==pid),c=C[x.i];if(!p||!c){J.rs[pid+'|'+x.i]=0;continue}
  try{const r=await rar({...c},p);J.rs[pid+'|'+x.i]=r.pts!=x.p?[r.pts,r.tier]:0}catch(e){J.log.push('rs '+pid+' '+x.n+' '+e.message)}
  keep();await sleep(150)}}
async function build(p){
 const out=[],add=(c,r)=>{if(!out.some(x=>x.i==c.id))out.push({n:c.name,i:c.id,p:r.pts,t:r.tier})},
  full=()=>T.every(t=>out.filter(x=>x.t==t).length>=3);
 for(const g of (self.__C3[p.id]||'').split('|').filter(Boolean)){if(full())break;J.cur=p.id+' '+g;
  try{const cs=await to(identify(g,p),25e3),c=cs[0];if(!c||c.ns<.85){J.log.push(p.id+' ? '+g);continue}
   if(out.some(x=>x.i==c.id))continue;
   if(!(await to(fits(c,p),25e3))){J.log.push(p.id+' x '+g);continue}
   add(c,await rar(c,p))}catch(e){J.log.push(p.id+' ! '+g+' '+e.message)}
  await sleep(250)}
 const k=[];for(const t of T)k.push(...out.filter(x=>x.t==t).slice(0,4));
 return k.sort((a,b)=>b.p-a.p||a.n.localeCompare(b.n))}
J.running=1;
(async()=>{try{await rescore()}catch(e){J.log.push('RESCORE '+e.message)}
 const todo=P.filter(p=>self.__C3[p.id]&&!J.res[p.id]);let k=0;
 const worker=async()=>{while(k<todo.length){const p=todo[k++];try{J.res[p.id]=await build(p)}catch(e){J.log.push(p.id+' FAIL '+e.message);J.res[p.id]=[]}keep()}};
 await Promise.all([worker(),worker()]);J.running=0;J.cur='done';keep()})();
