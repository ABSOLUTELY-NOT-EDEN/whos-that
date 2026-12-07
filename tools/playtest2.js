// Playtest round 2: deep cuts, new question types, fan-wiki-only characters. [answer, question id, should it count?]
self.__PT=[
['Revolver Ocelot','LR',1],['Hammer Bro (Mario)','LH',1],['Shy Guy','LS',1],['Kamek','magic',1],['Waddle Dee (Kirby)','double',1],
['Tingle (Zelda)','LT',1],['Midna','royal',1],['Ganondorf','villain',1],['Impa','ninja',1],['Navi','fairy',1],
['Ryuk','deity',1],['Rem (Re:Zero)','servant',1],['Sebastian Michaelis','servant',1],['Yor Forger','assassin',1],['Anya Forger','adopted',1],
['Killua Zoldyck','assassin',1],['Hisoka','LH',1],['Nezuko Kamado','vampire',0],['Tanjiro Kamado','sibling',1],['Zenitsu Agatsuma','LZ',1],
['Jiraiya','LJ',1],['Itachi Uchiha','LI',1],['Orochimaru','immortal',1],['Kakashi Hatake','teacher',1],['Rock Lee','short',0],
['Usopp','archer',1],['Nico Robin','LN',1],['Brook (One Piece)','music',1],['Sanji','cook',1],['Franky (One Piece)','inventor',1],
['Lucky Luke','western',1],['Woody (Toy Story)','western',1],['Arthur Morgan','western',1],['John Marston','farmer',1],['Rooster Cogburn','y1960',1],
['Elphaba','musical',1],['Javert','police',1],['Phantom of the Opera','musical',1],['Sweeney Todd','criminal',1],['Mrs Lovett','cook',1],
['Benoit Blanc','mystery',1],['Columbo','police',1],['Miss Marple','mystery',1],['Jessica Fletcher','artist',1],['Encyclopedia Brown','kid',1],
['Hank Hill','haschild',1],['Bluey','dog',1],['Bandit Heeler','haschild',1],['Peppa Pig','fromQ145',1],['Paddington Bear','fromQ145',1],
['Mario','fromQ38',1],['Ezio Auditore','fromQ38',1],['Zangief','fromQ159',1],['Don Quixote','fromQ29',1],['Totoro','fromQ17',1],
['R2-D2','number',1],['Agent 47','number',1],['Two-Face','number',1],['Obi-Wan Kenobi','hyphen',1],['Red Skull','colour',1],
['Anna (Frozen)','bookend',1],['Otto Octavius','bookend',1],['Buzz Lightyear','double',1],['Yoshi','vowelend',1],['Luke Skywalker','vowelend',0],
['Quasimodo','LQ',1],['Qui-Gon Jinn','LQ',1],['Ursula','LU',1],['Vegeta','LV',1],['Yoda','LY',1],['Zelda','LZ',1],['Optimus Prime','LO',1],
['Sherlock Holmes','pre1900',1],['Harry Potter','pre1900',0],['Spider-Man','y1960',1],['Wolverine','y1970',1],['Jubilee','y1950',0],['Pikachu','90s',1],
['Meowscles','game',1],['Bunnymoon','game',1],['Crazy Dave','LC',1],['Cayde-6 (Destiny)','number',1],['Soap MacTavish','military',1]
];
self.__PTR=self.__PTR||[];
(async()=>{const f=id=>WT.P.find(x=>x.id==id);let k=self.__PTR.length;
 for(;k<self.__PT.length;k++){const[t,pid,exp]=self.__PT[k],p=f(pid);if(!p){self.__PTR.push([t,pid,'NOPROMPT']);continue}
  let row;try{const cs=await WT.identify(t,p);if(!cs.length){row=[t,pid,exp,'NOTFOUND',cs.real?.name||'']}else{const c=cs[0],ok=await WT.fits(c,p).catch(()=>null),r=await WT.rarity(c,p).catch(()=>({tier:'?'}));
   row=[t,pid,exp,c.name+' {'+(c.fd||c.id)+'} '+(c.desc||'').slice(0,50),ok,r.tier]}}catch(e){row=[t,pid,exp,'ERR '+e.message]}
  self.__PTR.push(row);await new Promise(s=>setTimeout(s,700))}
 self.__PTR.push('DONE')})();
