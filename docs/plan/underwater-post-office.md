# 07 · Underwater Post Office

You’re the night postmaster. The last boat is leaving. Can a duck stamp a letter under water and keep it dry?

![The bell is under water. The corner is still dry and the cap is just shy of the circle.](mail/gap.jpg)

[Storyboard](../concept/underwater-post-office/README.md) · [Prop sockets and lighting](../art-prompts/scene07-mail-props.md) · [Primary 4 objectives](../curriculum/P4-objectives.csv) · [Controls](../../README.md#play-locally)

| Wave | What the child does | What the camera sees |
| --- | --- | --- |
| The first letter | Watch the bell dive. Tap red OUT or blue IN. The first slip is free. | Air trapped in the open-bottom bell keeps the letter dry. OUT sends bubbles up from the right valve. Water enters from below, lifting the duck to the letter. IN lowers the duck. The print turns to the camera and waits for the clapper. |
| Two disputes | Duck thinks the bell is empty and air weighs nothing. Choose which claim to test first. Predict a reading on each prop. | Pour 500 mL into a straight-sided trough. Open the valve. The same volume raises the water one mark in the bell. Weigh one dry rigid can, add air and disconnect again. The reading rises from 312.4 g to 313.0 g. |
| Last boat | Match the waterline to the arrow. Tap up to twice per letter. Clap to drop the clip early. | The belt waits for the first move. Three clips arrive in turn. Each IN spends one light on the can. A gap leaves a blank circle. A wet corner spreads the ink into a fat duck. Our postman sucks in his belly. |
| The last two | Plan A and tap its wax. Plan B from A’s finish and seal it. Either can use zero taps. Undo a step or break a seal to replan. Clap once. | The blind shows the last middle mark and two new heights. The keys, selections and instruments work. Both waterlines stay still. On the clap we see the actual prints in order, then the first reason for a miss. A retake swaps the order and supply. |

| Air out, water in | A dry stamp |
| --- | --- |
| ![A bubble climbs above the right valve.](mail/puff.jpg) | ![The duck stamp fits inside the blue circle.](mail/stamp.jpg) |
| **500 mL in a measuring cylinder** | **Same can, hose off** |
| ![The water pours into the straight-sided trough.](mail/pour.jpg) | ![The second weighing reads 313.0 g.](mail/scale.jpg) |
| **One wet corner** | **Two seals and one clap** |
| ![A fat duck spills outside the circle.](mail/fat.jpg) | ![The closed blind shows the seals and the chosen keys.](mail/seal.jpg) |
| **A missed boat** | **Three photos in the paper** |
| ![The first failed request was on B.](mail/miss.jpg) | ![The three experiments made the front page.](mail/paper.jpg) |

[Watch the dive](mail/dive.jpg) · [Before the first puff](mail/before.jpg) · [At contact](mail/contact.jpg) · [The volume reporter](mail/reporter.jpg)

## What counts

- The camera moves in before the first puff and holds through contact. At 1024 × 768 the front waterline rises 28.38 screen pixels in this close-up. Compare the two frames above. The first print stays on screen until the player taps Next or Retake.
- [The bell](../../src/sim/mail.ts) and the trough share a 28.8 × 14 cm cross section. One mark is about 1.24 cm. The moving water outside the bell accounts for the water inside. The stamp touches on the right mark with the spring compressed by 0.203 cm and the tip 0.628 cm clear. A mark short leaves a 1.037 cm gap. A mark high dips the tip by 0.612 cm. A mechanical stop limits compression to 1.45 cm.
- These are two calibrations of this toy at its working depth. One OUT admits 500 mL of water. IN takes 0.6 g of air from the supply. The inlet meter is cumulative. The other valve vents to the tank. The can still contains air at its delivery limit of 312.4 g. A failed IN misses the boat even if the stamp happens to line up.
- Starting at the middle, play high, low, middle (three lights down to one) or its mirror (four down to two). Each has exactly one winning sequence of three among 343 equally likely triples of zero to two taps. Behind the blind, low then high takes IN followed by OUT OUT. High then low takes OUT followed by IN IN. Each wins once in 49 equally likely pairs. No arithmetic is needed on the trip.
- Earn a star for finishing, one for a clean live run after the free slip and one for the first sealed take. The notebook records the first prop chosen (M04), both predictions and measurements, and all attempts. It stores no free text or recordings. The reporters test the gap, the mass comparison and the volume still needed (M01, M03). Each choice plays on the set. Each correct answer earns one photo. The notebook scores the first answer.
- Reloading restores unsubmitted edits or resumes the submitted reel without spending another puff. Keep the duck, lamp, stamp, letters, tip, bubbles, shadows and sound out of the closed take. Check both languages, the 40 × 40 px touch areas, the [whole playthrough](../../scripts/mail.mjs) and the evidence after a reload. Child timing and a real iPad remain [separate checks](https://github.com/gxcsoccer/one-more-take/issues/19).
