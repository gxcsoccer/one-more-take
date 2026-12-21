# 02 · Blackout Hide-and-Seek

Five wind-up ducks have scattered across a dark film set. Play in landscape from the lot or open `?scene=blackout`. The [concept](../concept/blackout-hide-and-seek/README.md) sets the camera and the rescue story. The final take uses five separate light boxes in place of the two cloths in the sketch.

![Three ducks home. The light bounces off the mirror and clears the striped screen.](blackout/mirror.jpg)

| Wave | Child’s action | What the scene checks |
| --- | --- | --- |
| Hunt | Drag the brass ring or point the beam directly. Find the crate duck, then follow the swing. | Keep the duck in the illuminated frame for 0.72 s. Resting the beam on the sleeping crew member for 0.95 s costs a retake. |
| Borrow light | Tap the duck under the green sign with the red lamp on or off. Next, turn the mirror above the crate and aim at it. | The EXIT sign lights the paper star and the third duck from the start. A partition blocks the red beam. A striped screen blocks a direct ray to the fourth duck. One mirror stop sends light to the cat, the other over the screen. |
| Predict | Tap a box to hang a lantern for “stays lit”. Tap again for a cover for “goes dark”. Tag all five boxes, then throw the switch once. | The shutters block outside light. With five matches, the hidden duck walks out beside a light source. On a miss it stays hidden and quacks. |

The lamp holds 18 seconds of charge and recharges twice as fast when off. Switching it off saves power. The EXIT sign works independently. Waking the crew member or running flat sends just the current duck into hiding. On a keyboard use the arrows, L for power, Space to collect the door duck and M for the mirror.

[Borrowing green light](blackout/exit.jpg) · [Before the switch](blackout/mark.jpg) · [A missed prediction](blackout/retry.jpg) · [The last duck walks out](blackout/reveal.jpg) · [A reporter’s test](blackout/press.jpg)

## What counts

- The tray has five distinct objects from a pool of nine, including at least one source and one reflector. Every one of the 125 mixed sets has exactly one correct marking among 32. All-on and all-off both fail. Every box starts unmarked. The child can change choices freely until the shutter closes.
- A miss keeps all five observations on screen until the child asks for another set. At least one object changes. After two misses, the third tray uses only objects already tested. The last observation hangs below each tag. The switch works when all five tags match the observations. The first four ducks stay home.
- One star for finishing, a second for keeping the lamp charged and the crew asleep, a third for getting the first tray entirely right. The notebook records the actual first tray and later attempts. Reporter marks stay separate.
- [L01 and L05](../curriculum/P4-objectives.csv) have evidence in play. Each prediction records the object, prediction, observation, mismatch, attempt and assistance. Three reporters then test sources, the path of reflected light and a fair comparison. Each choice changes the set. Correct answers earn photographs for the paper.

## Checks

The two scenes share the stage, controls, lamp, duck, cat, book, reporter and newspaper code. The lot imports only the progress readers. Opening a scene loads its own set. The [five new models](../art-prompts/scene02-blackout-props.md) use manifest entries with independent stand-ins. The [sound generator](../../scripts/foley.mjs) makes the duck’s squeak locally.

Run `npm test` for the aperture, 40 px aiming square at 1180 × 820, mirror stops, shutter outcomes and save constraints. `npm run smoke` drives both shoots, including a pause, language change, reloads before and after the switch, two misses, the assisted tray, reporter recovery and replay. `SCENE=blackout node scripts/perf.mjs` samples the local GPU. The five-minute target still needs a [child playtest](https://github.com/gxcsoccer/one-more-take/issues/19) and hardware timing on an iPad.
