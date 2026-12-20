# Stop Scene 09 production. Build one small prototype instead: "grow"

Claude session, 2026-12-21.

## What happened

The user played the accepted Scene 09 grey box (5689) and said: "有点尬", "而且不太会玩儿". Asked what was cringe they chose all of: the premise itself (a stunt double for a sunflower star), the lines and characters, play that feels like answering questions (drag a part, clap, watch, read a sentence), and "the whole game is like this". Four rounds of agent playtests had passed it. So: agent tests do not tell us whether a person can or wants to play. The formula is wrong, not the polish.

Stop work on #78 (leave the draft open, do not delete anything). The art session stops Scene 09 key frames and cut-outs.

## The new bet, to be tested on the user today

No story shell, no talking characters, no jokes, no clapper, no watch-then-read. The child plays AS the thing, in real time, with continuous touch, and the world answers the finger immediately. No text on screen during play at all (numbers and icons only). The science is the game's economy, not its explanation.

## Prototype: one level, 60 to 120 seconds of play, id `grow`

Screen: a side cross-section. Top two thirds: sky with a sun that slowly crosses; a wall on one side that throws a real shadow which moves as the sun moves. Bottom third: soil with two or three blue water pockets at different depths, a few rocks, and tiny mineral specks. A seed sits at the surface with a short shoot and a short root. High up in the sunlight is a faint outline of a flower: the goal.

The child's three moves, all the same gesture (drag from a glowing tip):
1. Drag down from a root tip: a root grows along the finger's path through soil, at a limited speed, as long as the finger keeps moving and the plant has sugar. Roots cannot enter rock. When a root touches water, blue starts flowing up it at once, visibly, into the stem. A pocket slowly drains while it is being drunk. Roots can branch: drag from any point on a root.
2. Drag up from the stem tip: the stem grows. It costs sugar and needs water arriving. Blue is visible inside the stem rising to the leaves; gold is visible coming down.
3. Drag sideways from the stem: a leaf unfolds. A leaf that is in sunlight and receiving water makes gold drops, continuously, with a small count-up; they flow down the stem into a store shown as a glowing gauge in the seed. A leaf in the wall's shadow makes nothing (it is visibly dim). A leaf without water droops and stops; it recovers when water returns.

Sugar is the only currency: growing anything spends it; leaves in light with water earn it. The seed starts with enough for a first root and first leaf. Running low is never a dead end: the first leaf always trickles a little.

Pressure, light: a gust every 20 seconds or so (leaves rustle a second before). A tall plant with little root spread leans, and if badly under-rooted it flattens for a few seconds and loses its top leaf, then stands again. Wide or deep roots hold it. The first water pocket runs dry after about 40 seconds, so the child must go deeper. Night is a 5-second dusk every lap of the sun: no gold is made, the store still feeds growth.

Win: the stem tip reaches the flower outline with enough sugar in the store; the flower opens with a burst. Show three small stars: bloomed; no leaf ever wilted; store above a mark. Then a replay button and nothing else. No explanation card.

Teaching without words: a ghost finger performs the first root drag once, to the nearest water, and the blue rises; then it fades. If the child idles 10 seconds, the tips pulse. Nothing else.

Feel matters more than anything: growth must follow the finger smoothly at 60 fps, with a soft growing sound hook (silent is fine now), blue and gold must be lovely to watch, the plant should sway slightly. Clean flat shapes; no placeholder ugliness; no characters or faces. Landscape, touch first, mouse works.

Technical: one new scene module, 2D canvas or the existing Three.js stage as flat planes, whichever is fastest for you; pure model in src/sim with a fixed-step update so it is testable; no kit cards, no album, no interviews, no i18n strings beyond the title. Local branch prototype/grow, pushed. Pin it from a worktree under ~/omt-work/ and send me the URL. Time box: today. Do not polish beyond the one level; do not run an agent playtest gate. I will check only that it loads and is not broken, and the user tries it.

If something here cannot be made to feel good in the time, cut the gust first, then night, never the three drags or the visible blue and gold.
