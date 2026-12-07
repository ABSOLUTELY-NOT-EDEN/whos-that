// Runs inside the engine scope. Finds deep-cut (God/Veteran) examples for the questions listed in self.__T4,
// by sampling little-known characters from Wikidata that pass the game's own fits() and rarity().
self.__J4=self.__J4||{res:{},log:[]};
const J=self.__J4;
const BAD=/fictional (?:[\w-]+ )?(planet|moon|location|place|city|town|village|country|kingdom|realm|organi[sz]ation|object|weapon|award|starship|spaceship|spacecraft|ship|vehicle|world|universe|item|artifact|artefact|ethnic group|group|duo|trio|family|team|tribe|race|band|company|corporation|building|school|island|continent|region|planetary system|star system|galaxy|language|sport|drug|element|substance|device|technology|book|film|song|event|war|battle)\b|\b(list of|disambiguation|episode|season|franchise|video game|television series|film series)\b/i;
const to=(pr,ms)=>Promise.race([pr,new Promise((_,j)=>setTimeout(()=>j(Error('timeout')),ms))]);
async function rar(c,p){for(let i=0;i<4;i++){const r=await to(rarity(c,p),25e3);if(r.lead!==undefined)return r;await sleep(2500)}throw Error('wdqs busy')}
async function deep(p){
 const out=[],pat=p.q||EXQ[p.id]||EXT;
 let rows=[];try{rows=(await sq(`SELECT ?c ?l ?d ?sl WHERE{${pat} MINUS{?c wdt:P31 wd:Q5} ?c wikibase:sitelinks ?sl . FILTER(?sl<3)
  ?c rdfs:label ?l FILTER(LANG(?l)="en") ?c schema:description ?d FILTER(LANG(?d)="en")} LIMIT ${p.q||EXQ[p.id]?400:4000}`,25e3)).results.bindings}catch(e){J.log.push(p.id+' sq '+e.message);return out}
 let pool=rows.map(b=>({id:id(b.c.value),name:b.l.value,desc:b.d.value,fame:+b.sl.value,alias:[]}))
  .filter(c=>!/^Q\d+$/.test(c.name)&&!/ and |&/.test(c.name)&&CH.test(c.desc)&&!BAD.test(c.desc)&&!REAL.test(c.desc)&&!NOTCH.test(c.desc));
 if(!p.q&&!EXQ[p.id])pool=pool.filter(c=>p.n?p.n(c.name):p.k&&p.k[1].test(c.desc));
 pool=[...new Map(pool.map(c=>[c.id,c])).values()];
 for(let i=pool.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[pool[i],pool[j]]=[pool[j],pool[i]]}
 J.pool=J.pool||{};J.pool[p.id]=pool.length;
 let tries=0;for(const c of pool){if(out.length>=4||tries++>14)break;J.cur=p.id+' '+c.name;
  try{if(!(await to(fits(c,p),25e3)))continue;const r=await rar(c,p);if(r.tier=='God'||r.tier=='Veteran')out.push({n:c.name,i:c.id,p:r.pts,t:r.tier})}catch(e){J.log.push(p.id+' '+c.name+' '+e.message)}
  await sleep(300)}
 return out}
J.running=1;
(async()=>{const todo=self.__T4.map(i=>P.find(p=>p.id==i)).filter(Boolean).filter(p=>!J.res[p.id]);let k=0;
 const worker=async()=>{while(k<todo.length){const p=todo[k++];try{J.res[p.id]=await deep(p)}catch(e){J.log.push(p.id+' FAIL '+e.message);J.res[p.id]=[]}
  try{localStorage.setItem('__job4',JSON.stringify(J.res))}catch{}}};
 await Promise.all([worker(),worker()]);J.running=0;J.cur='done'})();
