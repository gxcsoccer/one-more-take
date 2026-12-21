# Scene 01 · Shadow Monster

One child on one iPad. Open `?scene=monster` from the studio lot. The project schedule,
current release and the order of the kit work live in [the roadmap](../roadmap.md).

## The picture

Start with the [three key frames](../concept/shadow-monster/). The lamp travels **in front**
of the duck. A shifted lens keeps the wall square and the straight ray from the lamp through
the duck intact. The duck slides sideways. One finger can move the two toys in turn.
A second finger can take the free toy. Desktop keys are W/S, left/right and Space.

Judge the picture first at 1180 × 820 and 1366 × 1024. The block should span at least
68% of the width. Leave at least 60 px across each grip and three quarters of each
ground-floor window in view. Watch the duck's head against a neighbour's face during
[the child playtest](https://github.com/gxcsoccer/one-more-take/issues/19).

## Four waves

| Wave | What the player does |
| --- | --- |
| Monster | Follow the light up the block. Slide the duck to aim and bring the lamp closer to reach the top floor. |
| Shh | Line up the gold eye with the yellow tape and cover the bright window. After the first practice there are two sleepers to avoid. |
| The cat | Cover two bright windows at the marked height while keeping off the sleeper and the cat. The cat rides its ledge to a new spot during the cheer and then stays put. |
| Lights out | With the lamp on, put the shadow's gold eye level with the yellow tape and cover the bright window. Then predict four times with the lamp off. The board commits the pose. A miss reveals the shadow and gives one correction before a retake. |

The yellow strips mark the desired height of the eye. Every cut after free play changes
the height. Eye height follows the same ray as the eye in the picture and decreases
strictly as the lamp recedes. Adjacent bands are disjoint. At a fixed lamp distance
a player with perfect sideways aim can solve at most two targets of each marked wave.
Children see the strips, never a numeric answer during play.

A live hit needs 70% of **each** bright window for 0.55 s. A sleeper stirs at 25%
coverage and wakes after 1.1 s. The cat reacts at 5% and wakes in 0.88 s. A new
arrangement cannot score or wake anyone before the player makes a move. A neighbour
can only wake once per target. After a wake, give the player a second to change grips
before the next neighbour can stir. If the player stops on a dangerous pose, name one
control and direction.
After the last take the reporters ask three optional questions.

## A second try

A finish earns one star. Wake no more than five neighbours or cats to earn two.
For three, also get at least three of the four dark shots right on the first try.
Retakes and reporter answers never subtract a star. At wrap, the next star has
a goal in words. The fold-out book compares the chosen pose with each result.
Distances on the rails are in centimetres. The lamp gap is measured along its track.
The arrows beside the duck show its displacement from the middle. The arrows beside
the eye say whether it was below or above the tape.

The device keeps the checkpoint and the log in one versioned entry,
`omt.scene.monster.v1`. A submitted prediction counts once even across a reload
during the reveal. The two coordinates are the prediction, `bandMin` and
`bandMax` describe the task, and the eye and coverage are the actual result.
A new run has its own book. Storage failures leave this tab playable without
a promise of cross-tab or cross-device recovery.

Moving the lamp changes the sound of the shadow only in the light. The sleepers
and the cat have different warnings. Pause silences active clips. The pause overlay
includes the same mute switch as the opening. [Sound sources and pictures](../art-prompts/shadow-monster.md)
are kept with the art notes.

## Implementation and review

- `src/sim/light.ts` traces straight rays. `src/scenes/01/rules.ts` owns the waves, the
  window samples, the cat seat, the eye projection and the verdict. Both are pure.
- `src/scenes/01/view.ts` describes the camera and grip travel. `aim.ts` finds
  an interior pose for tests. A miss checks where the lamp can work at the current duck
  position. If there is no such position, the hint names the duck first.
- `windows.ts` places the glowing windows, sleepers and tape. The cat owns its ledge and
  jump in `src/kit/props/cat.ts`. The stage takes a camera view and has no scene or prop imports.
  Load textures and models through `public/assets/manifest.json`, with a fallback if absent.
- `src/scenes/01/scene.ts` runs the scene. Keep it under about 400 lines. All player-facing
  text belongs in `src/i18n.ts`, in English and Chinese.
- `evidence.ts` records each pose, intended band, actual eye coordinates, per-window
  coverage, result, miss reason and attempt number. The level key is `monster`. Preserve
  older levels' evidence and saves.
- `npm test` checks at least 40 poses on a 1 cm grid and samples the inside of a 40 × 40
  CSS pixel rectangle for each target. It also exercises the stops, each constraint, one
  finger with a half-second grip change, and a fixed uniform sample of 4,096 poses.
  Run `npm test -- -t 'blind guess' --reporter=verbose --silent=false` for the hit rates.
- `npm run smoke` checks that both retired links lead to the lot, then plays all four waves through pointer
  input. Extend `window.__omt` and the playthrough with every new interaction. Check
  `npm run typecheck`, `npm test` and `npm run build` before review.

## Playtest gate

Measure first-play time and independent recovery from a miss. The goal is 8–10 minutes.
A scripted run with known poses measures reachability only. A browser run by an adult
leaves the physical iPad and the child checks open. The live scene kit and removal of the
earlier flow follow [section 7 of the roadmap](../roadmap.md#7-架构).
The project owner decides when to merge.
