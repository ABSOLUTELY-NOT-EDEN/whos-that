let OLD=0; // testing switch: 1 = checker without the extra sources and built-in knowledge
// /*LIVE{*/ … /*}LIVE*/: online-only code (live searches, evidence fetchers) the store builder still runs; build.sh leaves it out of
// the game, where every candidate comes from the store. /*CLIENT:…*/: what the game gets in its place.
// ===== Prompts =====
// q: SPARQL pattern about ?c   k: [corpus, regex] text evidence   o: origin test   n: name test   y: era test on years
// corpora: i = who they are, w = what they're from, f = family/lead text, g = gender
const W='?c wdt:P1441|wdt:P4584|wdt:P1080 ?w .',
// When a character debuted. Era questions check, in order: Wikidata's first appearance / creation date (WD), a
// "first appeared in ... (1989)" line in their article, then the earliest work they're in (WD2) as a last resort.
// So Jubilee counts from 1989 (her first comic), not from X-Men's start in 1963.
WD=`{SELECT (MIN(?a) AS ?d) WHERE{{?c wdt:P4584/wdt:P577 ?a} UNION {?c wdt:P4584/wdt:P571 ?a} UNION {?c wdt:P571 ?a}}}`,
WD2=`{SELECT (MIN(?b) AS ?d) WHERE{?c wdt:P1441|wdt:P4584|wdt:P1080 ?w . ?w wdt:P577|wdt:P571|wdt:P580 ?b}}`,
NH=c=>`?c wdt:P31 ?t . ?t wdt:P279* ?k . VALUES ?k {${c}} MINUS{?t wdt:P279* wd:Q15632617}`,
M=(cls,wk)=>`{?c wdt:P31/wdt:P279* ?t . VALUES ?t {${cls}}} UNION {${W} ?w wdt:P31/wdt:P279* ?v . VALUES ?v {${wk}}}`,
AN='dog|puppy|cat|kitten|bear|fox|rabbit|bunny|hare|mouse|mice|rat|duck|goose|bird|parrot|owl|penguin|chicken|rooster|pig|wolf|horse|pony|lion|tiger|leopard|panther|cheetah|monkey|ape|gorilla|chimpanzee|frog|toad|turtle|tortoise|fish|shark|whale|dolphin|octopus|crab|snake|lizard|crocodile|alligator|dinosaur|elephant|giraffe|zebra|hippo|rhino|kangaroo|koala|panda|raccoon|squirrel|hedgehog|badger|otter|beaver|skunk|deer|moose|goat|sheep|cow|bull|camel|bat|insect|bee|ant|spider|butterfly|caterpillar|worm|snail|pok[eé]mon|digimon|animal|creature|beast',
R=s=>new RegExp('\\b(?:'+s+')(?:e?s)?\\b','i'),
Rc=s=>Object.assign(new RegExp('\\b(?:'+s+')(?:e?s)?\\b'),{ci:R(s)}), // case-sensitive: the common noun ('a scar', 'a snake'), not a name or title ('Scar', 'Solid Snake', 'The Little Mermaid'); ci: any case, for work titles
// Where the character is from inside their story (citizenship, birthplace, or "a German detective"), not where the work was made.
NAT=(id,t,q,re)=>({id,g:'from',x:1,nat:re,natq:q,t:`A character from ${t} (within their story)`,
 q:[].concat(q).map(q=>`{?c wdt:P27|wdt:P172 wd:${q}} UNION {?c wdt:P19/wdt:P17 wd:${q}} UNION {?c wdt:P19 wd:${q}}`).join(' UNION '),k:['i',R(re)]}),
// several countries in one question (q: a list), for the ones too hard on their own; 'from': the single-country questions it covers
NATS=(id,t,qs,res,from)=>({...NAT(id,t,qs,res.join('|')),from}),
P=[
{id:'game',g:'m',t:'A video game character',q:M('wd:Q1569167','wd:Q7889'),k:['w',R('video ?game|videogame|game series|visual novel')]},
{id:'anime',g:'m',t:'A character from anime or manga',q:M('wd:Q80447738 wd:Q87576284','wd:Q1107 wd:Q8274 wd:Q63952888 wd:Q21198342 wd:Q20650540'),k:['w',R('anime|manga|light novel')]},
{id:'book',g:'m',t:'A character from a book',q:M('wd:Q3658341','wd:Q7725634'),k:['w',R('novel|book|literary|short stor\\w*|novella|fairy tale|tales?|poem|epic|myth|fable|play by|children\'s|canterbury tales|saga|chronicle|verse')]},
{id:'film',g:'m',t:'A movie character',q:M('wd:Q15773347','wd:Q11424'),k:['w',R('film|movie|motion picture|feature')]},
{id:'tv',g:'m',t:'A TV series character',q:M('wd:Q15773317','wd:Q5398426'),k:['w',R('television|tv|sitcom|soap opera|web series|animated series|cartoon series|anime series')]},
{id:'comics',g:'m',t:'A comic book character',q:M('wd:Q1114461','wd:Q1004 wd:Q14406742 wd:Q838795'),k:['w',R('comic|graphic novel|manga|manhwa|manhua|bande dessin\\w*|webcomic|marvel|dc')]},
{id:'female',g:'who',t:'A female character',q:'?c wdt:P21 wd:Q6581072 .',k:['g']},
{id:'animal',g:'who',t:'An animal character',q:NH('wd:Q3542731'),k:['i',R(AN)]},
{id:'nonhuman',g:'who',t:'A character who isn’t human',q:NH('wd:Q3542731 wd:Q18327510 wd:Q89050913 wd:Q1307329 wd:Q66481339 wd:Q30061294 wd:Q30170627 wd:Q27921916 wd:Q30017383'),
 k:['i',R(AN+'|robot|android|cyborg|droid|mecha|alien|extraterrestrial|demon|devil|ghost|spirit|god|goddess|deity|monster|dragon|vampire|elf|dwarf|troll|ogre|goblin|orc|zombie|undead|artificial intelligence|\\bai\\b|computer program|youkai|y[oō]kai|angel|fairy|giant|titan|golem|kaiju|hollow|shinigami|slime|mermaid|centaur|werewolf|skeleton|toy|doll|puppet|machine|vehicle|car|train|plant|tree')]},
{id:'monster',g:'who',t:'A monster',q:'?c wdt:P31/wdt:P279* wd:Q276453 .',k:['j',R('monster|kaiju|beast|ogre|troll|goblin|demon|yeti|ghoul|vampire|werewolf|zombie|dragon|cyclops|golem|minotaur|gorgon|hydra|sea serpent|bogeyman|boogeyman|creature')]},
{id:'superpower',g:'who',t:'A character with superpowers',q:'{?c wdt:P2563 ?x} UNION {?c wdt:P106|wdt:P31 ?o . VALUES ?o {wd:Q188784 wd:Q3855553 wd:Q2248485}}',k:['j',R('super ?power|super ?hero|superhuman|mutant|metahuman|super-?strength|telekine\\w*|telepath\\w*|devil fruit|quirk|stand user|chakra|ki\\b|magic\\w*|sorcer\\w*|wizard|witch|psychic|esper|demigod|god\\b|immortal\\w*|shape-?shift\\w*|teleport\\w*|invisib\\w*|flight|powers|abilities')]},
{id:'detective',g:'job',t:'A detective',q:'?c wdt:P106|wdt:P31 ?o . VALUES ?o {wd:Q842782 wd:Q19385508 wd:Q1058617 wd:Q3656924}',k:['j',R('detective|investigator|sleuth|(?<!safety |health |building |ticket |tax |food |fire |school )inspector|private eye|gumshoe|consulting')]},
{id:'student',g:'job',t:'A student',q:'?c wdt:P106 ?o . VALUES ?o {wd:Q15360275 wd:Q48282}',k:['j',R('student|pupil|schoolgirl|schoolboy|school ?kid|high[- ]schooler|freshman|sophomore|undergrad\\w*|apprentice|cadet|trainee|academy|attends|classmate')]},
{id:'military',g:'job',t:'A soldier or military officer',q:'?c wdt:P106 ?o . VALUES ?o {wd:Q189290 wd:Q4991371 wd:Q47064 wd:Q1250916}',k:['j',R('soldier|military|army|navy|naval|admiral|general\\b|lieutenant|colonel|sergeant|corporal|major\\b|commander|marines?\\b|knight|samurai|warrior|mercenary|trooper|stormtrooper|veteran|officer|squad|captain of the guard|ninja|legion')]},
{id:'pirate',g:'job',t:'A pirate',q:'?c wdt:P106 wd:Q10729326 .',k:['j',R('pirate|buccaneer|corsair|privateer|freebooter|sea ?rover|viking')]},
{id:'magic',g:'job',t:'A wizard, witch or magician',q:'?c wdt:P106|wdt:P31 ?o . VALUES ?o {wd:Q148401 wd:Q16153191}',k:['j',R('wizard|witch|warlock|sorcer\\w*|mage\\b|magician|magus|enchant\\w*|necromancer|druid|shaman|spellcaster|conjurer|alchemist|magic\\w*|magical girl|mahou|occult|clow card|spell|magikoopa|wand|hex|curse caster')]},
{id:'criminal',g:'job',t:'A criminal, thief, gangster or pirate',q:'?c wdt:P106|wdt:P31 ?o . VALUES ?o {wd:Q2159907 wd:Q3562775 wd:Q46961 wd:Q1404030 wd:Q10729326}',
 k:['j',R('criminal|gangster|mobster|mafia|yakuza|triad|cartel|thief|thieves|burglar|outlaw|bandit|pirate|smuggler|assassin|hit ?man|murderer|serial killer|con ?(man|artist)|swindler|drug (lord|dealer)|underworld|supervillain|terroris\\w*|kingpin|crook|robber|heist|fugitive|convict|gang\\b|racketeer|poacher|arsonist|kidnapper|hacker')]},
{id:'sibling',g:'fam',t:'A character with a sibling',q:'?c wdt:P3373 ?x .',k:['f',R('brother|sister|sibling|twin|half-brother|half-sister')]},
{id:'parent',g:'fam',t:'A character whose parent is also a character',q:'?c wdt:P22|wdt:P25 ?x .',k:['f',R('(son|daughter|child|heir|offspring) of|(his|her) (father|mother|dad|mom|mum|parents)|has an? (adoptive |step|foster |biological )?(father|mother|parent|parents)')]},
{id:'spouse',g:'fam',t:'A married character',q:'?c wdt:P26 ?x .',k:['f',R('wife|husband|married|spouse|widow|bride|groom')]},
{id:'japan',g:'from',t:'A character who originated in Japan',o:k=>k.includes('Q17'),k:['w',R('japan|anime|manga|tokusatsu')]},
NAT('uk','the UK','Q145','british|briton|english|englishman|englishwoman|scottish|scot|welsh|britain|england|scotland|wales|london|londoner'),
{id:'elsewhere',g:'from',x:1,t:'A character who originated in the US',o:k=>k.includes('Q30'),k:['w',R('american|united states|hollywood|marvel comics|dc comics|disney|pixar|dreamworks|hanna-barbera|warner bros|cartoon network|nickelodeon|hbo|netflix|nbc|cbs|abc|fox')]},
{id:'old',g:'era',t:'A character created before 1950',q:`${WD} FILTER(YEAR(?d)<1950)`,y:y=>y<1950},
{id:'90s',g:'era',t:'A character from something released in the 1990s',q:`${WD} FILTER(YEAR(?d)>=1990&&YEAR(?d)<2000)`,y:y=>y>=1990&&y<2000},
{id:'2010s',g:'era',t:'A character from something released in the 2010s',q:`${WD} FILTER(YEAR(?d)>=2010&&YEAR(?d)<2020)`,y:y=>y>=2010&&y<2020},
{id:'one',g:'name',t:'A character known by a single name',n:s=>!/\s/.test(s.trim())},
...'BCDGHKLMPRST'.split('').map(L=>({id:'L'+L,g:'name',t:`A character whose name starts with “${L}”`,n:s=>s.trim().toUpperCase().startsWith(L)}))
];

// ===== More prompts. APPEND ONLY: the daily schedule refers to prompts by their position in this list. =====
const G_=(g,ids)=>`{${W} ?w wdt:P136/wdt:P279* ?ge . VALUES ?ge {${ids}}}`,
 BR=ids=>`VALUES ?co {${ids}} {?c wdt:P123|wdt:P272|wdt:P1080/wdt:P123 ?co} UNION {${W} ?w wdt:P272|wdt:P750|wdt:P123|wdt:P178 ?co}`,
 OC=ids=>`?c wdt:P106|wdt:P31 ?o . VALUES ?o {${ids}}`,
 FROM=(q,t,re)=>NAT('from'+q,t,q,re),
 DEC=(a,b,t)=>({id:'y'+a,g:'era',t,q:`${WD} FILTER(YEAR(?d)>=${a}&&YEAR(?d)<${b})`,y:y=>y>=a&&y<b}),
 SPAN=(id,a,b,t)=>({...DEC(a,b,t),id,ya:a,yb:b});
P.push(
 {id:'cartoon',g:'m',t:'A cartoon character',q:M('wd:Q15711870','wd:Q202866 wd:Q581714 wd:Q17517379'),k:['w',R('animated|cartoon|animation')]},
 {id:'fantasy',g:'genre',t:'A character from a fantasy story',q:G_(0,'wd:Q132311'),k:['w',R('fantasy|sword and sorcery|fairy tale')]},
 {id:'scifi',g:'genre',t:'A character from science fiction',q:G_(0,'wd:Q24925'),k:['w',R('science fiction|sci-fi|space opera|cyberpunk|dystopian')]},
 {id:'horror',g:'genre',t:'A character from a horror story',q:G_(0,'wd:Q200092 wd:Q193606'),k:['w',R('horror|slasher|zombie|haunted')]},
 {id:'comedy',g:'genre',t:'A character from a comedy',q:G_(0,'wd:Q40831 wd:Q157443 wd:Q859369'),k:['w',R('comedy|sitcom|comedic|parody|satire')]},
 {id:'disney',g:'brand',t:'A Disney or Pixar character',q:BR('wd:Q7414 wd:Q191224 wd:Q127552'),k:['w',R('disney|pixar')]},
 {id:'nintendo',g:'brand',t:'A Nintendo character',q:BR('wd:Q8093'),k:['w',R('nintendo|pok[eé]mon|zelda|kirby|metroid|animal crossing|splatoon|fire emblem|xenoblade|mario')]},
 {id:'marvel',g:'brand',t:'A Marvel character',q:BR('wd:Q173496'),k:['w',R('marvel')]},
 {id:'dc',g:'brand',t:'A DC Comics character',q:BR('wd:Q2924461'),k:['w',R('dc comics|dc universe|batman|superman|wonder woman|justice league|green lantern')]},
 {id:'ghibli',g:'brand',t:'A Studio Ghibli character',q:BR('wd:Q182950'),k:['w',R('ghibli|miyazaki')]},
 {id:'cat',g:'who',t:'A cat',q:NH('wd:Q27120684'),k:['i',R('cat|kitten|feline|tomcat|catgirl')]},
 {id:'dog',g:'who',t:'A dog',q:NH('wd:Q15720625'),k:['i',R('dog|puppy|hound|canine|beagle|poodle|terrier|bulldog|retriever|dalmatian')]},
 {id:'alien',g:'who',t:'An alien',q:NH('wd:Q89050913 wd:Q1307329'),k:['i',R('alien|extraterrestrial|martian|from another planet')]},
 {id:'robot',g:'who',t:'A robot or AI',q:NH('wd:Q18327510 wd:Q66481339'),k:['i',R('robot|android|cyborg|droid|artificial intelligence|\\bai\\b|automaton|mecha|computer')]},
 {id:'dragon',g:'who',t:'A dragon',q:NH('wd:Q30170627'),k:['i',R('dragon|wyvern|drake')]},
 {id:'kid',g:'who',t:'A child character',q:'?c wdt:P31/wdt:P279* wd:Q19324463 .',k:['j',R('child|kid|boy|girl|toddler|baby|infant|young son|young daughter|ten-year-old|eight-year-old|grade schooler|elementary')]},
 {id:'royal',g:'who',t:'A king, queen, prince or princess',q:`{${OC('wd:Q116 wd:Q12097 wd:Q61928601 wd:Q28468092')}} UNION {?c wdt:P97 ?x}`,k:['j',R('king|queen|prince|princess|emperor|empress|monarch|royal|heir to the throne|sultan|pharaoh|tsar')]},
 {id:'villain',g:'who',t:'A villain',k:['j',R('villain|supervillain|antagonist|nemesis|archenemy|arch-enemy|evil|dark lord|big bad|tyrant|mastermind')]},
 {id:'ninja',g:'job',t:'A ninja or samurai',q:OC('wd:Q76451138 wd:Q38142'),k:['j',R('ninja|samurai|shinobi|ronin|kunoichi|sheikah')]},
 {id:'knight',g:'job',t:'A knight or swordfighter',q:OC('wd:Q102083 wd:Q11397897'),k:['j',R('knight|swordsman|swordswoman|swordfighter|paladin|squire|musketeer|fencer')]},
 {id:'doctor',g:'job',t:'A doctor or scientist',q:OC('wd:Q39631 wd:Q901'),k:['j',R('doctor|physician|surgeon|scientist|professor|inventor|chemist|physicist|biologist|medic|nurse')]},
 {id:'music',g:'job',t:'A musician or singer',q:OC('wd:Q639669 wd:Q177220'),k:['j',R('musician|singer|band|guitarist|drummer|pianist|rapper|idol|pop star|rock star|composer|bassist|violinist|bard|minstrel|troubadour|lute player|songwriter|vocalist|dj')]},
 {id:'teacher',g:'job',t:'A teacher',q:OC('wd:Q37226'),k:['j',R('teacher|professor|headmaster|headmistress|sensei|instructor|tutor|mentor')]},
 {id:'spy',g:'job',t:'A spy or secret agent',q:OC('wd:Q9352089'),k:['j',R('spy|secret agent|espionage|undercover|intelligence agent|mi6|cia')]},
 {id:'athlete',g:'job',t:'An athlete or sports player',q:OC('wd:Q2066131'),k:['j',R('athlete|footballer|basketball|baseball|boxer|wrestler|racer|tennis|soccer|volleyball|swimmer|runner|skater|player on the')]},
 {id:'cook',g:'job',t:'A cook or chef',q:OC('wd:Q156839 wd:Q3499072'),k:['j',R('cook|chef|baker|restaurant owner|culinary|pastry')]},
 {id:'twin',g:'fam',t:'A twin',k:['f',Rc('twin|twins|identical twin|twin brother|twin sister')]},
 {id:'orphan',g:'fam',t:'An orphan',q:'?c wdt:P31/wdt:P279* wd:Q122765569 .',k:['f',R('orphan|orphaned|parents (were|was) killed|parents died|raised by (his|her) (uncle|aunt|grandparents)')]},
 FROM('Q142','France','french|frenchman|frenchwoman|france|paris|parisian|breton|gaul|gaulish'),FROM('Q884','South Korea','south korean|korean|korea|seoul|busan'),
 FROM('Q183','Germany','german|germany|berlin|bavarian|bavaria|prussian|munich|hamburg'),FROM('Q148','China','chinese|china|beijing|shanghai|hong kong|cantonese'),FROM('Q16','Canada','canadian|canada|toronto|vancouver|montreal|quebec|québécois|ontario'),
 DEC(1980,1990,'A character from something released in the 1980s'),DEC(2000,2010,'A character from something released in the 2000s'),
 DEC(2020,2030,'A character from something released in the 2020s'),DEC(1950,1980,'A character from something released between 1950 and 1979'),
 ...'AEFJNW'.split('').map(L=>({id:'L'+L,g:'name',t:`A character whose name starts with “${L}”`,n:s=>s.trim().toUpperCase().startsWith(L)})),
 {id:'allit',g:'name',t:'A character with matching initials (like Peter Parker)',n:s=>{const w=s.trim().split(/\s+/).filter(x=>/^[a-z]/i.test(x));return w.length>1&&w.every(x=>x[0].toLowerCase()==w[0][0].toLowerCase())}},
 {id:'long',g:'name',t:'A character with three or more words in their name',n:s=>s.trim().split(/\s+/).length>=3},
 {id:'title',g:'name',t:'A character with a title in their name (Captain, Doctor, King…)',n:s=>/^(captain|capt\.?|doctor|dr\.?|king|queen|lord|lady|mr\.?|mrs\.?|miss|ms\.?|professor|prof\.?|sir|dame|prince|princess|general|agent|uncle|aunt|auntie|master|saint|st\.?|sergeant|sgt\.?|major|colonel|admiral|commander|count|countess|baron|duke|emperor|chief|officer|detective|nurse|madame|madam|mister|grandpa|grandma|old|little|big|baby|father|mother|sister|brother)\b/i.test(s.trim())},
 {id:'short',g:'name',t:'A character whose name is four letters or fewer',n:s=>s.replace(/[^\p{L}]/gu,'').length<=4}
);
// ===== Batch 3 (Dec 2026): more variety, so unlimited mode repeats far less. Still APPEND ONLY. =====
const LET=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
P.push(
 ...'IOUVYZQ'.split('').map(L=>({id:'L'+L,g:'name',t:`A character whose name starts with “${L}”`,n:s=>s.trim().toUpperCase().startsWith(L)})),
 {id:'vowelend',g:'name',t:'A character whose name ends in a vowel',n:s=>/[aeiou]$/.test(LET(s))},
 {id:'double',g:'name',t:'A character with a double letter in their name (like Buzz)',n:s=>/([a-z])\1/.test(LET(s))},
 {id:'colour',g:'name',t:'A character with a colour in their name',n:s=>/\b(red|blue|green|black|white|pink|purple|orange|yellow|gold|golden|silver|grey|gray|brown|scarlet|crimson|violet|indigo|amber|ruby|jade|ivory|rose|azure|cyan|magenta|teal|beige|maroon|navy)\b/i.test(s)},
 {id:'number',g:'name',t:'A character with a number in their name',n:s=>/\d|\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|hundred|thousand|million)\b/i.test(s)},
 {id:'bookend',g:'name',t:'A character whose name starts and ends with the same letter (like Anna)',n:s=>{const l=LET(s);return l.length>2&&l[0]==l[l.length-1]}},
 {id:'hyphen',g:'name',t:'A character with a hyphen or apostrophe in their name',n:s=>/\p{L}[-'’]\p{L}/u.test(s)},
 {id:'ghost',g:'who',t:'A ghost, spirit or undead character',k:['j',R('ghost|spirit|phantom|specter|spectre|poltergeist|undead|zombie|skeleton|mummy|lich|revenant|wraith|banshee')]},
 {id:'vampire',g:'who',t:'A vampire or werewolf',k:['j',R('vampire|werewolf|lycanthrope|dhampir|vampiric|werewolves')]},
 {id:'deity',g:'who',t:'A god, goddess or demon',k:['j',R('deity|god|goddess|demigod|demon|devil|archangel|archdemon|divine being|primordial being')]},
 {id:'bird',g:'who',t:'A bird',k:['i',R('bird|parrot|owl|penguin|duck|chicken|eagle|crow|raven|pigeon|hawk|falcon|swan|goose|rooster|hen|phoenix|chick|flamingo|toucan|ostrich|woodpecker|canary|seagull|peacock|vulture|hummingbird|macaw|cockatoo|blue jay|robin redbreast')]},
 {id:'fairy',g:'who',t:'A fairy, elf or dwarf',k:['i',R('fairy|faerie|elf|elves|elven|dwarf|dwarves|pixie|sprite|gnome|hobbit|halfling|leprechaun|brownie')]},
 {id:'shapeshift',g:'who',t:'A shapeshifter',k:['j',R('shapeshifter|shape-shifter|shapeshifting|shape-shifting|shapeshifts|changeling|skinwalker|metamorph|transforms into|can transform|takes the form of|disguises (himself|herself) as')]},
 {id:'toy',g:'who',t:'A toy, doll or puppet',k:['i',R('toy|doll|puppet|marionette|teddy bear|action figure|plush|stuffed animal|ventriloquist dummy')]},
 {id:'bug',g:'who',t:'An insect or spider',k:['i',R('insect|bee|bumblebee|ant|spider|butterfly|caterpillar|beetle|ladybug|ladybird|grasshopper|cricket|moth|wasp|arachnid|centipede|cockroach|mantis|dragonfly|firefly|flea')]},
 {id:'dino',g:'who',t:'A dinosaur',k:['i',R('dinosaur|tyrannosaurus|t\\. rex|velociraptor|raptor|triceratops|pterodactyl|pteranodon|stegosaurus|brachiosaurus|apatosaurus|spinosaurus|ankylosaurus|diplodocus')]},
 {id:'horse',g:'who',t:'A horse or unicorn',k:['i',R('horse|pony|stallion|mare|unicorn|pegasus|steed|foal|colt|filly|donkey|mule|zebra')]},
 {id:'immortal',g:'who',t:'An immortal character',k:['j',R('immortal|immortality|ageless|eternal life|cannot die|can\'t die|unaging|eternally young|lived for (thousands|centuries|millennia)')]},
 {id:'police',g:'job',t:'A police officer or sheriff',k:['j',R('police|policeman|policewoman|police officer|cop|sheriff|deputy|constable|detective inspector|police chief|marshal|state trooper|lawman')]},
 {id:'reporter',g:'job',t:'A reporter or journalist',k:['j',R('reporter|journalist|news anchor|newspaper|newscaster|photojournalist|columnist|editor-in-chief|tabloid|news reporter')]},
 {id:'assassin',g:'job',t:'An assassin, mercenary or bounty hunter',k:['j',R('assassin|mercenary|bounty hunter|hitman|hit man|contract killer|hired gun|hitwoman|sellsword')]},
 {id:'servant',g:'job',t:'A butler, maid or servant',k:['j',R('butler|maid|servant|valet|housekeeper|footman|majordomo|nanny|governess|manservant|chambermaid|handmaiden')]},
 {id:'pilot',g:'job',t:'A pilot or astronaut',k:['j',R('pilot|astronaut|cosmonaut|aviator|airman|aviatrix|starfighter pilot|test pilot|mecha pilot|fighter pilot')]},
 {id:'inventor',g:'job',t:'An inventor or engineer',k:['j',R('inventor|engineer|mechanic|tinkerer|technician|gadgeteer|roboticist|invents|invented|inventing|invention|costume developer|support item|gadget maker')]},
 {id:'leader',g:'job',t:'A president, mayor or politician',k:['j',R('president|mayor|politician|senator|prime minister|governor|chancellor|minister|congressman|congresswoman|councillor|councilman|chief of state|statesman|dictator')]},
 {id:'archer',g:'job',t:'A hunter or archer',k:['j',R('hunter|archer|bowman|marksman|markswoman|sniper|huntsman|huntress|crossbow|bow and arrow')]},
 {id:'lawyer',g:'job',t:'A lawyer or judge',k:['j',R('lawyer|attorney|judge|prosecutor|barrister|solicitor|defense attorney|defence attorney|district attorney|magistrate')]},
 {id:'boss',g:'job',t:'A business owner, boss or tycoon',k:['j',R('ceo|businessman|businesswoman|tycoon|entrepreneur|billionaire|shopkeeper|merchant|industrialist|executive|business owner|store owner|shop owner|company president|magnate|mogul|landlord')]},
 {id:'artist',g:'job',t:'A writer or artist',k:['j',R('writer|author|novelist|poet|painter|artist|cartoonist|illustrator|playwright|screenwriter|manga artist|mangaka|sculptor|animator|comic artist'),/(?:refers? to|calls?|considers?|views?|sees?|describes?)\s+(?:his|her|their)\s+[^.]{0,40}?\bas\s+(?:an?\s+|true\s+)?["“]?art\b|(?:admiration for|passion for|love (?:of|for)|obsess\w* with)\s+(?:his|her|their)\s+(?:own\s+)?art\b|\b(?:aspiring|talented|skilled|passionate|self-proclaimed|famous|renowned) (?:artist|painter|sculptor|writer|poet|novelist)\b/i]},
 {id:'farmer',g:'job',t:'A farmer or cowboy',k:['j',R('farmer|rancher|cowboy|cowgirl|shepherd|shepherdess|farmhand|ranch hand|gardener|beekeeper|farm girl|farm boy')]},
 {id:'western',g:'genre',t:'A character from a western',k:['w',R('western|cowboy|wild west|old west|frontier|gunslinger|spaghetti western')]},
 {id:'romance',g:'genre',t:'A character from a romance',k:['w',R('romance|romantic|love story|rom-com|romantic comedy|shōjo|shoujo|dating sim|otome|love triangle')]},
 {id:'mystery',g:'genre',t:'A character from a mystery or crime story',k:['w',R('mystery|detective fiction|whodunit|crime fiction|murder mystery|crime drama|crime novel|police procedural|detective story')]},
 {id:'war',g:'genre',t:'A character from a war story',k:['w',R('war film|war novel|war story|war drama|war game|world war|wartime|vietnam war|military fiction|military science fiction')]},
 {id:'sports',g:'genre',t:'A character from a sports story',k:['w',R('sports|baseball|basketball|football|soccer|volleyball|boxing|racing|tennis|wrestling|sports anime|sports manga|sports film|hockey|golf|swimming|skating')]},
 {id:'musical',g:'genre',t:'A character from a musical or opera',k:['w',R('musical|broadway|opera|operetta|west end|musical film|rock opera|stage musical')]},
 {id:'haschild',g:'fam',t:'A character with a child who is also a character',q:'?c wdt:P40 ?x .',k:['f',R('his son|her son|his daughter|her daughter|their son|their daughter|father of|mother of|his children|her children|has an? (adoptive |step|foster )?(son|daughter|child|children|sons|daughters)')]},
 {id:'adopted',g:'fam',t:'An adopted or foster child',k:['b',R('adopted|adoptive|foster|adopts|was raised by|raised as (their|his|her) own|taken in by|found and raised')]},
 FROM('Q145','the UK','british|english|england|scottish|scotland|welsh|wales|london|londoner|northern irish|cockney|yorkshire|liverpool|manchester'),
 FROM('Q38','Italy','italian|italy|rome|roman|venetian|venice|sicilian|sicily|milan|naples|neapolitan|florence|florentine'),
 FROM('Q17','Japan','japanese|japan|tokyo|osaka|kyoto|hokkaido|okinawa|edo'),
 FROM('Q159','Russia','russian|russia|soviet|moscow|siberian|siberia|saint petersburg'),
 FROM('Q29','Spain','spanish|spain|madrid|barcelona|castilian|andalusian|catalan|seville'),
 {id:'pre1900',g:'era',t:'A character created before 1900',q:`${WD} FILTER(YEAR(?d)<1900)`,y:y=>y<1900},
 DEC(1960,1970,'A character from something released in the 1960s'),DEC(1970,1980,'A character from something released in the 1970s'),
 {id:'starwars',g:'brand',t:'A Star Wars character',k:['b',R('star wars|the mandalorian|jedi|sith|clone wars|andor|obi-wan kenobi \\(tv|lucasfilm')]},
 {id:'squareenix',g:'brand',t:'A Square Enix character',k:['b',R('square enix|squaresoft|square soft|final fantasy|kingdom hearts|dragon quest|nier|chrono trigger|chrono cross|octopath|bravely default|deus ex|life is strange|tomb raider')]},
 {id:'nick',g:'brand',t:'A Nickelodeon character',k:['b',R('nickelodeon|nicktoons|spongebob|rugrats|avatar: the last airbender|the legend of korra|fairly oddparents|danny phantom|jimmy neutron|hey arnold|rocko|invader zim|the loud house|icarly|ren (and|&) stimpy')]},
 {id:'cn',g:'brand',t:'A Cartoon Network character',k:['b',R('cartoon network|adult swim|powerpuff|dexter\'s laboratory|ed, edd|courage the cowardly|adventure time|regular show|steven universe|amazing world of gumball|ben 10|samurai jack|johnny bravo|we bare bears|craig of the creek|codename: kids next door|teen titans go')]},
 {id:'wb',g:'brand',t:'A Looney Tunes or Warner Bros. character',k:['b',R('looney tunes|merrie melodies|warner bros|warner brothers|tiny toon|animaniacs|hanna-barbera|scooby-doo|tom and jerry|the flintstones|the jetsons|yogi bear')]},
 {id:'dreamworks',g:'brand',t:'A DreamWorks character',k:['b',R('dreamworks|shrek|kung fu panda|how to train your dragon|madagascar|trolls|the boss baby|megamind|the bad guys|puss in boots')]},
 // Old stories (added Dec 2026; new questions go at the end so the archive's days stay the same)
 {id:'greekmyth',g:'genre',t:'A figure from Greek or Roman mythology',q:'?c wdt:P31/wdt:P279* ?t . VALUES ?t {wd:Q22988604 wd:Q22989102 wd:Q23015925 wd:Q11688446}',
  k:['j',R('greek mythology|roman mythology|greek myths?|roman myths?|greek god|greek goddess|roman god|roman goddess|olympian (god|goddess|gods|deity|deities)|titaness|greek hero|greek demigod|demigod of greek|iliad|aeneid|homeric|metamorphoses|argonauts?|trojan war')]},
 {id:'norse',g:'genre',t:'A figure from Norse (Viking) mythology',q:'?c wdt:P31/wdt:P279* wd:Q16513881 .',
  k:['j',R('norse mythology|norse myths?|norse god|norse goddess|æsir|aesir|vanir|asgard|valhalla|poetic edda|prose edda|eddic|valkyrie|jötunn|jotunn|norse sagas?|icelandic sagas?|ragnarök|ragnarok|germanic mythology')]},
 {id:'shakespeare',g:'genre',t:'A character from Shakespeare',q:'?c wdt:P1441|wdt:P4584 ?w . ?w wdt:P50 wd:Q692 .',k:['j',R("(in|from|of) (william )?shakespeare's|(play|tragedy|comedy|history|romance|sonnets?) by (william )?shakespeare|shakespeare (play|tragedy|comedy|character)|shakespearean (character|villain|hero|heroine|fool|clown)|characters in shakespeare|shakespeare characters")]},
 {id:'legend',g:'genre',t:'A character from a medieval legend or tale (King Arthur, Beowulf, Chaucer…)',
  k:['j',R("chaucer|canterbury tales|arthurian|round table|camelot|beowulf|nibelungenlied|nibelungs?|song of roland|chanson de roland|chansons? de geste|decameron|mabinogion|holy grail|robin hood|sir gawain|middle english|old english poem|medieval (poem|romance|legend|literature|ballad|folklore|tale)|matter of britain|english folklore|british folklore|anglo-saxon|old english|geats?|geatish|sherwood forest|merry men|celtic legend|welsh legend|irish legend|arthurian legend|paladins? of charlemagne|charlemagne's paladins")]},
 // ===== More questions (added Dec 2026). APPEND ONLY. =====
 // How they first appeared
 {id:'manga',g:'m',t:'A manga character',q:M('wd:Q87576284','wd:Q8274 wd:Q21198342'),k:['w',R('manga|manhwa|manhua|shōnen|shonen|shōjo|shojo|seinen')]},
 {id:'kidsbook',g:'m',t:'A character from a children’s book',k:['w',R("children's (book|novel|literature|picture book|series)|picture book|bedtime stor\\w*|nursery rhyme|young adult novel"),
  R("children's (book|novel|author|writer|literature|picture book|series)|picture book|(julia donaldson|axel scheffler|roald dahl|dr\\.? seuss|beatrix potter|a\\. ?a\\. milne|enid blyton|eric carle|maurice sendak|judith kerr|michael bond|roger hargreaves|jacqueline wilson|david walliams|jeff kinney|dav pilkey|lauren child|mo willems|tove jansson|astrid lindgren|quentin blake|jill murphy|francesca simon|martin handford)")]}, // k[2]: their own write-up ("character created by Julia Donaldson")
 {id:'soap',g:'m',t:'A soap opera character',k:['w',R('soap opera|soap|telenovela|serial drama')]},
 {id:'sitcom',g:'m',t:'A sitcom character',k:['w',R('sitcom|situation comedy')]},
 {id:'strip',g:'m',t:'A comic strip character',k:['w',R('comic strip|newspaper strip|newspaper comic|syndicated strip|webcomic|web comic')]},
 {id:'fightgame',g:'m',t:'A character playable in a fighting game (Street Fighter, Smash Bros., Dragon Ball FighterZ…)',k:['w',R('fighting game|street fighter|mortal kombat|tekken|super smash bros\\w*|king of fighters|guilty gear|soulcalibur|dead or alive|virtua fighter|blazblue|darkstalkers|marvel vs\\.? capcom|dragon ball fighterz|budokai|sparking|jump force|injustice|all star battle|ultimate ninja storm|persona 4 arena|pokk[eé]n')]},
 {id:'rpg',g:'m',t:'A role-playing game character',k:['w',R("role-playing (video )?game|role playing game|rpg|jrpg|action rpg|mmorpg|final fantasy|dragon quest|persona [345]|the elder scrolls|fallout|mass effect|baldur's gate|pokémon|pokemon|kingdom hearts|tales of|genshin impact|honkai|xenoblade|fire emblem|shin megami tensei|octopath|nier|dark souls|elden ring|the witcher|dragon age|chrono trigger|earthbound|undertale|yakuza: like a dragon")]},
 {id:'platformer',g:'m',t:'A character from a platform game',k:['w',R('platform game|platformer|platforming|super mario|sonic the hedgehog|crash bandicoot|spyro|donkey kong|mega man|rayman|banjo-kazooie|kirby|celeste|hollow knight|ratchet (&|and) clank|jak and daxter')]},
 {id:'shooter',g:'m',t:'A shooter game character',k:['w',R('first-person shooter|third-person shooter|shooter game|shooter video game|hero shooter|battle royale|halo|call of duty|overwatch|valorant|apex legends|fortnite|doom|half-life|borderlands|gears of war|team fortress|counter-strike|bioshock')]},
 {id:'tabletop',g:'m',t:'A tabletop or board game character',k:['w',R('dungeons (&|and) dragons|d&d|tabletop|board game|card game|warhammer|magic: the gathering|pathfinder|cluedo|monopoly')]},
 {id:'animfilm',g:'m',t:'A character from an animated film',k:['w',R('animated (feature )?film|animated movie|computer-animated|stop-motion|anime film|animated musical')]},
 {id:'novel',g:'m',t:'A character from a novel',k:['w',R('novel|novels|novella|novel series|light novel')]},
 // Family
 {id:'grand',g:'fam',t:'A grandparent or grandchild of another character',k:['f',R('grandson|granddaughter|grandfather|grandmother|grandpa|grandma|granny|grandparent|grandchild|grandchildren|has an? (grandson|granddaughter|grandfather|grandmother)')]},
 {id:'cousin',g:'fam',t:'A cousin of another character',k:['f',R('cousin|cousins|has an? cousin')]},
 {id:'auntuncle',g:'fam',t:'An aunt, uncle, niece or nephew of another character',k:['f',R('aunt|uncle|niece|nephew|auntie|has an? (aunt|uncle|niece|nephew)')]},
 {id:'stepfam',g:'fam',t:'A character with a step- or half-sibling or step-parent',k:['f',R('stepmother|stepfather|stepbrother|stepsister|stepson|stepdaughter|step-mother|step-father|half-brother|half-sister|stepmom|stepdad')]},
 {id:'widow',g:'fam',t:'A widow or widower',k:['f',Rc('widow|widower|widowed|late wife|late husband|his late|her late')]},
 // Where they're from
 FROM('Q668','India','india|indian(?! ocean| chief| tribe| reservation)|mumbai|delhi|bollywood|kolkata|chennai|bengali|punjabi|tamil'),
 FROM('Q155','Brazil','brazil|brazilian|rio de janeiro|são paulo|sao paulo'),
 FROM('Q96','Mexico','mexico|mexican|mexico city|aztec|mayan'),
 FROM('Q408','Australia','australia|australian|aussie|sydney|melbourne|outback'),
 FROM('Q27','Ireland','ireland|irish|dublin|irishman|irishwoman|leprechaun'),
 FROM('Q79','Egypt','egypt|egyptian|cairo|pharaoh|nile'),
 FROM('Q41','Greece','greece|greek|athens|athenian|spartan|sparta|olympus'),
 FROM('Q34','Sweden','sweden|swedish|stockholm|swede'),
 FROM('Q36','Poland','poland|polish(?! (off|up))|warsaw|kraków|krakow'),
 FROM('Q55','the Netherlands','netherlands|dutch|holland|amsterdam|dutchman'),
 FROM('Q31','Belgium','belgium|belgian|brussels|flemish|walloon'),
 // When
 DEC(1800,1900,'A character from something released in the 1800s'),
 DEC(1900,1930,'A character from something released between 1900 and 1929'),
 DEC(1930,1940,'A character from something released in the 1930s'),
 DEC(1940,1950,'A character from something released in the 1940s'),
 {id:'ancient',g:'era',t:'A character from a story first told before the year 1500',q:`${WD} FILTER(YEAR(?d)<1500)`,y:y=>y<1500,k:['j',R('greek mythology|roman mythology|norse mythology|egyptian mythology|ancient|medieval|middle ages|epic poem|the iliad|the odyssey|the aeneid|beowulf|arthurian|bible|biblical|folklore|chaucer|dante')]},
 // Big worlds
 {id:'potter',g:'world',t:'A Harry Potter character',k:['w',R('harry potter|wizarding world|fantastic beasts|hogwarts')]},
 {id:'tolkien',g:'world',t:'A character from Tolkien’s Middle-earth',k:['w',R('tolkien|middle-earth|the lord of the rings|the hobbit|the silmarillion|rings of power')]},
 {id:'pokemon',g:'world',t:'A Pokémon or a Pokémon character',k:['w',R('pok[eé]mon')]},
 {id:'onepiece',g:'world',t:'A One Piece character',k:['w',R('one piece')]},
 {id:'naruto',g:'world',t:'A Naruto or Boruto character',k:['w',R('naruto|boruto')]},
 {id:'dragonball',g:'world',t:'A Dragon Ball character',k:['w',R('dragon ball')]},
 {id:'simpsons',g:'world',t:'A Simpsons character',k:['w',R('the simpsons|simpsons')]},
 {id:'sega',g:'world',t:'A Sonic or Sega character',k:['w',R('sega|sonic the hedgehog|sonic')]},
 {id:'zelda',g:'world',t:'A Legend of Zelda character',k:['w',R('the legend of zelda|zelda')]},
 {id:'startrek',g:'world',t:'A Star Trek character',k:['w',R('star trek')]},
 {id:'doctorwho',g:'world',t:'A Doctor Who character',k:['w',R('doctor who|torchwood|the sarah jane adventures')]},
 {id:'hasbro',g:'world',t:'A Transformers, My Little Pony or other Hasbro character',k:['w',R('hasbro|transformers|my little pony|g\\.i\\. joe|gi joe|power rangers|furby|littlest pet shop')]},
 {id:'muppets',g:'world',t:'A Muppet or Sesame Street character',k:['w',R('muppets?|sesame street|fraggle rock|jim henson')]},
 {id:'capcom',g:'world',t:'A Capcom character',k:['w',R('capcom|resident evil|street fighter|mega man|monster hunter|devil may cry|ace attorney|okami|darkstalkers')]},
 {id:'jojo',g:'world',t:'A JoJo’s Bizarre Adventure character',k:['w',R("jojo's bizarre adventure|jojo")]},
 {id:'dnd',g:'world',t:'A Dungeons & Dragons character or creature',k:['w',R("dungeons (&|and) dragons|d&d|forgotten realms|dragonlance|greyhawk|baldur's gate|critical role")]},
 // What they are
 {id:'bear',g:'who',t:'A bear',k:['i',R('bear|teddy bear|panda|polar bear|grizzly')]},
 {id:'mouse',g:'who',t:'A mouse or rat',k:['i',R('mouse|mice|rat|hamster|rodent|gerbil|guinea pig|squirrel|chipmunk')]},
 {id:'monkey',g:'who',t:'A monkey or ape',k:['i',R('monkey|ape|gorilla|chimpanzee|chimp|orangutan|baboon|lemur|primate')]},
 {id:'reptile',g:'who',t:'A reptile or amphibian',k:['i',R('snake|serpent|lizard|turtle|tortoise|crocodile|alligator|chameleon|gecko|iguana|frog|toad|newt|salamander|reptile|amphibian')]},
 {id:'fish',g:'who',t:'A fish or sea creature',k:['i',R('fish|shark|whale|dolphin|octopus|squid|crab|lobster|jellyfish|starfish|seahorse|mermaid|merman|sea creature|sea monster|eel|clownfish|goldfish')]},
 {id:'rabbit',g:'who',t:'A rabbit or hare',k:['i',R('rabbit|bunny|hare|jackrabbit')]},
 {id:'zombie',g:'who',t:'A zombie or other undead',k:['j',R('zombie|undead|ghoul|lich|revenant|reanimated|skeleton')]},
 {id:'angel',g:'who',t:'An angel or demon',k:['j',R('angel|archangel|seraph|cherub|demon|devil|fallen angel|demonic|succubus|incubus|oni')]},
 {id:'giant',g:'who',t:'A giant or titan',k:['j',R('giant|titan|colossus|jötunn|jotunn|cyclops|ogre|kaiju')]},
 {id:'masked',g:'who',t:'A masked character',k:['j',R('masked|wears a mask|helmet-wearing|hooded figure|luchador')]},
 // What they do
 {id:'priest',g:'job',t:'A priest, monk or nun',q:OC('wd:Q42603 wd:Q733786 wd:Q191808 wd:Q250867'),k:['j',R('priest|priestess|monk|nun|cleric|bishop|vicar|pastor|preacher|friar|abbot|shrine maiden|miko|exorcist|chaplain|reverend|rabbi|imam')]},
 {id:'sailor',g:'job',t:'A sailor or ship’s captain',q:OC('wd:Q45199 wd:Q3220391'),k:['j',R('sailor|seaman|mariner|ship captain|sea captain|helmsman|boatswain|fisherman|naval officer')]},
 {id:'clown',g:'job',t:'A clown, jester or comedian',k:['j',R('clown|jester|harlequin|comedian|stand-up comic|trickster|prankster|mime')]},
 {id:'actor',g:'job',t:'An actor, performer or celebrity',q:OC('wd:Q33999 wd:Q2259451'),k:['j',R('actor|actress|performer|celebrity|movie star|film star|tv star|showman|entertainer|acrobat|dancer|idol|circus performer')]},
 {id:'merchant',g:'job',t:'A shopkeeper, merchant or innkeeper',q:OC('wd:Q215536 wd:Q3242115'),k:['j',R('shopkeeper|shop owner|merchant|trader|salesman|saleswoman|vendor|peddler|storekeeper|store owner|innkeeper|bartender|barkeep|blacksmith')]},
 {id:'firefighter',g:'job',t:'A firefighter, paramedic or rescuer',q:OC('wd:Q107711 wd:Q330204'),k:['j',R('firefighter|fireman|paramedic|lifeguard|rescue worker|search and rescue|emergency medical|coast guard')]},
 {id:'racer',g:'job',t:'A racing driver or racer',q:OC('wd:Q378622 wd:Q10349745'),k:['j',R('racing driver|race car driver|racer|racecar|street racer|formula one|nascar|kart racer|motorcyclist|speed racer')]},
 // Stories
 {id:'fairytale',g:'genre',t:'A fairy tale character',k:['j',R("fairy tale|fairytale|grimms'?|brothers grimm|hans christian andersen|charles perrault|mother goose|folk tale|folktale")]},
 {id:'christmas',g:'genre',t:'A Christmas character',k:['j',R('christmas|santa claus|reindeer|north pole|yuletide|nativity')]},
 {id:'postapoc',g:'genre',t:'A character from a post-apocalyptic or dystopian story',k:['w',R('post-apocalyptic|post apocalyptic|apocalypse|dystopia|dystopian|wasteland|nuclear war|zombie apocalypse|the last of us|fallout|mad max|the hunger games|nineteen eighty-four')]},
 {id:'isekai',g:'genre',t:'An isekai character (sent to another world)',k:['w',R('isekai|another world|transported to|reincarnated|parallel world|trapped in a (video )?game')]},
 {id:'mecha',g:'genre',t:'A character from a mecha or giant-robot story',k:['w',R('mecha|giant robots?|gundam|evangelion|macross|code geass|pacific rim|voltron|mobile suit|transformers|super sentai')]},
 {id:'magicalgirl',g:'genre',t:'A magical girl or her friends',k:['w',R('magical girl|mahou shoujo|sailor moon|precure|pretty cure|madoka|cardcaptor|winx|tokyo mew mew')]},
 // ===== Wider eras (added Dec 2026): the single-decade questions are retired (kept for the archive, see OFF) =====
 SPAN('e3079',1930,1980,'A character from something released between 1930 and 1979'),
 SPAN('e1949',1900,1950,'A character from something released between 1900 and 1949'),
 SPAN('e5099',1950,2000,'A character from something released between 1950 and 1999'),
 SPAN('e6089',1960,1990,'A character from something released between 1960 and 1989'),
 SPAN('e7099',1970,2000,'A character from something released between 1970 and 1999'),
 SPAN('e8009',1980,2010,'A character from something released between 1980 and 2009'),
 SPAN('e9019',1990,2020,'A character from something released between 1990 and 2019'),
 SPAN('e20c',1900,2000,'A character from the 20th century (something released 1900–1999)'),
 SPAN('e2000on',2000,3000,'A character from something released in 2000 or later'),
 SPAN('e2010on',2010,3000,'A character from something released in 2010 or later'),
 SPAN('epre80',-5000,1980,'A character created before 1980'),
 SPAN('epre2k',-5000,2000,'A character created before 2000'),
// ===== Grouped countries (added Dec 2026): the hard single-country questions are retired (see OFF) =====
NATS("fIbLat","Spain, Mexico, Brazil or Portugal",["Q29","Q96","Q155","Q45"],["spanish|spain|madrid|barcelona|castilian|andalusian|catalan|seville","mexico|mexican|mexico city|aztec|mayan","brazil|brazilian|rio de janeiro|são paulo|sao paulo","portugal|portuguese|lisbon"],["fromQ29","fromQ96","fromQ155"]),
NATS("fAnglo","Canada, Australia, New Zealand or Ireland",["Q16","Q408","Q664","Q27"],["canadian|canada|toronto|vancouver|montreal|quebec|québécois|ontario","australia|australian|aussie|sydney|melbourne|outback","ireland|irish|dublin|irishman|irishwoman|leprechaun","new zealand|kiwi|auckland|wellington"],["fromQ16","fromQ408","fromQ27"]),
NATS("fEast","Russia, Poland or Sweden",["Q159","Q36","Q34"],["russian|russia|soviet|moscow|siberian|siberia|saint petersburg","poland|polish(?! (off|up))|warsaw|kraków|krakow","sweden|swedish|stockholm|swede"],["fromQ159","fromQ36","fromQ34"]),
NATS("fAsia","China, South Korea or India",["Q148","Q884","Q668"],["chinese|china|beijing|shanghai|hong kong|cantonese","south korean|korean|korea|seoul|busan","india|indian(?! ocean| chief| tribe| reservation)|mumbai|delhi|bollywood|kolkata|chennai|bengali|punjabi|tamil"],["fromQ148","fromQ884","fromQ668"]),
NATS("fLow","the Netherlands, Belgium or Switzerland",["Q55","Q31","Q39"],["netherlands|dutch|holland|amsterdam|dutchman","belgium|belgian|brussels|flemish|walloon","switzerland|swiss|geneva|zurich|bern"],["fromQ55","fromQ31"]),
// ===== More questions (added 14 Dec 2026, Unlimited was getting repetitive) =====
{id:'snake',g:'who',t:'A snake or serpent',k:['i',Rc('snake|serpent|cobra|python|viper|naga|boa constrictor|basilisk|anaconda|rattlesnake|sea serpent')],nm:/^(?:mr|mrs|ms|miss|brer|lord|lady|señor|sir)\.? (?:snake|serpent|python|cobra|viper)$/i},
{id:'wolf',g:'who',t:'A wolf or fox',k:['i',Rc('wolf|wolves|she-wolf|fox|foxes|vixen|kitsune|coyote|jackal|nine-tailed fox')],nm:/^(?:mr|mrs|ms|miss|brer|big bad|lord|lady|señor|sir)\.? (?:wolf|fox)$/i},
{id:'farmanimal',g:'who',t:'A pig, cow, sheep or goat',k:['i',Rc('pig|piglet|hog|boar|swine|cow|bull|ox|sheep|lamb|ewe|goat|calf')]},
{id:'mermaid',g:'who',t:'A mermaid or merman',k:['i',Rc('mermaid|merman|mermen|merfolk|merpeople|merperson|sea nymph')]},
{id:'flyer',g:'who',t:'A character who can fly',k:['j',R('can fly|able to fly|ability to fly|power of flight|powers of flight|flying ability|levitat\\w*|winged|has wings|sprouts wings|grows wings')]},
{id:'elemental',g:'who',t:'A character with fire, ice or lightning powers',k:['j',R('pyrokinesis|pyrokinetic|cryokinesis|cryokinetic|electrokinesis|fire magic|ice magic|lightning magic|flame magic|fire powers|ice powers|lightning powers|fire-based|ice-based|fire release|lightning release|ice release|(controls?|manipulat\\w*|wields?|summons?) (fire|flames|ice|lightning|electricity)|breathes? fire')]},
{id:'secretid',g:'who',t:'A character with a secret identity',k:['j',R('secret identity|secret identities|alter ego|alter-ego|civilian identity|dual identity|double life|masked vigilante|costumed identity')]},
{id:'superhero',g:'who',t:'A superhero or vigilante',k:['j',R('superhero|superheroine|super hero|super-hero|vigilante|crime fighter|crime-fighter|crimefighter')]},
{id:'eyepatch',g:'who',t:'A character with an eyepatch or only one eye',k:['j',R('eyepatch|eye patch|eye-patch|one-eyed|one eyed|lost (his|her|an|one) eye|missing (an|one|his|her) eye')],nm:/\bone[- ]eyed?\b/i},
{id:'dies',g:'who',t:'A character who dies in their story',k:['j',R('(he|she) (is|was|gets|got) killed|killed off|(he|she) (dies|died)|sacrific\\w* (himself|herself|themselves|his life|her life)|(he|she) (is|was) murdered|(his|her) (own )?death (in|at|during)|death scene|dies at the end|dies in the|status: (deceased|dead|killed)')]},
{id:'revived',g:'who',t:'A character who came back from the dead',k:['j',R('(is|was|gets|got) resurrected|brought back to life|(came|comes|returns?|returned) (back )?from the dead|came back to life|comes back to life|reanimated|raised from the dead|(is|was) revived|revived (by|after|as|with)')]},
{id:'timetravel',g:'who',t:'A time traveller',k:['j',R('time travel\\w*|time-travel\\w*|travels? (back )?(through|in) time|travelled back in time|traveled back in time|time machine|from the future|time traveller|time traveler')]},
{id:'martial',g:'job',t:'A martial artist, boxer or wrestler',k:['j',R('martial artist|martial arts|kung fu|kung-fu|karate|judo|taekwondo|jiu-jitsu|jujutsu master|muay thai|boxer|boxing|wrestler|wrestling|kickboxer|brawler')]},
{id:'barstaff',g:'job',t:'A waiter, bartender or barista',k:['j',R('bartender|barman|barmaid|barkeep|barkeeper|waiter|waitress|barista|serving girl|tavern keeper|café owner|cafe owner')]},
{id:'hacker',g:'job',t:'A hacker or programmer',k:['j',R('hacker|hacking|programmer|computer expert|computer genius|computer whiz|coder|software engineer|netrunner|computer scientist|tech genius|tech expert')]},
{id:'madsci',g:'job',t:'A mad scientist',k:['j',R('mad scientist|evil scientist|evil genius|crazed scientist|insane scientist|scientist villain|villainous scientist')]},
{id:'mascot',g:'job',t:'A mascot or advertising character',k:['j',R('mascot|advertising character|advertising mascot|brand character|spokescharacter|spokes-character|corporate mascot|cereal mascot')]},
{id:'mentor',g:'job',t:'A mentor or martial-arts master to the hero',k:['j',R('serves as (a |the )?mentor|(is|was|becomes|became) (a |the )?mentor|mentor (to|of)|mentor figure|mentors (the|him|her)|sensei (to|of)|(his|her|their) (students|pupils|apprentices|disciples)|takes (him|her) (in )?as (his|her) (apprentice|student|pupil)|teacher and mentor')]},
{id:'thief',g:'job',t:'A thief or con artist',k:['j',R('thief|thieves|burglar|pickpocket|con artist|con man|conman|swindler|cat burglar|grifter|phantom thief|master thief|gentleman thief|kleptomaniac')]},
{id:'stopmotion',g:'genre',t:'A character from a stop-motion film or show',k:['w',R('stop-motion|stop motion|claymation|clay animation|puppet animation|aardman|laika')]},
{id:'heist',g:'genre',t:'A character from a heist story',k:['w',R('heist|caper film|caper comedy|bank robbery')]},
{id:'superteam',g:'genre',t:'A member of a superhero team',k:['j',R('avengers|justice league|x-men|teen titans|fantastic four|guardians of the galaxy|power rangers|justice society|suicide squad|watchmen|doom patrol|young justice|inhumans|the defenders|thunderbolts|legion of super-heroes|the boys|umbrella academy|class 1-a')]},
{id:'spaceopera',g:'genre',t:'A character from a space opera',k:['w',R('space opera|star wars|star trek|guardians of the galaxy|mass effect|halo|dune|battlestar galactica|firefly|cowboy bebop|gundam|the expanse|starfield|space western|legend of the galactic heroes|warhammer 40,000|warhammer 40k')]},
{id:'horrorgame',g:'genre',t:'A character from a horror video game',k:['w',R('survival horror|horror game|horror video game|psychological horror game|five nights at freddy\'?s|resident evil|silent hill|dead space|amnesia|outlast|poppy playtime|bendy and the ink machine|alan wake|fatal frame|dead by daylight|the evil within|until dawn|doki doki literature club')]},
{id:'webseries',g:'m',t:'A character from a webcomic, web series or YouTube show',k:['w',R('webcomic|web comic|web series|webtoon|web animation|youtube|newgrounds|homestuck|rwby|hazbin hotel|helluva boss|murder drones|the amazing digital circus|red vs\\.? blue|smiling friends')]},
{id:'mobilegame',g:'m',t:'A character from a mobile or gacha game',k:['w',R('mobile game|mobile video game|gacha|genshin impact|honkai|fate/grand order|arknights|blue archive|azur lane|uma musume|clash of clans|clash royale|angry birds|candy crush|cookie run|brawl stars|subway surfers|plants vs\\.? zombies|among us|fire emblem heroes|pokémon go|pokemon go')]},
{id:'mmo',g:'m',t:'A character from an online multiplayer game',k:['w',R('mmorpg|massively multiplayer|moba|battle royale|hero shooter|online multiplayer|multiplayer online|league of legends|dota|fortnite|apex legends|overwatch|valorant|world of warcraft|final fantasy xiv|team fortress|among us|dead by daylight|paladins|smite|guild wars|runescape|destiny 2|destiny \\(video game\\)')]},
{id:'visualnovel',g:'m',t:'A character from a visual novel or dating sim',k:['w',R('visual novel|dating sim|dating simulation|otome game|bishōjo game|bishojo game|galge|kinetic novel')]},
{id:'lego',g:'brand',t:'A Lego character',k:['w',R('lego|bionicle|ninjago|legends of chima|nexo knights|hero factory|lego monkie kid')]},
{id:'blackclover',g:'world',t:'A Black Clover character',k:['w',R('black clover')]},
{id:'mha',g:'world',t:'A My Hero Academia character',k:['w',R('my hero academia|boku no hero|vigilantes: my hero academia')]},
{id:'demonslayer',g:'world',t:'A Demon Slayer character',k:['w',R('demon slayer|kimetsu no yaiba')]},
{id:'jjk',g:'world',t:'A Jujutsu Kaisen character',k:['w',R('jujutsu kaisen')]},
{id:'aot',g:'world',t:'An Attack on Titan character',k:['w',R('attack on titan|shingeki no kyojin')]},
{id:'bleach',g:'world',t:'A Bleach character',k:['w',R('bleach|tite kubo')]},
{id:'hxh',g:'world',t:'A Hunter × Hunter character',k:['w',R('hunter × hunter|hunter x hunter|hunter×hunter|hunterxhunter')]},
{id:'fairytail',g:'world',t:'A Fairy Tail character',k:['w',R('fairy tail')]},
{id:'sailormoon',g:'world',t:'A Sailor Moon character',k:['w',R('sailor moon')]},
{id:'got',g:'world',t:'A Game of Thrones character',k:['w',R('game of thrones|a song of ice and fire|house of the dragon|a knight of the seven kingdoms|fire & blood|fire and blood')]},
{id:'batman',g:'world',t:'A Batman character',k:['w',R('batman|gotham|arkham|the dark knight')]},
{id:'spiderman',g:'world',t:'A Spider-Man character',k:['w',R('spider-man|spider-verse|spiderman|spider-woman|spider-gwen|the amazing spider-man')]},
{id:'xmen',g:'world',t:'An X-Men character',k:['w',R('x-men|x-force|new mutants|x-factor|uncanny x-men|astonishing x-men|wolverine and the x-men|x-men \'97')]},
{id:'hoyo',g:'world',t:'A Genshin Impact, Honkai or Zenless Zone Zero character',k:['w',R('genshin impact|honkai|zenless zone zero|hoyoverse|mihoyo')]},
{id:'fireemblem',g:'world',t:'A Fire Emblem character',k:['w',R('fire emblem')]},
{id:'persona',g:'world',t:'A Persona or Shin Megami Tensei character',k:['w',R('persona [1-5]|persona q|persona 4 arena|shin megami tensei|megami tensei|revelations: persona')]},
{id:'dickens',g:'world',t:'A Charles Dickens character',k:['w',R('dickens|oliver twist|a christmas carol|great expectations|david copperfield|bleak house|the pickwick papers|a tale of two cities|nicholas nickleby|little dorrit|hard times|our mutual friend|dombey and son|martin chuzzlewit|the old curiosity shop|barnaby rudge')]},
{id:'dahl',g:'world',t:'A Roald Dahl character',k:['w',R('roald dahl|charlie and the chocolate factory|matilda|the bfg|james and the giant peach|fantastic mr\\.? fox|the twits|george\'s marvellous medicine|danny, the champion of the world|esio trot|the enormous crocodile|willy wonka')]},
{id:'sherlock',g:'world',t:'A Sherlock Holmes or Agatha Christie character',k:['w',R('sherlock holmes|arthur conan doyle|agatha christie|hercule poirot|miss marple|murder on the orient express|death on the nile|and then there were none|the hound of the baskervilles|sherlock \\(tv series\\)|elementary \\(tv series\\)')]},
{id:'stephenking',g:'world',t:'A Stephen King character',k:['w',R('stephen king|the shining|carrie|misery|the stand|the dark tower|pet sematary|salem\'s lot|the green mile|the shawshank redemption|cujo|christine|doctor sleep|the mist|it \\(novel\\)|it \\(2017 film\\)|it chapter two')]},
{id:'blocky',g:'world',t:'A Minecraft or Roblox character',k:['w',R('minecraft|roblox')]},
{id:'avatar',g:'world',t:'An Avatar: The Last Airbender or Legend of Korra character',k:['w',R('avatar: the last airbender|the last airbender|legend of korra|avatar legends|avatar: seven havens')]},
{id:'undertale',g:'world',t:'An Undertale or Deltarune character',k:['w',R('undertale|deltarune')]},
// ===== Even more questions (added 15 Dec 2026, now that the store reads fan-wiki pages) =====
{id:'scar',g:'who',t:'A character with a scar',k:['j',Rc('scar|scars|scarred|scarring|facial scar')],nm:/^scar$|scarface|^scarred\b/i},
{id:'blinddeaf',g:'who',t:'A blind or deaf character',k:['j',R('blind|blindness|deaf|deafness|lost (his|her|their) (sight|eyesight|hearing)|visually impaired|hearing impaired|cannot see|sightless|mute')],nm:/^blind\b/i},
{id:'prosthetic',g:'who',t:'A character with a robotic or artificial limb',k:['j',R('prosthetic|prosthesis|cybernetic (arm|leg|limb|hand)|mechanical (arm|leg|hand)|artificial (arm|leg|limb|hand)|automail|robotic (arm|leg|hand|limb)|metal arm|hook (for a|in place of his) hand|peg leg|wooden leg|bionic (arm|leg)')]},
{id:'teleport',g:'who',t:'A character who can teleport or turn invisible',k:['j',R('teleport\\w*|invisib\\w*|intangib\\w*|phasing|phase through|turn invisible|warp (between|through)')]},
{id:'strength',g:'who',t:'A character with super strength',k:['j',R('super strength|super-strength|superhuman strength|immense strength|incredible strength|enormous strength|monstrous strength|inhuman strength|tremendous strength|herculean strength')]},
{id:'psychic',g:'who',t:'A telepath, psychic or mind reader',k:['j',R('telepath\\w*|telekines\\w*|telekinetic|psychic|psychokinesis|mind[- ]read\\w*|mind control|psionic|clairvoyan\\w*|esp(er)?')]},
{id:'clone',g:'who',t:'A clone, duplicate or evil twin',k:['j',Rc('clone|clones|cloned|doppelg[aä]nger|evil twin|duplicate of|evil counterpart|mirror version|copy of (him|her)')]},
{id:'halfhuman',g:'who',t:'A half-human or hybrid character',k:['j',R('half-human|half human|half-demon|half demon|half-elf|half elf|half-vampire|half vampire|demigod|demigoddess|hybrid|half-dragon|half-saiyan|half-alien|half-fairy|dhampir|half-orc|half-angel|half-giant|half-breed|species: [a-z]+-human')]},
{id:'cyborg',g:'who',t:'A cyborg',k:['j',R('cyborg|cybernetically enhanced|cybernetic implants|bionic|half-machine|part machine|part-machine|robotic body')]},
{id:'sidekick',g:'who',t:'A sidekick or loyal companion',k:['j',R('sidekick|right-hand man|right hand man|loyal companion|faithful companion|trusty companion|best friend and companion')]},
{id:'antihero',g:'who',t:'An anti-hero or reformed villain',k:['j',R('anti-hero|antihero|anti-heroine|antiheroine|reformed villain|former villain|redeemed|redemption|turns good|reformed|becomes an ally|changed sides|switched sides')]},
{id:'traitor',g:'who',t:'A traitor or double agent',k:['j',Rc('traitor|betray\\w*|turncoat|double agent|defect\\w* to|treacher\\w*|backstab\\w*|mole within|spy within')]},
{id:'prisoner',g:'who',t:'A prisoner or escaped convict',k:['j',Rc('prison|imprisoned|incarcerated|inmate|prisoner|convict|jailed|in jail|escaped from|serving a sentence|death row|penitentiary|locked up')]},
{id:'rich',g:'who',t:'A rich character: millionaire, heir or aristocrat',k:['j',R('billionaire|millionaire|multimillionaire|wealthy|heiress|heir to (a|the|his|her) (fortune|company|business|empire|family business)|aristocrat\\w*|nobleman|noblewoman|socialite|tycoon|rich (family|girl|boy|man|woman|kid)|old money|family fortune|vast fortune')]},
{id:'skeleton',g:'who',t:'A skeleton',k:['i',Rc('skeleton|skeletal|skull-faced|skull head|living bones')]},
{id:'slime',g:'who',t:'A slime, blob or jelly creature',k:['i',Rc('slime|blob|goo|amoeba|jelly creature|gelatinous|ooze')]},
{id:'goblin',g:'who',t:'A goblin, orc, ogre or troll',k:['i',Rc('goblin|goblins|orc|orcs|ogre|ogress|troll|trolls|kobold|gremlin|hobgoblin|uruk-hai')]},
{id:'plant',g:'who',t:'A plant, tree or mushroom character',k:['i',R('sentient plant|living plant|plant creature|plant-like|plant monster|plant-based|anthropomorphic (plant|tree|flower|vegetable|fruit|mushroom)|talking (tree|flower|plant|vegetable)|tree spirit|tree-like|ent|ents|treant|dryad|mushroom|fungus|fungi|cactus|houseplant|vegetable|seedling|man-eating plant|carnivorous plant|venus flytrap')]},
{id:'object',g:'who',t:'A living object or vehicle (car, train, teapot…)',k:['i',R('anthropomorphic (object|car|vehicle|train|locomotive|engine|plane|truck|food|teapot|clock|candlestick)|sentient (object|car|vehicle|train)|living (object|toy|car|vehicle|train)|talking (car|train|teapot|candlestick|clock|chair|lamp|vehicle|engine|truck|plane)|tank engine|race car|racecar|teapot|candlestick|mantel clock|anthropomorphic tow truck')]},
{id:'healer',g:'job',t:'A nurse, medic or healer',k:['j',R('nurse|healer|medic|healing magic|cleric|medical ninja|white mage|paramedic|field medic|combat medic|apothecary|herbalist|physician')]},
{id:'bodyguard',g:'job',t:'A bodyguard or royal guard',k:['j',R('bodyguard|body guard|royal guard|imperial guard|palace guard|guardsman|guardswoman|personal guard|protector of the|praetorian|knight of the royal')]},
{id:'mobster',g:'job',t:'A mobster, yakuza or gang member',k:['j',R('mafia|mafioso|yakuza|mob boss|mobster|gang member|gangster|triad (gang|member|boss|leader)|chinese triad|drug cartel|cartel (boss|leader|member)|crime family|crime boss|crime lord|street gang|crime syndicate')]},
{id:'hunter',g:'job',t:'A monster, demon or vampire hunter',k:['j',R('demon hunter|member of the demon slayer corps|demon slayer corps member|vampire hunter|vampire slayer|monster hunter|witcher|exorcist|ghost hunter|ghostbuster|devil hunter|hunts (monsters|demons|vampires|ghosts)')]},
{id:'dancer',g:'job',t:'A dancer',k:['j',Rc('dancer|dancers|ballerina|ballet|dancing|danseuse|showgirl|belly dancer|breakdancer')]},
{id:'filmmaker',g:'job',t:'A photographer, filmmaker or YouTuber',k:['j',R('photographer|photojournalist|filmmaker|film director|movie director|cameraman|camerawoman|youtuber|streamer|vlogger|influencer|content creator|director of the film')]},
{id:'gambler',g:'job',t:'A gambler',k:['j',R('gambler|gambling|gambles|casino|card shark|card sharp|poker player|bookmaker|bookie')]},
{id:'officework',g:'job',t:'An office worker, secretary or salaryman',k:['j',R('office worker|salaryman|salarymen|secretary|receptionist|accountant|paper company|white-collar|middle manager|office manager|clerk at|cubicle|bank teller')]},
{id:'halloween',g:'genre',t:'A Halloween character',k:['w',R('halloween|nightmare before christmas|hocus pocus|trick or treat|it\'s the great pumpkin|hotel transylvania|casper')]},
{id:'teendrama',g:'genre',t:'A character from a teen drama or high-school story',k:['w',R('teen drama|teen comedy|teen film|high school|high-school|coming-of-age|coming of age|teen sitcom|young adult')]},
{id:'sliceoflife',g:'genre',t:'A character from a slice-of-life story',k:['w',R('slice of life|slice-of-life|iyashikei|cozy|everyday life')]},
{id:'thriller',g:'genre',t:'A character from a thriller',k:['w',R('thriller|psychological thriller|crime thriller|techno-thriller|political thriller|spy thriller|legal thriller')]},
{id:'medical',g:'genre',t:'A character from a medical drama',k:['w',R('medical drama|hospital drama|grey\'s anatomy|scrubs|casualty|holby city|er \\(tv series\\)|chicago med|the good doctor|house \\(tv series\\)|house m\\.d\\.|the resident')]},
{id:'shonen',g:'m',t:'A shōnen manga or anime character',k:['w',R('shōnen|shonen|shounen|weekly shōnen jump|shōnen jump|shonen jump|weekly shōnen magazine|shōnen sunday|v jump')]},
{id:'shojo',g:'m',t:'A shōjo or josei manga or anime character',k:['w',R('shōjo|shojo|shoujo|josei|ribon|nakayoshi|hana to yume|margaret \\(magazine\\)')]},
{id:'indiegame',g:'m',t:'A character from an indie game',k:['w',R('indie game|indie video game|independent video game|metroidvania|roguelike|roguelite|undertale|hollow knight|celeste|stardew valley|cuphead|terraria|omori|shovel knight|cave story')]},
{id:'puzzlegame',g:'m',t:'A character from a puzzle game',k:['w',R('puzzle game|puzzle video game|puzzle-platform|portal 2|professor layton|tetris|lemmings|puzzle adventure')]},
{id:'stealth',g:'m',t:'A character from a stealth game (Metal Gear, Hitman, Assassin’s Creed…)',k:['w',R('stealth game|stealth video game|stealth-action|metal gear|splinter cell|hitman|dishonored|assassin\'s creed|tenchu|sly cooper|thief: the dark project')]},
{id:'adultcartoon',g:'m',t:'A character from an adult cartoon (Family Guy, Rick and Morty…)',k:['w',R('adult animation|adult animated|adult swim|animated sitcom|family guy|american dad|rick and morty|south park|bojack horseman|archer \\(tv series\\)|futurama|bob\'s burgers|king of the hill|the simpsons|big mouth|hazbin hotel|helluva boss|invincible|harley quinn \\(tv series\\)')]},
{id:'netflix',g:'m',t:'A character from a Netflix show or film',k:['w',R('netflix')]},
{id:'britishtv',g:'m',t:'A character from a British TV show',k:['w',R('bbc|itv|channel 4|sky one|british television|british sitcom|british tv|british drama|british children\'s television|cbbc|cbeebies')]},
{id:'kdrama',g:'m',t:'A K-drama, manhwa or webtoon character',k:['w',R('k-drama|korean drama|south korean television|korean television|webtoon|manhwa|south korean drama|tvn|jtbc|naver')]},
{id:'wuxia',g:'m',t:'A wuxia, xianxia, donghua or manhua character',k:['w',R('wuxia|xianxia|xuanhuan|cultivation|donghua|manhua|chinese animation|chinese web novel|jin yong|gu long|journey to the west')]},
{id:'lightnovel',g:'m',t:'A light novel character',k:['w',R('light novel|light novels|ranobe|web novel')]},
{id:'finalfantasy',g:'world',t:'A Final Fantasy character',k:['w',R('final fantasy')]},
{id:'kingdomhearts',g:'world',t:'A Kingdom Hearts character',k:['w',R('kingdom hearts')]},
{id:'mortalkombat',g:'world',t:'A Mortal Kombat character',k:['w',R('mortal kombat')]},
{id:'streetfighter',g:'world',t:'A Street Fighter character',k:['w',R('street fighter')]},
{id:'tekken',g:'world',t:'A Tekken character',k:['w',R('tekken')]},
{id:'heroshooter',g:'world',t:'An Overwatch, Valorant or Apex Legends character',k:['w',R('overwatch|valorant|apex legends')]},
{id:'lol',g:'world',t:'A League of Legends, Arcane or Dota character',k:['w',R('league of legends|arcane \\(tv series\\)|arcane|dota|teamfight tactics|legends of runeterra|valoran')]},
{id:'tmnt',g:'world',t:'A Teenage Mutant Ninja Turtles character',k:['w',R('teenage mutant ninja turtles|tmnt|ninja turtles')]},
{id:'scooby',g:'world',t:'A Scooby-Doo character',k:['w',R('scooby-doo|scooby doo')]},
{id:'spongebob',g:'world',t:'A SpongeBob SquarePants character',k:['w',R('spongebob')]},
{id:'seth',g:'world',t:'A Family Guy or American Dad character',k:['w',R('family guy|american dad|the cleveland show')]},
{id:'southpark',g:'world',t:'A South Park character',k:['w',R('south park')]},
{id:'futurama',g:'world',t:'A Futurama character',k:['w',R('futurama')]},
{id:'adventuretime',g:'world',t:'An Adventure Time character',k:['w',R('adventure time')]},
{id:'disneytv',g:'world',t:'A Gravity Falls, Owl House or Amphibia character',k:['w',R('gravity falls|the owl house|amphibia')]},
{id:'narnia',g:'world',t:'A Narnia character',k:['w',R('narnia|the lion, the witch and the wardrobe|prince caspian|the voyage of the dawn treader|the silver chair|the horse and his boy|the magician\'s nephew|the last battle|c\\. s\\. lewis')]},
{id:'riordan',g:'world',t:'A Percy Jackson (Rick Riordan) character',k:['w',R('percy jackson|heroes of olympus|camp half-blood|trials of apollo|kane chronicles|magnus chase|rick riordan')]},
{id:'hungergames',g:'world',t:'A Hunger Games character',k:['w',R('hunger games|catching fire|mockingjay|the ballad of songbirds and snakes|sunrise on the reaping')]},
{id:'witcher',g:'world',t:'A Witcher character',k:['w',R('witcher|wiedźmin|andrzej sapkowski')]},
{id:'bethesda',g:'world',t:'An Elder Scrolls or Fallout character',k:['w',R('elder scrolls|skyrim|morrowind|oblivion \\(video game\\)|fallout [1-4]|fallout 76|fallout: new vegas|fallout \\((video game|series|tv series)\\)|fallout shelter|fallout tactics')]},
{id:'gta',g:'world',t:'A Grand Theft Auto or Red Dead character',k:['w',R('grand theft auto|red dead')]},
{id:'chainsawman',g:'world',t:'A Chainsaw Man character',k:['w',R('chainsaw man')]},
{id:'eva',g:'world',t:'A Neon Genesis Evangelion character',k:['w',R('evangelion')]},
{id:'fma',g:'world',t:'A Fullmetal Alchemist character',k:['w',R('fullmetal alchemist')]},
{id:'opm',g:'world',t:'A One-Punch Man or Mob Psycho 100 character',k:['w',R('one-punch man|one punch man|onepunch-man|mob psycho')]},
{id:'seuss',g:'world',t:'A Dr. Seuss character',k:['w',R('dr\\.? seuss|the cat in the hat|how the grinch stole christmas|the lorax|horton hears a who|horton hatches the egg|green eggs and ham|oh, the places you\'ll go')]},
{id:'austen',g:'world',t:'A Jane Austen or Brontë sisters character',k:['w',R('jane austen|pride and prejudice|sense and sensibility|mansfield park|northanger abbey|brontë|bronte|jane eyre|wuthering heights|the tenant of wildfell hall|agnes grey|villette')]},
{id:'bible',g:'genre',t:'A figure from the Bible',k:['i',R('biblical|bible|old testament|new testament|book of genesis|book of exodus|hebrew bible|gospel of')]},
{id:'egyptmyth',g:'genre',t:'A figure from Egyptian mythology',k:['i',R('egyptian mythology|egyptian god|egyptian goddess|egyptian deity|ancient egyptian (god|goddess|deity|religion)')]},
{id:'japanmyth',g:'genre',t:'A figure from Japanese mythology or folklore (yōkai, kami…)',k:['i',R('japanese mythology|japanese folklore|japanese legend|yōkai|yokai|shinto (god|goddess|deity|kami)|kami in|japanese deity|japanese god|japanese goddess|japanese folk tale|japanese fairy tale')]},
{id:'chinamyth',g:'genre',t:'A figure from Chinese mythology or folklore',k:['i',R('chinese mythology|chinese folklore|chinese legend|chinese god|chinese goddess|chinese deity|taoist (god|deity|immortal)|journey to the west|investiture of the gods|fengshen')]},
{id:'celticmyth',g:'genre',t:'A figure from Irish, Welsh or Celtic mythology',k:['i',R('irish mythology|celtic mythology|welsh mythology|scottish mythology|scottish folklore|irish folklore|mabinogion|ulster cycle|fenian cycle|mythological cycle|tuatha dé danann|tuatha de danann|gaelic')]},
{id:'hindumyth',g:'genre',t:'A figure from Hindu mythology',k:['i',R('hindu mythology|hindu god|hindu goddess|hindu deity|ramayana|mahabharata|puranas|vedic|hinduism')]}
);
/*LIVE{*/// The store builder's fuller patterns for the trait questions: more wordings, and guards against look-alikes
// ("blind rage", "prison guard", "his late father"). The game keeps the short ones above (its one-line description
// shortcut): every stored character's answers were already worked out with these. s: also reads the later sentences about them.
{const PX={twin:Rc('twin(?!s| (?:sons|daughters|children|babies|girls|boys|tails?|blades?|swords?|pistols?|guns?|towers?|cities|engines?|peaks|beds?|moons?|suns?|braids?|buns|ponytails?|drills|kingdoms))|(?<!(?:of|including|and|with|raising|raised|has|had|have|to|adopted) (?:the |two |a pair of |his |her |their |young )?)twins(?! [A-Z])|identical twin|twin brother|twin sister|twin-brother|twin-sister'),
 reporter:R('reporter|journalist|news anchor|newspaper|newscaster|photojournalist|columnist|editor-in-chief|tabloid|news reporter|anchorman|anchorwoman|correspondent|press photographer|paparazz[io]'),
 widow:Rc('widow|widows|widower|(?<!(?:mother|father|aunt|uncle|grandmother|grandfather|sister|brother|niece|nephew)(?:,| is| was)? (?:a |the )?)widow|widowed(?! (?:mother|father|aunt|uncle|grandmother|grandfather|sister|brother|daughter|son|niece|nephew))|late (?:wife|husband)|(?:his|her) late (?:wife|husband|spouse)|(?:his|her) (?:wife|husband|spouse)(?: \\w+){0,2} (?:died|dies|passed away|was killed|is killed|was murdered|is murdered)|death of (?:his|her) (?:wife|husband|spouse)|lost (?:his|her) (?:wife|husband|spouse)'),
 snake:Rc('snake|serpent|cobra|python|viper|naga|boa constrictor|basilisk|anaconda|rattlesnake|sea serpent|serpentine creature'),
 wolf:Rc('wolf|wolves|she-wolf|fox|foxes|vixen|kitsune|coyote|jackal|nine-tailed fox|wolfdog|wolf-dog|direwolf|dire wolf|fennec|half-wolf|part wolf|wolf hybrid'),
 farmanimal:Rc('pig|piglet|hog|warthog|boar|swine|sow|cow|bull|ox|oxen|sheep|lamb|ewe|ram|goat|calf|heifer|cattle|billy goat|porcine|bovine'),
 mermaid:Rc('mermaid|merman|mermen|merfolk|merpeople|merperson|sea nymph|half-fish|fish-tailed|fishtailed'),
 flyer:R('can fly|able to fly|ability to fly|power of flight|powers of flight|flying ability|levitat\\w*|winged|has wings|sprouts wings|grows wings|flight(?= \\()|(?:learns?|learned|learnt|uses?|used|allows? (?:him|her|it|them)|allowing (?:him|her|it|them)) to fly|(?:powers?|abilit(?:y|ies)|capable of|superhuman|including|such as|gift of)\\b[^.;]{0,80}?\\bflight|flight(?:,| and) (?:super|invulnerab|strength|speed|heat|x-ray|energy|telepath|telekines|enhanced|healing)|(?:he|she|it|they|who|which|that) (?:can |could |is able to |also |often |even )*(?:fly|flies|flew)(?! (?:a|an|the|his|her|their|planes?|jets?|aircraft|ships?|spaceships?|helicopters?|kites?|missions?|to|for|with|in|on|aboard|economy|home|back|away|off)\\b)|flying[- ](?:elephant|horse|pig|monkey|squirrel|reindeer|creature|beast|reptile|dinosaur|serpent|snake|demon|spirit|ghost|ability|abilities|power|powers|superhero|hero|robot|alien|type|fairy|nanny|boy|girl)|(?:feathered|angelic|bat-like|bird-like|dragon-like|insect-like|metal|mechanical|large|giant|huge) wings|(?:his|her|its) (?:own )?wings|fl(?:ies|ew|ying) through the (?:air|sky|skies)|soar(?:s|ed|ing)? (?:through|into|across) the (?:air|sky|skies)'),
 secretid:R('secret identity|secret identities|alter ego|alter-ego|civilian identity|dual identity|double life|masked vigilante|costumed identity|hidden identity|double identity|(?:conceals|hides|keeps) (?:his|her|their) (?:true |real )?identity|identity (?:a )?secret|mild-mannered|by day (?:and|,)|secretly (?:the|a|an) (?:masked|costumed|super)'),
 eyepatch:R('eyepatch|eye patch|eye-patch|one-eyed|one eyed|one eye|single eye|lost (?:his|her|an|one|the sight in (?:his|her|one)) (?:left |right )?eye|missing (?:an|one|his|her) (?:left |right )?eye|blind in one eye|patch over (?:his|her|one) eye|(?:artificial|magical|glass|mechanical|false|prosthetic|cybernetic) eye|eye (?:was |is )?(?:gouged|plucked|torn|cut) out'),
 dies:R('(?:he|she) (?:is|was|gets|got|being) (?:\\w+ )?(?:killed|executed|beheaded|decapitated|slain|assassinated|poisoned|murdered|hanged|devoured|eaten alive|shot dead|stabbed to death|burned at the stake)|killed off|(?:he|she) (?:later |eventually |ultimately |tragically |finally |soon )?(?:dies|died|perishes|perished)|sacrific\\w* (?:himself|herself|themselves|his life|her life)|(?:his|her) (?:own )?(?:death|execution|beheading|assassination|murder|suicide|demise) (?:in|at|during|by|was|is|came|comes)|(?:his|her) (?:untimely|tragic|eventual) (?:death|demise)|death scene|dies at the end|dies in the|(?:takes|took|taking) (?:his|her) own life|commits suicide|committed suicide|kills (?:himself|herself)|killed (?:himself|herself)|mortally wounded|fatally wounded|status: (?:deceased|dead|killed|died)|(?:homicide|suicide|capital punishment|decapitation|killed in action)(?= \\()'),
 revived:R('(?:is|was|gets|got|being) (?:later |eventually |soon |also |then )?(?:resurrected|revived|reanimated|brought back)|brought back to life|(?:came|comes|returns?|returned) (?:back )?from (?:the dead|death|the grave)|came back to life|comes back to life|returns? to life|returned to life|restored to life|reanimated|raised from the dead|ris(?:es|en)? from the dead|rose from the dead|resurrection|wished back|revived (?:by|after|as|with)|lazarus pits?|(?:killed|dies|died) (?:in )?(?:almost |nearly )?every episode|cheats? death'),
 timetravel:R('time travel\\w*|time-travel\\w*|travels? (?:back )?(?:through|in) time|travel(?:l?ed|s)? (?:back )?to the past|travelled back in time|traveled back in time|time machine|from the future|time traveller|time traveler|from an alternate future|from (?:a|an|the) (?:dystopian |post-apocalyptic |alternate )?future|time-displaced|time portal|time lord'),
 hacker:R('hacker|hacking|programmer|computer expert|computer genius|computer whiz|coder|software engineer|netrunner|computer scientist|tech genius|tech expert|technical analyst|computer analyst|computer specialist|cyber ?criminal|hacks into'),
 madsci:/\b(?:mad scientists?|evil scientists?|evil genius|crazed scientists?|insane scientists?|scientist villains?|villainous scientists?|(?:mad|evil|crazed|insane|deranged|megalomaniac\w*|amoral|unethical|twisted) (?:geneticist|roboticist|inventor|biologist|chemist|doctor|professor|genius)s?)\b|^(?=[\s\S]*\b(?:scientist|roboticist|geneticist|biochemist|chemist|physicist|biologist|inventor|engineer)s?\b)(?=[\s\S]*(?:\b(?:main|primary|recurring|central|chief|principal) (?:villain|antagonist)|\bsupervillains?\b|\bvillains? \(|(?:^|; )(?:\w+ )?villains\b|\barch-?(?:enemy|nemesis)\b))/i,
 mentor:R('serves as (?:a |the )?mentor|(?:is|was|becomes|became) (?:a |the |his |her )?mentor|mentor (?:to|of|and)|mentor figure|(?<!(?:his|her|their|whose|of|and|two|many|former) )mentors (?!and|or)\\w+|mentored (?!by)\\w+|mentor(?= \\()|sensei (?:to|of)|(?:his|her|their) (?:students|pupils|apprentices|disciples)|takes (?:him|her) (?:in )?as (?:his|her) (?:apprentice|student|pupil|disciple)|teacher and mentor|(?:he|she|who) (?:later |also |eventually |then )?(?:trains|trained|teaches|taught|tutors|tutored|coaches|coached) (?!(?:as|at|in|under|with|for|to|hard|himself|herself|alongside|pok[eé]mon|dogs|horses|animals|dragons|monsters|beasts|soldiers|troops)\\b)\\w+|martial arts (?:teacher|master|instructor)|(?:kung fu|karate) master|trainer of heroes|hero trainer|spiritual (?:guide|adviser|advisor) (?:to|of)'),
 scar:Rc('scar|scars|scarring|facial scar|(?<!(?:emotionally|psychologically|mentally|deeply) )scarred(?! by (?:the|his|her|their) (?:death|loss|experience|events?|trauma|memor\\w+|childhood|past|war))|disfigured|disfigurement|facial burns|(?:burned|burnt|scalded) (?:half of )?(?:his|her) face|face (?:was |is )?(?:badly |severely |hideously |horribly )?(?:burned|burnt|disfigured)'),
 blinddeaf:R('blind(?! (?:rage|fury|loyalty|faith|obedience|devotion|ambition|spot|date|eye|trust|hatred|love|panic|side|alley|corner|luck|spots))|blindness|deaf(?! to)|deafness|lost (?:his|her|their) (?:sight|eyesight|hearing|vision)|visually impaired|hearing impaired|cannot see|sightless|eyeless|born blind|mute(?! (?:button|point|swan))|muteness|sign language'),
 prosthetic:R('prosthetic|prosthesis|cybernetic (?:arm|leg|limb|hand)|mechanical (?:arm|leg|hand|limb)|artificial (?:arm|leg|limb|hand)|automail|robotic (?:arm|leg|hand|limb)|metal (?:arm|leg|hand)|(?:golden|silver|steel|wooden) (?:hand|arm|leg)|hook (?:for a|in place of (?:his|her)) hand|hook hand|peg leg|wooden leg|bionic (?:arm|leg|hand)|replacement (?:arm|leg|hand|limb)'),
 clone:Rc('clone|clones|cloned|cloning|doppelg[aä]nger|evil twin|duplicate of|evil counterpart|mirror version|copy of (?:him|her)|genetic (?:copy|duplicate|replica)|created from the (?:dna|DNA|cells|genetic material) of'),
 halfhuman:R('half-human|half human|half-demon|half demon|half-elf|half elf|half-elven|half elven|peredhel|half-vampire|half vampire|demigod|demigoddess|hybrid|half-dragon|half-saiyan|half-alien|half-fairy|dhampir|half-orc|half-angel|half-giant|half-breed|half-yokai|half-youkai|half-wolf|half-beast|half-animal|half-fish|half-man|part-human|part human|centaur|minotaur|satyr|faun|nephilim|cambion|species: [a-z]+-human'),
 sidekick:R('sidekick|right-hand man|right hand man|loyal companion|faithful companion|trusty companion|best friend and companion|animal companion|serves as (?:\\w+\\W?s |the |a |an )?(?:loyal |faithful |trusty )?(?:companion|sidekick|partner)'),
 antihero:R('anti-hero|antihero|anti-heroine|antiheroine|reformed villain|former villain|redeemed|redemption|redeems (?:himself|herself)|turns good|reformed|becomes an ally|changed sides|switched sides|morally (?:ambiguous|grey|gray|complex)|ambiguous morality'),
 traitor:Rc('traitor|betray\\w*|turncoat|double agent|defect\\w* to|treacher\\w*|backstab\\w*|mole within|spy within|double-cross\\w*|sells out|sold out (?:his|her|their)'),
 prisoner:Rc('prison(?! (?:guard|warden|officer|doctor|chaplain|psychiatrist|governor|director))|imprisoned|incarcerated|inmate|prisoner|convict|convicted|jailed|in jail|escaped from (?:prison|jail)|serving a (?:life )?sentence|death row|penitentiary|locked up|life sentence|sentenced to'),
 rich:R('billionaire|millionaire|multimillionaire|wealthy|heiress|heir to (?:a|the|his|her) (?:fortune|company|business|empire|family business)|aristocrat\\w*|nobleman|noblewoman|socialite|tycoon|rich (?:family|girl|boy|man|woman|kid)|old money|family fortune|vast fortune|noble (?:family|clan|house|families|clans|houses|lineage)|nobility|head of the \\w+ (?:clan|noble house)'),
 skeleton:Rc('skeleton|skeletal|skull-faced|skull head|living bones|calavera|made of bones|bony undead'),
 slime:Rc('slime|blob|goo|amoeba|jelly creature|gelatinous|ooze|amorphous|protoplasm\\w*|jelly-like|slimy creature'),
 goblin:Rc('goblin|goblins|orc|orcs|ogre|ogress|troll|trolls|kobold|gremlin|hobgoblin|uruk-hai'),
 plant:R('sentient plant|living plant|plant creature|plant-like|plant monster|plant-based|anthropomorphic (?:plant|tree|flower|vegetable|fruit|mushroom)|talking (?:tree|flower|plant|vegetable)|tree spirit|tree-like|ent|ents|treant|dryad|mushroom|fungus|fungi|cactus|houseplant|vegetable|seedling|man-eating plant|carnivorous plant|venus flytrap|vegetable matter|plant matter|plant elemental|(?:composed|made) of (?:swamp )?(?:vegetation|plants|plant matter)|swamp monster'),
 object:R('anthropomorphic (?:object|car|vehicle|train|locomotive|engine|plane|truck|food|teapot|clock|candlestick)|sentient (?:object|car|vehicle|train|machine|computer)|living (?:object|toy|car|vehicle|train)|talking (?:car|train|teapot|candlestick|clock|chair|lamp|vehicle|engine|truck|plane)|tank engine|race car|racecar|teapot|candlestick|mantel clock|anthropomorphic tow truck|(?:artificially )?intelligent (?:car|vehicle|automobile)|(?:possessed|haunted|demonic|killer|evil|self-aware|self-driving) (?:car|automobile|vehicle|truck)|(?:car|vehicle|automobile) with a (?:mind|will|personality) of its own'),
 healer:R('nurse|healer|medic|healing magic|cleric|medical ninja|medic-nin|white mage|paramedic|field medic|combat medic|apothecary|herbalist|physician|heals (?:others|the wounded|people|allies|injuries|wounds)|healing (?:powers?|abilit\\w+|arts|techniques?|jutsu|spells?|magic|ninjutsu)|medical ninjutsu'),
 bodyguard:R('bodyguard|body guard|royal guard|imperial guard|palace guard|guardsman|guardswoman|personal guard|protector of the|praetorian|knight of the royal|kingsguard|queensguard|sworn shield|sworn sword|protects (?:his|her) (?:master|mistress|young master|lord|lady|king|queen|prince|princess)'),
 hunter:R('demon hunter|member of the demon slayer corps|demon slayer corps member|demon slayer corps|vampire hunter|vampire slayer|monster hunter|monster slayer|witch hunter|witcher|exorcist|ghost hunter|ghostbuster|devil hunter|undead hunter|hunts (?:down )?(?:monsters|demons|vampires|ghosts|witches|the undead|supernatural)|slayer of (?:demons|vampires|monsters|the undead)|(?:kills|slays|hunts) (?:vampires|demons|monsters|the undead)|demon-slaying|vampire-hunting|monster-hunting|the slayer'),
 dancer:Rc('dancer|dancers|ballerina|ballet|dancing|danseuse|showgirl|belly dancer|breakdancer|danc(?:es|ed) (?:ballet|professionally|for a living)|choreograph\\w+|tap dancer|ballroom|can-can|cabaret (?:dancer|performer|star)|exotic dancer|go-go dancer|dance (?:instructor|teacher|student|troupe|company)'),
 gambler:R('gambler|gambling|gambles|casino|card shark|card sharp|cardsharp|card master|poker player|poker|blackjack|roulette|high roller|bookmaker|bookie')};for(const p of P)if(PX[p.id]){p.k=[p.k[0],PX[p.id],...p.k.slice(2)];p.s=1}}/*}LIVE*/
// Retired questions: still in P (past days in the archive point at them by position), never dealt again.
const OFF=new Set(['long','90s','2010s','y1930','y1940','y1960','y1970','y1980','y2000','y2020',
 'fromQ884','fromQ148','fromQ16','fromQ159','fromQ29','fromQ668','fromQ155','fromQ96','fromQ408','fromQ27','fromQ79','fromQ34','fromQ36','fromQ55','fromQ31']);for(const p of P)if(OFF.has(p.id))p.off=1; // single decades; countries too hard on their own (now grouped)


// ===== Wikidata / Wikipedia / Fandom =====
const API='https://www.wikidata.org/w/api.php?format=json&origin=*&',SQ='https://query.wikidata.org/sparql?format=json&query=',
sleep=m=>new Promise(r=>setTimeout(r,m)),
get=async(u,ms=12e3,n=2)=>{for(let i=0;;i++){const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);
 try{const r=await fetch(u,{signal:a.signal});if(r.ok)return await r.json();if(i>=n||r.status<429)throw Error(r.status)}
 catch(e){if(i>=n)throw e}finally{clearTimeout(t)}await sleep(800*(i+1))}},
sq=(q,ms=5e3)=>get(SQ+encodeURIComponent(q),ms,0),
ents=async(ids,props,more='')=>ids.length?(await get(API+`action=wbgetentities&languages=en&props=${props}&ids=${ids.join('|')}${more}`,8e3,2)).entities||{}:{},
id=u=>u.split('/').pop(),
// edit distance, and "a couple of typos away" (Pikachoo/Pikachu, Woodie/Woody)
lev=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]==b[j-1]?0:1));p=t}}return d[b.length]},
near=(x,y)=>{const a=norm(x),b=norm(y);return!!a&&!!b&&lev(a,b)<=Math.max(1,Math.ceil(Math.min(a.length,b.length)/4))},
norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,''),
NOTWP=/^(commons|species|wikidata|meta|mediawiki|sources|outreach|wikimania|incubator)wiki$/,
fameOf=e=>Object.keys(e.sitelinks||{}).filter(k=>/wiki$/.test(k)&&!NOTWP.test(k)).length;

function ed(a,b){const m=a.length,n=b.length;let o=[],q=[...Array(n+1).keys()]; // edit distance; swapped letters count as one slip
 for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++){c[j]=Math.min(q[j]+1,c[j-1]+1,q[j-1]+(a[i-1]!=b[j-1]));
  if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])c[j]=Math.min(c[j],o[j-2]+1)}o=q;q=c}
 return 1-q[n]/Math.max(m,n,1)}
// How close is what they typed to a name? Forgiving: whole name, best word-by-word match, and with spaces ignored.
function sim(a,b){a=norm(a);b=norm(b);if(!a||!b)return 0;if(a==b)return 1;
 const aw=a.split(' '),bw=b.split(' '),words=aw.reduce((s,x)=>s+Math.max(...bw.map((y,j)=>ed(x,y)-(j&&aw.length<2?.03:0))),0)/aw.length;
 return Math.max(ed(a,b),b.startsWith(a)?.9:bw.includes(a)?.88:0,words*.95,ed(a.replace(/ /g,''),b.replace(/ /g,''))*.98)}

/*LIVE{*/// Who could they mean? Name/alias search, plus character-only searches (exact and typo-tolerant), all at once.
const CF=' haswbstatement:'+'95074 15632617 1569167 80447738 87576284 15773317 15773347 3658341 1114461 15711870 3542731 386208 3375722 18327510 27921916 20643955'.split(' ').map(q=>'P31=Q'+q).join('|'),
 fail=o=>()=>(o.bad++,[]);
async function candidates(text,hint){
 // Tier 1 (most guesses): an exact search, a name/alias search and, with a series, name + series. Only if none of
 // these finds that exact name do the fuzzy, prefix and "did you mean" searches run, so a normal guess costs 2-3 requests.
 const o={bad:0},cirrus=q=>get(API+'action=query&list=search&srnamespace=0&srlimit=15&srsearch='+encodeURIComponent(q),6e3,1).then(j=>j.query.search.map(s=>s.title)).catch(fail(o)),
  w=text.split(/\s+/).map(w=>w.replace(/[~"*]/g,'')).filter(Boolean),
  wb=t=>get(API+'action=wbsearchentities&type=item&language=en&uselang=en&limit=30&search='+encodeURIComponent(t),6e3,1)
   .then(j=>{const s=j.search||[];return{ids:s.map(x=>x.id),exact:s.some(x=>norm(x.match?.text||x.label||'')==norm(t))}}).catch(()=>(o.bad++,{ids:[],exact:false}));
 const [a,b,h]=await Promise.all([cirrus(w.join(' ')+CF),wb(text),hint?Promise.all([cirrus(w.join(' ')+' '+hint+CF),cirrus(w[0]+' '+hint+CF)]).then(x=>x.flat()):[]]);
 let more=[[],[],[],[[],[]]];
 if(hint||!(b.exact&&a.length)){ // with a series named, an exact namesake may be from elsewhere: keep looking ("Woodie (Toy Story)")
  // Tier 2: spelling slips. Wikipedia's "did you mean" fixes badly mangled ones.
  const fq=hint?text+' '+hint:text, // with the series, "woodie toy story" -> "woody toy story"
   fix=get('https://en.wikipedia.org/w/api.php?action=query&list=search&srinfo=suggestion&srlimit=1&format=json&origin=*&srsearch='+encodeURIComponent(fq),6e3,0)
   .then(j=>j.query.searchinfo?.suggestion).catch(()=>0).then(s=>s&&norm(s)!=norm(fq)?Promise.all([cirrus(s+CF),hint?cirrus(s.split(' ').slice(0,w.length).join(' ')+CF):wb(s).then(x=>x.ids)]):[[],[]]);
  more=await Promise.all([cirrus(w.map(x=>x+'~').join(' ')+CF),
   w.length>1?cirrus(w.map(x=>x+'~').join(' OR ')+CF):[], // any one word right is enough
   cirrus(w.filter(x=>x.length>2).map(x=>x.slice(0,Math.max(3,Math.ceil(x.length*.6)))+'*').join(' ')+CF), // start of each word
   fix])}
 const sure=new Set([...a,...more[0],...more[1],...more[2],...more[3][0],...h]);
 return{ids:[...new Set([a[0],b.ids[0],h[0],more[0][0],...a,...b.ids,...h,...more.flat(2)].filter(Boolean))].slice(0,50),sure,bad:o.bad}}/*}LIVE*/

const CH=/fictional|character|protagonist|antagonist|villain|mascot|pok[eé]mon|digimon|mytholog|myth\b|deity|\bgod(dess)?\b|demigod|legendary|folklore|titaness/i, // myths and legends count (Zeus, Thor, King Arthur)
 REAL=/\b(1[0-9]{3}|20[0-2][0-9])\b|\b(born|singer|songwriter|actor|actress|politician|footballer|player|rapper|musician|businessman|businesswoman|entrepreneur|writer|author|president|emperor|monarch|youtuber|streamer|comedian|director|painter|scientist|military leader|athlete|presenter|influencer)\b/i,NOTCH=/\b(one|part) of the [\w' ]*tales\b|\b(vocal |musical |music )?ensemble\b|\bchoir\b|\b(rock |pop |boy |girl )?band from\b|^(an? |the )?(\d{4} )?(short story|poem|novel|play|song|album|single|tale)\b|\b(actor|actress|voice actor|portray\w*|cosplay\w*|singer|politician|footballer|wrestler|list of|disambiguation)\b|\b(z-move|g-max move|max move|signature move|special move|finishing move|pok[eé]mon move|move|attack|technique|ability|spell|item|weapon|type)( (in|of|from|used|that)\b|$)/i; // also moves, items and abilities (Bloom Doom is an attack)
/*LIVE{*/// Rank by name, then check only the closest few: one tiny query each, all at once.
const ask=(c,p)=>{const q=`ASK{${p.q.replace(/\?c\b/g,'wd:'+c.id)}}`; // one retry with a longer wait: a slow moment isn't a "no"
 return sq(q).catch(()=>sleep(800).then(()=>sq(q,9e3))).then(j=>j.boolean)};/*}LIVE*/
// "Temari Nara from Naruto", "Haku (Spirited Away)", "Luna - Harry Potter", "Ash, Pokemon": name plus where they're from.
const SPLIT=/^(.+?)\s*(?:\(([^)]+)\)|\sfrom\s+(.+)|\s[-–—|\/]\s*(.+)|,\s*(.+))\s*$/i;
function splitHint(t){const m=t.trim().match(SPLIT);return m&&m[1].length>1?{name:m[1],hint:(m[2]||m[3]||m[4]||m[5]).trim()}:{name:t,hint:''}}
// Does this character come from the work they named? Checks the description, Wikipedia title and aliases, forgiving small typos.
const part=(a,b)=>{a=norm(a).split(' ');b=norm(b).split(' ');const[x,y]=a.length<b.length?[a,b]:[b,a];return!!x[0]&&x.every(w=>y.includes(w))};
// What the player called them, for the name questions: a name of theirs as typed (whole: c.part=0), or their family or given
// name alone, or the name family-name first ("Harribel", "Potter", "Uzumaki Naruto": c.part=1). A slip is credited as the
// real name it was ("Harribell" -> Harribel), and a spelling variant earns nothing of its own ("Coby" -> Koby, "Cirby" -> Kirby).
const called=(text,c)=>{const k=norm(text),N=norm(c.name),fs=[];
 for(const a of[c.name,...(c.alias||[])].filter(Boolean)){const w=norm(a).split(' ');if(norm(a)!=N&&near(a,c.name))continue;fs.push([a,0]);
  for(let i=1;i<w.length;i++)fs.push([w.slice(0,i).join(' '),1],[w.slice(i).join(' '),1],[[...w.slice(i),...w.slice(0,i)].join(' '),1])}
 const ok=fs.filter(f=>!f[1]||f[0].replace(/[^\p{L}\p{N}]/gu,'').length>1),x=ok.find(f=>!f[1]&&norm(f[0])==k)||ok.find(f=>norm(f[0])==k)||
  ok.filter(f=>near(k,f[0])).sort((a,b)=>lev(k,norm(a[0]))-lev(k,norm(b[0]))||a[1]-b[1])[0];
 c.said=x?!x[1]&&/^the\s/i.test(x[0])&&!/^the\s/i.test(text.trim())?x[0].replace(/^the\s+/i,''):x[0]:c.name;c.part=x?x[1]:0}; // "Joker" is what they called The Joker (norm() ignores a leading "the")
// The works a character comes from, as titles: their description ("from the 2012 film Ted" -> "Ted"),
// Wikipedia's (disambiguation), the works Wikidata links them to, and AniList's titles.
const WK=/^(?:the |an? )?(?:\d{4} )?(?:(?:american|british|english|japanese|french|korean|chinese|canadian|animated|computer-animated|live-action|stop-motion|television|tv|web|video ?game|comic|novel|book|film|movie|anime|manga|cartoon|children's|science fiction|fantasy|horror|comedy|sitcom|drama|soap opera|musical|media|game|series|franchise|play|short|story)\s+)*(?:(?:series|franchise|universe|film|book|novel|manga|anime|game) (?:of |called )?)?/i;
function titles(c){const t=[...(c.works||[]),...(c.w||[])],d=c.desc||'',m=d.match(/\b(?:from|in|of|on)\s+(.+)$/i);
 if(m)t.push(m[1].replace(WK,'').replace(/\s+(?:series|franchise|universe|stories|books|films|saga|anime|manga)$/i,''));
 const k=d.match(/^(.+?) (?:main |supporting |recurring |playable )?(?:character|protagonist|antagonist|villain)s?$/i);
 if(k)t.push(k[1].replace(/\s+(?:animated |television |tv |video )?(?:series|film|franchise|game|anime|manga|comic)$/i,''));
 const w=(c.wp||'').match(/\(([^)]+)\)/);if(w)t.push(w[1]);
 return t.map(norm).filter(Boolean)}
// Did they name the right work? 1 = a whole title matches ("Ted" is the film Ted); .5 = only words in it ("Ted" is in "Bill & Ted").
function hintFit(c,h){const hn=norm(h||'');if(!hn)return 0;const ts=titles(c);
 if([c.name,...(c.alias||[])].some(x=>norm(x||'')==hn))return 1; // "Flash (Barry Allen)": the bracket is their other name
 if(ts.some(x=>x==hn||ed(x,hn)>=.8||x.replace(/ /g,'')==hn.replace(/ /g,'')))return 1;
 const d=' '+[...ts,norm(c.desc||'')].join(' ')+' ',hw=hn.split(' ').filter(x=>x.length>1);
 return hw.length&&hw.every(x=>d.includes(' '+x+' ')||x.length>4&&d.split(' ').some(y=>ed(x,y)>.8))?.5:0}
/*LIVE{*/// Which works are these characters in? One small query, only when the player named a work.
const worksOf=(ids,ms=6e3)=>ids.length?sq(`SELECT ?c (GROUP_CONCAT(DISTINCT ?l;separator="|") AS ?ls) WHERE{VALUES ?c {${ids.map(i=>'wd:'+i).join(' ')}}
 ?c wdt:P1441|wdt:P4584|wdt:P8345|wdt:P1080|wdt:P179|wdt:P361 ?w . ?w rdfs:label ?l FILTER(LANG(?l)="en")}GROUP BY ?c`,ms)
 .then(j=>Object.fromEntries(j.results.bindings.map(b=>[id(b.c.value),b.ls.value.split('|')]))).catch(()=>({})):{};
const PREF={'red hood':'Q1087546'};/*}LIVE*/
async function identify(text,p,whole,again){
 const full=text,{name,hint}=whole?{name:text,hint:''}:splitHint(text);if(hint)text=name;
 // The built-in store (store/, Krillion-style): every Wikidata character, with the questions they fit worked out in
 // advance. A name in it is recognised from two small files, no searching. Typos, series hints and namesakes too.
 if(!again){let cs=await storeFind(text,hint,p).catch(()=>null);if(cs&&!cs.length&&hint)cs=await storeFind(full,'',p).catch(()=>null); // "Name (Series)" with no such series: maybe the brackets are part of the name
  if(cs)return cs;throw Error('busy')} // [] = no such character; null = store unreachable: say so (and retry), never a slow online search
/*LIVE{*/ // Searches that failed (Wikidata busy) aren't "no such character": wait and retry once, then say we couldn't connect.
 let r=await candidates(text,hint);if(!r.ids.length&&r.bad){await sleep(1500);r=await candidates(text,hint);if(!r.ids.length&&r.bad){const f=await fdFind(text,hint).catch(()=>null);if(f&&f.ns>=.85)return[f];throw Error('busy')}} // Wikidata down: the fan wikis may still know them
 const{ids,sure}=r,e=ids.length?await ents(ids,'labels|descriptions|aliases|sitelinks').catch(()=>null):{};
 if(!e){const f=await fdFind(text,hint).catch(()=>null);if(f&&f.ns>=.85)return[f];throw Error('busy')} // Wikidata refused (rate limit): fan wikis, else retry later
 const all=ids.filter(i=>e[i]?.labels).map((i,n)=>{const x=e[i],c={id:i,name:x.labels.en?.value||Object.values(x.labels)[0]?.value||text,desc:x.descriptions?.en?.value||'',
   alias:(x.aliases?.en||[]).map(a=>a.value),wp:x.sitelinks?.enwiki?.title,fame:fameOf(x)};
  c.ok=(sure.has(i)||CH.test(c.desc))&&!NOTCH.test(c.desc); // a fictional character? (not a story, a choir…)
  c.ns=Math.max(sim(text,c.name),...c.alias.map(a=>sim(text,a)*.97),[c.name,...c.alias].some(a=>near(text,a))?.88:0); // how well the name matches (a couple of typos is still a match)
  // ties between same-name characters go to the one from a well-known franchise
  c.n=n;return c});
 // which works they're from: the store knows for the likeliest few at once; Wikidata's query fills in the rest if it's quick
 const top=hint?all.filter(c=>c.ok).sort((a,b)=>b.ns-a.ns).slice(0,6):[],
  [wk]=hint?await Promise.all([worksOf(all.filter(c=>c.ok).slice(0,40).map(c=>c.id),3e3),
   Promise.race([Promise.all(top.map(c=>storeRec(c.id).then(r=>{if(r)c.sw=r.w||[]}).catch(()=>0))),sleep(2500)])]):[{}];
 for(const c of all){c.works=wk[c.id]||c.sw||[];
  c.hf=hintFit(c,hint); // named the right work? that settles same-name and part-name ties
  if(c.hf&&[c.name,...c.alias].some(a=>part(text,a)))c.ns=Math.max(c.ns,.9); // "Temari Nara" for "Temari"
  c.rank=c.ns*2-c.n*.02+Math.log1p(c.fame)*.03+(fromFranchise(c.desc)?.08:0)+c.hf*1.2}
 let cs=all.filter(c=>c.ok).sort((a,b)=>b.rank-a.rank).slice(0,10);
 // Wikidata has no good match? Ask AniList, which has many anime and manga characters Wikidata lacks.
 if(!cs.length||cs[0].ns<.85||hint&&(cs[0].hf<1||cs[0].ns<.95)){ // also when they named a series and the name is only close
  const ap=alFind(text,hint);let f=await fdFind(text,hint).catch(()=>null);const a=f&&f.ns>=.95&&(!hint||f.hf>0)?null:await ap;
  if(!f&&!a&&!hint&&!(cs[0]?.ns>=.85))f=await fdFind(text,null,1).catch(()=>null); // nothing anywhere: try the second ring of big franchises // a sure fan-wiki find needn't wait for AniList
  for(const x of [f,a])if(x){if(hint&&x.hf>(cs[0]?.hf||0))x.ns=Math.max(x.ns,1),x.rank+=x.hf*1.2;if(!cs.length||!(cs[0].ns>=.95&&cs[0].hf>=.5)&&(hint||!(cs[0].ns>=.9&&cs[0].fame>=5))&&(x.ns>cs[0].ns&&(!hint||x.hf>0||cs[0].ns<.85)||x.hf>(cs[0].hf||0)))cs.unshift(x)}} // a find from the wrong series, or one that only repeats a solid Wikidata match, doesn't jump it // a find from the wrong series doesn't jump a good match
 // Shared code names: the character most people mean ("Red Hood" is Jason Todd, though the Joker once used it).
 const pf=!hint&&PREF[norm(text)],pi=pf&&cs.findIndex(c=>c.id==pf);if(pi>0)cs.unshift(...cs.splice(pi,1));
 // They named a series and nothing found so far is from it? English Wikipedia often has "Name (Series)" articles
 // (Napoleon (Animal Farm)) whose Wikidata item the searches above missed.
 if(hint&&!cs.some(c=>c.hf>0&&[c.name,...(c.alias||[])].some(a=>norm(a)==norm(text))&&c.ns>=.85)){const w=await get('https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=3&prop=pageprops&ppprop=wikibase_item&format=json&origin=*&gsrsearch='+encodeURIComponent(text+' '+hint),6e3,0).catch(()=>null),
   hits=Object.values(w?.query?.pages||{}).filter(g=>g.pageprops?.wikibase_item&&!/^(cultural depictions|depictions|list|lists|characters|timeline) (of|in)\b/i.test(g.title)&&sim(text,g.title.replace(/\s*\([^)]*\)$/,''))>=.85);
  if(hits.length){const x=await ents(hits.map(g=>g.pageprops.wikibase_item),'labels|descriptions|aliases|sitelinks').catch(()=>({}));
   for(const g of hits.reverse()){const i=g.pageprops.wikibase_item,e=x[i];if(!e)continue;
    const c={id:i,name:e.labels?.en?.value||text,desc:e.descriptions?.en?.value||'',alias:(e.aliases?.en||[]).map(a=>a.value),wp:g.title,fame:fameOf(e),ok:true,n:0};
    if(NOTCH.test(c.desc)||REAL.test(c.desc)&&!CH.test(c.desc))continue;
    const par=(g.title.match(/\(([^)]*)\)$/)||[])[1];c.ns=Math.max(sim(text,c.name),sim(text,g.title.replace(/\s*\([^)]*\)$/,'')));
    c.hf=par&&sim(norm(par),norm(hint))>=.8?1:Math.max(.5,hintFit(c,hint));c.rank=c.ns*2+c.hf;cs.unshift(c)}}}
 // Still nothing from their series? Minor characters often live only as a section of a "List of ... characters" article.
 if(hint&&!cs.some(c=>c.hf>0&&[c.name,...(c.alias||[])].some(a=>norm(a)==norm(text))&&c.ns>=.85)){const w=await get('https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=4&srprop=&format=json&origin=*&srsearch='+encodeURIComponent(`"${text}" ${hint} characters`),6e3,0).catch(()=>null),
   lists=(w?.query?.search||[]).map(x=>x.title).filter(t=>/^list of .*characters/i.test(t)).slice(0,2);
  for(const t of lists){const j=await get('https://en.wikipedia.org/w/api.php?action=parse&prop=sections&format=json&origin=*&page='+encodeURIComponent(t),6e3,0).catch(()=>null),
    sec=(j?.parse?.sections||[]).map(x=>({l:x.line.replace(/<[^>]+>/g,''),i:x.index})).find(x=>sim(text,x.l.replace(/\s*\([^)]*\)$/,''))>=.9);
   if(sec){const work=t.replace(/^list of /i,'').replace(/ characters.*$/i,'');
    cs.unshift({id:'WP:'+t+'#'+sec.l,name:sec.l.replace(/\s*\([^)]*\)$/,''),alias:[],desc:`fictional character from ${work}`,wp:'',wps:[t,sec.i],fame:0,ns:1,hf:Math.max(.5,hintFit({desc:'from '+work,works:[work]},hint)),rank:3,ok:true,al:1});break}}}
 // Last resort with a named work: a character who only appears in the work's own Wikipedia article (Januarie, in
 // Chaucer's "The Merchant's Tale"). Their name must appear there, capitalised, at least twice.
 if(hint&&!cs.some(c=>c.hf>=1&&[c.name,...(c.alias||[])].some(a=>norm(a)==norm(text))&&c.ns>=.85)&&/^\p{Lu}/u.test(text.trim())){ // a half match (the opera "The Canterbury Pilgrims" for "Canterbury Tales") doesn't stop itconst w=await get('https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&srprop=&format=json&origin=*&srsearch='+encodeURIComponent(hint),6e3,0).catch(()=>null),
   t=(w?.query?.search||[]).map(x=>x.title).find(x=>sim(norm(hint),norm(x.replace(/\s*\([^)]*\)$/,'')))>=.8);
  if(t){const j=await get('https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&origin=*&titles='+encodeURIComponent(t),6e3,0).catch(()=>null),
    body=Object.values(j?.query?.pages||{})[0]?.extract||'',nm=text.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),
    n=(body.match(new RegExp(`(^|[^\\p{L}])${nm}(?![\\p{L}])`,'gu'))||[]).length;
   if(n>=2)cs.unshift({id:'WP:'+t+'#'+text.trim(),name:text.trim(),alias:[],desc:`character in ${t}`,wp:t,fame:0,ns:1,hf:1,rank:3,ok:true,al:1})}}
 // The "from ..." part matched nothing and the name alone is weak? Maybe it was all one name: try it whole.
 if(hint&&!cs.some(c=>c.hf)&&!(cs[0]?.ns>=.85))return identify(full,p,1);
 // An exact real person beats a loose fictional match ("Taylor Swift" isn't "Tom Swift"): say so, so new players learn the rule.
 const real=all.filter(c=>!c.ok&&c.ns>=.95&&REAL.test(c.desc)).sort((a,b)=>b.rank-a.rank)[0];
 if(real&&(!cs.length||cs[0].ns<.85)||!cs.length){const o=[];o.real=real||all.sort((a,b)=>b.rank-a.rank).find(c=>c.ns>.85);return o}
 // Too far from what they typed to be a fair autocorrect ("Bloom Doom" is not Doctor Doom).
 // A couple of typos are fine ("Pikachoo"); a different name is not.
 // A fan-wiki find that fixed their spelling ("woodie" -> "Woody"): look the fixed name up again, as Wikidata may know it.
 if(!again&&cs[0]?.al&&norm(cs[0].name)!=norm(text)&&near(text,cs[0].name)){const r2=await identify(cs[0].name+(hint?` (${hint})`:''),p,0,1).catch(()=>[]);
  if(r2[0]&&!r2[0].al&&(hint?r2[0].hf>0:1))return r2}
 const typo=c=>[c.name,...(c.alias||[])].some(n=>near(text,n||''));
 // ...unless the extra words they typed are their series ("Spirited Away Chihiro").
 const xtra=c=>{const nm=norm(c.name),ws=norm(text).split(' ').filter(w=>!nm.includes(w)),d=norm(c.desc||'');return ws.length>0&&ws.length<norm(text).split(' ').length&&ws.every(w=>d.includes(w))};
 cs=cs.filter(c=>c.ns>=.85||typo(c)||c.hf>=.9&&c.ns>=.8||c.ns>=.4&&xtra(c));if(!cs.length)return[];
 // "Too smart": the name is really a famous real person (60+ Wikipedias), and what matched is a fictional version of them
 // (Family Guy's Hitler, Space Jam's Michael Jordan). It counts, but scores 0 under its own rank. Niche real people aren't affected.
 // A lone surname or first name is enough for the very famous (100+ Wikipedias): "Hitler", "Lincoln", "Einstein".
 const tok=c=>c.fame>=100&&norm(c.name).split(' ').includes(norm(text)),
  fc=all.filter(c=>(c.ns>=.95||tok(c))&&c.fame>=60).sort((a,b)=>b.fame-a.fame).slice(0,3),
  hum=await Promise.all(fc.map(c=>get(API+'action=wbgetclaims&property=P31&entity='+c.id,5e3,0).then(j=>(j.claims?.P31||[]).some(x=>x.mainsnak.datavalue?.value?.id=='Q5')).catch(()=>false))),
  famed=fc.find((c,i)=>hum[i]); // must really be a person, not a film called "Spider-Man"
 if(famed){const fn=[famed.name,...famed.alias,...tok(famed)?[text]:[]];
  // The real person themselves never counts, even if Wikidata files them as appearing in a work (Jesus, in the Bible).
  for(let i=cs.length-1;i>=0;i--)if(cs[i].id==famed.id)cs.splice(i,1);
  if(!cs.length){const o=[];o.real=famed;return o}
  // The fictional one must be marked on Wikidata as a fictional version of that person ("fictional analog of"),
  // or described as them ("Adolf Hitler as depicted in Family Guy"). Animal Farm's Napoleon (a pig) and Lincoln Loud aren't.
  const top=cs.filter(c=>c.ns>=.9&&!c.al).slice(0,3),an=await Promise.all(top.map(c=>get(API+'action=wbgetclaims&property=P1074&entity='+c.id,5e3,0)
   .then(j=>(j.claims?.P1074||[]).some(x=>x.mainsnak.datavalue?.value?.id==famed.id)).catch(()=>false)));
  top.forEach((c,i)=>{if(an[i]||new RegExp(`\\b${norm(famed.name)}\\b.{0,12}\\b(as depicted|as portrayed|in the|version)|(fictional|fictionali[sz]ed|cartoon|parody) (version|depiction|portrayal) of ${norm(famed.name)}`).test(norm(c.desc)))c.smart=famed.name})}
 // Name questions judge the name the player gave (or the closest of the character's names to it), not every alias:
 // "Rock Lee" isn't four letters or fewer just because he's also called "Lee".
 for(const c of cs)called(text,c)
 await Promise.race([Promise.all(cs.slice(0,6).map(c=>storeRec(c.id).then(r=>r&&withRec(c,r)).catch(()=>0))),sleep(1500)]); // stored answers for live finds too
 for(const c of cs.slice(0,1))if(p.q&&!c.al&&!c.Q)c.sfp=ask(c,p).then(v=>c.sf=v,()=>null); // start checks now, don't wait
 if(cs[0]&&(p.k||p.y||p.o))evidence(cs[0]).catch(()=>0); // warm up text evidence in the background
 // No farming duplicate entries of the same character (a film version, a comics version): they share the best-known one's fame.
 // Only when they look like the same character (their descriptions name the same work), not namesakes from elsewhere.
 const DW=c=>new Set(norm(c.desc||'').split(' ').filter(w=>w.length>3&&!/^(fictional|character|characters|from|with|that|series|film|films|novel|comic|comics|book|video|game|games|anime|manga|television|universe|franchise|appearing|created|main|protagonist|antagonist|version)$/.test(w))),
  same=(a,b)=>{const x=DW(a);return[...DW(b)].some(w=>x.has(w))};
 const fm=cs.map(c=>Math.max(c.fame||0,...cs.filter(o=>o!==c&&norm(o.name)==norm(c.name)&&same(o,c)).map(o=>o.fame||0)));cs.forEach((c,i)=>c.fame=fm[i]);
 // A bare name that many characters share ("James", "Rebecca"), with no series given, scores Skilled at most:
 // otherwise typing one common name everywhere and letting autocorrect find a rare fit would be a winning trick.
 if(!hint){const n=cs.filter(c=>c.ns>=.95&&c.ok!==false).length;if(n>=4&&!/\s/.test(text.trim()))cs.forEach(c=>c.amb=n)}
 if(cs[0])cs[0].rp=rarity(cs[0],p); // start scoring the likely pick now, so lock-in is instant
 return cs/*}LIVE*/}

/*LIVE{*/// Gather everything written about a character, from four places at once:
//  Wikidata (linked items), Wikipedia (lead + category tags), Fandom (lead + category tags), AniList (anime/manga character database).
const LINK_I=['P31','P106','P39','P463','P2563','P1303','P101','P27'],LINK_W=['P1441','P4584','P1080','P179','P361'],LINK_X=['P1050','P5800'], // + medical condition ("one-eyed", "blindness"), narrative role ("sidekick", "mentor"): job/trait text only
 WPQ='https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=extracts|categories&exintro=1&explaintext=1&clshow=!hidden&cllimit=max&titles=',
 // "Fictional pirates" -> "pirates"; skips tags like "Fictional characters who can teleport" that describe one power, not what they are
 HEAD=k=>/^fictional /i.test(k)&&!/\b(who|with|that|from|by|introduced|in fiction)\b/i.test(k)?k.slice(10).replace(/ (in|of|on) .*$/,''):'';
async function evidence(c){return c.evp||=gather(c).catch(e=>{c.evp=null;throw e})} // a failed lookup isn't remembered
async function gather(c){
 const x=c.al?{}:(await ents([c.id],'claims'))[c.id]?.claims||{},
  vals=ps=>ps.flatMap(p=>(x[p]||[]).map(s=>s.mainsnak.datavalue?.value?.id).filter(Boolean)),
  vi=vals(LINK_I),vw=vals(LINK_W),
  // their fan-wiki page: Wikidata's link if it has one, else the franchise wiki their description points at
  fd=c.fd||fdPick((x.P6262||[]).map(s=>s.mainsnak.datavalue?.value),c.desc)||(w=>w&&w+':'+c.name.replace(/ /g,'_'))(Object.keys(FW).find(w=>FW[w][1].test(norm(c.desc||'')))),
  gender=(x.P21||[]).map(s=>s.mainsnak.datavalue?.value?.id),none={t:'',c:[]};
 const[le,wp,fa,al]=await Promise.all([
  ents([...new Set([...vi,...vw])].slice(0,50),'labels|descriptions').catch(()=>({})),
  c.wps?get('https://en.wikipedia.org/w/api.php?action=parse&prop=text&format=json&origin=*&page='+encodeURIComponent(c.wps[0])+'&section='+c.wps[1],8e3,0) // their section of a list article
   .then(j=>({t:(j.parse?.text?.['*']||'').replace(/<style[\s\S]*?<\/style>|<sup[\s\S]*?<\/sup>|<table[\s\S]*?<\/table>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,3000),c:[]})).catch(()=>none):
  c.wp?get(WPQ+encodeURIComponent(c.wp),8e3,0).then(j=>{const g=Object.values(j.query.pages)[0];
   return{t:(g.extract||'').slice(0,3000),c:(g.categories||[]).map(k=>k.title.replace(/^Category:/,''))}}).catch(()=>none):none,
  fd?fandom(fd):none,
  OLD?null:anilist(c)]);
 return evFrom(c,x,le,wp,fa,al)}
// Of Wikidata's fan-wiki links, the franchise's own English wiki: not another language's copy ("gameofthrones:ru:…") or a
// catch-all wiki (cosplay, VS Battles) that happens to come first. Also used by tools/build-store.mjs.
const GENW=/^(cosplay|vsbattles|characterprofile|deathbattle|powerlisting|fanon\w*|\w*fanon|\w*fanfic\w*|ideas|crossover\w*)$/;
function fdPick(v,d){const n=norm(d||''),fw=Object.keys(FW).find(w=>FW[w][1].test(n)),
  sc=s=>{const w=s.split(':')[0];return w==fw?0:GENW.test(w)?3:/^(villains|hero|heroes)$/.test(w)?2:n.includes(w.replace(/-/g,' '))?.5:1};
 return(v||[]).filter(s=>typeof s=='string'&&/^[a-z0-9-]+:./.test(s)&&!/^[a-z0-9-]+:[a-z]{2,3}(-[a-z]+)?:/.test(s)).map((s,i)=>[sc(s)+i/1e3,s]).sort((a,b)=>a[0]-b[0])[0]?.[1]}
// Their evidence, from what was fetched (also used by tools/build-store.mjs, so stored answers match live ones).
function evFrom(c,x,le,wp,fa,al){
 const vals=ps=>ps.flatMap(p=>(x[p]||[]).map(s=>s.mainsnak.datavalue?.value?.id).filter(Boolean)),vi=vals(LINK_I),vw=vals(LINK_W),
  gender=(x.P21||[]).map(s=>s.mainsnak.datavalue?.value?.id);
 // Linked items' descriptions only when they're about fiction ("Akatsuki (fictional organization in Naruto)"): a job's
 // dictionary definition ("officer in government…", "Medical practitioners (scot/9118)") made Homer Simpson a Scottish soldier.
 const FD=d=>/fictional|\b(in|from) (the )?[A-Z0-9]|universe|franchise|series|anime|manga|video game|comic|novel|film/.test(d)?d:'',
  T=(ids,all)=>ids.map(i=>le[i]?`${le[i].labels?.en?.value||''} (${all?le[i].descriptions?.en?.value||'':FD(le[i].descriptions?.en?.value||'')})`:'').join('; '),
  sn=(s,n)=>s.split(/(?<=[a-z\)\]"]\.)\s+/).slice(0,n).join(' '),one=s=>sn(s,1),
  lead=(wp.t+' '+fa.t).trim(),first=one(wp.t)+' '+one(fa.t),
  // their own names, as whole words and as written, read as "he": "Scar" goes, "a scar" stays; "Ace" isn't taken out of "face"
  es=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),WB=a=>a.length?new RegExp('(?<![\\p{L}\\p{N}_])(?:'+a.sort((x,y)=>y.length-x.length).map(es).join('|')+')(?![\\p{L}\\p{N}_])','gu'):null,
  ns=[...new Set([c.name,...c.alias].filter(Boolean).flatMap(s=>[s,s[0].toUpperCase()+s.slice(1)]))],nm=WB(ns),cl=s=>nm?s.replace(nm,'he'):s,
  lc=k=>/^[A-Z](?:[a-z-]*s|[^A-Z]* [^A-Z]*)$/.test(k)?k[0].toLowerCase()+k.slice(1):k, // "Mermaids", "Twin characters" are common nouns; "Scar", "The Little Mermaid characters" aren't
  cats=OLD?[]:[...wp.c,...fa.c].map(lc),heads=cats.map(HEAD).filter(Boolean).concat(fa.c.map(lc).filter(k=>k.split(' ').length<3&&!/character|appearance|image|article|stub/i.test(k))).join('; '),
  // AniList only counts if one of its works matches what Wikidata/Wikipedia say they're from.
  // (w has their own name blanked out so it can't count as evidence; wr keeps it, since "Arsène Lupin" is also the franchise.)
  ctx=norm(`${c.desc} ${T(vw,1)} ${one(wp.t)}`),A=al&&al.find(a=>a.w.some(t=>t.length>2&&ctx.includes(t))||!ctx&&a.exact),
  ad=A?A.d:'',aw=A?A.wt:'',
  // sentences further on that are about them ("He…", "In 1999, she…", "His face…"), not someone else ("His father died…")
  SB=/^(?:[^,.;]{0,50}, )?(?:he|she|it)\b|^(?:his|her|its) (?:face|eyes?|body|arms?|legs?|hands?|left|right|skin|back|chest|forehead|cheeks?|head|hair|appearance|scars?|wife|husband|death|powers?|abilit\w+|signature|trademark|wings?|tail)\b/i,
  ss=t=>cl(t).split(/(?<=[a-z\)\]"]\.)\s+/).map(x=>x.trim()).filter(x=>SB.test(x)).join(' '),sub=(ss(wp.t)+' '+ss(fa.t)+' '+ss(ad)).slice(0,4000),
  // what those sentences say they are ("he is a skeletal knight"), for the what-they-are questions
  ip=[...cl(first+' '+sub).matchAll(/\b(?:he|she|it) (?:is|was|becomes|became|turns into|transforms into|takes the form of|appears as|resembles) (?:also |actually |really |now |later |originally |essentially )?((?:an? |the |one of the )?[^,.;]{1,60}?)(?= of\b| who\b| that\b| which\b| with\b| and\b|[,.;]|$)/gi)].map(m=>m[1]).join('; '),
  // the titles of their works, unless the title is theirs ("Buffy the Vampire Slayer"): "The Little Mermaid" doesn't make Ursula a mermaid
  tl=WB([...new Set([...vw.map(i=>le[i]?.labels?.en?.value),...(c.works||[]),...(c.w||[])])].filter(t=>t&&t.length>3&&!ns.some(n=>n.split(/[\s.]+/).some(w=>w.length>3&&t.includes(w)))));
 if(A&&!gender.length&&A.g)gender.push(A.g=='Female'?'Q6581072':A.g=='Male'?'Q6581097':'');
 const bx=(fa.box||'')+(fa.c.some(k=>/^(deceased|dead)( characters| individuals)?$/i.test(k))?'status: deceased; ':''), // a "Deceased" category says so too
  what=(bx.match(/\b(species|status): [^;.]+/g)||[]).join('; '),
  // the trait text the builder picked from the rest of their pages (see fits: XA/XB); Wikidata's date/manner/cause/place of death
  xa=cl([wp.x?.a,fa.x?.a].filter(Boolean).join('; ')),xd=!bx.includes('status:')&&['P570','P1196','P509','P20'].some(P=>x[P]?.length)?'status: deceased; ':'',
  xi=cl([wp.x?.i,fa.x?.i].filter(Boolean).join('; '));
 if(!gender.length){const g=(bx.match(/\bgender: ([a-z]+)/)||[])[1];if(/^(female|woman|girl|f)$/.test(g))gender.push('Q6581072');else if(/^(male|man|boy|m)$/.test(g))gender.push('Q6581097')}
 if(!gender.length){const k=fa.c.join('; ');if(/\bfemales?\b|female characters/i.test(k))gender.push('Q6581072');else if(/\bmales?\b|male characters/i.test(k))gender.push('Q6581097')} // fan wikis file characters under Males/Females
 return c.ev={i:cl(`${c.desc}; ${T(vi)}; ${first}; ${heads}; ${what}; ${one(ad)}; ${xi}`),j:cl(`${c.desc}; ${T(vi)}; ${T(vals(LINK_X))}; ${bx}${xd}${sn(wp.t,4)} ${sn(fa.t,3)}; ${cats.join('; ')}; ${sn(ad,4)}`),xa,xb:cl([wp.x?.b,fa.x?.b].filter(Boolean).join('; ')),
  w:cl(`${c.desc}; ${T(vw,1)}; ${first}; ${cats.join('; ')}; ${aw}`),wr:`${c.desc}; ${T(vw,1)}; ${first}; ${cats.join('; ')}; ${aw}`,
  f:cl(`${c.desc}; ${bx}${lead.slice(0,900)}; ${cats.join('; ')}; ${ad.slice(0,600)}`),
  b:`${c.desc}; ${T(vw,1)}; ${lead.slice(0,1500)}; ${cats.join('; ')}; ${aw}`, // studio/brand questions: name kept ("the Shrek films")
  lead:lead+' '+ad,gender,co:A?.co,s:sub,ip,tl}}

// The character box's family and job fields, as plain phrases: "Metal Lee (Son)" -> "has a son: Metal Lee". Family from a
// later series (Rock Lee's son is from Boruto) is often only here.
function boxFacts(h){
 // the box: a modern <aside> infobox, or an older table one (the Naruto wiki's)
 const a=(h.match(/<aside[\s\S]*?<\/aside>/)||h.match(/<table[^>]*class="[^"]*infobox[\s\S]*?<\/table>/)||[''])[0];if(!a)return'';
 const t=a.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g,'\n$1: ').replace(/<\/th>/g,': ').replace(/<br\s*\/?>|<li>|<\/tr>|<\/div>/gi,'\n')
  .replace(/<[^>]+>/g,'').replace(/&#?\w+;/g,' ').replace(/\[\d+\]/g,'').replace(/[ \t]+/g,' ');
 const out=[],ROLE='son|daughter|sons|daughters|child|children|stepson|stepdaughter|adoptive son|adoptive daughter|adopted son|adopted daughter|father|mother|adoptive father|adoptive mother|stepfather|stepmother|parents?|wife|husband|spouse|fiancée?|ex-wife|ex-husband|brother|sister|half-brother|half-sister|twin brother|twin sister|twin|older brother|younger brother|older sister|younger sister|elder brother|elder sister';
 for(const m of t.matchAll(new RegExp(`([^\\n:;,()]{2,40}?)\\s*\\(((?:${ROLE}))\\)`,'gi')))out.push(`has a ${m[2].toLowerCase().replace(/^(older|younger|elder) /,'')}: ${m[1].trim()}`); // "Metal Lee (Son)"
 for(const m of t.matchAll(/(?:^|\n)\s*(occupation|profession|occupations|job|class|position|rank)\s*:?\s*\n?\s*([^\n]{2,120})/gi))out.push('occupation: '+m[2].trim());
 // what they are: "Gender: Female", "Species: Dwarf-Human", "Status: Deceased"
 for(const m of t.matchAll(/(?:^|\n)\s*(gender|sex|species|race|status)\s*:?\s*\n?\s*([^\n]{2,60})/gi)){const k=m[1].toLowerCase(),v=m[2].trim().toLowerCase();out.push(`${k=='sex'?'gender':k=='race'?'species':k}: ${v}`)}
 return out.length?[...new Set(out)].slice(0,25).join('; ')+'. ':''}
async function fandom(v){
 const[w,...t]=v.split(':'),pg=encodeURIComponent(t.join(':')),u=`https://${w}.fandom.com/api.php?format=json&origin=*&redirects=1&`;if(!w||!t.length)return{t:'',c:[]};
 let box='';const[s,c]=await Promise.all([
  get(u+'action=parse&prop=text&section=0&disabletoc=1&page='+pg,8e3,0).then(j=>(box=boxFacts(j.parse.text['*']),j.parse.text['*']) // first section as shown on the page, minus infobox/tables
   .replace(/<aside[\s\S]*?<\/aside>|<table[\s\S]*?<\/table>|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<sup[\s\S]*?<\/sup>|<figure[\s\S]*?<\/figure>/g,'')
   .replace(/<[^>]+>/g,' ').replace(/&#?\w+;/g,' ').replace(/\s+/g,' ').trim().slice(0,1500)).catch(()=>''),
  OLD?[]:get(u+'action=query&prop=categories&clshow=!hidden&cllimit=max&titles='+pg,8e3,0).then(j=>(Object.values(j.query.pages)[0].categories||[]).map(k=>k.title.replace(/^Category:/,''))).catch(()=>[])]);
 return{t:s,c,box}}

// AniList: a large anime and manga character database (free, no key). Gives gender, a written description, and what they appear in.
const AF={TV:'anime television series',TV_SHORT:'anime series',MOVIE:'anime film',OVA:'anime',ONA:'anime web series',SPECIAL:'anime',MUSIC:'anime',MANGA:'manga',NOVEL:'light novel',ONE_SHOT:'manga'},
 AC={JP:'Japanese',KR:'South Korean manhwa',CN:'Chinese manhua',TW:'Taiwanese'};
// Big-franchise wikis on Fandom: tens of thousands of characters Wikidata doesn't have (every Marvel, DC, Star Wars,
// Disney and Pixar side character). Only searched when Wikidata finds nobody good, so it costs nothing on normal guesses.
// A character found only there becomes a candidate with id "FD:<wiki>:<page>".
// One line per wiki: subdomain|name|words in a hint that point at it. * = also searched when no franchise is named
// (the big general ones); the rest only when the player names their franchise, so a miss stays cheap.
const FW=Object.fromEntries(`*marvel|Marvel Comics|marvel|x[- ]?men|avengers|spider|mcu|fantastic four|guardians of the galaxy
*dc|DC Comics|\\bdc\\b|batman|superman|justice league|gotham|wonder woman|teen titans
*starwars|Star Wars|star ?wars|jedi|sith|mandalorian|clone wars|andor
*disney|Disney|disney
*pixar|Pixar|pixar|toy story|\\bcars\\b|monsters|incredibles|nemo|inside out|ratatouille|wall[- ]?e|\\bup\\b|coco|brave|luca|elemental
*harrypotter|Harry Potter|harry potter|hogwarts|wizarding world|fantastic beasts
*lotr|The Lord of the Rings|lord of the rings|\\blotr\\b|tolkien|hobbit|middle.?earth|silmarillion|rings of power
*memory-alpha|Star Trek|star ?trek|enterprise|voyager|deep space nine|\\bds9\\b|next generation|\\btng\\b
*tardis|Doctor Who|doctor who|torchwood|tardis
gameofthrones|Game of Thrones|game of thrones|\\bgot\\b|song of ice and fire|westeros|house of the dragon
*simpsons|The Simpsons|simpsons|springfield
futurama|Futurama|futurama
familyguy|Family Guy|family guy|quahog
southpark|South Park|south ?park
*spongebob|SpongeBob SquarePants|spongebob|bikini bottom
*transformers|Transformers|transformers|autobot|decepticon
tmnt|Teenage Mutant Ninja Turtles|tmnt|ninja turtles|teenage mutant
witcher|The Witcher|witcher
*zelda|The Legend of Zelda|zelda|hyrule
*mario|Super Mario|mario|luigi|bowser|yoshi|donkey kong|wario|peach
sonic|Sonic the Hedgehog|sonic
*pokemon|Pokémon|pok[eé]mon
residentevil|Resident Evil|resident evil|biohazard
finalfantasy|Final Fantasy|final fantasy|\\bff\\s?\\d|\\bffx
kingdomhearts|Kingdom Hearts|kingdom hearts
elderscrolls|The Elder Scrolls|elder scrolls|skyrim|oblivion|morrowind
fallout|Fallout|fallout
halo|Halo|\\bhalo\\b
masseffect|Mass Effect|mass effect
*gta|Grand Theft Auto|gta|grand theft auto
fireemblem|Fire Emblem|fire emblem
metalgear|Metal Gear|metal gear
overwatch|Overwatch|overwatch
leagueoflegends|League of Legends|league of legends|\\blol\\b|arcane
darksouls|Dark Souls|dark souls
eldenring|Elden Ring|elden ring
minecraft|Minecraft|minecraft
fnaf|Five Nights at Freddy's|fnaf|five nights
undertale|Undertale|undertale|deltarune
hollowknight|Hollow Knight|hollow knight
onepiece|One Piece|one piece
naruto|Naruto|naruto|boruto
dragonball|Dragon Ball|dragon ?ball
bleach|Bleach|bleach
jojo|JoJo's Bizarre Adventure|jojo
kimetsu-no-yaiba|Demon Slayer|demon slayer|kimetsu
jujutsu-kaisen|Jujutsu Kaisen|jujutsu
attackontitan|Attack on Titan|attack on titan|shingeki
myheroacademia|My Hero Academia|my hero academia|boku no hero|\\bmha\\b
hunterxhunter|Hunter × Hunter|hunter ?(x ?)?hunter|\\bhxh\\b
avatar|Avatar: The Last Airbender|avatar|last airbender|legend of korra
adventuretime|Adventure Time|adventure time
gravityfalls|Gravity Falls|gravity falls
stevenuniverse|Steven Universe|steven universe
scoobydoo|Scooby-Doo|scooby
looneytunes|Looney Tunes|looney tunes|merrie melodies
muppet|The Muppets|muppet|sesame street
dreamworks|DreamWorks|dreamworks|shrek|kung fu panda|madagascar|how to train your dragon
jamesbond|James Bond|james bond|\\b007\\b
stephenking|Stephen King|stephen king
warhammer40k|Warhammer 40,000|warhammer|40k
forgottenrealms|Dungeons & Dragons|dungeons|d ?d|forgotten realms|baldur
discworld|Discworld|discworld|pratchett
narnia|Narnia|narnia
thehungergames|The Hunger Games|hunger games
riordan|Percy Jackson|percy jackson|riordan|camp half
strangerthings|Stranger Things|stranger things
breakingbad|Breaking Bad|breaking bad|better call saul
walkingdead|The Walking Dead|walking dead
supernatural|Supernatural|supernatural
buffy|Buffy the Vampire Slayer|buffy|angel
theoffice|The Office|(the )?office
warriors|Warriors (cats)|warriors|warrior cats|thunderclan|erin hunter
redwall|Redwall|redwall|brian jacques
wot|The Wheel of Time|wheel of time|\\bwot\\b
dune|Dune|\\bdune\\b|arrakis
twilightsaga|Twilight|twilight
shadowhunters|Shadowhunters|shadowhunters|mortal instruments
roalddahl|Roald Dahl|roald dahl|charlie and the chocolate|matilda|\\bbfg\\b
agathachristie|Agatha Christie|agatha christie|poirot|marple
bakerstreet|Sherlock Holmes|sherlock|baker street|conan doyle
snicket|A Series of Unfortunate Events|unfortunate events|snicket|baudelaire
wimpykid|Diary of a Wimpy Kid|wimpy kid
captainunderpants|Captain Underpants|captain underpants|dog man
goosebumps|Goosebumps|goosebumps
wowpedia|Warcraft|warcraft|world of warcraft|\\bwow\\b|hearthstone
starcraft|StarCraft|starcraft
apexlegends|Apex Legends|apex
*fortnite|Fortnite|fortnite
valorant|Valorant|valorant
genshin-impact|Genshin Impact|genshin
honkai-star-rail|Honkai: Star Rail|star rail|honkai
megamitensei|Persona / Shin Megami Tensei|persona|megami tensei|\\bsmt\\b
dragonquest|Dragon Quest|dragon quest
kirby|Kirby|kirby|dream land
metroid|Metroid|metroid|samus
splatoon|Splatoon|splatoon
animalcrossing|Animal Crossing|animal crossing
supersmashbros|Super Smash Bros.|smash bros|\\bsmash\\b
xenoblade|Xenoblade Chronicles|xenoblade
castlevania|Castlevania|castlevania
megaman|Mega Man|mega ?man|rockman
streetfighter|Street Fighter|street fighter
mortalkombat|Mortal Kombat|mortal kombat|\\bmk\\b
tekken|Tekken|tekken
devilmaycry|Devil May Cry|devil may cry|\\bdmc\\b
godofwar|God of War|god of war
assassinscreed|Assassin's Creed|assassin ?s creed
bioshock|BioShock|bioshock|rapture
borderlands|Borderlands|borderlands|pandora
half-life|Half-Life|half[- ]?life|black mesa
bendy|Bendy|bendy
cuphead|Cuphead|cuphead
terraria|Terraria|terraria
stardewvalley|Stardew Valley|stardew
rwby|RWBY|rwby
crashbandicoot|Crash Bandicoot|crash bandicoot
spyro|Spyro|spyro
banjokazooie|Banjo-Kazooie|banjo
slycooper|Sly Cooper|sly cooper
ratchetandclank|Ratchet & Clank|ratchet|clank
jakanddaxter|Jak and Daxter|jak and daxter|daxter
danganronpa|Danganronpa|danganronpa
aceattorney|Ace Attorney|ace attorney|phoenix wright
deltarune|Deltarune|deltarune
omori|Omori|omori
skylanders|Skylanders|skylanders
haikyuu|Haikyu!!|haikyu
blackclover|Black Clover|black clover
fairytail|Fairy Tail|fairy tail
swordartonline|Sword Art Online|sword art|\\bsao\\b
deathnote|Death Note|death note
codegeass|Code Geass|code geass
gintama|Gintama|gintama
evangelion|Neon Genesis Evangelion|evangelion|\\beva\\b
gundam|Gundam|gundam
cowboybebop|Cowboy Bebop|cowboy bebop|bebop
tokyoghoul|Tokyo Ghoul|tokyo ghoul
chainsaw-man|Chainsaw Man|chainsaw man
spy-x-family|Spy × Family|spy ?(x ?)?family
onepunchman|One-Punch Man|one ?punch
mob-psycho-100|Mob Psycho 100|mob psycho
berserk|Berserk|berserk
vinlandsaga|Vinland Saga|vinland
frieren|Frieren|frieren
dandadan|Dandadan|dandadan
bluelock|Blue Lock|blue lock
rezero|Re:Zero|re ?zero
konosuba|KonoSuba|konosuba
overlordmaruyama|Overlord|overlord
mushokutensei|Mushoku Tensei|mushoku
fullmetal-alchemist|Fullmetal Alchemist|fullmetal|\\bfma\\b
yugioh|Yu-Gi-Oh!|yu ?gi ?oh
digimon|Digimon|digimon
sailormoon|Sailor Moon|sailor moon
inuyasha|Inuyasha|inuyasha
yuyuhakusho|Yu Yu Hakusho|yu yu hakusho
shamanking|Shaman King|shaman king
soulcalibur|Soulcalibur|soul ?calibur
smurfs|The Smurfs|smurf
asterix|Asterix|asterix|obelix
tintin|Tintin|tintin
peanuts|Peanuts|peanuts|charlie brown|snoopy
garfield|Garfield|garfield
calvinandhobbes|Calvin and Hobbes|calvin and hobbes
rickandmorty|Rick and Morty|rick and morty
bobsburgers|Bob's Burgers|bob ?s burgers
kingofthehill|King of the Hill|king of the hill
archer|Archer|\\barcher\\b
bojackhorseman|BoJack Horseman|bojack
theamazingworldofgumball|The Amazing World of Gumball|gumball
regularshow|Regular Show|regular show
phineasandferb|Phineas and Ferb|phineas|ferb
kimpossible|Kim Possible|kim possible
dannyphantom|Danny Phantom|danny phantom
fairlyoddparents|The Fairly OddParents|fairly odd ?parents
jimmyneutron|Jimmy Neutron|jimmy neutron
heyarnold|Hey Arnold!|hey arnold
rugrats|Rugrats|rugrats
ben10|Ben 10|ben ?10
powerpuffgirls|The Powerpuff Girls|powerpuff
dexterslab|Dexter's Laboratory|dexter ?s lab
courage|Courage the Cowardly Dog|courage
codelyoko|Code Lyoko|lyoko
totaldrama|Total Drama|total drama
ninjago|Ninjago|ninjago
miraculousladybug|Miraculous|miraculous|ladybug
mlp|My Little Pony|my little pony|\\bmlp\\b|equestria
bluey|Bluey|bluey
ttte|Thomas & Friends|thomas (the tank|and |friends)|thomas friends|tank engine|sodor
pawpatrol|PAW Patrol|paw patrol
powerrangers|Power Rangers|power rangers
gijoe|G.I. Joe|g ?i ?joe
he-man|He-Man|he[- ]?man|masters of the universe|she[- ]?ra
thundercats|ThunderCats|thundercats
jurassicpark|Jurassic Park|jurassic
avp|Alien vs Predator|\\balien\\b|predator|xenomorph
ghostbusters|Ghostbusters|ghostbusters
backtothefuture|Back to the Future|back to the future
indianajones|Indiana Jones|indiana jones
pirates|Pirates of the Caribbean|pirates of the caribbean
despicableme|Despicable Me|despicable me|minions
iceage|Ice Age|ice age
madagascar|Madagascar|madagascar
bionicle|Bionicle|bionicle
xmenmovies|X-Men films|x[- ]?men
theboys|The Boys|(the )?boys
invincible|Invincible|invincible
arrow|Arrowverse|arrowverse|\\barrow\\b|(the )?flash|supergirl
smallville|Smallville|smallville
lost|Lost|\\blost\\b
x-files|The X-Files|x[- ]?files
friends|Friends|\\bfriends\\b
seinfeld|Seinfeld|seinfeld
brooklyn99|Brooklyn Nine-Nine|brooklyn|nine[- ]?nine
community-sitcom|Community|community
parksandrecreation|Parks and Recreation|parks and rec
sopranos|The Sopranos|sopranos
peakyblinders|Peaky Blinders|peaky
vikings|Vikings|vikings
thewire|The Wire|(the )?wire
gossipgirl|Gossip Girl|gossip girl
glee|Glee|\\bglee\\b
dexter|Dexter|\\bdexter\\b
greysanatomy|Grey's Anatomy|grey ?s anatomy
house|House M.D.|\\bhouse\\b
howimetyourmother|How I Met Your Mother|how i met your mother|himym
bigbangtheory|The Big Bang Theory|big bang theory
twinpeaks|Twin Peaks|twin peaks
mrrobot|Mr. Robot|mr\\.? robot
squidgame|Squid Game|squid game
wednesday|Wednesday / Addams Family|wednesday|addams
riverdale|Riverdale|riverdale|archie
eragon|Inheritance Cycle|eragon|inheritance cycle
artemisfowl|Artemis Fowl|artemis fowl
alexrider|Alex Rider|alex rider
hitchhikers|The Hitchhiker's Guide|hitchhiker
mistborn|Mistborn|mistborn|cosmere|stormlight
throneofglass|Throne of Glass|throne of glass|sarah j maas|acotar
divergent|Divergent|divergent
mazerunner|The Maze Runner|maze runner
nancydrew|Nancy Drew|nancy drew
hardyboys|Hardy Boys|hardy boys
babysittersclub|The Baby-Sitters Club|baby sitters club
wizardofoz|Oz|wizard of oz|\\boz\\b
alice|Alice in Wonderland|alice in wonderland|wonderland
peterpan|Peter Pan|peter pan|neverland
blakes7|Blake's 7|blake ?s 7
reddwarf|Red Dwarf|red dwarf
blackadder|Blackadder|blackadder
fawltytowers|Fawlty Towers|fawlty
onlyfoolsandhorses|Only Fools and Horses|only fools|del boy
eastenders|EastEnders|eastenders|walford
coronationstreet|Coronation Street|coronation street|corrie
emmerdale|Emmerdale|emmerdale
hollyoaks|Hollyoaks|hollyoaks
neighbours|Neighbours|neighbours|ramsay street
thecrown|The Crown|(the )?crown
downtonabbey|Downton Abbey|downton
skins|Skins|\\bskins\\b
misfits|Misfits|misfits
heartstopper|Heartstopper|heartstopper
goodomens|Good Omens|good omens
sandman|The Sandman|sandman
locke-and-key|Locke & Key|locke
arcane|Arcane|arcane|piltover|zaun
cyberpunk|Cyberpunk|cyberpunk|night city
thelastofus|The Last of Us|last of us
uncharted|Uncharted|uncharted|nathan drake
horizon|Horizon|horizon zero dawn|forbidden west|aloy|\\bhorizon\\b
reddeadredemption|Red Dead Redemption|red dead
ghostoftsushima|Ghost of Tsushima|tsushima
injustice|Injustice|injustice
dishonored|Dishonored|dishonored
prey|Prey|\\bprey\\b
deadspace|Dead Space|dead space
silenthill|Silent Hill|silent hill
deadbydaylight|Dead by Daylight|dead by daylight|\\bdbd\\b
poppyplaytime|Poppy Playtime|poppy playtime|huggy wuggy
helltaker|Helltaker|helltaker
hades|Hades|\\bhades\\b|supergiant
bindingofisaac|The Binding of Isaac|binding of isaac
octopathtraveler|Octopath Traveler|octopath
bravelydefault|Bravely Default|bravely
nier|NieR|nier
bayonetta|Bayonetta|bayonetta
pikmin|Pikmin|pikmin
starfox|Star Fox|star ?fox
earthbound|EarthBound|earthbound|mother 3
kidicarus|Kid Icarus|kid icarus
donkeykong|Donkey Kong|donkey kong
wario|Wario|wario|warioware
yoshi|Yoshi|yoshi
fzero|F-Zero|f ?zero
layton|Professor Layton|layton
yokaiwatch|Yo-kai Watch|yo ?kai
inazuma-eleven|Inazuma Eleven|inazuma
beyblade|Beyblade|beyblade
bakugan|Bakugan|bakugan
cardcaptorsakura|Cardcaptor Sakura|cardcaptor
lovelive|Love Live!|love live
idolmaster|The Idolmaster|idolmaster
fategrandorder|Fate|fate grand order|\\bfgo\\b|fate stay night|\\bfate\\b
clannad|Clannad|clannad
kanon|Kanon|\\bkanon\\b
nichijou|Nichijou|nichijou
k-on|K-On!|k ?on
haruhi|Haruhi Suzumiya|haruhi
oregairu|My Teen Romantic Comedy|oregairu|my teen romantic comedy|snafu
horimiya|Horimiya|horimiya
fruitsbasket|Fruits Basket|fruits basket
nana|Nana|\\bnana\\b
anohana|Anohana|anohana
tensura|That Time I Got Reincarnated as a Slime|slime|tensura|rimuru
shield-hero|The Rising of the Shield Hero|shield hero
dr-stone|Dr. Stone|dr stone
fireforce|Fire Force|fire force
blueexorcist|Blue Exorcist|blue exorcist
dgrayman|D.Gray-man|gray man
noragami|Noragami|noragami
durarara|Durarara!!|durarara
bungostraydogs|Bungo Stray Dogs|bungo|stray dogs
tokyorevengers|Tokyo Revengers|tokyo revengers
sakamoto-days|Sakamoto Days|sakamoto
undead-unluck|Undead Unluck|undead unluck
oshinoko|Oshi no Ko|oshi no ko
bocchi-the-rock|Bocchi the Rock!|bocchi
solo-leveling|Solo Leveling|solo leveling
towerofgod|Tower of God|tower of god
noblesse|Noblesse|noblesse
lookism|Lookism|lookism
omniscient-readers-viewpoint|Omniscient Reader|omniscient reader
arkham|Batman: Arkham|arkham
bakemonogatari|Monogatari|monogatari
black-mirror|Black Mirror|black mirror|bandersnatch|san junipero
celestegame|Celeste|\\bceleste\\b
inbetweeners|The Inbetweeners|inbetweeners
jigokuraku|Hell's Paradise|jigokuraku|hell ?s paradise
kaiju-no-8|Kaiju No. 8|kaiju no ?8|kaiju number 8
luckystar|Lucky Star|lucky ?star
madoka|Madoka Magica|madoka|puella magi
ouran|Ouran High School Host Club|ouran
paddingtonbear|Paddington|paddington
shameless|Shameless|shameless
shigatsu-wa-kimi-no-uso|Your Lie in April|your lie in april|shigatsu
shovelknight|Shovel Knight|shovel knight
souleater|Soul Eater|soul eater
steins-gate|Steins;Gate|steins ?gate
thepromisedneverland|The Promised Neverland|promised neverland|yakusoku
touhou|Touhou|touhou
violet-evergarden|Violet Evergarden|violet evergarden
kaguyasama-wa-kokurasetai|Kaguya-sama: Love Is War|kaguya|love is war
mahouka-koukou-no-rettousei|The Irregular at Magic High School|mahouka|irregular at magic high
pooh|Winnie the Pooh|winnie|\\bpooh\\b|hundred acre
dota2|Dota 2|dota
teamfortress|Team Fortress 2|team fortress|\\btf2\\b
paladins|Paladins|paladins
smite|Smite|\\bsmite\\b
marvel-rivals|Marvel Rivals|marvel rivals
rainbowsix|Rainbow Six Siege|rainbow (six|6)|\\br6\\b|\\bsiege\\b
*brawlstars|Brawl Stars|brawl ?stars
heroesofthestorm|Heroes of the Storm|heroes of (the )?storm|\\bhots\\b
mobile-legends|Mobile Legends|mobile legends|\\bmlbb\\b
zenless-zone-zero|Zenless Zone Zero|zenless|\\bzzz\\b
wutheringwaves|Wuthering Waves|wuthering
honkaiimpact3|Honkai Impact 3rd|honkai impact
warframe|Warframe|warframe
acecombat|Ace Combat|ace combat
alanwake|Alan Wake|alan wake
angrybirds|Angry Birds|angry birds
armoredcore|Armored Core|armored core
aselia|Tales of series|\\btales of\\b
blazblue|BlazBlue|blazblue
bloodborne|Bloodborne|bloodborne
bluearchive|Blue Archive|blue archive
callofduty|Call of Duty|call of duty|\\bcod\\b
clashofclans|Clash of Clans|clash of clans
clashroyale|Clash Royale|clash royale
control|Control|\\bcontrol\\b
cookierun|Cookie Run|cookie run
cultofthelamb|Cult of the Lamb|cult of the lamb
destiny|Destiny|\\bdestiny\\b
dragonage|Dragon Age|dragon age
ensemblestars|Ensemble Stars|ensemble stars|\\benstars\\b
fable|Fable|\\bfable\\b
farcry|Far Cry|far ?cry
gearsofwar|Gears of War|gears of war
ghosttrick|Ghost Trick|ghost trick
guiltygear|Guilty Gear|guilty gear
hitman|Hitman|\\bhitman\\b
left4dead|Left 4 Dead|left (4|for) dead
metalslug|Metal Slug|metal slug
ori|Ori|\\bori and\\b|^ori$
outlast|Outlast|outlast
pacman|Pac-Man|pac[- ]?man
payday|Payday|payday
plantsvszombies|Plants vs. Zombies|plants vs\\.? zombies|\\bpvz\\b
projectsekai|Project Sekai|project sekai|\\bpjsk\\b
psychonauts|Psychonauts|psychonauts
sekiro|Sekiro|sekiro
sims|The Sims|\\bsims\\b
snk|SNK / King of Fighters|king of fighters|\\bkof\\b|fatal fury|samurai shodown
splintercell|Splinter Cell|splinter cell
streetsofrage|Streets of Rage|streets of rage
tombraider|Tomb Raider|tomb raider
umamusume|Uma Musume|uma musume
watchdogs|Watch Dogs|watch ?dogs
yakuza|Yakuza / Like a Dragon|yakuza|like a dragon
doom|Doom|\\bdoom\\b
wolfenstein|Wolfenstein|wolfenstein
princeofpersia|Prince of Persia|prince of persia`.split('\n').map(l=>{const[w,n,...r]=l.split('|');return[w.replace('*',''),[n,new RegExp('(?<![a-z0-9])(?:'+r.map(a=>a.replace(/[^a-z0-9]/g,'').length<6&&!/\\b|\(\?/.test(a)?a+'(?![a-z0-9])':a).join('|')+')'),w[0]=='*']]})), // whole words: "d ?d" (D&D) is not "sled dog", "k ?on" not "Hofkonzert"
 FDC=/\bcharacters?\b|\bindividuals\b|\b(males?|females?|humans?|boys|girls|men|women)$|^(inhabitants|npcs|bosses|antagonists|protagonists|villains|heroes|culprits|bots|animatronics|playable)\b|\b(residents|citizens|inhabitants|neighbou?rs|members|family|crew|students|npcs|heroes|villains|agents|fighters|rangers|villagers|bachelor(ette)?s|demons|legends|digimon species|pok[eé]mon|knights|wizards|witches|pirates|ninjas|soldiers|warriors|servants?|champions|brawlers|operators|operatives|survivors|killers|resonators|gods|mercenaries|legends)$/i,
 FDX=/galler|filmograph|disambig|quotes|items?\b|media|series|episodes|stories|articles and|images/i,
 FDN=/organi[sz]ations|\bgroups\b|\bteams\b|locations|places|planets|^([\w.'&:-]+ ){0,3}episodes$|^([\w.'&:-]+ ){0,3}games$|\bfilms\b|\bbooks\b|songs|weapons|vehicles|^(sentient |playable )?species$|disambig|cast members|^cast$|\bactors\b|actresses|real.world|production staff|\bwriters\b|\bdirectors\b/i;
const SKIN={fortnite:/^outfits$|\boutfits$/i,angrybirds:/\b(birds|pigs)$/i,clashroyale:/^troop cards$/i,sims:/\bsims$/i,plantsvszombies:/^(plants|zombies)$/i}; // games whose playable skins are characters
const FG=new Set('acecombat alanwake angrybirds armoredcore aselia blazblue bloodborne bluearchive callofduty clashofclans clashroyale control cookierun cultofthelamb destiny dragonage ensemblestars fable farcry gearsofwar ghosttrick guiltygear hitman left4dead metalslug ori outlast pacman payday plantsvszombies projectsekai psychonauts sekiro sims snk splintercell streetsofrage tombraider umamusume watchdogs yakuza doom wolfenstein princeofpersia zelda mario sonic pokemon residentevil finalfantasy kingdomhearts elderscrolls fallout halo masseffect gta fireemblem metalgear overwatch leagueoflegends darksouls eldenring minecraft fnaf undertale hollowknight wowpedia starcraft apexlegends fortnite valorant genshin-impact honkai-star-rail megamitensei dragonquest kirby metroid splatoon animalcrossing supersmashbros xenoblade castlevania megaman streetfighter mortalkombat tekken devilmaycry godofwar assassinscreed bioshock borderlands half-life bendy cuphead terraria stardewvalley crashbandicoot spyro banjokazooie slycooper ratchetandclank jakanddaxter danganronpa aceattorney deltarune omori skylanders soulcalibur thelastofus uncharted horizon reddeadredemption ghostoftsushima injustice dishonored prey deadspace silenthill deadbydaylight poppyplaytime helltaker hades bindingofisaac octopathtraveler bravelydefault nier bayonetta pikmin starfox earthbound kidicarus donkeykong wario yoshi fzero layton yokaiwatch inazuma-eleven idolmaster fategrandorder clannad kanon touhou celestegame shovelknight arkham dota2 teamfortress paladins smite marvel-rivals rainbowsix brawlstars heroesofthestorm mobile-legends zenless-zone-zero wutheringwaves honkaiimpact3 warframe witcher'.split(' ')); // wikis whose series started as video games
// The second ring: big franchises searched only when no series was named and the core wikis found nothing
// (so "Secre Swallowtail" works without adding "(Black Clover)").
const RING2='onepiece naruto dragonball bleach jojo kimetsu-no-yaiba jujutsu-kaisen attackontitan myheroacademia hunterxhunter blackclover fairytail swordartonline chainsaw-man spy-x-family onepunchman frieren bluelock haikyuu yugioh digimon genshin-impact honkai-star-rail sonic finalfantasy kingdomhearts gameofthrones witcher avatar adventuretime gravityfalls stevenuniverse rickandmorty familyguy southpark strangerthings tokyorevengers gintama deathnote codegeass overwatch leagueoflegends'.split(' ');
async function fdFind(text,hint,ring,all){
 if(norm(text).length<3)return null;
 const h=norm(hint||''),named=h?Object.keys(FW).filter(w=>FW[w][1].test(h)):[],ws=ring?RING2.filter(w=>FW[w]):named.length?named:Object.keys(FW).filter(w=>FW[w][2]);
 const hits=(await Promise.all(ws.map(async w=>{const u=`https://${w}.fandom.com/api.php?format=json&origin=*&`;
  try{const s=(await get(u+'action=query&list=search&srlimit=5&srprop=snippet&srsearch='+encodeURIComponent(text),6e3,0)).query.search
     .filter(x=>!/\/(?!Legends$)/.test(x.title)&&(sim(text,x.title.replace(/\/Legends$/,'').replace(/\s*\([^)]*\)$/,''))>=.85||near(text,x.title.replace(/\s*\([^)]*\)$/,''))||norm(text).split(' ').every(y=>norm(x.snippet.replace(/<[^>]+>/g,'')).includes(y))));
   const rd=(named.length||all)&&!s.some(x=>norm(x.title)==norm(text));if(!s.length&&!rd)return[]; // only check pages that could be them; on a named wiki also try the name as a page title, following redirects ("Steve" -> "Player")
   const q=(await get(u+'action=query&prop=categories&clshow=!hidden&cllimit=max'+(rd?'&redirects=1':'')+'&titles='+encodeURIComponent([...s.map(x=>x.title),...rd?[text]:[]].join('|')),6e3,0)).query,pg=q.pages,
    via=(q.redirects||[]).find(r=>norm(r.from)==norm(text));
   return Object.values(pg).map(g=>{const cats=(g.categories||[]).map(k=>k.title.replace(/^Category:/,''));
    if(!cats.some(k=>(FDC.test(k)||SKIN[w]?.test(k))&&!FDX.test(k))||cats.some(k=>FDN.test(k))||/characters$|^list of/i.test(g.title))return null;
    const clean=via&&g.title==via.to&&!all?via.from:g.title.replace(/\/Legends$/,'').replace(/\s*\([^)]*\)$/,''),hit=s.find(x=>x.title==g.title),
     snip=norm((hit?.snippet||'').replace(/<[^>]+>/g,'')),inSnip=norm(text).split(' ').every(x=>snip.includes(x)),
     work=w=='pixar'?(cats.find(k=>/ characters$/i.test(k)&&!/^(pixar|theme park|male|female|\d)/i.test(k))||'').replace(/ characters$/i,''):'', // other wikis tag traits ("Bad Characters"), not works
     xw=clean.split(' ').length-norm(text).split(' ').length,rdHit=!!(via&&g.title==via.to),ns=Math.max(near(text,clean)?.86:0,all&&part(text,clean)?.87:0,rdHit&&all?.97:0,xw>2?Math.min(sim(text,clean),.8):sim(text,clean),inSnip&&clean.split(' ').length<=4?.9:0),main=/\((earth-616|new earth|prime earth)\)$/i.test(g.title)?.05:/\((earth|universe)-[^)]*\)$/i.test(g.title)?-.5:0;
    return{id:`FD:${w}:${g.title}`,name:clean,alias:(inSnip||rdHit)&&sim(text,clean)<.85?[text]:[],fd:`${w}:${g.title.replace(/ /g,'_')}`,
     desc:`fictional ${FG.has(w)?'video game ':''}character from ${work?work+' ('+FW[w][0]+')':FW[w][0]}`,fame:0,ns,via:rdHit,rank:ns*2+main-s.indexOf(hit)*.02,ok:true,al:1,
     hf:hint?Math.max(hintFit({desc:`from ${work}`,works:[work,FW[w][0]]},hint),FW[w][1].test(h)?.9:0):0}}).filter(Boolean)}catch{return[]}}))).flat();
 const ok=hits.filter(x=>x.ns>=.85).sort((a,b)=>b.hf-a.hf||b.rank-a.rank);return all?ok:ok[0]||null}
// Every fan-wiki character going by this name (core wikis and the big franchises): for when the namesakes found first don't fit ("Nero" for a bird: Secre Swallowtail).
const fdMore=async text=>{const[a,b]=await Promise.all([fdFind(text,'',0,1).catch(()=>[]),fdFind(text,'',1,1).catch(()=>[])]);const m=new Map();for(const x of[...a||[],...b||[]])m.has(x.id)||m.set(x.id,x);return[...m.values()].sort((x,y)=>(y.via-x.via)||(y.ns-x.ns))}; // a page their name redirects to first ("Nero" -> Secre Swallowtail)

// A character found only on AniList becomes a candidate with id "AL<number>".
async function alFind(text,hint){
 const r=await anilist({name:text},1);const x=r&&(hint?[...r].sort((a,b)=>hintFit(b,hint)-hintFit(a,hint))[0]:r[0]);if(!x||x.ns<.85)return null;
 return{id:'AL'+x.id,name:x.name,alias:x.alt,desc:`fictional character from ${x.from}`,fame:Math.min(120,Math.round(x.fav/100)),ns:x.ns,rank:x.ns*2,ok:true,al:1,hf:hintFit(x,hint)}}
async function anilist(c,find){
 const a=new AbortController(),t=setTimeout(()=>a.abort(),6e3);
 try{const j=await fetch('https://graphql.anilist.co',{method:'POST',signal:a.signal,headers:{'Content-Type':'application/json',Accept:'application/json'},
   body:JSON.stringify({query:'query($s:String){Page(perPage:4){characters(search:$s,sort:SEARCH_MATCH){id favourites name{full alternative}gender description media(perPage:4,sort:POPULARITY_DESC){nodes{title{romaji english}format countryOfOrigin startDate{year}genres}}}}}',variables:{s:c.name}})}).then(r=>r.json());
  return j.data.Page.characters.map(x=>(x.ns=Math.max(sim(c.name,x.name.full||''),...(x.name.alternative||[]).map(n=>sim(c.name,n))),x)).filter(x=>x.ns>.85).map(x=>alMap(x,c.name))}
 catch{return null}finally{clearTimeout(t)}}
// An AniList character as the checker reads it (also used by tools/build-store.mjs).
function alMap(x,asked){const m=x.media.nodes;
   return{id:x.id,fav:x.favourites||0,ns:x.ns,name:x.name.full,alt:(x.name.alternative||[]).filter(Boolean),from:m[0]?.title.english||m[0]?.title.romaji||'anime',
    g:x.gender,exact:norm(x.name.full||'')==norm(asked||''),co:m[0]?.countryOfOrigin,
    d:(x.description||'').replace(/~![\s\S]*?!~/g,'').replace(/<[^>]+>|__|\*\*|[_*#>]|\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\s+/g,' ').trim().slice(0,1500),
    w:m.flatMap(n=>[n.title.english,n.title.romaji]).filter(Boolean).map(norm),
    wt:m.map(n=>`${n.title.english||n.title.romaji} (${AC[n.countryOfOrigin]||''} ${AF[n.format]||''}, ${n.startDate?.year||''}, ${n.genres.join(' ')})`).join('; ')}}

// Country of origin: the character's own, else first appearance, else earliest work. (Stored characters carry it: c.O.)
const orig=c=>c.O?Promise.resolve(c.O):originOf(c.id).catch(()=>[]);
async function originOf(i){
 const r=(await sq(`SELECT ?s ?k ?d WHERE{{wd:${i} wdt:P495 ?k BIND(1 AS ?s)}UNION{wd:${i} wdt:P4584 ?w . ?w wdt:P495 ?k BIND(2 AS ?s)}UNION{wd:${i} wdt:P1441|wdt:P1080 ?w . ?w wdt:P495 ?k BIND(3 AS ?s) OPTIONAL{?w wdt:P577|wdt:P571 ?d}}}`)).results.bindings
  .map(b=>({s:+b.s.value,k:id(b.k.value),d:b.d?.value}));
 for(const s of[1,2]){const x=r.filter(o=>o.s==s);if(x.length)return x.map(o=>o.k)}
 const d=r.filter(o=>o.d).sort((a,b)=>a.d<b.d?-1:1);return(d.length?r.filter(o=>o.d?.slice(0,4)==d[0].d.slice(0,4)):r).map(o=>o.k)}/*}LIVE*//*CLIENT:const FW={},fdFind=null,fdMore=null,candidates=null;*/

// ===== Built-in knowledge (db.js): famous answers and franchises the checker must never get wrong =====
// Matched on whole words of the name or its aliases:
//  "jack sparrow" - all those words appear;  "luffy" - one word: the whole name, or its first/last word ("Monkey D. Luffy")
//  "^king" - only as the first word ("King Dedede");  "$dog" - only as the last word ("Huckleberry Hound")
// db.js loads in the background; until it arrives these simply return false and the other checks carry on.
let KN={},FRX;
// db.js entries: a name, or "name@series" when the name alone is too common ("link@zelda": only Link from Zelda)
const known=(c,p)=>{const D=self.WT_DB;if(!D)return false;
 const names=c.kn&&c.kn[0]===c.name?c.kn[1]:(c.kn=[c.name,[c.name,...c.alias].map(norm).filter(Boolean).map(n=>n.split(' '))])[1]; // (kept: the store builder asks this ~300 times a character)
 return[p.id,...(D.I[p.id]||'').split(' ')].some(i=>(KN[i]||=(D.K[i]||'').split('|').filter(Boolean).map(e=>{const[a,g]=e.split('@');return[a[0],norm(a).split(' '),g&&new RegExp(g.replace(/_/g,' '),'i')]})).some(([m,e,g])=>(!g||g.test(c.desc+' '+(c.works||[]).join(' ')+' '+(c.alias||[]).join(' ')))&&names.some(w=>
  m=='^'?w[0]==e[0]:m=='$'?w.at(-1)==e[0]:e.length>1?e.every(x=>w.includes(x)):w.join(' ')==e[0]||w.length<=4&&(w[0]==e[0]||w.at(-1)==e[0]))))};
const frx=()=>FRX||=self.WT_DB.F.split('\n').map(l=>{const[r,ids]=l.split('>');return[new RegExp('\\b(?:'+r+')(?=\\W|$)','i'),ids.split(' ')]}),
 fromFranchise=t=>!!self.WT_DB&&frx().some(([r,ids])=>!ids.every(i=>/^(fantasy|scifi|horror|comedy)$/.test(i))&&r.test(t));
const franchise=(t,p)=>{const D=self.WT_DB;if(!D)return false;
 return(FRP[p.id]||=frx().filter(([r,ids])=>ids.includes(p.id))).some(([r])=>r.test(t))},FRP={};

// Final verdict, cheapest and surest first:
//  1. corrections from reviewed player reports   2. name rules   3. built-in famous answers and franchises
//  4. Wikidata's structured data   5. everything written about them (Wikipedia, Fandom, AniList, category tags)
// Corrections learned from player reports, after review. 'promptId|Qid': true = counts, false = doesn't.
// Add entries here when reports show the checker got it wrong; they override every other rule.
const DECR={old:[-5000,1950],pre1900:[-5000,1900],ancient:[-5000,1500],y1800:[1800,1900],y1900:[1900,1930],y1930:[1930,1940],y1940:[1940,1950],y1950:[1950,1980],y1960:[1960,1970],y1970:[1970,1980],y1980:[1980,1990],'90s':[1990,2000],y2000:[2000,2010],'2010s':[2010,2020],y2020:[2020,2030]};
/*LIVE{*/const NEG=/\b(?:not|never|no longer|neither|nor|isn't|wasn't|aren't|weren't|doesn't|didn't|won't|pretends? to be|pretended to be|posing as|poses as|disguised as|disguises (?:him|her)self as|mistaken for|faked|fakes|feign\w*|rumou?red to be|believed to be)\s+(?:(?:a|an|the|be|been|being|have|has|had|truly|really|actually|his|her|their|own|quite|entirely)\s+)*[\w-]+/gi;/*}LIVE*/
const  FIX={'artist|Q714051':true,'bird|Q3244512':false,'military|Q3244512':false,'scifi|Q3244512':false,'teacher|Q3244512':false},ORIG={JP:'Q17',KR:'Q884',CN:'Q148',TW:'Q865'};
async function fits(c,p){
 const k=p.id+'|'+c.id;if(k in FIX)return FIX[k];
 if(c.st&&!p.n){const t=await qTier(c,p);if(t!==undefined)return t>=0||t==-1&&!OLD&&!p.x&&(known(c,p)||franchise(c.desc,p))} // the question's answer index decides (db.js lists can still add a yes, unless struck off by hand)
 if(c.Y&&!p.n&&c.Y.includes(p.id))return true; // the built-in store already worked this out
 // what the store already holds about them (their works, their one-line description) can say yes at once - questions
 // added since the store was last built have no stored answers yet
 if(p.nm&&p.nm.test(c.name||''))return true; // the name says it: Scar, One-Eyed Jack, Mr. Snake
 if(c.st&&p.k&&!p.n&&!p.nat&&(p.k[0]=='w'?p.k[1].test((c.works||[]).join(' ; ')):p.k[1].test(c.desc||'')))return true;
 if(c.fd?.startsWith?.('manual:')&&!p.n&&!(OLD||known(c,p)))return!!c.Y?.includes(p.id); // hand-added characters: their list of questions is the whole answer
 if(p.from&&c.Y&&p.from.some(i=>c.Y.includes(i)))return true; // grouped countries: the store already knows the single-country answers
 if(p.ya!=null&&c.Y){const rs=c.Y.map(t=>DECR[t]).filter(Boolean); // wide era questions, from the decade the store already found for them
  if(rs.some(([a,b])=>a>=p.ya&&b<=p.yb))return true;if(rs.length&&!OLD&&rs.every(([a,b])=>b<=p.ya||a>=p.yb))return false}
 if(p.n){const sp=c.said&&norm(c.said)!=norm(c.name)&&near(norm(c.said),norm(c.name)), // "Coby" is just another spelling of Koby: Koby's the name
  // a family or given name alone counts only where the name's first or last letter is asked: "Harribel" for H, "Hermione"
  // ends in a vowel; but "Tony" doesn't make Tony Stark's name short, nor "Potter" make Harry Potter single-named
  pc=c.part&&!/^L[A-Z]$|^(vowelend|bookend)$/.test(p.id);
  return c.said?(sp||pc?[c.name]:c.part||norm(c.said)==norm(c.name)?[c.said,c.name]:[c.said]).some(p.n):[c.name,...c.alias].some(p.n)} // what they called them, or the full name it autocorrected to ("Scrooge" -> Ebenezer Scrooge counts for E); a different name of theirs is just that name ("Clark Kent" isn't an S because he's Superman)
 if(!OLD&&!p.x&&(known(c,p)||franchise(c.desc,p)))return true;
 if(!OLD&&p.nat&&known(c,p))return true; // the country questions' famous answers (db.js) - not their franchises
 // A stored character was checked against this question when the store was built:
 // its "no" is final, so a wrong answer is turned down at once instead of after a slow online re-check
 if(c.st&&!p.n&&!OLD)return false; // (questions newer than the store: only the shortcuts above can say yes - no online check)
/*CLIENT:return false;*//*LIVE{*/ if(c.sf==null&&p.q&&!c.al)c.sf=c.Q?c.Q.includes(p.id):await(c.sfp||ask(c,p)).catch(()=>null);
 if(c.sf)return true;
 const ev=await evidence(c);
 if(!OLD&&!p.x&&franchise(ev.wr,p))return true;
 if(p.nat){if(R(p.nat).test(ev.i.replace(new RegExp(`\\b(?:${p.nat})\\b(?:[\\s-]+[\\w'-]+){0,3}?[\\s-]+(?:comics?|novels?|books?|films?|movies?|series|shows?|television|tv|webtoons?|manhwa|manhua|animat\\w*|video games?|games?|anime|manga|authors?|writers?|novelists?|cartoonists?|artists?|directors?|studios?|publishers?|literature|folklore|fairy tales?|dramas?|sitcoms?|soap operas?|franchises?|children's|media|broadcaster|production|cinema|creators?|poets?|playwrights?|operas?)\\b`,'gi'),' ')))return true;
  // Nothing in their story says where they're from? Then the work's own country stands in (Peppa Pig: UK, Totoro: Japan),
  // unless the text names another country for them.
  {const mine=[].concat(p.natq),os=P.filter(x=>x.nat&&x.nat!=p.nat&&![].concat(x.natq).some(q=>mine.includes(q))).map(x=>x.nat),o=os.join('|'),bare=ev.i.replace(new RegExp(`\\b(?:${o})\\b(?:[\\s-]+[\\w'-]+){0,3}?[\\s-]+(?:comics?|novels?|books?|films?|movies?|series|shows?|television|tv|webtoons?|manhwa|manhua|animat\\w*|video games?|games?|anime|manga|authors?|writers?|novelists?|cartoonists?|artists?|directors?|studios?|publishers?|literature|folklore|fairy tales?|dramas?|sitcoms?|soap operas?|franchises?|children's|media|broadcaster|production|cinema|creators?|poets?|playwrights?|operas?)\\b`,'gi'),' ');
   if(c.al||R(o).test(bare))return false} // another country named for them (not just for a work they're in)
  const k=await orig(c);if([].concat(p.natq).some(q=>k.includes(q)))return true;
  return new RegExp(`\\b(?:${p.nat})\\b(?:[\\s-]+[\\w'-]+){0,3}?[\\s-]+(?:comics?|novels?|books?|films?|movies?|series|shows?|television|tv|webtoons?|manhwa|manhua|animat\\w*|video games?|games?|anime|manga|authors?|writers?|novelists?|cartoonists?|artists?|directors?|studios?|publishers?|literature|folklore|fairy tales?|dramas?|sitcoms?|soap operas?|franchises?|children's|media|broadcaster|production|cinema|creators?|poets?|playwrights?|operas?)\\b`,'i').test(ev.i)} // "from the British children's animated series": the work is British
 if(p.o){const k=c.al?[]:await orig(c);if(k.length)return p.o(k);if(ev.co)return p.o([ORIG[ev.co]||ev.co])}
 if(p.k?.[0]=='g'){if(ev.gender.length)return ev.gender.includes('Q6581072');
  const t=' '+ev.lead.toLowerCase()+' ',f=(t.match(/\b(she|her|hers|herself)\b/g)||[]).length,m=(t.match(/\b(he|him|his|himself)\b/g)||[]).length;
  return f>m&&f>1||R('woman|girl|female|princess|queen|heroine|lady|actress|mother|daughter|sister|wife|witch|goddess|empress|duchess').test(c.desc)}
 if(p.y){const ys=(ev.w.match(/\b(1[5-9]\d\d|20[0-2]\d)\b/g)||[]).map(Number),intro=(ev.w.match(/introduced in (\d{4})/i)||[])[1];
  const deb=(ev.lead.match(/(?:first (?:appear\w*|seen|published|introduced)|introduced|debut\w*|created)[^.;]{0,70}?\b(1[5-9]\d\d|20[0-2]\d)\b/i)||[])[1];
  if(intro&&!OLD)return p.y(+intro); // judged by when the character first appeared, not by any year in their story
  if(deb)return p.y(+deb);
  if(p.q&&!c.al){const v=c.Q2?c.Q2.includes(p.id):await sq(`ASK{${p.q.replace(WD,WD2).replace(/\?c\b/g,'wd:'+c.id)}}`).then(j=>j.boolean).catch(()=>null);if(v!=null)return v}
  return ys.length>0&&p.y(Math.min(...ys))}
 // What they are, not what they deal with: "Fictional monster hunters", "Care of Magical Creatures", "Viking fantasy"
 // trait questions (s): also the later sentences about them (or, for what they are, what those say they are), and for the
 // XA/XB questions the sentences the builder picked from the rest of their pages (ev.xa: how they look and what they can do;
 // ev.xb: what happens to them); without their works' titles and without what's denied ("not a mermaid", "never dies")
 const xx=(XA.test(p.id)?' ; '+(ev.xa||''):'')+(XB.test(p.id)?' ; '+(ev.xb||''):''),
  ex=p.s||xx?(ev[p.k[0]]+(p.s?' ; '+((p.k[0]=='i'?ev.ip:ev.s)||''):'')+xx).replace(ev.tl||/^\b$/,' ').replace(NEG,' '):ev[p.k[0]];
 // (a compound the question itself asks for stays: "vampire hunter" for the hunter question)
 const tx=p.g=='who'||p.g=='job'?ex.replace(/\b(?!bounty\b)[\w-]+ (hunters?|slayers?|killers?|tamers?|trainers?|keepers?|experts?|fighters?|fantasy|films?|movies?|games?)\b/gi,(m,w)=>p.k[1].test(m)&&!p.k[1].test(m.slice(0,-w.length))?m:' '+w).replace(/care of magical creatures|magical creatures|monsters? of the week/gi,' '):ex;
 return!!p.k&&(p.k[1].test(tx)||!!p.k[2]&&p.k[2].test(ev.lead))/*}LIVE*/} // k[2]: a looser test of their full write-up (Deidara calls his explosions "art")
/*LIVE{*/// Which questions may read the sentences picked from the rest of the page (tools/build-store.mjs): xa = how they look
// and what they can do (Appearance/Abilities/Personality sections), xb = what happens to them (story sections, only sentences about them)
const XA=/^(scar|eyepatch|prosthetic|blinddeaf|flyer|elemental|teleport|strength|psychic|shapeshift|healer|martial|hacker|gambler|dancer|halfhuman|secretid|sidekick|antihero|mentor|madsci|rich|reporter|bodyguard|twin|widow|timetravel|cyborg|immortal|archer|hunter)$/,
 XB=/^(dies|revived|traitor|widow|prisoner|antihero|secretid|timetravel|mentor|twin|orphan|immortal|madsci|reporter|rich)$/;/*}LIVE*/

// ===== Rarity: how unlikely is anyone else to think of this character for this prompt? =====
// Four ingredients, each from 0 (obvious) to 1 (rare); obscurity (fame) weighs most.
// The total is snapped to a rank: Rookie 10, Skilled 30, Pro 50, Veteran 85, God 100.
//  fame  - how many Wikipedias have an article on the character (0 = none, 120+ = everywhere)
//  role  - lead or side character? Leads are named in titles, described as protagonists, appear in many works, are heavily documented
//  work  - how famous their most famous work is (a side character from a hit film is still easier to think of than one from a cult comic)
//  theme - for trait prompts (monster, pirate, wizard...): is the work itself ABOUT that trait? A monster from Monsters, Inc. is on-theme;
//          a monster in a comedy cartoon is off-theme, which is rarer thinking.
const TIERS=[[10,'Rookie'],[30,'Skilled'],[50,'Pro'],[85,'Veteran'],[100,'God']],
 lg=n=>Math.min(1,Math.log1p(n)/Math.log1p(120)),
 LEAD=/\b(?<!(?:secondary|supporting|minor|side|co-|deutero) )(protagonist|main character|title character|titular|eponymous|lead character|mascot)\b/i; // "secondary protagonist" (Viper) isn't the lead
async function rarity(c,p){
 if(c.smart)return{pts:0,tier:'Too smart',smart:c.smart,fame:1,name:c.name};
 const it=await qTier(c,p).catch(()=>{});if(it>=0&&c.fd)c={...c,fd:void 0}; // the index has their tier: no slow fan-wiki count
 const themed=(p.g=='who'||p.g=='job')&&p.k&&p.k[0]!='g',
  fame=1-lg(c.fame),out={fame,name:c.name};
 try{if(c.al)throw 0; // not on Wikidata (AniList / Fandom finds): nothing to look up there
  const{st,works,home}=c.R?{st:c.R.st,works:{length:c.R.nw},home:c.R.h}:await rowOf(c), // stored characters carry their row (c.R)
   names=[c.name,...c.alias].flatMap(n=>n.split(/[\s.]+/)).filter(w=>w.length>3).map(w=>w.toLowerCase()),
   titled=c.R?!!c.R.tl:works.some(w=>names.some(n=>w.n.toLowerCase().includes(n))),
   lead=titled||LEAD.test(c.desc),spread=Math.min(1,(works.length-1)/10),doc=Math.min(1,st/80);
  Object.assign(out,{role:1-Math.max(lead?1:0,(spread+doc)/2),lead,works:works.length,home:home?.n,work:home?1-lg(home.sl):1,homeLangs:home?.sl||0});
  if(themed)out.theme=home&&(c.R?c.R.th?.includes(p.id):(p.k[1].ci||p.k[1]).test(home.t))?0:1;
 }catch{out.role=out.work=c.al?.8:.5; // not on Wikidata at all: a deep cut, unless their fan wiki says otherwise
  if(c.fd){const l=await Promise.race([fdLinks(c.fd).catch(()=>null),sleep(1500).then(()=>null)]); // a slow fan wiki never holds up lock-in (its count is kept for next time)
   if(l!=null){const f=Math.log1p(l)/Math.log1p(1000);out.links=l;out.fame=out.role=out.work=1-.7*f*f}}}
 // Obscurity counts most. Weights: fame, role, work, theme.
 const w=out.theme==null?[.65,.2,.15,0]:[.55,.2,.1,.15];
 out.R=w[0]*out.fame+w[1]*out.role+w[2]*out.work+w[3]*(out.theme||0);
 out.raw=10+90*out.R; // 10..100, then snapped to the nearest rank
 const t=TIERS.reduce((b,x)=>Math.abs(x[0]-out.raw)<Math.abs(b[0]-out.raw)?x:b);
 out.pts=t[0];out.tier=t[1];
 // Household names: surface-level answers are always easy, whatever the prompt. "Darth Vader" for a villain is Rookie,
 // even though Star Wars isn't "about" villains. Measured by how widely and how often people read about the character:
 // pop = languages/60 + monthly English Wikipedia readers/40,000. 1.6+ = Rookie (Batman, Spider-Man, Darth Vader, Joker, Hal Jordan),
 // 0.9+ = Skilled at most (Two-Face, Jason Todd, Robin, Thor). Being from a big franchise alone isn't enough.
 try{const v=await views(c);out.views=v;out.pop=Math.max(Math.min(c.fame||0,150)/60+v/4e4,ALIST.has(c.id)?1.6:0);
  // Shakespeare's supporting cast get readers from the paintings, songs and set texts (Ophelia: ~60,000 a month), not
  // from being the first answer anyone gives: Skilled at most for them; the title characters are handled below
  const cap=out.pop>=1.6&&!(p.id=='shakespeare'&&!out.lead)?TIERS[0]:out.pop>=.9?TIERS[1]:null;if(cap&&cap[0]<out.pts){out.pts=cap[0];out.tier=cap[1];out.famous=1}}catch{}
 // The lead of a very widely known work is a household name even when readers go to the work's article, not theirs
 // (Garfield, Simba, Moana): Skilled at most.
 if(out.lead&&out.homeLangs>=60&&out.pts>TIERS[1][0]){out.pts=TIERS[1][0];out.tier=TIERS[1][1];out.star=1}
 // On a studio or franchise question, the lead of its flagship work is the first answer anyone gives (Shrek and Po
 // for DreamWorks, Naruto for Naruto): Rookie.
 if((p.g=='brand'||p.g=='world'||p.id=='shakespeare')&&out.lead&&out.homeLangs>=60&&out.pts>TIERS[0][0]){out.pts=TIERS[0][0];out.tier=TIERS[0][1];out.star=1}
 if(c.amb&&out.pts>TIERS[1][0]){out.pts=TIERS[1][0];out.tier=TIERS[1][1];out.amb=c.amb}
 // The face of the question: their very name is the theme and they're well known (Frankenstein's monster for "a monster",
 // Cookie Monster too): the first answer anyone thinks of.
 if(p.k?.[1]&&(p.g=='who'||p.g=='job')&&(p.k[1].ci||p.k[1]).test(c.name)&&(c.fame||0)>=20&&out.pts>TIERS[0][0]){out.pts=TIERS[0][0];out.tier=TIERS[0][1];out.icon=1}
 if(it>=0){const t=TIERS[it%5];out.pts=t[0];out.tier=t[1]; // the question's answer index (as worked out above at build, or set by hand)
  if(it<5&&c.amb&&out.pts>TIERS[1][0]){out.pts=TIERS[1][0];out.tier=TIERS[1][1];out.amb=c.amb}}
 return out}
// What Wikidata says about how central they are: statement count and the works they're in (most famous first).
async function rowOf(c){const r=(await sq(`SELECT ?st ?w ?wl ?wd ?sl (GROUP_CONCAT(DISTINCT ?gl;separator=", ") AS ?g) WHERE{wd:${c.id} wikibase:statements ?st .
   OPTIONAL{wd:${c.id} wdt:P1441|wdt:P4584|wdt:P179 ?w . ?w wikibase:sitelinks ?sl . OPTIONAL{?w rdfs:label ?wl FILTER(LANG(?wl)="en")}
   OPTIONAL{?w schema:description ?wd FILTER(LANG(?wd)="en")} OPTIONAL{?w wdt:P136 ?gn . ?gn rdfs:label ?gl FILTER(LANG(?gl)="en")}}}GROUP BY ?st ?w ?wl ?wd ?sl`)).results.bindings,
 works=r.filter(b=>b.w).map(b=>({n:b.wl?.value||(b.wd?.value||'').replace(/ (directed|by|from) .*/,'')||'',t:`${b.wl?.value||''} ${b.wd?.value||''} ${b.g?.value||''}`,sl:+b.sl.value})).sort((a,b)=>b.sl-a.sl);return{st:+(r[0]?.st.value||0),works,home:works[0]}}
// Average monthly readers of the character's English Wikipedia article over the last year (0 if none). Cached per character.
// Fan-wiki-only finds: how many of the wiki's articles link to them (up to 1000), as a stand-in for how well known they
// are there. ~10 links = God-tier deep cut, ~300 (Peely) = Pro, 1000+ (a main character) = Skilled.
const FL={};
async function fdLinks(fd){if(fd in FL)return FL[fd];const i=fd.indexOf(':'),w=fd.slice(0,i),t=fd.slice(i+1).replace(/_/g,' ');let n=0,k='';
 for(let r=0;r<2;r++){const j=await get(`https://${w}.fandom.com/api.php?format=json&origin=*&action=query&list=backlinks&bllimit=500&blnamespace=0&blfilterredir=nonredirects&bltitle=${encodeURIComponent(t)}${k?'&blcontinue='+encodeURIComponent(k):''}`,6e3,0);
  n+=j.query.backlinks.length;k=j.continue?.blcontinue;if(!k)break}
 return FL[fd]=n}
const PV={};
// ===== The built-in store =====
// store/n/<xx>.json: name -> character ids (most famous first), by the name's first two letters ("~word": one word of a longer name)
// store/c/<n>.json: the characters themselves, by id number % 512: names, description, works, the questions they fit (Y),
// Wikidata's answers (Q, Q2), country of origin (O) and what rarity needs (R). Built monthly by tools/build-store.mjs.
let HS=0,NT=0,RT=0; // when GitHub's raw-file server last beat github.io; when github.io last answered; how long it usually takes
const SN={},SC={},SHARDS=512,SD=typeof location!='undefined'&&/storetest/.test(location.search)?'store-test/':'store/', // ?storetest: try a trial build
 shardOf=k=>{const s=k.slice(0,2).replace(/[^a-z0-9]/g,'_');return s.length==2?s:s+'_'},
 // which build: file addresses carry its date, so a new monthly build is fetched at once and saved copies stay valid
 // meta.json: which build (file addresses carry it), how many character files, which name files are split by three letters
 // Some networks leave the connection to github.io dead after a few seconds idle, and the next request then hangs
 // ~10 s before the browser notices. So a store file that hasn't arrived in 0.45 s is also asked for from GitHub's
 // raw-file server (a separate connection, same files) and whichever answers first is used.
 MIR=typeof location!='undefined'&&/\.github\.io$|whosthatgame\.co\.uk$/.test(location.hostname)&&SD=='store/'?'https://raw.githubusercontent.com/ABSOLUTELY-NOT-EDEN/whos-that/main/':'',
 // Three ways to the same file: github.io (1), GitHub's raw-file server (2) and github.io again on a separate, fresh
 // connection (3: a request without cookies doesn't share the stalled one; its own address so it doesn't queue behind 1
 // in the browser cache). Whichever answers first is used and the others are cancelled, so a slow link isn't shared.
 hf=(u,o)=>new Promise((res,rej)=>{let pend=0,done=0;const on=[],ac=[],tm=[],
  go=l=>{if(done||on[l])return;on[l]=1;pend++;const c=typeof AbortController=='function'?new AbortController():null,t0=Date.now();ac.push(c);
   fetch(l==2?MIR+u.replace(/^\.?\//,''):l==3?u+(/\?/.test(u)?'&':'?')+'h=3':u,{...o,...(l==3?{credentials:'omit'}:{}),...(c?{signal:c.signal}:{})}).then(r=>{if(done)return;
    if(r.ok||l!=2&&r.status==404){done=1;tm.forEach(clearTimeout);ac.forEach(a=>a&&a!=c&&a.abort());if(l==1){NT=Date.now();RT=RT?RT*.8+(NT-t0)*.2:NT-t0}else HS=Date.now();res(r)}else lost(l)},()=>lost(l))},
  lost=l=>{pend--;if(done)return;if(MIR&&!(on[2]&&on[3])){go(2);go(3);return}if(!pend){done=1;rej(Error('net'))}};
  go(1);if(MIR){const q=Date.now()-HS<20e3,d=Math.min(1500,Math.max(450,RT*2.5));tm.push(setTimeout(()=>go(2),q?0:d),setTimeout(()=>go(3),q?500:d+1e3))}}), // github.io just stalled: ask both at once for a while // a slow but working link (answers in RT ms): wait longer before asking twice
 // meta.json says which build (and how the files are laid out): without it every name would look unknown, so a failed
 // fetch is retried, and if it still fails the store counts as unreachable (null) until a later lookup gets it.
 MF=()=>hf(SD+'meta.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()),
 SM=typeof fetch=='function'?MF().catch(()=>sleep(1e3).then(MF)).catch(()=>({__x:1})):Promise.resolve({}),
 metaOk=m=>{if(!m.__x)return 1;if(!m.__r){m.__r=1;MF().then(n=>{if(n.built){Object.assign(m,n);delete m.__x}}).catch(()=>0).finally(()=>delete m.__r)}return 0},
 // a build's files never change (their address carries the build), so a saved copy is used without asking GitHub again
 sget=(m,k,u)=>m[k]||(m[k]=SM.then(M=>M.__x?Promise.reject():hf(u+'?b='+(M.built||''),M.built?{cache:'force-cache'}:void 0).then(r=>r.status==404&&M.built?hf(u+'?b='+M.built,{cache:'no-cache'}):r)).then(r=>r.ok?r.json():r.status==404?{}:Promise.reject()).catch(()=>{delete m[k];return null})), // a hiccup isn't remembered as an empty file: the next lookup tries again // a saved "no such file" is checked once more
 SR={},realName=async t=>{const k=norm(t||'');if(k.length<3)return null;const s=(k.slice(0,2).replace(/[^a-z0-9]/g,'_')+'_').slice(0,2),f=await sget(SR,s,`real/${s}.json`);return f?.[k]||null}, // famous real people (tools/real-people.mjs)
 nameShard=async t=>{const k=norm(t||'');if(k.length<2)return null;const m=await SM;if(!metaOk(m))return null;const s2=shardOf(k),s3=(k.slice(0,3).replace(/[^a-z0-9]/g,'_')+'__').slice(0,3),s=(m.split||[]).includes(s2)?(m.split3||[]).includes(s3)?(k.slice(0,4).replace(/[^a-z0-9]/g,'_')+'___').slice(0,4):s3:s2;return sget(SN,s,`${SD}n/${s}.json`)}, // meta.split3: big three-letter files split again by four letters
 storeRec=async id=>{if(!/^(Q\d+|AL\d+|FD:.+)$/.test(id))return null;const M=await SM;if(!metaOk(M))return null;const n=M.shards||SHARDS,
  s=/^FD:/.test(id)?[...id].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7)%n:+id.replace(/\D/g,'')%n; // fan-wiki pages: by a hash of the id
  const r=(await sget(SC,s,`${SD}c/${s}.json`))?.[id];if(r&&typeof r.Y=='string')r.Y=(r.Y.match(/../g)||[]).map(x=>M.asks?.[parseInt(x,36)]).filter(Boolean); // Y as one string of 2-character numbers into meta.asks (smaller files)
  return r||null},
 // a stored character's facts on a candidate (stored answers make fits() and rarity() instant)
 withRec=(c,r)=>Object.assign(c,{al:r.al||c.al,fd:r.fd||c.fd,Y:r.Y||[],Q:r.Y||[],Q2:r.Y||[],O:r.O||[],R:r.R,v:r.v,works:c.works?.length?c.works:r.w||[],st:1});
// The per-question answer index (store/q/<question>/<n>.json, tools/qindex.mjs): who counts for a question, and how rare
// each is for it. meta.q[question] = its number of files; a character's file and key are two hashes of their id. A
// question without one (newer than the store) or a file that can't be fetched: the stored answers Y decide, as before.
const qh=(s,h,m,r)=>{for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),m);if(r)h^=h>>>r}return h>>>0}, // two unrelated hashes (FNV-1a; a murmur-style mix)
 qKey=(id,n)=>[qh(id,2166136261,16777619)%n,(qh(id,2538058380,1540483477,15)%2176782336).toString(36).padStart(6,'0')],
 SQI={},QM={},qN=async p=>!p||p.n?0:(await SM).q?.[p.id]||0,
 qGet=(q,s)=>QM[q+'/'+s]||(QM[q+'/'+s]=sget(SQI,q+'/'+s,`${SD}q/${q}/${s}.json`).then(a=>{if(!a){delete QM[q+'/'+s];return null}
  const m=new Map();(Array.isArray(a)?a:[]).forEach((t,i)=>{for(let j=0;j+6<=t.length;j+=6)m.set(t.slice(j,j+6),i<10?i:-2)});return m})),
 // tier 0..4 (Rookie..God; 5..9 set by hand), -1 not in the index, -2 struck off it by hand, undefined no index to ask
 qTier=async(c,p)=>{if(!c?.st||!p||p.n)return;const n=await qN(p);if(!n)return;c.qi||={};if(p.id in c.qi)return c.qi[p.id];
  const[s,k]=qKey(c.id,n),m=await qGet(p.id,s);if(!m)return;return c.qi[p.id]=m.has(k)?m.get(k):-1};
// The better-known characters' names, all in one file (store/fam.json): a slip anywhere in a name still finds them
// ("Mikey Mouse" is in a different name file from Mickey Mouse). Fetched the first time it's needed, or once the page is idle.
// meta.fam 'ps': split instead into fam/a<first two letters>.json and fam/z<last two letters>.json, and a typo reads the two
// for its own name (~10 KB, not the whole 900 KB list): one slip leaves the start or the end of a name as it was.
const SF={},famAll=()=>sget(SF,'f',`${SD}fam.json`).then(F=>{if(F)Object.defineProperty(F,'__f',{value:1});return F}),
 famNames=async k=>{const M=await SM;if(M.fam!='ps')return famAll();
 const b=norm(k||'');if(b.length<2)return null;const f=s=>s.replace(/[^a-z0-9]/g,'_'),a='a'+f(b.slice(0,2)),z='z'+f(b.slice(-2)),
  [A,Z]=await Promise.all([sget(SF,a,`${SD}fam/${a}.json`),sget(SF,z,`${SD}fam/${z}.json`)]);if(!A&&!Z)return null;
 const F=Object.assign(Object.create(null),A,Z);Object.defineProperty(F,'__f',{value:1});return F};
if(typeof window!='undefined')setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>famNames()),6000);
// While they type: fetch what the lookup of the name so far will read, so Guess finds it already here. A name in the
// file: its characters' files (the ones storeFind reads). Not (yet) a name: a slip would need the files the typo search
// reads (the first-letter-slip name files and fam.json).
async function storeWarm(text,p){const k=norm(text||'');if(k.length<3)return;const m=await nameShard(text);if(!m)return;
 const ids=m[k]||m['~'+k];
 if(ids){const tok=m[k]&&m['~'+k]?m['~'+k].filter(i=>!ids.includes(i)).slice(0,4):[],w=[...ids.slice(0,8),...tok];for(const i of w)storeRec(i).catch(()=>0);
  const n=await qN(p);if(n)for(const i of w)qGet(p.id,qKey(i,n)[0]); // and the question's answer-index files they're in
  return}
 if(k.length<4)return; // (~15 KB on average)
 for(const a of TYPO1[k[0]]||[])nameShard(a+k.slice(1)).catch(()=>0);famNames(k)}
// Keep the connection to github.io busy while a question is up: one that sits idle ~10 s can stall the next request
// for ~10 s (see hf). A tiny request every few seconds of quiet keeps it alive; one that doesn't answer quickly means
// the connection is already dead, so the next lookups go to the other servers at once instead of waiting 0.45 s.
const warm=()=>{if(!MIR||typeof document!='undefined'&&document.visibilityState=='hidden'||Date.now()-NT<7e3)return;
 let ok=0;NT=Date.now();fetch(SD+'meta.json?w='+NT,{method:'HEAD',cache:'no-store'}).then(()=>{ok=1;NT=Date.now()},()=>0);setTimeout(()=>{if(!ok&&RT)HS=Date.now()},Math.max(800,RT*3))};
const TYPO1={c:['k','s'],k:['c','q'],q:['k','c'],s:['c','z'],z:['s','x'],x:['z'],g:['j'],j:['g','y'],y:['i','j'],i:['y','e'],e:['i','a'],a:['e','o'],o:['a','u'],u:['o'],v:['w','b'],w:['v'],b:['v','p'],p:['b'],d:['t'],t:['d'],f:['v'],m:['n'],n:['m']};
async function storeFind(text,hint,p){
 const m=await Promise.race([nameShard(text),sleep(6000).then(()=>null)]);if(!m)return null;
 const k=norm(text);let ids=m[k],ns=1,tok=[];
 if(!ids&&m['~'+k]){ids=m['~'+k];ns=.9} // "Luffy": one word of "Monkey D. Luffy"
 else if(ids&&m['~'+k])tok=m['~'+k].filter(i=>!ids.includes(i)).slice(0,4); // "Wanda": Wanda Maximoff as well as the minor characters called just Wanda
 if(!ids&&!tok.length&&/^\S+ \S+$/.test(k)){const r=k.split(' ').reverse().join(' '),m2=await Promise.race([nameShard(r).catch(()=>null),sleep(3000).then(()=>null)]);if(m2?.[r])ids=m2[r]} // family name first: "Harribel Tier", "Kurosaki Ichigo"
 let far=new Set(),ftok=new Set(),sd=new Map();
 if(!ids&&k.length>=4){const lim=k.length>=8?2:1,L=k.length>=9?3:k.length>=5?2:lim, // up to three slips in a long name, but only to the better known (fam.json) // one slip, two in a long name ('hermoine granger'); 'bloom doom' isn't 'black doom'
  // a slip in the first letter lives in another name file: "Cirby" is Kirby, "Sinderella" Cinderella
  vs=[...new Set((TYPO1[k[0]]||[]).map(a=>a+k.slice(1)))],
  ms=[m,...((await Promise.race([Promise.all([...vs.map(v=>nameShard(v).catch(()=>null)),famNames(k)]),sleep(3000).then(()=>[])]))||[]).filter(Boolean)],hits=[],
  scan=M=>{for(const x of Object.keys(M)){const t=x[0]=='~';if(t&&!M.__f)continue;const y=t?x.slice(1):x;if(Math.abs(y.length-k.length)<=L){const d=lev(k,y);if(d<=L&&(d<3||M.__f))hits.push([x,d,M])}}};
  for(const M of new Set(ms))scan(M);
  if(!hits.length&&(await SM).fam=='ps'){const F=await Promise.race([famAll(),sleep(3000).then(()=>null)]);if(F)scan(F)} // slips at both ends of a name: the whole list, as before
  hits.sort((a,b)=>a[1]-b[1]);const n1=hits.filter(h=>h[1]<=lim),n2=hits.filter(h=>h[1]>lim).slice(0,24);
  // two slips only reach the well known ("Zelder" is Zelda, not an obscure Zelger one letter away): checked below
  if(hits.length){ids=[...new Set([...n1.map(h=>h[2][h[0]][0]),...n2.map(h=>h[2][h[0]][0]),...n1.flatMap(h=>h[2][h[0]])])];far=new Set(n2.map(h=>h[2][h[0]][0]).filter(i=>!n1.some(h=>h[2][h[0]].includes(i))));ftok=new Set(n1.filter(h=>h[0][0]=='~').map(h=>h[2][h[0]][0]).filter(i=>!n1.some(h=>h[0][0]!='~'&&h[2][h[0]].includes(i))));ns=.88
  for(const[x,d,M]of hits){const f=(x[0]=='~'?x[1]:x[0])==k[0];for(const i of M[x]){const o=sd.get(i);if(!o||d<o[0]||d==o[0]&&f&&!o[1])sd.set(i,[d,f])}}}} // how far each is from what they typed
 if(!ids)return []; // not in the store at all: no such character (the store is the whole answer now - no slow online search)
 const first=[...ids.slice(0,ns==.88?24:8),...tok];
 let rs=await Promise.race([Promise.all(first.map(i=>storeRec(i).then(r=>r&&[i,r]))),sleep(6000).then(()=>null)]);if(!rs)return null;
 // A name many characters share ("Jay", "Zane"): if none of the best-known few fits the question (or the series in
 // brackets), look further down the list for one who does - the question says which one they meant
 {const more=[...new Set([...ids.slice(first.length-tok.length,60),...(m['~'+k]||[]).slice(0,40)])].filter(i=>!first.includes(i));
  const want=r=>{const o={name:r.n,alias:r.a||[],desc:r.d||'',works:r.w||[]};return hint?hintFit(o,hint)>0:p&&!p.n&&((r.Y||[]).includes(p.id)||known(o,p))};
  if(more.length&&(hint||p&&!p.n)&&!rs.some(x=>x&&want(x[1]))){const r2=await Promise.race([Promise.all(more.map(i=>storeRec(i).then(r=>r&&want(r)&&[i,r]))),sleep(2500).then(()=>[])]);rs=[...rs,...r2]}}
 let cs=rs.filter(Boolean).map(([id,r])=>withRec({id,name:r.n,alias:r.a||[],desc:r.d||'',fame:r.f||0,wp:r.wp||'',ok:true,ns:tok.includes(id)?.9:ns,tk:tok.includes(id),far:far.has(id),ft:ftok.has(id),n:0,hf:0,rank:2,idx:1},r));
 if(p&&!p.n&&cs.length&&await qN(p)){const ts=await Promise.race([Promise.all(cs.map(c=>qTier(c,p).catch(()=>{}))),sleep(5000).then(()=>null)]); // (fetched while they typed: storeWarm)
  if(ts)cs.forEach((c,i)=>{const t=ts[i];if(t===undefined)return;const y=c.Y.includes(p.id);if(t>=0&&!y)c.Y=[...c.Y,p.id];else if(t<0&&y)c.Y=c.Y.filter(x=>x!=p.id)})}
 // two slips or more only reach the better known (5+ Wikipedias; 10+ and the same first letter if it's two slips in a short name):
 // "Hitler" isn't Killua (nickname Killer), "Qbert" isn't the Hulk, however well they'd fit the question
 cs=cs.filter(c=>{const o=sd.get(c.id);if(!o||o[0]<2)return true;return c.far?c.fame>=10&&o[1]:(c.fame||0)>=5});
 {const nb=Math.max(0,...cs.filter(c=>!c.far&&!c.ft).map(c=>c.fame||0));cs=cs.filter(c=>!c.far||c.Y?.includes(p?.id)||nb<Math.max(10,c.fame/2))} // one slip to someone well known beats two ("Cirby": Kirby, not Circe)
 // the one actually called that counts triple against one who's also known by it: "Jupiter" is Jupiter, not Zeus,
 // but "Frankenstein" is still Mary Shelley's monster, not a minor comics character called just Frankenstein
 {const f1=c=>{if(ns!=.88)return 1;const ns_=[c.name,...c.alias].filter(Boolean),b=ns_.reduce((b,n)=>sim(text,n)>sim(text,b)?n:b,ns_[0]);return norm(b)[0]==k[0]?1:.6}, // a typo: slips in the first letter are rarer ("Narto" is Naruto, not Barto)
  // and with a typo, the question says who they meant: someone it fits beats someone it doesn't
  fq=c=>{const o=sd.get(c.id);return ns==.88&&o&&o[0]<2&&o[1]&&c.Y?.includes(p?.id)?3:1}, // (one slip, not in the first letter: "Narto" is Naruto, not Bart Simpson)
  w=c=>((c.fame||0)+(ns==.88?1:0))*(norm(c.name)==k?3:c.tk||c.ft?.8:c.far?.7:1)*f1(c)*fq(c)+(norm(c.name)==k?.5:0);cs.sort((a,b)=>w(b)-w(a)||(b.R?.st||0)-(a.R?.st||0))} // a tie (duplicates share fame): the fuller record, not a stage-musical stub
 // A well-known character typed by name isn't any other wiki's page of that name (a cameo on the Angry Birds wiki,
 // Garfield in Dexter), nor a far lesser one who only shares a word or alias of it ("Batman": Tim Drake, The Batman Who Laughs)
 {const T=cs[0];if(!hint&&T&&ns==1&&norm(T.name)==k&&/^Q/.test(T.id)&&T.fame>=10){const tt=titles(T);
  // (not the umbrella wikis that hold their own page - Disney, Villains, Heroes - nor holders of a shared title: "Hawkgirl")
  const own=c=>/^FD:(disney|villains|hero|heroes|pixar|dreamworks):/.test(c.id)||titles(c).some(t=>tt.includes(t)),mantle=/\b(name|title|mantle|codename)s? (of|used by|held by|shared by) (several|multiple|various|many)\b/i.test(T.desc);
  cs=cs.filter(c=>c==T||(norm(c.name)==k?own(c)||!/^(FD|AL)/.test(c.id)&&!(T.fame>=20&&(c.fame||0)*10<T.fame):mantle||!(T.fame>=20&&(c.fame||0)*3<T.fame)))}} // (an obscure namesake of a household name: "Batman" in One Piece)
 // A famous real person's name (real/<2 letters>.json, tools/real-people.mjs) never autocorrects to some other character
 // ("Abraham Lincoln" isn't the Disney wiki's Abraslam Lincoln, "Hitler" isn't Killua, nickname Killer). A fictional
 // version called exactly that (Family Guy's Barack Obama) counts as Too smart (0); nothing else left: "isn't fictional".
 {let R=await Promise.race([realName(text),sleep(2500).then(()=>null)]);if(R&&!/\s/.test(k)&&R[2]<100)R=null; // (a one-word name: only the very famous - "Dante" is a footballer too)
 if(R){const sur=!!R[3],rn=norm(R[0]),called_=c=>[c.name,...c.alias].some(n=>norm(n)==k||norm(n)==rn),
   vers=c=>new RegExp(`\\b(${rn.split(' ').at(-1)}|fictional version|fictionali[sz]ed|parody|caricature|portrayal|depiction|as depicted|based on)\\b`).test(norm(c.desc||''));
  if(ns==.88)cs=sur?cs.filter(c=>[c.name,...c.alias].some(n=>norm(n).split(' ').includes(k))):[]; // a real name never autocorrects to a fictional lookalike ("Lincoln" can still be Lincoln Loud)
  else if(!sur)cs=cs.filter(c=>called_(c)||c.tk);
  const wiki=c=>/^(FD|AL)/.test(c.id)&&!/^FD:manual:/.test(c.id); // a fan-wiki or AniList page, not one added by hand
  if(!sur)cs.forEach(c=>{if(called_(c)&&!c.tk&&(norm(c.name)!=k&&norm(c.name)!=rn||wiki(c)||(c.fame||0)<10||vers(c)))c.smart=R[0]});
  else cs.forEach(c=>{const n=norm(c.name);if(n==rn||n==k&&wiki(c)&&(c.fame||0)<5)c.smart=R[0]}); // "Hitler": Family Guy's; not Caesar the ape, Animal Farm's Napoleon
  cs.sort((a,b)=>(norm(b.name)==k)-(norm(a.name)==k)); // (Family Guy's "Barack Obama" before AniList's Barack Ozma)
  if(!cs.length){const o=[];o.real={name:R[0],desc:R[1]};return o}}}
 if(hint){cs.forEach(c=>c.hf=hintFit(c,hint));cs=cs.filter(c=>c.hf>0).sort((a,b)=>b.hf-a.hf||b.fame-a.fame);if(!cs.length)return[]}
 for(const c of cs){called(text,c);if(c.v>=0)PV[c.id]=c.v}
 // a bare name that many characters share scores Skilled at most (as in identify())
 if(!hint&&ns==1&&ids.length>=4&&!/\s/.test(text.trim()))cs.forEach(c=>c.amb=ids.length);
 if(cs[0])cs[0].rp=rarity(cs[0],p); // (no background evidence fetch: a stored character is judged from the store alone)
 return cs}
// A-listers whose readers are split across several articles ("Flash" readers mostly land on the mantle's page, not Barry Allen's).
const ALIST=new Set(['Q2258938']);
async function views(c){if(c.al||!/^Q\d+$/.test(c.id))return 0;if(c.id in PV)return PV[c.id];if(c.v!=null&&c.v>=0)return PV[c.id]=c.v;
 let t=c.wp;if(t==null){const e=(await ents([c.id],'sitelinks','&sitefilter=enwiki'))[c.id];t=c.wp=e?.sitelinks?.enwiki?.title||''}
 if(!t)return PV[c.id]=0;
 const d=new Date(),m=x=>x.toISOString().slice(0,7).replace('-','')+'0100',b=new Date(d.getFullYear()-1,d.getMonth(),1),e=new Date(d.getFullYear(),d.getMonth(),0);
 const j=await Promise.race([fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(t.replace(/ /g,'_'))}/monthly/${m(b)}/${m(e)}`).then(r=>r.ok?r.json():{items:[]}),sleep(4000).then(()=>null)]);if(!j)throw Error('slow');
 const v=(j.items||[]).map(i=>i.views);return PV[c.id]=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):0}

// ===== Answer review: example answers for a question, from obvious (Rookie) to rarest (God) =====
// Pulls characters that fit the question straight from Wikidata, picks a spread from famous to obscure,
// and scores each one with the same rarity() the game uses, so the tiers shown are the real ones.
const EXT='VALUES ?ty {wd:Q15632617 wd:Q95074 wd:Q1569167 wd:Q15773347 wd:Q15773317 wd:Q80447738 wd:Q87576284 wd:Q1114461 wd:Q3658341} ?c wdt:P31 ?ty .',
 EXQ={japan:`${W} ?w wdt:P495 wd:Q17 .`,elsewhere:`${W} ?w wdt:P495 wd:Q30 .`};
// Pre-worked examples ship in ex/<question>.json (built from src/ex.js; a review reads only its own five questions'
// files, ~1 KB each, not all of ex.js); live lookup is the fallback. EXV (set by build.sh) changes with ex.js.
const EXL={},exList=id=>EXL[id]||=hf(`ex/${id}.json?v=${typeof EXV!='undefined'?EXV:''}`).then(r=>r.ok?r.json():[]).catch(()=>{delete EXL[id];return[]});
async function examples(p,onStep){
 const pre=(await exList(p.id)).map(x=>({name:x.n,id:x.i,pts:x.p,tier:x.t,desc:''}));if(pre.length>=5)return pre;
 try{const r=await examplesLive(p,onStep);return r.length>pre.length?r:pre}catch{return pre}}
async function examplesLive(p,onStep){
 const key='whos-that:ex:'+p.id,old=(()=>{try{return JSON.parse(localStorage.getItem(key))}catch{}})();
 if(old&&Date.now()-old.t<7*864e5)return old.r;
 const pat=p.q||EXQ[p.id]||EXT,
  rows=(await sq(`SELECT ?c ?l ?d ?sl WHERE{${pat} MINUS{?c wdt:P31 wd:Q5} ?c wikibase:sitelinks ?sl . FILTER(?sl>0)
   ?c rdfs:label ?l FILTER(LANG(?l)="en") OPTIONAL{?c schema:description ?d FILTER(LANG(?d)="en")}} LIMIT ${p.q||EXQ[p.id]?600:4000}`,15e3)).results.bindings;
 let pool=rows.map(b=>({id:id(b.c.value),name:b.l.value,desc:b.d?.value||'',fame:+b.sl.value,alias:[]}))
  .filter(c=>!/^Q\d+$/.test(c.name)&&!REAL.test(c.desc)&&!NOTCH.test(c.desc));
 if(!p.q&&!EXQ[p.id])pool=pool.filter(c=>p.n?p.n(c.name):p.k&&p.k[1].test(c.desc)); // name rules, or words in the description
 pool=[...new Map(pool.map(c=>[c.id,c])).values()].sort((a,b)=>b.fame-a.fame);
 // a spread: a few household names, a middle band, and plenty of deep cuts (that's where God answers live)
 const n=pool.length,at=f=>pool[Math.min(n-1,Math.floor(f*(n-1)))],picks=[...new Set([0,.02,.05,.1,.2,.3,.45,.6,.7,.8,.88,.94,1].map(at))].filter(Boolean);
 const out=[];
 for(const c of picks){try{const r=await rarity(c,p);out.push({name:c.name,desc:c.desc,id:c.id,pts:r.pts,tier:r.tier});onStep?.(out)}catch{}await sleep(250)}
 out.sort((a,b)=>b.pts-a.pts||a.name.localeCompare(b.name));
 try{localStorage.setItem(key,JSON.stringify({t:Date.now(),r:out}))}catch{}
 return out}
