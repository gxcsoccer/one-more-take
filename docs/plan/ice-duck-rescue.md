# 05 · Ice Duck Rescue

The Ice Queen is the star of today’s shoot. The prop freezer has frozen the ducklings. Can the crew thaw them and still get the Queen’s close-up?

![The two friends at the crossing have different needs.](ice/crossing.jpg)

[Controls](../../README.md#play-locally) · [Primary 4 objectives](../curriculum/P4-objectives.csv) · [Board layouts](../../src/scenes/05/layout.ts) · [Heat model](../../src/sim/ice.ts) · [Prop kitchen](../art-prompts/scene05-heat-bridge.md) · [Character poses and shaders](../art-prompts/scene05-heat-controls.md)

## What the player sees

The Queen asks the crew to keep her cool and rescue the ducklings. Her request and the touch controls are the same size. Using a keyboard reveals the key controls. A returning player sees the saved board behind the Continue button. The first take runs for ten seconds. Heat reaches the Queen, the film winds back and a hand puts a wooden spoon in the chain before pressing the flame. The child gets the original arrangement back. The short demonstrations on boards 1, 3 and 4 can be skipped or watched again. The demonstrations leave the film and the take book untouched. The crossing keeps both instructions on screen until the child touches the board.

Drag one spoon onto another, or tap them in turn. Tap bare wood to deselect. Pull a spoon into open space to set it on a spare tray. Tap a spoon to fill the gap. A refused move makes the spoon wobble. Pipes stay fixed. Touch a character, its badge, the stove or a pipe for a response. The goal and result are spoken when a local voice is available and sound is on.

After twelve quiet seconds, the movable spoons lift twice and glow mint green with the flame dial. The pair of pulses returns every six seconds. The player chooses the move. Only a demonstration can show a swap. When a second take fails, a fingertip rests on the part that explains the result.

| The crossing keeps its two lines | A stamp on the first clean print |
| --- | --- |
| ![Two instructions stay on the table beside the tray.](ice/notes.jpg) | ![One take earns a gold stamp.](ice/clean.jpg) |

Each little frame beside the camera shows a friend who needs a photograph. The outline beside them shows where a gold stamp can land. The first board shows the stamp with the rule. The first miss shows it again and explains how to try for gold from the album. Tap the camera to read the rule again. Lighting the stove draws a frame into the camera. The picture develops when the flame goes out. On a two-step rescue the spoon bearer gets a picture first. A duckling waiting for the next shot keeps its portrait and receives no cross. Finish both steps without a retake to earn a single stamp on the band that binds the whole set of prints. Extra takes are unlimited. A later miss leaves the best print in the album.

| The first board shows the rule | Two friends, two mistakes |
| --- | --- |
| ![A portrait and a stamp outline beside the camera.](ice/rule.jpg) | ![A steel spoon feeds the Queen and a wooden one keeps the duckling cold.](ice/branches.jpg) |

| Board | Decision | What the camera can catch |
| --- | --- | --- |
| 1 | Protect the Queen. | An unbroken metal chain melts her. A wooden spoon warms at the tip and slows the transfer. |
| 2 | Thaw the duckling. | The spare metal fits either wooden slot. On the bypass it leaves the duckling’s own path blocked. |
| 3 | Send heat through the crossing and keep it off the Queen’s branch. | The demonstration swaps two chain spoons. The glow runs through a fixed pipe. The win names the good and poor conductors. |
| 4 | Choose the short route before the fire dies. | The upper route has four spoons and two pipes. Three spoons on the lower route can finish the job. |
| 5 | Look for the side connection. | Heat can climb to the Queen even if her path starts far from the stove. |
| 6 | Share a hot stem between the ducklings. | Wood at the stem strands both. Wood on the Queen’s arm lets the upper duckling out. The spoon lands in the tray before the next instruction appears. |
| 7 | Check both stoves. | Either inlet can rescue the lower duckling. Closing one inlet still leaves the Queen exposed to the other. For the upper duckling the trip up the crossbar takes too long. |
| 8 | Bring heat back around the bend. | The glow has to travel right along the middle rail, turn and run from handle to bowl on the last spoon. The high detour runs out of heat. |

In each of the last three rescues, the starting metal path melts the Queen. On every working route the glow reaches the wooden spoon touching her plate. As that end warms she throws her wings over her crown. A drop forms, she peeks and then jumps for joy when the other end stays cool. A duckling leans towards the heat as it travels along the last spoon. If a duckling is still frozen in the final photo she turns towards it.

| One spoon from the Queen | A metal route that runs out of heat |
| --- | --- |
| ![The Queen ducks at the moment the heat reaches her wooden guard.](ice/guard.jpg) | ![The glow stops on the vertical pipe above the last spoon.](ice/bend.jpg) |

| Choose a wooden slot | Follow the return trip |
| --- | --- |
| ![One metal spoon in the tray and two wooden slots on board two.](ice/choice.jpg) | ![The right end of the last spoon heats up before its left end.](ice/return.jpg) |

| Set a spoon aside | Watch heat cross the pipe |
| --- | --- |
| ![An extra tray holds the lifted spoon and leaves a visible gap.](ice/spare.jpg) | ![The hand taps the stationary pipe as it heats up.](ice/pipe.jpg) |
| **Find the obstruction** | **Follow a short burn** |
| ![The second miss points to the first wooden contact on the blocked path.](ice/hint.jpg) | ![The last glowing segment and empty fuel gauge explain the detour.](ice/detour.jpg) |
| **Spot the steel spoon in the ice** | **Thaw the upper duckling** |
| ![The upper ice block holds a steel spoon. The other ice block has none.](ice/frozen.jpg) | ![The same spoon flies towards the empty tray.](ice/release.jpg) |
| **Use a spoon twice** | **Finish the last rescue** |
| ![The extra steel spoon is on the tray and the first branch can lend a spoon.](ice/reuse.jpg) | ![The Queen bows between the two ducklings. The player can shoot the last board again or open the album.](ice/last.jpg) |

The steel spoon in the ice and the loose spoon exchange places on the first frame of melting. The dark, bolted seats stay in place as a spoon lifts. On the final three boards the cast uses the kitchen’s 0.59 scale with each badge on the side away from the rail. A scale of 0.715 for pairs gives the Queen clearance to jump below the higher plate. The trays move to the right at the start of a three-friend board to leave room for three full prints.

## How a take counts

The [model](../../src/sim/ice.ts) measures distance in spoon lengths. Both stoves, when present, start together. At a junction heat can arrive from either direction. A friend’s plate terminates a route. A pulse lasts up to six seconds and can cross 5.23 metal spans. A wooden span takes twelve times as long as a metal span in this model. The values control the puzzle. The glow represents transfer and the warmer wooden tip shows that wood conducts slowly. The game makes no prediction in degrees or real-world seconds.

Lighting the stove locks the arrangement. A loss marks the metal spoon feeding the Queen’s branch, the wooden spoon slowing the heat or the piece where the flame ran out. If two friends miss their goals, both causes get rings and the message starts with the nearer friend. Retrying clears both marks and restores the goal. A replay can never erase a previously earned photograph. On the last win the crew applauds and the Queen bows between both ducklings. The player can then replay both steps or return to the album. The album explains that real spoons do not glow like the ones on set. Tap any photo for a new close-up rendered from the winning arrangement. The camera takes its own square stills even when the game is running at half resolution. Choose to reshoot the board or return to the album.

The take book keeps each arrangement, intended outcomes, actual contacts, reason, attempt and rescue stage together with the checkpoint under `omt.scene.ice.v1`. A pending burn replays from the beginning and commits once. A saved gap, the remaining film, a released spoon, stamped prints, winning layouts and completed interviews survive refresh. An older take book keeps the photos and stamps the player earned. The game rebuilds the photos on the current set. When that book first opens, an unfinished rescue on board 2, 4, 6, 7 or 8 starts that board over. A burn interrupted by the update also returns to setup without adding a take. The earlier delivery checkpoint cannot resume as a spoon puzzle. Valid earlier records remain in the book.

| Rescue album | Look first, then choose a retake |
| --- | --- |
| ![The album pairs each idea with its pictures.](ice/album.jpg) | ![The three enlarged photographs and two actions.](ice/preview.jpg) |

## Questions for the crew

The optional interviews compare temperatures, two spoons of the same size made of different materials, and two lengths of the same metal. The stove can appear on either side. The arrow follows the heat from the hotter stove into the cooler spoon in both pictures. On a later shoot the material question can ask which experiment changes only the material. A wrong choice plays out and the child can try again. Each correct answer adds one photograph to the newspaper. The finished edition prints the three findings under the pictures. The first answer is retained in the take book.

| Heat from the stove to ice | Same material, two lengths |
| --- | --- |
| ![The arrow follows the hot end of the spoon.](ice/direction.jpg) | ![The shorter route warms its ice first.](ice/distance.jpg) |

![The enlarged newspaper with a finding under each picture.](ice/findings.jpg)

This scene covers the direction of heat transfer within T03 and the metal–wood comparison within T07. Equilibrium and the other materials in the objectives need separate evidence. The rotating comparison question addresses one part of I01. Path choice and the resulting picture support I04.

## Checks

Run `npm test` and `npm run smoke -- ice`. The [automated playthrough](../../scripts/ice.mjs) uses taps, drags and keys. It covers skipped and complete demonstrations, the saved board after reload, the Queen’s branch, repeated misses and retries, eight rescues, three spoon releases, enlarged photographs, a return from the album, the reporters, the enlarged newspaper and a clean replay. Tests enumerate 776 legal arrangements across all stages. They compare the feedback with the heat front, check the turn on the final spoon and verify that idle time cannot demonstrate a solution. A physical iPad and a timed session with a child are separate checks.
