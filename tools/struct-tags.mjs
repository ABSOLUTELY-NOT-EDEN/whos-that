// Structured answers: question ids a character gets from data that LISTS the trait, not from prose.
// Used by build-store.mjs (step 8): Y = fits() answers ∪ structTags(...). Nothing here ships to the browser.
//
// Three sources, all already downloaded by the builder (no new requests except the redirect-categories call):
//  1. Wikidata claims (exact item ids, plus the question's own regex on the labels of a few "what/who they are" properties,
//     tested WITHOUT blanking the character's own name, so Mr. Snake's "anthropomorphic snake" counts).
//  2. Wikipedia categories of the character's OWN article, or of their own redirect page (categorized redirects), never the
//     categories of a "List of X characters" article a redirect leads to.
//  3. Every fan-wiki category of their page (not just the first 40).

// ---- 1a. Wikidata: property -> item ids, per question ----
// P2563 superhuman feature/ability, P1050 medical condition, P1552 has characteristic, P5800 narrative role,
// P9071 character type, P793 significant event, P106 occupation, P31 instance of.
const A = 'P2563', ROLE = ['P5800', 'P9071', 'P1552', 'P31'];
export const WDMAP = {
  flyer: [[[A], ['Q51879220', 'Q1892035']]],                                     // flight, levitation
  strength: [[[A], ['Q4386945']]],                                               // superhuman strength
  teleport: [[[A], ['Q11032077', 'Q24068064', 'Q47148394']]],                    // teleportation, invisible person, intangibility (+ "invisibility" via the label regex)
  psychic: [[[A, 'P31'], ['Q186446', 'Q170612', 'Q6863554', 'Q520667', 'Q107451060']]], // telekinesis, telepathy, mind control, precognition, telepath
  elemental: [[[A], ['Q2069787', 'Q1879366', 'Q2649737', 'Q10751042', 'Q114099198']]], // pyro/electro/cryokinesis, firebending, lightning redirection
  timetravel: [[[A], ['Q182154']]],
  revived: [[[A, 'P793'], ['Q188681']]],                                         // resurrection
  dies: [[['P570', 'P509', 'P1196'], '*']],                                       // any date / cause / manner of death
  blinddeaf: [[['P1050', 'P1552'], ['Q10874', 'Q12133', 'Q671776']]],             // blindness, deafness, muteness
  eyepatch: [[['P1050', 'P1552'], ['Q3321212']]],                                 // one-eyed
  scar: [[['P1552'], ['Q206060']]],
  sidekick: [[ROLE, ['Q281525']]],
  mentor: [[[...ROLE, 'P106'], ['Q16515647', 'Q10833319']]],                    // mentor, martial arts teacher
  madsci: [[[...ROLE, 'P106'], ['Q614130']]],                                    // mad scientist
  widow: [[ROLE, ['Q18646998']]],                                                // widower (widow: label rule below)
  hunter: [[['P106', 'P31'], ['Q1058307', 'Q58795262', 'Q55971808']]],          // vampire / demon / monster hunter
  reporter: [[['P106'], ['Q1930187', 'Q42909', 'Q270389']]],
  dancer: [[['P106'], ['Q5716684', 'Q805221']]],
  gambler: [[['P106'], ['Q9286830']]],
  hacker: [[['P106'], ['Q1487']]],
  thief: [[['P106'], ['Q3562775', 'Q52169820', 'Q10591707']]],
  bodyguard: [[['P106'], ['Q851436']]],
  healer: [[['P106'], ['Q186360', 'Q2518689']]],
  prisoner: [[['P106', 'P31'], ['Q1862087']]],
  mobster: [[['P106', 'P31'], ['Q1404030', 'Q183287', 'Q46961']]],
  halfhuman: [[['P31'], ['Q30168244', 'Q110625676', 'Q58797186', 'Q89049176', 'Q2035494']]], // human hybrid, ET-human hybrid, half-demon, dhampir, half-elven
  clone: [[['P31'], ['Q18327525']]],
  object: [[['P31'], ['Q15707563']]],                                              // fictional automobile
  skeleton: [[['P31'], ['Q113124234']]],
};
// ---- 1b. the question's own regex on labels (raw, own name NOT blanked) ----
// 'i' (what they are) questions: P31 / P9071 labels. 'j' questions: occupation, abilities, conditions, roles.
const LBLP = { i: ['P31', 'P9071'], j: ['P106', 'P1050', 'P1552', 'P5800', 'P9071', 'P31'] };
// only the trait questions (the older ones are fine and their regexes are loose: 'monster' in "monster hunter")
export const TRAIT = new Set('scar eyepatch elemental widow twin reporter flyer strength skeleton blinddeaf prosthetic teleport psychic clone halfhuman cyborg sidekick antihero traitor prisoner rich slime goblin plant object healer bodyguard mobster hunter dancer gambler dies revived timetravel secretid superhero mermaid snake wolf farmanimal martial hacker madsci mascot mentor thief'.split(' '));
// ability labels (P2563) only for power questions: Naruto's "Shadow Clone Technique" is no clone, "Leaf Hurricane Dance" no dancer
const POWERQ = new Set(['elemental', 'flyer', 'strength', 'teleport', 'psychic', 'timetravel']);
// questions where a label hit is too loose (prison guard -> prisoner, "Royal Guard" ok but "guard" not, etc.)
const NOLBL = new Set(['prisoner', 'rich', 'dies', 'revived', 'antihero', 'traitor', 'mentor', 'madsci']); // (madsci: the builder's concept pattern "scientist + villain" is for prose, not a list of labels: Joker, Bane)
// exact role labels (P5800 narrative role, P9071 character type, P1552 characteristic, P31) for questions kept out of 1b
const ROLELBL = { antihero: /^anti-?hero(ine)?$/i, widow: /^widow(er)?$/i, traitor: /^(traitor|turncoat|double agent)$/i, mentor: /^mentor( figure)?$/i };

// ---- 2/3. category names -> question (Wikipedia and fan wikis) ----
// Category names are about the page's own subject; works/lists/victims/enemies categories are skipped.
const CATSKIP = /^(lists?|images?|episodes?|stubs?)\b|\b(about|in fiction|episodes?)\b|\b(victims|killed by|enemies|opponents|foes|rivals|targets|fought|users of items|stubs?)\b/i;
export const CATRE = {
  scar: /\b(scarred|characters with scars|scars)\b|\bdisfigure(d|ments?)\b/i,
  eyepatch: /\b(one-eyed|partially[- ]sighted|eyepatch(es)?|eye patch(es)?|missing an eye|lost an eye)\b/i,
  blinddeaf: /\b(blind|deaf|deafblind|mute|visually impaired)\b(?! (date|spot|side))/i,
  prosthetic: /\b(prosthe\w*|automail( users)?|cybernetic limbs?|artificial limbs?)\b/i,
  elemental: /\b(fire or heat|ice or cold) abilities|\b(pyrokinetics?|cryokinetics?|electrokinetics?|firebenders?)\b|^(fire|ice|lightning|flame|frost|thunder|magma|lava|blaze|snow) (release|style|magic|breathing|manipulation|element|dust|god slayer|dragon slayer)? ?(users?|wielders?|mages?|benders?|manipulators?)$|\belemental masters? of (fire|ice|lightning)\b|\bmasters? of (fire|ice|lightning)\b|^(pyrokinesis|cryokinesis|electrokinesis|(fire|ice|electricity|lightning) (manipulation|generation))$/i,
  flyer: /\b(who can fly|with flight|flying characters|flight users|levitation users|characters with wings|winged (characters|humanoids))\b|^(flight|flying|levitation|winged flight|flyers)$/i, // ^…$: power categories (Marvel/DC databases, Heroes wiki)
  strength: /\b(superhuman|super)[- ]strength\b/i,
  teleport: /\b(who can teleport|who can turn invisible|teleporters|invisibility|intangibility|who can phase)\b|^(teleportation|phasing)$/i,
  psychic: /\b(telepaths?|telekinetics?|psychics?|clairvoyants?|espers|with (telepathy|telekinesis|precognition))\b|^(telepathy|telekinesis|precognition|mind control)$/i,
  twin: /\b(twins|twin characters)\b/i,
  widow: /\b(widows|widowers|widowed)\b/i,
  reporter: /\b(journalists|reporters|news ?anchors|newscasters|photojournalists|reporters and correspondents)\b/i,
  dancer: /\b(dancers|ballet dancers|ballerinas)\b/i,
  gambler: /\b(gamblers|poker players)\b/i,
  hacker: /\b(hackers|computer programmers)\b/i,
  madsci: /\bmad scientists?\b/i,
  mentor: /\b(mentors|martial arts (teachers|masters))\b/i,
  sidekick: /\bsidekicks\b/i,
  antihero: /\banti-?hero(es|ines)?\b/i,
  traitor: /\b(traitors|defectors|double agents|turncoats)\b/i,
  prisoner: /\b(prisoners|inmates|convicts|prison escapees)\b|^imprisoned$/i,
  martial: /\b(martial artists|karateka|boxers|wrestlers|kickboxers|judoka|kung fu practitioners|taekwondo practitioners)\b/i,
  revived: /^(resurrected|revived)( characters| people| individuals)?$|\bcame back from the dead\b/i,
  dies: /^(deceased|dead)( characters| individuals)?$|^fictional (murdered people|suicides|executed people)$|killed in action/i,
  timetravel: /\btime[- ]travell?ers\b/i,
  secretid: /\bsecret identit(y|ies)\b/i,
  clone: /\bclones\b/i,
  cyborg: /\bcyborgs\b/i,
  halfhuman: /\b(half-(humans?|demons?|elves|elven|vampires?|giants?|bloods?|breeds?|angels?|saiyans?|fairies)|hybrids|demigods|dhampirs)\b/i,
  healer: /\b(nurses|physicians|healers|medics|medical-nin|paramedics)\b/i,
  bodyguard: /\b(bodyguards|royal guards)\b/i,
  mobster: /\b(gangsters|mobsters|yakuza|mafia|mafiosi|crime bosses)\b/i,
  hunter: /\b((vampire|demon|monster|ghost|devil) (hunters|slayers)|exorcists|witchers|demon slayer corps)\b/i,
  thief: /\b(thieves|burglars|con artists|pickpockets)\b/i,
  skeleton: /\bskeletons\b/i,
  mermaid: /\b(merfolk|mermaids|mermen)\b/i,
};

const lab = (lbl, i) => lbl(i)?.labels?.en?.value || '';
// e: slim Wikidata entity (claims with rank/mainsnak; P3373/P26 keep qualifiers P1039/P1534 — see slim() in build-store),
// truthy(e,P) -> statements; lbl(id) -> entity with labels; NODES: id -> entity (spouses, for "widowed").
export function wdTags(e, ASKS, truthy, lbl, NODES) {
  const out = new Set(), has = new Set(ASKS.map(p => p.id));
  const vals = P => truthy(e, P).map(s => s.mainsnak.datavalue?.value).filter(Boolean);
  for (const [q, rules] of Object.entries(WDMAP)) {
    if (!has.has(q)) continue;
    for (const [props, want] of rules) if (props.some(P => want == '*' ? vals(P).length : vals(P).some(v => want.includes(v.id)))) { out.add(q); break; }
  }
  // twin: sibling statement qualified "twin brother", "identical sister"…
  if ((e.claims?.P3373 || []).some(s => (s.q?.P1039 || []).some(k => /twin|identical/i.test(lab(lbl, k))))) out.add('twin');
  // widowed: a marriage that ended with the spouse's death, or a spouse who died while they didn't
  const dead = x => x && ['P570', 'P509', 'P1196'].some(P => truthy(x, P).length);
  if ((e.claims?.P26 || []).some(s => (s.q?.P1534 || []).includes('Q24037741'))) out.add('widow');
  else if (!dead(e) && truthy(e, 'P26').some(s => dead(NODES.get(s.mainsnak.datavalue?.value?.id)))) out.add('widow');
  for (const [q, re] of Object.entries(ROLELBL)) if (has.has(q) && [...ROLE, 'P106'].some(P => vals(P).some(v => v.id && re.test(lab(lbl, v.id))))) out.add(q);
  // the question's own regex on the labels (name not blanked)
  for (const p of ASKS) {
    if (out.has(p.id) || !TRAIT.has(p.id) || NOLBL.has(p.id) || !p.k || !LBLP[p.k[0]]) continue;
    let t = [...LBLP[p.k[0]], ...(POWERQ.has(p.id) ? ['P2563'] : [])].flatMap(P => vals(P).map(v => v.id && lab(lbl, v.id))).filter(Boolean).join('; ');
    if (p.id != 'hunter') t = t.replace(/\b[\w-]+ (hunters?|slayers?)\b/gi, ' $1'); // what they are, not what they hunt
    if (t && p.k[1].test(t)) out.add(p.id);
  }
  return out;
}
// Heroes Wiki / Villains Wiki (hero.fandom.com, villains.fandom.com) file thousands of characters by trope. Their members are
// harvested once per build and matched to characters through Wikidata's Fandom links (P6262, every value) or their FD record.
// Names are tried as given; a category that doesn't exist costs one call and adds nothing. Which question a category
// answers is decided by CATRE above, so the mapping stays in one place.
export const TROPECATS = ['Mad Scientists', 'Traitors', 'Anti-Heroes', 'Mentors', 'Sidekicks', 'Pyrokinetics', 'Cryokinetics', 'Electrokinetics',
  'Flyers', 'Telepaths', 'Telekinetics', 'Teleporters', 'Time-Travelers', 'Resurrected', 'Twins', 'Widowed', 'Scarred', 'Clones', 'Cyborgs',
  'Hybrids', 'Martial Artists', 'Gamblers', 'Hackers', 'Thieves', 'Mobsters', 'Yakuza', 'Bodyguards', 'Journalists', 'Dancers', 'Monster Hunters',
  'Vampire Hunters', 'Demon Hunters', 'Imprisoned', 'Blind', 'Skeletons', 'Deceased'];
export const catQ = c => CATSKIP.test(c) ? [] : Object.keys(CATRE).filter(q => CATRE[q].test(c));
export function catTags(cats, ASKS) {
  const out = new Set(), has = new Set(ASKS.map(p => p.id)), cs = cats.filter(c => !CATSKIP.test(c));
  for (const [q, re] of Object.entries(CATRE)) if (has.has(q) && cs.some(c => re.test(c))) out.add(q);
  return out;
}
