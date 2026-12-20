# Engines `light` and `body`

Claude session, 2026-12-21. Same rules as docs/roadmap.md section 3 (branch docs/roadmap-1214): no shell, no characters, no text during play, continuous touch with instant response, one to two minutes a level, three stars. Build after `elements`. Reuse src/sim/light.ts, beam.ts, projection.ts where they are sound; delete what the old scenes alone used when the old scenes go.

## `light` · L01 to L05, I03, I04 · 8 levels

Top-down or side-on 2D room, dark, drawn with real-time soft light: a lamp throws light in straight rays; solid things cast shadows that are computed, not faked. The picture itself is the reward: moving a lamp with a finger and watching every shadow swing is the toy.

Hands: drag the lamp; drag an object; in some levels drag the screen (wall); swap an object's material by tapping it through opaque, translucent (frosted) and transparent (glass).

Goal picture: a dashed outline on the wall that the shadow must fill and hold for a second (a size and position match), or a small eye icon that must "see" a target.

Levels
1. One lamp, one post, one outline: drag the lamp sideways, the shadow moves the other way. (L02)
2. Size by distance, lamp to object: outline twice as tall; bring the lamp closer. (L04)
3. Size by distance, object to wall: lamp fixed; move the object. Then the wall moves instead. (L04)
4. Shape: three cut-outs; the outline is a shape that only one makes, and only when turned edge-on or face-on (a disc can cast a line). (L03)
5. Two objects, one outline made of both shadows overlapping; positions matter. (L03)
6. Materials: the outline has a dark core and a faint part: needs an opaque and a frosted piece; clear glass casts almost nothing. (L02)
7. Seeing, first: a dark room, an eye icon, three things. One glows by itself (a bulb, a screen): the eye sees it at once. The others are seen only when the child drags the lamp so its light reaches them AND the path from the thing to the eye is clear; draw the two legs of light (lamp to thing, thing to eye) as soon as they connect. A wall with a doorway makes it a small routing puzzle. (L01)
8. Finale: light several things for the eye with one lamp while keeping a marked sleeping-spot in shadow. (L01, L02, I04)
Stars: matched; matched within a tight tolerance; few moves or within par.
Evidence for L05 (checking with data): levels 2 and 3 show the shadow's height as a number beside the outline's number.

## `body` · H01, H02, H03, I04 · 7 levels

Side cut-away of a simple, handsome anatomical figure (medical-atlas clean, not gory, not cute). The child works the body from inside. Each organ answers the finger in its own way; nothing is explained in words.

Digestion (H02), one journey in five short levels that then chain into one run:
1. Mouth: a bite sits between teeth. Tap or rub the jaw to chew: the bite visibly breaks into smaller pieces and wets. Swallow (swipe back) too early and the big lump will not go down. (teeth and saliva break food up)
2. Gullet: pinch-drag down behind the lump: a ring of muscle squeezes and pushes it along; it does not fall by itself (the figure can be lying down and it still works).
3. Stomach: stir with a finger in circles: walls churn, juices (pale green) mix in, pieces turn to mush; a ring at the exit opens only when it is mush.
4. Small intestine: a long folded tube. Mush moves along; tiny gold nutrient dots come free as it is finished off; drag across the wall where they touch and they pass into red blood vessels wrapped around the tube and are carried away. Miss them and they go by. Count collected. (digestion completes, digested food absorbed into blood)
5. Large intestine: blue water drops are still in what is left; drag them through the wall back into the body; what is left gets drier and leaves. No toilet joke; a simple exit.
Then the whole run without stops, stars for nutrients and water collected.

Systems (H01), two levels:
6. Breath and blood: a runner's body in outline on a treadmill line. Swipe the chest open and closed to breathe: air goes down into the lungs, pale blue oxygen dots cross into the blood. Tap the heart to pump: blood goes round a visible loop, past the lungs (picks up oxygen), past the gut (picks up the gold nutrients from before), to the leg muscles, which use them and glow. If the muscles get both they keep running; starve them of either and the runner slows to a stop, then recovers. Goal: keep the pace above a line for 40 seconds. (respiratory, circulatory, digestive working together)
7. Bones and muscles: an arm, two muscles. Press the front muscle: it shortens, bulges and pulls the forearm up; press the back one to pull it down; a muscle only pulls, so you need both. Catch three falling balls in a cup held by the hand. Then a leg kicks a ball the same way. Without the bone (a ghost toggle shows it) the arm is floppy. (skeletal and muscular)
Stars as usual. H03: after the world, the own-question prompt.

Truth notes: absorption of digested food is in the small intestine, water in the large; blood carries oxygen and digested food to all parts; muscles work in pairs and pull on bones. Reuse the sound parts of src/scenes/11 circulation and performance models if they fit; otherwise replace.

## Hub and after each world

Hub: five worlds as five quiet illustrated tiles in one row or arc, levels as dots with stars; no text except numbers; a small language toggle and sound toggle. Old scene list goes.
After the last level of a world: a "challenge" set of 4 to 6 exam-style questions as plain cards (reuse src/kit/quiz.ts and the existing question banks where the science matches), wrong answer shows the right statement in one line, first answers logged for the parent record; then one optional box: 你还想知道什么？
