# One More Take! · 再拍一条！

A collection of Singapore Primary 4 science games for landscape touch screens.

**Grow · Plants** opens at `?scene=grow`. Drag a root into water, pull the shoot towards the flower outline, and pull sideways from the stem to open a leaf. Blue drops rise from the roots. A watered leaf in the light sends sugar back to the seed. Each of the six landscapes keeps its best stars and the last run’s light, water and sugar readings on this device. The last bloom leads to five optional questions in English and Chinese and space for a question of your own.

[Daylight](docs/art/grow.webp) · [Dusk](docs/art/grow-dusk.webp) · [Art guide](public/assets/grow/style.md)

**Light · Shadows and sight** opens at `?scene=light`. Move a lamp, a card or a screen to match a shadow. Turn a cut-out, slide two silhouettes together and compare the shadows of three materials. Follow a beam through a doorway to the eye and protect a night flower from the light. Open `?scene=light&level=5` for the two horizontal rails.

Choose an answer in the dotted circles to reveal each target. The correct choice lights up when you act. Match the goal for a second and lift every finger to continue. Finishing the level earns one star. Predict correctly on more than half its stages to earn a second. For the eye star, tap each small picture at the top for a two-second preview, then find that situation yourself and hold it for half a second. You can move as often as you like. Five optional questions in English and Chinese follow level eight.

[Light concept](docs/art/light.webp) · [Light art guide](public/assets/light/style.md)

## Earlier scenes

**Scene 04 · The Star’s Bath** is playable in both languages. Take the star’s order, measure her mysterious new supply, then pour by feel when she covers the thermometer.

**Scene 11 · Stunt Double Day** is playable in both languages. Make the double catch a flying pie, ring a bell and feed the duck. Seven stunts explore how five body systems work together.

**Scene 05 · Ice Duck Rescue** is playable in both languages. Keep the Ice Queen cool and thaw the ducklings. Make a path for heat with the spoons, light the stove and watch where the glow goes.

**Scene 07 · Underwater Post Office** is playable in both languages. Help the duck stamp dry letters before the last boat. Test two claims about air, then plan the final pair behind a blind.

[Underwater Post Office plan and pictures](docs/plan/underwater-post-office.md) · [Ice Duck Rescue plan and pictures](docs/plan/ice-duck-rescue.md) · [Stunt Double Day plan and pictures](docs/plan/stunt-double-day.md) · [The Star’s Bath plan and pictures](docs/plan/stars-bath-water.md) · [Roadmap](docs/roadmap.md) · [Primary 4 objectives](docs/curriculum/P4-objectives.csv)

## Play locally

```sh
npm ci
npm run dev
```

Open the network URL on an iPad on the same Wi-Fi. Use landscape orientation. A first visit starts in Chinese when the device language is Chinese, and in English otherwise. A saved language choice takes priority. Opening cards show touch controls until the first keyboard input. Starting a scene over asks for confirmation. Choose a scene or open `?scene=bath`, `?scene=stunt`, `?scene=ice` or `?scene=mail` directly.

- In The Star’s Bath, pull a brass handle up. Lift farther for more water. Let go and tap the clapper. When the labels come off, drag the probe into the water. Turn the brass wheel or tap + and − to tag the reading. In the last take, releasing the handle locks the pour.
- On the keyboard, choose a handle or a water sample with 1, 2 or 3. Use the left and right arrows to set a reading, Up for one more dose, Space to sign, release or clap, and R to go back to the pans.
- In Stunt Double Day, drag the gold grips to fit muscles, bones and blood vessels. You can also tap a piece and then its socket. Follow the arrows on the storyboard. Moves in one frame happen together. Tap Action to shoot. Replay to look again or retry with a different arrangement.
- On the keyboard, press a number to select a piece, then a number for its destination. Space or Enter starts the shot. Escape cancels the selection or pauses. At the end, enlarge any of the seven prints and reshoot to earn a first-try stamp. At wrap, save a question to see it in the album and on your front page.
- In Ice Duck Rescue, watch the opening or skip it. A snowflake means keep cool. A flame means thaw the ice. Drag one spoon onto another, or tap two spoons to swap them. Drag a spoon off the path onto the table to set it aside, then tap a spoon to fill the gap. Tap the flame dial to light the stove. On the last three boards, free a spoon from the ice first. You can take as long as you like to rebuild the path. Tap an album picture to enlarge it, then choose whether to shoot that rescue again.
- On the keyboard, press two number keys to swap spoons. The first number key shows the available labels. Keys 1–9 and 0 follow the order in the take book, with trays last. Space or Enter lights the stove or continues after a shot. Escape pauses.
- In Underwater Post Office, red OUT lifts the duck. Blue IN lowers the duck and spends one light on the can. Choose the bell or the can to test first. On the belt match the waterline to the arrow. Under the blind tap the wax to seal each letter, then the clapper. Tap a seal to replan from there.
- On the keyboard, use Left or I for IN, Right or O for OUT, A and B for the seals, Backspace to undo and Space to clap. Use Tab and Enter for the two disputes.
- Pause to mute or return to the lot. Continue from the last target on the same device. At wrap, open the take book to compare predictions and see the results. The reporters have three optional questions.

## Check the game

```sh
npm run typecheck
npm test
npm run build
node scripts/grow.mjs
node scripts/light.mjs
npm run smoke
```

The Grow check opens the built game in Chrome, plays six levels using touch and mouse input, answers the challenge and checks the saved stars. Its screenshots are in `qa-out/grow/`.

The Light check plays all eight levels by touch and earns all 24 stars. It checks a resting thumb, first answers in both languages, a one-star mouse replay, image retry, asset loading and phone layouts. It saves screenshots in `qa-out/light/`.

The playthrough for the four earlier scenes uses local Chrome, runs its own Vite server and saves screenshots in `qa-out/`. It covers metered pours, the double’s seven stunts, eight ice rescues, the balance, stamp contact, reloads, reporter questions and replay. Timing with a child needs a separate playtest.

## Layout

| Path | Responsibility |
| --- | --- |
| `src/games/grow/` | Plant landscapes, gestures, artwork and the plant challenge |
| `src/games/light/` | Eight light levels, artwork, gestures and questions |
| `src/sim/light/` | Projection, occlusion, hold timing and scoring |
| `src/kit/world.ts`, `world-hud.ts`, `world-finds.ts`, `challenge.ts` | World records, previews, results, first answers and the child’s question |
| `src/sim/` | Plant growth and transport, straight rays, oblique shadows, water mixing, sensor readings, heat transfer, melting, water displacement and stamp contact |
| `src/kit/stage.ts` | Table, room light, rendering and camera projection with framing supplied by the scene |
| `src/kit/props/` | Reusable models, animation and grip positions |
| `src/kit/run.ts`, `input.ts`, `hud.ts`, `quiz.ts` | Shared timing, prediction and reveal, controls, cards and reporter questions |
| `src/kit/guidance.ts`, `rehearsal.ts` | Spoken goals, need badges, the pointing hand and a reversible opening demonstration |
| `src/kit/save.ts`, `evidence.ts` | Device preferences and an atomic per-scene checkpoint with its evidence |
| `src/scenes/index.ts` | Slate order, stable links and dynamic imports |
| `src/scenes/04/`, `src/scenes/11/`, `src/scenes/05/`, `src/scenes/07/` | Scene assembly, data, verdicts, hints and tests |
| `src/i18n.ts` | Shared copy and science terms in both languages |
| `public/assets/manifest.json` | Textures, models and sounds. Missing art retains a stand-in and missing sounds are silent. |

The six previous Light links (`01`, `02`, `03`, `monster`, `blackout`, `wardrobe`) open `?scene=light`. Light keeps new results and first answers in `omt.world.light.v2` and `omt.world.light.challenge.v2`. Older saves stay on the device. The Star’s Bath resumes from `omt.scene.bath.v1`, Stunt Double Day from `omt.scene.stunt.v1`, Ice Duck Rescue from `omt.scene.ice.v1` and Underwater Post Office from `omt.scene.mail.v1`. The spoon puzzle starts fresh if the Ice Duck Rescue slot still holds a delivery checkpoint. The hinged double starts fresh if its slot holds a conveyor-belt checkpoint. Earlier take records stay in each book.
