# 05 · Ice Duck Rescue

The Ice Queen is the star of today’s shoot. The prop freezer has frozen the ducklings. Can the crew thaw them and still get the Queen’s close-up?

![The two friends at the crossing have different needs.](ice/crossing.jpg)

[Controls](../../README.md#play-locally) · [Primary 4 objectives](../curriculum/P4-objectives.csv) · [Board layouts](../../src/scenes/05/layout.ts) · [Heat model](../../src/sim/ice.ts) · [Prop kitchen](../art-prompts/scene05-heat-bridge.md) · [Character poses and shaders](../art-prompts/scene05-heat-controls.md)

## What the player sees

The opening shows touch controls until a keyboard is used. A returning player sees the saved board behind the Continue button. The first take runs for ten seconds. Heat reaches the Queen, the film winds back and a hand puts a wooden spoon in the chain before pressing the flame. The child gets the original arrangement back. The short demonstrations on boards 1, 3 and 4 can be skipped or watched again. The demonstrations leave the film and the take book untouched. The crossing keeps both instructions on screen until the child touches the board.

Drag one spoon onto another, or tap them in turn. Tap bare wood to deselect. Pull a spoon into open space to set it on a spare tray. Tap a spoon to fill the gap. A refused move makes the spoon wobble. Pipes stay fixed. Touch a character, its badge, the stove or a pipe for a response. The goal and result are spoken when a local voice is available and sound is on.

On the first board the hand repeats the gesture from the film. On the others it gives the child seven seconds to plan, then shows one useful exchange every five seconds. It works from the spoons on the table. If the next burn would succeed, it points to the dial. The stove waits for the child.

| The camera and its film | A stamp on the first clean print |
| --- | --- |
| ![Two instructions stay on the table beside the tray.](ice/notes.jpg) | ![One take earns a gold stamp.](ice/clean.jpg) |

A camera holds one frame on the early boards and two on the last three. Tap it for the rule. Each ignition winds a frame into the camera. Finish without a retake and a gold stamp lands on the print. A fresh strip feeds in for as many retakes as the child wants. An earlier gold print stays in the album if a later shoot needs extra takes. Replaying a board from the album starts it with fresh film.

| Board | Decision | What the camera can catch |
| --- | --- | --- |
| 1 | Protect the Queen. | An unbroken metal chain melts her. A wooden spoon warms at the tip and slows the transfer. |
| 2 | Thaw the duckling. | Replacing the middle wood with metal lets heat cross in time. |
| 3 | Send heat through the crossing and keep it off the Queen’s branch. | The hand swaps two chain spoons. The glow runs through a fixed pipe. The win names the good and poor conductors. |
| 4 | Choose the short route before the fire dies. | The gauge on the stove drains while the glow is still on the upper detour. |
| 5 | Look for the side connection. | Heat can climb to the Queen even if her path starts far from the stove. |
| 6 | Share a hot stem between the ducklings. | Wood at the stem strands both. Wood on the Queen’s arm lets the upper duckling out. The hand lifts a spoon from the finished branch. |
| 7 | Check both stoves. | Either inlet can rescue the lower duckling. Closing one inlet still leaves the Queen exposed to the other. For the upper duckling the trip up the crossbar takes too long. |
| 8 | Find the shortcut to the last duckling. | The complete bottom row looks promising. The bend beside the stove spends too much of the flame. Feed the row from the middle instead. |

In each of the last three rescues, the starting metal path melts the Queen. On every working route the glow reaches the wooden spoon touching her plate. She flinches just as that end warms, peeks and jumps for joy when the other end stays cool.

| One spoon from the Queen | A metal route that runs out of heat |
| --- | --- |
| ![The Queen ducks at the moment the heat reaches her wooden guard.](ice/guard.jpg) | ![Follow the bend left of the bottom row to see where the flame went.](ice/bend.jpg) |

| Set a spoon aside | Watch heat cross the pipe |
| --- | --- |
| ![An extra tray holds the lifted spoon and leaves a visible gap.](ice/spare.jpg) | ![The hand taps the stationary pipe as it heats up.](ice/pipe.jpg) |
| **Find the obstruction** | **Follow a short burn** |
| ![The second miss points to the first wooden contact on the blocked path.](ice/hint.jpg) | ![The last glowing segment and empty fuel gauge explain the detour.](ice/detour.jpg) |
| **Spot the steel spoon in the ice** | **Thaw the middle duckling** |
| ![The middle ice block holds a steel spoon. The other ice block has none.](ice/frozen.jpg) | ![The same spoon flies towards the empty tray.](ice/release.jpg) |
| **Use a spoon twice** | **Finish the last rescue** |
| ![A spoon comes off the first path once the duckling is safe.](ice/reuse.jpg) | ![All three prints leave both trays visible. The player can shoot the last board again or open the album.](ice/last.jpg) |

The steel spoon in the ice and the loose spoon exchange places on the first frame of melting. The dark, bolted seats stay in place as a spoon lifts. On the final three boards the cast uses the kitchen’s 0.59 scale with badges on the right. A scale of 0.715 for pairs gives the Queen clearance to jump below the higher plate. The trays move to the right at the start of a three-friend board to leave room for three full prints.

## How a take counts

The [model](../../src/sim/ice.ts) measures distance in spoon lengths. Both stoves, when present, start together. At a junction heat can arrive from either direction. A friend’s plate terminates a route. A pulse lasts up to six seconds and can cross 5.23 metal spans. A wooden span takes twelve times as long as a metal span in this model. The values control the puzzle. The glow represents transfer and the warmer wooden tip shows that wood conducts slowly. The game makes no prediction in degrees or real-world seconds.

Lighting the stove locks the arrangement. A loss marks the metal spoon feeding the Queen’s branch, the wooden spoon slowing the heat or the point reached as the flame went out. A second miss adds the pointing hand. Retrying clears both marks and restores the goal. A replay can never erase a previously earned photograph. The last win offers a replay of both steps or a return to the album. The album explains that real spoons do not glow like the ones on set. Tap any of the eight photos to enlarge it. Choose to reshoot the board or return to the album.

The take book keeps each arrangement, intended outcomes, actual contacts, reason, attempt and rescue stage together with the checkpoint under `omt.scene.ice.v1`. A pending burn replays from the beginning and commits once. A saved gap, the remaining film, a released spoon, stamped prints, winning layouts and completed interviews survive refresh. A returning player already on the earlier final three boards can finish them and see the right photographs. A new shoot uses the new boards. The earlier delivery checkpoint cannot resume as a spoon puzzle. Valid earlier records remain in the book.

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

Run `npm test` and `npm run smoke -- ice`. The [automated playthrough](../../scripts/ice.mjs) uses taps, drags and keys. It covers skipped and complete demonstrations, the saved board after reload, the Queen’s branch, repeated misses and retries, eight rescues, three spoon releases, enlarged photographs, a return from the album, the reporters, the enlarged newspaper and a clean replay. Tests enumerate 890 legal arrangements across all stages. They compare feedback with the displayed heat front and verify that each gesture from the idle hand reduces the number of swaps needed. A physical iPad and a timed session with a child are separate checks.
