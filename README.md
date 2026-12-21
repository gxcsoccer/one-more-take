# One More Take! · 再拍一条！

A collection of Singapore Primary 4 science games for landscape touch screens.

**Grow · Plants** opens at `?scene=grow`. Drag a root into water, pull the shoot towards the flower outline, and pull sideways from the stem to open a leaf. Blue drops rise from the roots. A watered leaf in the light sends sugar back to the seed. Each of the six landscapes keeps its best stars and the last run’s light, water and sugar readings on this device. The last bloom leads to five optional questions in English and Chinese and space for a question of your own.

[Daylight](docs/art/grow.webp) · [Dusk](docs/art/grow-dusk.webp) · [Art guide](public/assets/grow/style.md)

**Heat** opens at `?scene=heat`. Hold the flame against a wooden bridge, then swap in a metal bar and compare the two ends. Draw a copper path, protect a wax castle, choose a wrap for ice, measure a hot nail and two copper blocks, and mix water. Expand a metal ring, build a thermometer and inflate a soap film. In the last experiment, melt ice to lift a float, use steam to turn a wheel, then bring up the cold plate to freeze the same water.

[Heat artwork](docs/art/heat.webp) · [Heat guide](public/assets/heat/style.md)

**Matter** opens at `?scene=matter`. Compare solid shapes with water that flows through any opening. Tilt a vessel and lift your finger to pause a pour. Measure two stones by displacement, lower a diving bell, vent a bottle and compare air with water under pressure. Pump air into a ball and balance it with weights. Finish by testing how to carry solids, liquids and gases on a moving belt.

[Matter artwork](docs/art/matter.webp) · [Matter guide](public/assets/matter/style.md)

Add `&level=4` to a world link to start on its fourth level. Tap to interrupt a demonstration. In Heat and Matter, the first star is for the goal. The second depends on what you protect or measure in the successful attempt. You can retry without losing it. To earn the third, try the comparisons pictured beside the eye. Tap any picture to see a two-second preview, then try it yourself. The preview leaves your experiment untouched. Take as long as you like. Each world ends with six optional questions in English and Chinese. A miss gives a hint. A correct answer reveals the explanation. This device keeps the best stars, first answers, completed questions and your own question.

## Earlier scenes

**Scene 01 · Shadow Monster** is playable in English and Chinese. Move the spotlight and a wind-up duck to cast a giant shadow, scare a neighbour and keep the cat asleep. Then predict where the shadow will fall with the lamp switched off.

**Scene 02 · Blackout Hide-and-Seek** is playable in both languages. Find five ducklings using a battery lamp, a green EXIT sign and a mirror. Predict which objects will stay lit when the shutters close.

**Scene 03 · Shadow Wardrobe** is playable in both languages. Fit a bear’s moustache and a bull’s horns with the same crescent. Compare two reshoots and pick the masks for three photographs.

**Scene 11 · Stunt Double Day** is playable in both languages. Make the double catch a flying pie, ring a bell and feed the duck. Seven stunts explore how five body systems work together.

[Stunt Double Day plan and pictures](docs/plan/stunt-double-day.md) · [Shadow Wardrobe plan and pictures](docs/plan/shadow-wardrobe.md) · [Blackout Hide-and-Seek plan and pictures](docs/plan/blackout-hide-and-seek.md) · [Shadow Monster plan](docs/plan/shadow-monster.md) · [Pictures and sounds](docs/art-prompts/shadow-monster.md) · [Roadmap](docs/roadmap.md) · [Primary 4 objectives](docs/curriculum/P4-objectives.csv)

## Play locally

```sh
npm ci
npm run dev
```

Open the network URL on an iPad on the same Wi-Fi. Use landscape orientation. A first visit starts in Chinese when the device language is Chinese, and in English otherwise. A saved language choice takes priority. Use a world link above or choose an earlier scene from the landing page. The earlier scenes also open at `?scene=monster`, `?scene=blackout`, `?scene=wardrobe` and `?scene=stunt`.

- In Shadow Monster, drag either toy with one finger. Cover each glowing window and line up the gold eye with the yellow tape. With the light off, move the toys before tapping the board.
  On desktop, W and S move the lamp, the left and right arrows move the duck and Space taps the board.
- In Blackout Hide-and-Seek, drag the ring or tap to aim. Tap the duck under the EXIT sign with the lamp on or off. The red switch saves power. Turn the mirror by tapping it. Use the arrow keys to aim, L for the lamp, M for the mirror and Space to collect the duck at the door.
- For the last duck, tap each prop box once for a lit lantern and again for a dark cover. Change the tags until ready, then close the shutters. Look for the duck beside a light source.
- In Shadow Wardrobe, drag the red trolley and tap its brass dial to flip the crescent. Wait for the pose or tap the clapper to shoot early. Tap a missed print to retake it. For each reshoot drag the lamp or the screen. On the keyboard use the arrows, R and Space.
- Watch the gauze rehearsal. Tap the samples on the rack in the requested order. Tap a hanging shot to change its mask. The clapper takes all three photographs together.
- In Stunt Double Day, drag the gold grips to fit muscles, bones and blood vessels. You can also tap a piece and then its socket. Follow the arrows on the storyboard. Moves in one frame happen together. Tap Action to shoot. Replay to look again or retry with a different arrangement.
- On the keyboard, press a number to select a piece, then a number for its destination. Space or Enter starts the shot. Escape cancels the selection or pauses. At the end, enlarge any of the seven prints and reshoot to earn a first-try stamp. At wrap, save a question to see it in the album and on your front page.
- Pause to mute or return to the lot. Continue from the last target on the same device. At wrap, open the take book to compare predictions and see the results. The reporters have three optional questions.

## Check the game

```sh
npm run typecheck
npm test
npm run build
node scripts/grow.mjs
node scripts/elements.mjs heat
node scripts/elements.mjs matter
npm run smoke
```

The Grow check opens the built game in Chrome, plays six levels using touch and mouse input, answers the challenge and checks the saved stars. Its screenshots are in `qa-out/grow/`.

The two Elements checks play the production canvas in Chrome with a controlled animation clock, earn all 45 stars across both worlds and verify bilingual hints, first answers after a retry, the return to the level strip and a saved note after reload. The screenshots go to `qa-out/heat/` and `qa-out/matter/`. These routes use simulated touch and mouse events. They cannot measure a child's completion time or verify a physical iPad.

The playthrough for the four earlier scenes starts a local Vite server and checks the slate, lighting and shadows, seven stunts, predictions, saved records and replay.

## Layout

| Path | Responsibility |
| --- | --- |
| `src/games/elements/` | One canvas renderer, level data, demonstrations and challenges for Heat and Matter |
| `src/games/grow/` | Plant landscapes, gestures, artwork and the plant challenge |
| `src/kit/world.ts`, `challenge.ts` | World records, first answers and the child's question |
| `src/sim/` | Plant transport, light and shadows, heat flow, changes of state, liquid volume, pressure and mass |
| `src/kit/stage.ts` | Table, room light, rendering and camera projection with framing supplied by the scene |
| `src/kit/props/` | Reusable models, animation and grip positions |
| `src/kit/run.ts`, `input.ts`, `hud.ts`, `quiz.ts` | Shared timing, prediction and reveal, controls, cards and reporter questions |
| `src/kit/guidance.ts`, `rehearsal.ts` | Spoken goals, the pointing hand and a reversible opening demonstration |
| `src/kit/save.ts`, `evidence.ts` | Device preferences and an atomic per-scene checkpoint with its evidence |
| `src/scenes/index.ts` | Slate order, stable links and dynamic imports |
| `src/scenes/01/`, `src/scenes/02/`, `src/scenes/03/`, `src/scenes/11/` | Scene assembly, data, verdicts, hints and tests |
| `src/i18n.ts` | Shared copy and science terms in both languages |
| `public/assets/manifest.json` | Textures, models and sounds. Missing art retains a stand-in and missing sounds are silent. |

The number on a slate is independent of its storage key. Earlier links such as `?scene=01`, `?scene=02`, `?scene=bath`, `?scene=ice` and `?scene=mail` return to the lot. The device retains their records. The four remaining scenes keep using their own `omt.scene.<id>.v1` books. The worlds have separate `omt.world.<id>.v1` and `omt.world.<id>.challenge.v1` records.
