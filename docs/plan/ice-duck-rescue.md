# 05 · Ice Duck Rescue

The Ice Queen is the star of today’s shoot. The prop freezer has frozen the ducklings. Can the crew thaw them and still get the Queen’s close-up?

![The two friends at the crossing have different needs.](ice/crossing.jpg)

[Controls](../../README.md#play-locally) · [Primary 4 objectives](../curriculum/P4-objectives.csv) · [Board layouts](../../src/scenes/05/layout.ts) · [Heat model](../../src/sim/ice.ts) · [Prop kitchen](../art-prompts/scene05-heat-bridge.md) · [Character poses and shaders](../art-prompts/scene05-heat-controls.md)

## What the player sees

The opening shows touch controls until a keyboard is used. A returning player sees the saved board behind the Continue button. The first take runs for ten seconds. Heat reaches the Queen, the film winds back and a hand puts a wooden spoon in the chain before pressing the flame. The child gets the original arrangement back. The short demonstrations on boards 1, 3 and 4 can be skipped or watched again. None records an attempt.

Drag one spoon onto another, or tap them in turn. Pull a spoon into open space to set it on a spare tray. Tap a spoon to fill the gap. A refused move makes the spoon wobble. Pipes stay fixed. Touch a character, its badge, the stove or a pipe for a response. The goal and result are spoken when a local voice is available and sound is on.

| Board | Decision | What the camera can catch |
| --- | --- | --- |
| 1 | Protect the Queen. | An unbroken metal chain melts her. A wooden spoon warms at the tip and slows the transfer. |
| 2 | Thaw the duckling. | Replacing the middle wood with metal lets heat cross in time. |
| 3 | Send heat through the crossing and keep it off the Queen’s branch. | The hand swaps two chain spoons. The glow runs through a fixed pipe. The win names the good and poor conductors. |
| 4 | Choose the short route before the fire dies. | The gauge on the stove drains while the glow is still on the upper detour. |
| 5 | Look for the side connection. | Heat can climb to the Queen even if her path starts far from the stove. |
| 6 | Rescue the duckling holding a spoon. | A new spoon lands in the second tray. The hand lifts a used spoon from the finished path. Both can help on the next take. |
| 7 | Protect the branch between two rescues. | Completing the lower chain exposes the Queen unless the material changes at the turn. |
| 8 | Account for both routes through the junction. | The rescued duckling stays free. The remaining friends still need different outcomes. |

| Set a spoon aside | Watch heat cross the pipe |
| --- | --- |
| ![An extra tray holds the lifted spoon and leaves a visible gap.](ice/spare.jpg) | ![The hand taps the stationary pipe as it heats up.](ice/pipe.jpg) |
| **Find the obstruction** | **Follow a short burn** |
| ![The second miss points to the first wooden contact on the blocked path.](ice/hint.jpg) | ![The last glowing segment and empty fuel gauge explain the detour.](ice/detour.jpg) |
| **Spot the steel spoon in the ice** | **Thaw the middle duckling** |
| ![The middle ice block holds a steel spoon. The other ice block has none.](ice/frozen.jpg) | ![The same spoon flies towards the empty tray.](ice/release.jpg) |
| **Use a spoon twice** | **Finish the last rescue** |
| ![A spoon comes off the first path once the duckling is safe.](ice/reuse.jpg) | ![All three prints leave both trays visible. The arrow waits for the child.](ice/last.jpg) |

The steel spoon in the ice and the loose spoon exchange places on the first frame of melting. The dark, bolted seats stay in place as a spoon lifts. On the two three-character boards the cast uses the kitchen’s 0.59 scale with badges on the right. A scale of 0.715 for pairs gives the Queen clearance to jump below the higher plate.

## How a take counts

The [model](../../src/sim/ice.ts) measures distance in spoon lengths. Both stoves, when present, start together. At a junction heat can arrive from either direction. A friend’s plate terminates a route. A pulse lasts up to six seconds and can cross 5.23 metal spans. A wooden span takes twelve times as long as a metal span in this model. The values control the puzzle. The glow represents transfer and the warmer wooden tip shows that wood conducts slowly. The game makes no prediction in degrees or real-world seconds.

Lighting the stove locks the arrangement. A loss marks the metal spoon feeding the Queen’s branch, the wooden spoon slowing the heat or the point reached as the flame went out. A second miss adds the pointing hand. Retrying clears both marks and restores the goal. A replay can never erase a previously earned photograph. The last win stays on screen until the child opens the album. Tap any of the eight photos to enlarge it. Choose to reshoot the board or return to the album.

The take book keeps each arrangement, intended outcomes, actual contacts, reason, attempt and rescue stage together with the checkpoint under `omt.scene.ice.v1`. A pending burn replays from the beginning and commits once. A saved gap, released spoon, winning layouts and completed interviews survive refresh. The earlier delivery checkpoint cannot resume as a spoon puzzle. Valid earlier records remain in the book.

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

Run `npm test` and `npm run smoke -- ice`. The [automated playthrough](../../scripts/ice.mjs) uses taps, drags and keys. It covers skipped and complete demonstrations, the saved board after reload, the Queen’s branch, repeated misses and retries, eight rescues, three spoon releases, enlarged photographs, a return from the album, the reporters, the enlarged newspaper and a clean replay. Tests enumerate possible inventories at each stage and compare the feedback with the displayed heat front. A physical iPad and a timed session with a child are separate checks.
