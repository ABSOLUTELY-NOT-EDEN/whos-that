// ===== Accounts, leaderboards and shared pick counts (Supabase, talked to directly over its web API) =====
// Turned on by config.js. Without it the game runs fully offline with a local username.
const CFG=window.WHOS_THAT||{},ONLINE=!!(CFG.supabaseUrl&&CFG.supabaseKey),SB=(CFG.supabaseUrl||'').replace(/\/$/,''),
 MAIL=u=>`${u.toLowerCase()}@players.whosthat.game`; // usernames become private placeholder emails; no email is ever sent
let ME=null;try{ME=JSON.parse(localStorage.getItem('whos-that:me'))}catch{}
const keepMe=()=>{try{ME?localStorage.setItem('whos-that:me',JSON.stringify(ME)):localStorage.removeItem('whos-that:me')}catch{}};

async function sb(path,{method='GET',body,auth=1,prefer}={}){
 if(auth&&ME?.refresh&&ME.exp<Date.now()/1000+60)await refresh();
 const r=await fetch(SB+path,{method,headers:{apikey:CFG.supabaseKey,'Content-Type':'application/json',
   Authorization:'Bearer '+(auth&&ME?.token||CFG.supabaseKey),...(prefer?{Prefer:prefer}:{})},body:body&&JSON.stringify(body)});
 const t=await r.text(),j=t?JSON.parse(t):null;
 if(!r.ok)throw Error(j?.msg||j?.message||j?.error_description||j?.error||r.status);return j}
const session=(j,username)=>{ME={id:j.user.id,name:username||j.user.user_metadata?.username,token:j.access_token,refresh:j.refresh_token,exp:Date.now()/1000+j.expires_in};keepMe()};
async function refresh(){try{const j=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:CFG.supabaseKey,'Content-Type':'application/json'},
  body:JSON.stringify({refresh_token:ME.refresh})}).then(r=>r.json());if(j.access_token)session(j,ME.name);else{ME={name:ME.name};keepMe()}}catch{}}

const VALID=/^[A-Za-z0-9_]{3,20}$/;
async function signUp(u,pw){
 if(!VALID.test(u))throw Error('Usernames are 3–20 letters, numbers or _');if(pw.length<6)throw Error('Password needs at least 6 characters');
 if(!ONLINE){ME={name:u};keepMe();return}
 const taken=await sb(`/rest/v1/profiles?select=id&username=ilike.${encodeURIComponent(u)}`,{auth:0});if(taken.length)throw Error('That username is taken');
 const j=await sb('/auth/v1/signup',{method:'POST',auth:0,body:{email:MAIL(u),password:pw,data:{username:u}}});
 if(!j.access_token)throw Error('Account made, but email confirmation is switched on in Supabase — turn it off (see the setup guide)');
 session(j,u);await syncDown()}
async function signIn(u,pw){
 if(!ONLINE){ME={name:u};keepMe();return}
 const j=await sb('/auth/v1/token?grant_type=password',{method:'POST',auth:0,body:{email:MAIL(u),password:pw}}).catch(()=>{throw Error('Wrong username or password')});
 session(j,u);await syncDown()}
function signOut(){ME=null;keepMe()}
const online=()=>ONLINE&&!!ME?.token;

// Save a finished day, and every locked-in pick (so we can show how many others chose the same character).
const pushResult=(day,S)=>online()&&sb('/rest/v1/results',{method:'POST',prefer:'resolution=merge-duplicates',body:{user_id:ME.id,day,score:S.a.reduce((s,x)=>s+(x?.pts||0),0),answers:S.a}}).catch(()=>0);
const pushPick=(day,prompt,character)=>online()&&sb('/rest/v1/picks',{method:'POST',prefer:'resolution=ignore-duplicates',body:{day,prompt,character}}).catch(()=>0);
// Bring results from other devices into this one.
async function syncDown(){if(!online())return;try{for(const r of await sb(`/rest/v1/results?select=day,answers&user_id=eq.${ME.id}`)){const k='whos-that:'+r.day;
 if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({i:5,a:r.answers}))}}catch{}}
const board=day=>ONLINE?sb(`/rest/v1/leaderboard?select=username,score&day=eq.${day}&order=score.desc&limit=10`,{auth:0}).catch(()=>null):Promise.resolve(null);
const pickShare=(day,prompt)=>ONLINE?sb(`/rest/v1/pick_counts?select=character,n&day=eq.${day}&prompt=eq.${encodeURIComponent(prompt)}`,{auth:0}).catch(()=>null):Promise.resolve(null);

// "This verdict is wrong" reports go to the Netlify form inbox (still collected there now the game is hosted on GitHub Pages);
// with accounts on, also to Supabase.
const FORMS='https://whos-that-game.netlify.app/';
async function sendReport(r){
 const jobs=[],own=location.origin+'/'==FORMS;
 if(/^https?:/.test(location.href))jobs.push(fetch(own?'/':FORMS,{method:'POST',mode:own?'cors':'no-cors',headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({'form-name':'report',...r})}).then(x=>{if(own&&!x.ok)throw 0}));
 if(ONLINE)jobs.push(sb('/rest/v1/reports',{method:'POST',auth:online(),body:r}));
 if(!jobs.length)throw Error('Reports can only be sent from the live website');
 const res=await Promise.allSettled(jobs);if(!res.some(x=>x.status=='fulfilled'))throw Error('Couldn’t send — check your connection');
 try{const k='whos-that:reported',s=JSON.parse(localStorage.getItem(k)||'[]');s.push(r.prompt+'|'+r.qid);localStorage.setItem(k,JSON.stringify(s.slice(-200)))}catch{}}
const reported=(p,q)=>{try{return JSON.parse(localStorage.getItem('whos-that:reported')||'[]').includes(p+'|'+q)}catch{return false}};
