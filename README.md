# One More Take! · 再拍一条！

A collection of Singapore Primary 4 science games for landscape touch screens.

**Grow · Plants** opens at `?scene=grow`. Drag a root into water, pull the shoot towards the flower outline, and pull sideways from the stem to open a leaf. Blue drops rise from the roots. A watered leaf in the light sends sugar back to the seed. Each of the six landscapes keeps its best stars and the last run’s light, water and sugar readings on this device. The last bloom leads to five optional questions in English and Chinese and space for a question of your own.

[Daylight](docs/art/grow.webp) · [Dusk](docs/art/grow-dusk.webp) · [Art guide](public/assets/grow/style.md)

**Light · Shadows and sight** opens at `?scene=light`. Move a lamp, a card or a screen to match a shadow. Turn a cut-out, slide two silhouettes together and compare the shadows of three materials. Follow a beam through a doorway to the eye and protect a night flower from the light. Open `?scene=light&level=5` for the two horizontal rails.

Choose an answer in the dotted circles to reveal each target. The correct choice lights up when you act. Match the goal for a second and lift every finger to continue. Finishing the level earns one star. Predict correctly on more than half its stages to earn a second. For the eye star, tap each small picture at the top for a two-second preview, then find that situation yourself and hold it for half a second. You can move as often as you like. Five optional questions in English and Chinese follow level eight.

[Light concept](docs/art/light.webp) · [Light art guide](public/assets/light/style.md)

**Heat** opens at `?scene=heat`. Hold the flame against a wooden bridge, then swap in a metal bar and compare the two ends. Draw a copper path, protect a wax castle, choose a wrap for ice, measure a hot nail and two copper blocks, and mix water. Expand a metal ring, build a thermometer and inflate a soap film. In the last experiment, melt ice to lift a float, use steam to turn a wheel, then bring up the cold plate to freeze the same water.

[Heat artwork](docs/art/heat.webp) · [Heat guide](public/assets/heat/style.md)

**Matter** opens at `?scene=matter`. Compare solid shapes with water that flows through any opening. Tilt a vessel and lift your finger to pause a pour. Measure two stones by displacement, lower a diving bell, vent a bottle and compare air with water under pressure. Pump air into a ball and balance it with weights. Finish by testing how to carry solids, liquids and gases on a moving belt.

[Matter artwork](docs/art/matter.webp) · [Matter guide](public/assets/matter/style.md)

Add `&level=4` to a world link to start on its fourth level. Tap to interrupt a demonstration. In Heat and Matter, the first star is for the goal. The second depends on what you protect or measure in the successful attempt. You can retry without losing it. To earn the third, try the comparisons pictured beside the eye. Tap any picture to see a two-second preview, then try it yourself. The preview leaves your experiment untouched. Take as long as you like. Heat and Matter each end with six optional questions in English and Chinese. A miss gives a hint. A correct answer reveals the explanation. This device keeps the best stars, first answers, completed questions and your own question.

## Earlier scenes

**Scene 11 · Stunt Double Day** is playable in both languages. Make the double catch a flying pie, ring a bell and feed the duck. Seven stunts explore how five body systems work together.

[Stunt Double Day plan and pictures](docs/plan/stunt-double-day.md) · [Roadmap](docs/roadmap.md) · [Primary 4 objectives](docs/curriculum/P4-objectives.csv)

## Play locally

```sh
npm ci
npm run dev
```

Open the network URL on an iPad on the same Wi-Fi. Use landscape orientation. A first visit starts in Chinese when the device language is Chinese, and in English otherwise. A saved language choice takes priority. Use a world link above or open Stunt Double Day at `?scene=stunt`.

- In Stunt Double Day, drag the gold grips to fit muscles, bones and blood vessels. You can also tap a piece and then its socket. Follow the arrows on the storyboard. Moves in one frame happen together. Tap Action to shoot. Replay to look again or retry with a different arrangement.
- On the keyboard, press a number to select a piece, then a number for its destination. Space or Enter starts the shot. Escape cancels the selection or pauses. At the end, enlarge any of the seven prints and reshoot to earn a first-try stamp. At wrap, save a question to see it in the album and on your front page.
- Pause to mute or return to the lot. Continue from the last target on the same device. At wrap, open the take book to compare predictions and see the results. The reporters have three optional questions.

## Check the game

```sh
npm run typecheck
npm test
npm run build
node scripts/grow.mjs
node scripts/light.mjs
node scripts/elements.mjs heat
node scripts/elements.mjs matter
npm run smoke
```

The Grow check opens the built game in Chrome, plays six levels using touch and mouse input, answers the challenge and checks the saved stars. Its screenshots are in `qa-out/grow/`.

The Light check plays all eight levels by touch and earns all 24 stars. It checks a resting thumb, first answers in both languages, a one-star mouse replay, image retry, asset loading and phone layouts. It saves screenshots in `qa-out/light/`.

The two Elements checks play the production canvas in Chrome with a controlled animation clock, earn all 45 stars across both worlds and verify bilingual hints, first answers after a retry, the return to the level strip and a saved note after reload. The screenshots go to `qa-out/heat/` and `qa-out/matter/`. These routes use simulated touch and mouse events. They cannot measure a child's completion time or verify a physical iPad.

The playthrough for Stunt Double Day runs on a local Vite server in Chrome. It checks the slate, seven stunts, saved records and replay. Timing with a child needs a separate playtest.

## Layout

| Path | Responsibility |
| --- | --- |
| `src/games/elements/` | One canvas renderer, level data, demonstrations and challenges for Heat and Matter |
| `src/games/grow/` | Plant landscapes, gestures, artwork and the plant challenge |
| `src/games/light/` | Eight light levels, artwork, gestures and questions |
| `src/sim/light/` | Projection, occlusion, hold timing and scoring |
| `src/kit/world.ts`, `world-hud.ts`, `world-finds.ts`, `challenge.ts` | World records, previews, results, first answers and the child’s question |
| `src/sim/` | Plant transport, light and shadows, heat flow, changes of state, liquid volume, pressure and mass |
| `src/kit/stage.ts` | Table, room light, rendering and camera projection with framing supplied by the scene |
| `src/kit/props/` | Reusable models, animation and grip positions |
| `src/kit/run.ts`, `input.ts`, `hud.ts`, `quiz.ts` | Shared timing, prediction and reveal, controls, cards and reporter questions |
| `src/kit/guidance.ts`, `rehearsal.ts` | Spoken goals, the pointing hand and a reversible opening demonstration |
| `src/kit/save.ts`, `evidence.ts` | Device preferences and an atomic per-scene checkpoint with its evidence |
| `src/scenes/index.ts` | Slate order, stable links and dynamic imports |
| `src/scenes/11/` | Stunt Double Day, the remaining film scene |
| `src/i18n.ts` | Shared copy and science terms in both languages |
| `public/assets/manifest.json` | Textures, models and sounds. Missing art retains a stand-in and missing sounds are silent. |

The six previous Light links (`01`, `02`, `03`, `monster`, `blackout`, `wardrobe`) open `?scene=light`. Light keeps new results and first answers in `omt.world.light.v2` and `omt.world.light.challenge.v2`. Older saves stay on the device. Stunt Double Day resumes from `omt.scene.stunt.v1`. Earlier links for the bath, ice and mail scenes return to the lot. The device retains their records. Grow, Heat and Matter each use `omt.world.<id>.v1` and `omt.world.<id>.challenge.v1`.
