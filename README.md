# Who's that?

A daily game about fictional characters: name a character for each clue, and the rarer your pick, the higher you climb.

Play: https://whosthatgame.co.uk/ (GitHub Pages, custom domain set by the `CNAME` file; the old github.io and Netlify addresses forward here)

- `index.html`, `db.js`, `config.js`, `ex.js`: the live site (GitHub Pages serves this folder)
- `source/`: unminified code; `source/build.sh` builds `index.html`
- `tools/`: data used to build the answer examples and the fan-wiki list

## How it works

- **Finding characters**: Wikidata search first, then English Wikipedia ("Name (Series)" articles), AniList for anime and manga, and 411 Fandom wikis (always searched for the biggest franchises; others when the player names the series in brackets).
- **Checking a question**: built-in answers, Wikidata facts (era questions use the character's first appearance), then the text of their Wikipedia and fan-wiki articles.
- **Rarity**: how many Wikipedias cover the character, monthly English readers, their role and how famous their home work is. Household names are Rookie; leads of very famous works and characters sharing a common name with 4+ others score Skilled at most. Fan-wiki-only finds are scored by how many wiki pages link to them.
- **Too smart**: fictional versions of famous real people (Wikidata "fictional analog of") count but score 0.
- **Hidden gem**: each daily question has a secret answer (from its Veteran examples) worth +25.
- **Unlimited**: a per-player shuffled deck of all questions, so none repeat for at least 15 sets. Optional £2 unlock (see `config.js`, off by default); one free set a day without it.
- **Challenge a friend**: unlimited results share a `#c=` link with the same 5 questions.

## Updating the site

Edit files in `source/`, run `source/build.sh` (needs Node and terser), and commit the rebuilt `index.html`.
