// Playtest list: [answer, question id, should it count?]. Run in the page with #dev (uses window.WT).
self.__PT=[
['Mario','LM',1],['Luigi','game',1],['Princess Peach','royal',1],['Bowser','villain',1],['Toad (Mario)','short',1],
['Pikachu','game',1],['Ash Ketchum','anime',1],['Meowth','cat',1],['Charizard','dragon',1],['Mewtwo','robot',0],
['Sherlock Holmes','detective',1],['Hercule Poirot','mystery',1],['Dracula','vampire',1],['Frankenstein\'s monster','monster',1],['Dorian Gray','pre1900',1],
['Shrek','dreamworks',1],['Donkey (Shrek)','horse',1],['Toothless','dragon',1],['Po (Kung Fu Panda)','short',1],['Lord Farquaad','royal',1],
['Woody (Toy Story)','toy',1],['Buzz Lightyear','pilot',1],['Rex (Toy Story)','dino',1],['WALL-E','robot',1],['Remy (Ratatouille)','cook',1],
['Homer Simpson','haschild',1],['Bart Simpson','kid',1],['Mr. Burns','boss',1],['Chief Wiggum','police',1],['Kent Brockman','reporter',1],
['Darth Vader','starwars',1],['Boba Fett','assassin',1],['Yoda','short',1],['Han Solo','pilot',1],['Grogu','starwars',1],
['Iron Man','inventor',1],['Black Widow','spy',1],['Hawkeye','archer',1],['Doctor Strange','magic',1],['Thor','deity',1],
['Batman','orphan',1],['Alfred Pennyworth','servant',1],['Harley Quinn','criminal',1],['Lois Lane','reporter',1],['Superman','adopted',1],
['Goku','anime',1],['Vegeta','royal',1],['Naruto Uzumaki','ninja',1],['Light Yagami','student',1],['Spike Spiegel','assassin',0],
['Cloud Strife','squareenix',1],['Sephiroth','villain',1],['Lara Croft','fromQ145',1],['Geralt of Rivia','knight',1],['Kratos','deity',1],
['SpongeBob SquarePants','nick',1],['Squidward Tentacles','artist',1],['Patrick Star','double',0],['Plankton','boss',1],['Sandy Cheeks','fromQ30',0],
['Bugs Bunny','wb',1],['Daffy Duck','bird',1],['Tweety','bird',1],['Scooby-Doo','dog',1],['Garfield','cat',1],
['Elsa (Frozen)','royal',1],['Olaf (Frozen)','vowelend',0],['Moana','vowelend',1],['Maui (Moana)','deity',1],['Simba','royal',1],
['Peely (Fortnite)','game',1],['Fishstick (Fortnite)','game',1],['Jonesy (Fortnite)','game',1],['Midas (Fortnite)','boss',0],['Raven (Fortnite)','LR',1],
['Tracer (Overwatch)','fromQ145',1],['Mercy (Overwatch)','doctor',1],['Jett (Valorant)','LJ',1],['Steve (Minecraft)','game',1],['Creeper (Minecraft)','monster',1],
['Hitler','villain',1],['Michael Jordan (Space Jam)','athlete',1],['Jesus (South Park)','cartoon',1],
['Totoro','ghibli',1],['Spirited Away Chihiro','ghibli',1],['No-Face','ghost',1],
['Rocky Balboa','sports',1],['Atticus Finch','lawyer',1],['Elle Woods','lawyer',1],['Mary Poppins','servant',1],['Indiana Jones','y1980',1],
['Marty McFly','y1980',1],['Doc Brown','inventor',1],['Ellen Ripley','y1970',1],['James Bond','y1950',1],['Captain Kirk','y1960',1]
];
self.__PTR=self.__PTR||[];
(async()=>{const f=id=>WT.P.find(x=>x.id==id);let k=self.__PTR.length;
 for(;k<self.__PT.length;k++){const[t,pid,exp]=self.__PT[k],p=f(pid);if(!p){self.__PTR.push([t,pid,'NOPROMPT']);continue}
  let row;try{const cs=await WT.identify(t,p);if(!cs.length){row=[t,pid,exp,'NOTFOUND',cs.real?.name||'']}else{const c=cs[0],ok=await WT.fits(c,p).catch(()=>null),r=await WT.rarity(c,p).catch(()=>({tier:'?'}));
   row=[t,pid,exp,c.name+' {'+(c.fd||c.id)+'} '+(c.desc||'').slice(0,50),ok,r.tier]}}catch(e){row=[t,pid,exp,'ERR '+e.message]}
  self.__PTR.push(row);await new Promise(s=>setTimeout(s,900))}
 self.__PTR.push('DONE')})();
