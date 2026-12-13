# 05 · Ice Queen Express

You’re the royal courier. Keep the Queen’s crown on her head until the palace camera rolls. Lose too much ice and the close-up catches the crown sitting on a duck bill.

![The cart rolls away from the cold station on metal. Push the wood up before the hot station.](ice/first.jpg)

[Storyboard](../concept/ice-sculpture-delivery/README.md) · [Prop sockets and lighting](../art-prompts/scene05-ice-props.md) · [Primary 4 objectives](../curriculum/P4-objectives.csv) · [Controls](../../README.md#play-locally)

| Wave | What the child does | What the camera sees |
| --- | --- | --- |
| Save the Queen | Push the wood up under the cart before the hot grate. Then pick the first and last of five cubes to melt. Start them with one clap. | The tray starts the shot at 16°C. Heat rises fast through metal at 38°C. On wood, little gets through. Five equal cubes race on equal plates over one warm rail. Only the liner material changes. |
| Earn a stamp | Give two empty trays a rise, fall or steady arrow. Push the latch. Repeat with the trays swapped. Choose a liner before each crossing and stop once. | The trays exchange heat only with each other. Both reach 21°C. On the royal cart, heat travels down through metal at the 4°C stop, the tray drops from 20°C to 8°C and the drip stops. The puddle stays. |
| Dispatch under cover | Start fresh at 20°C. Read both station signs. Choose a plate for each station and point the lever at one stop. Edit all three choices until the clap. | The desk shows the choices. The opaque cover hides the duck and the fitted plate. The dial goes dark on the road. The gate reveals the result. A miss replays the same trip at speed with the cover off. |

| Heat rises through metal | Wood slows the transfer |
| --- | --- |
| ![The Queen drips above the grate on metal.](ice/hot.jpg) | ![The tray still reads 16°C over the same grate on wood.](ice/wood.jpg) |
| **One rail, five materials** | **A missed bet** |
| ![Metal, wood, plastic, rubber and still air start together.](ice/race.jpg) | ![The flags show the first and last finishers beside the original picks.](ice/order.jpg) |
| **Choose two arrows** | **Swap the trays** |
| ![A red latch between the empty trays is ready for a push.](ice/arrows.jpg) | ![Heat travels from right to left as the readings converge.](ice/relay.jpg) |
| **The cold stop** | **One clap for the whole trip** |
| ![The seal appears and the drip stops as heat leaves the tray.](ice/stamp.jpg) | ![Two green stations, a covered cart and two desks with reversible samples.](ice/closed.jpg) |
| **Just a bill at 8°C** | **Still wearing her crown at 8°C** |
| ![Cooling late did not undo earlier melting.](ice/bill.jpg) | ![The Queen arrives with her crown after a successful retake.](ice/gate.jpg) |

[Uncovered replay](ice/replay.jpg) · [A reporter tries the selected experiment](ice/reporter.jpg) · [The take book](ice/log.jpg) · [Three photographs on the front page](ice/paper.jpg)

## What counts

- The Queen’s feet, crown and puddle follow the total ice melted. The drip responds to the current tray temperature. At 4°C the water remains liquid. Compare the two 8°C arrivals above. The trip that took on heat early lost too much ice before the gate.
- For the [model](../../src/sim/ice.ts), a pass lasts one beat and a stop lasts four. The first cold pass has already happened when rehearsal begins. After six carpet beats the wood trip has melted 2.493 units and the metal trip 3.102. The crown slips above 2.88. With eight carpet beats both need a better plan. These are game parameters. Only the temperatures appear on the set. The middle three liners represent these samples, with no general ordering implied.
- Under uniform independent choices each pair of arrows has one solution in nine. Of the 16 live itineraries, four lack a stamp, four miss the camera and seven lose the crown. Getting all three tasks right by chance takes 1 in 1,296. For each of eight covered layouts there is one winner in eight (12.5%). Using the same material twice always loses.
- Finishing earns one star. Keep a clean live run for another, with one free slip on the first rehearsal. Win the covered take on the first clap for the third. Save every attempt, including the free one, the station order, settings, readings, melting and outcome. A reload or automatic replay cannot spend another take.
- The three reporters test heat exchange (T03), a fair comparison of materials or sizes (I01, T07) and a delivery choice (I04). Each choice plays on the set. A correct answer earns a photo. Keep the first choice in the take book. The optional speaker reads the reporter’s question where supported. No microphone is used.

## Checks

Check the 40 × 40 px touch areas at 1180 × 820, both languages, both tray orders, the covered controls and shadows, interruption before and after a clap, and all three photos after reload. Run [the route](../../scripts/ice.mjs) as part of `npm run smoke`. Five minutes is the playtest target. Independent curriculum review, child timing and real iPad play remain separate checks. See [issue 19](https://github.com/gxcsoccer/one-more-take/issues/19).
