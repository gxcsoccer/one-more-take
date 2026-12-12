# 03 · Shadow Wardrobe

A child runs the costume light for a paper theatre. The bear wants a moustache. The bull wants horns. A wind-up duck carries the latest photograph, bad shots included. Play in landscape from the lot or open `?scene=wardrobe`.

![The bear bows just as the shutter fires. The duck brings back the actual print.](wardrobe/forehead.jpg)

[Storyboards](../concept/shadow-wardrobe/README.md) · [Model measurements](../art-prompts/scene03-wardrobe-props.md) · [Learning objectives](../curriculum/P4-objectives.csv)

| Wave | What the child does | Evidence |
| --- | --- | --- |
| Two costumes | Slide the red trolley. Tap the brass dial so the tips point down for the bear, up for the bowing bull. Hold the pose for 0.65 s or tap the clapper. Tap a missed print to retake it. | Record the actor, angle, projected width, pose, result and each retake. L02, L03. |
| Two reshoots | Leave the crescent in place. Move just the lamp for the bear’s longer whiskers. Move just the screen for the bull’s wider horns. Watch the shadow change and compare the two real photographs. | Record the single moving part, the first direction tried, both distances before and after and both shadow widths on the same flat screen. L03, L04, I03. |
| The double | Watch a rehearsal with gauze. Pick three masks on the rack for clear, dim or hidden eyes. Tap a hanging picture to revise a choice. One ACTION exposes the three frames. | Record the requested looks, materials, light transmission, observations and mismatches. Keep the developed photos together for comparison. L02, I03. |

[Move only the lamp](wardrobe/lamp.jpg) · [Move only the screen](wardrobe/screen.jpg) · [Rehearsal](wardrobe/rack.jpg) · [Three exposures](wardrobe/prints.jpg) · [Notebook](wardrobe/book.jpg) · [A reporter’s experiment](wardrobe/press.jpg)

The first two actors leave the pose after 13 seconds of play, starting with the first move. A low bow at the flash puts the moustache on the bear’s forehead. On a keyboard use the arrows to slide, R to turn and Space to shoot.

## What counts

- Trace rays from the lamp aperture through both faces of the 0.064 cm cutout to the fabric. The puppet’s muzzle stands in front of the fabric. Use the same flat screen for all width comparisons. On centred takes the lamp move grows the shadow from 6.9 to 8.4 cm and the screen move from 7.8 to 9.1 cm.
- Transparent film lets most light through, gauze lets some through and thick card lets none through. The simulation uses 1, 0.5 and 0 as teaching values. The three inserts have the same outline. Only the inserted piece can cast a shadow in the main beam.
- Each frame accepts any of the three masks, including one used earlier. No default. Each of 24 requests has one exact answer among 27 triples. A constant answer always fails. A retake changes the order and includes any look missing from the last roll. After two misses, a rehearsal shows all three materials. The child still makes every choice.
- One star for finishing, a second for keeping every pose and a third for matching all three masks on the first roll. Three optional reporter questions cover the masks, the lamp and evidence from two measured shadows. Each choice plays out on the set. Correct answers earn a photograph for the front page. First answers and retries stay in the notebook.

## Checks

At 1180 × 820, each grip accepts a 40 px square and the four aiming intervals are 57, 52, 59 and 58 px wide. Neither stop works. Sampling the full travel with the correct orientation and pose gives approximately 13.0%, 11.9%, 13.4% and 13.4% success. For independent uniform guesses, both costumes together take about 1.55% and both reshoots together take about 1.79%.

Run `npm test` for the optics, timing, valid orders, assisted retakes, reporter outcomes and checkpoints. `npm run smoke` drives the three scenes, measures both eyes from the canvas and checks the notebook, language switch, reloads and replay. `SCENE=wardrobe node scripts/perf.mjs` samples the local GPU. The five-minute target still needs a [child playtest](https://github.com/gxcsoccer/one-more-take/issues/19) and timing on a real iPad.
