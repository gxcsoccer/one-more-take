# Shadow Monster: plan and architecture

Status: 12 Dec 2026. Owner of this document: Claude (architecture, plan, code review).
Implementation, art and code together: Codex. Merging: the user only.

## 0. What comes first

Set by the user on 12 Dec 2026. When two of these pull apart, the earlier one wins.

1. **The player's experience and how it looks.** A change that is correct but makes the game
   feel or look worse is not done. Every PR that touches what the player sees carries
   screenshots, and is judged on them before the code is read.
2. **A simple, single architecture.** One way to do each thing. Iteration must not leave
   layers behind: when a new way replaces an old one, the old one is deleted in the same piece
   of work, not kept beside it. Less code is better than clever code.
3. **Pace.** Small PRs that can be played the same day. Nothing waits on a decision that can
   be made now; what does need the user is asked for once, plainly, with a recommendation.

## 1. What we are building

One scene for **one player** on an iPad that teaches Primary 4 Light by playing with a real
shadow. The child moves the lamp and the duck directly, and the shadow on the building is live.
It scares the neighbour in the lit window; it must not rest on a sleeper or on the cat. In the
last wave the lamp is off: the child predicts where the shadow will fall, calls ACTION, and the
lamp shows whether they were right.

The user decided on 12 Dec 2026 that the game is not for two players. What stays from the
prototype: live direct control, the waves, the rules and the picture. What goes: everything that
says or assumes two people (section 5, package S).

The picture to match is `docs/concept/shadow-monster/` (PR #16), with one correction in section 4.
The two fingers in the third key frame are one child's two hands.

Not decided yet: whether this is fun. Nobody has played it. Do not build further scenes on this
design until the user has played it and said so.

## 2. Where the code stands

Branch `feat/duo-prototype` (draft PR #15). `npm run typecheck`, `npm test` (50 tests) and
`npm run smoke` pass on its head.

| File | Role | State |
|---|---|---|
| `src/sim/light.ts` | Geometry of light and shadow. Pure, tested. | Stable. |
| `src/game/monster.ts` | Rules and data of this scene: waves, `windowShade`, `read`, `answers`. Pure, tested. | Stable. |
| `src/game/stage.ts` | The 3D set. Shows things, never decides. | Has `night`, `moon`, `clapper`, `frame` options added for this scene. |
| `src/play-monster.ts` | The scene itself: phases, input, HUD, what is added to the set. | Works end to end. Picture half way to the key frames. |
| `scripts/smoke.mjs` | Plays the game in Chrome through `window.__omt`. | Covers wave 1 and a woken sleeper. |

The last commit on the branch is a half-finished pass towards the key frames. What it has:
all windows dark, one lit window with curtains, sleepers drawn inside their windows, four dots on
the sill as the disturbance meter, a HUD of wave dots, one line and a count, a pause button,
moonlight for the lights-out wave, the clapperboard at the lower left growing when it is wanted.

What is wrong with it (see for yourself at `/?scene=monster`):

1. The building is about 42% of the picture's width. The key frames have about 79%.
2. The sleeper and curtain art is drawn in code as a stand-in.
3. Dark window glass shows a white glare where the lamp hits it.
4. The first-move caption is three lines long. The key frames use two or three words.
5. The neighbouring blocks at the sides are lit and compete with the star building.
6. The old yellow rings under the lamp and duck, and the player tags, are still the old style.

## 3. Rules of the architecture

These are what a review will check first.

1. **The simulation decides, the stage shows.** Whether a window is in shadow is computed in
   `src/sim` and `src/game/monster.ts` from the lamp's and the duck's positions. Nothing in
   `stage.ts` or `play-monster.ts` may decide an outcome from what is drawn. The picture and the
   verdict share the geometry, so they cannot disagree.
2. **Light travels in straight lines, everywhere.** The lamp, the duck and its shadow are always
   on one line. The spotlight in the 3D scene sits at `lampAt()`. No picture, effect or camera
   trick may show a shadow where a straight ray would not put it. This is the lesson of the game.
3. **Rules are data and are tested.** A change to a wave, a threshold or the lamp's or duck's
   range goes in `monster.ts` and keeps `monster.test.ts` true: every target has at least 40 clean
   answers on a 1 cm grid. Add a test for any new rule.
4. **Art arrives through `public/assets/manifest.json`.** Code loads what the manifest lists and
   keeps a stand-in for anything missing or broken. No art path is written into game code.
5. **Scene 01 and Scene 02 keep working.** `stage.ts` is shared. New behaviour is behind an
   option that is off by default. The smoke test plays all three scenes.
6. **Every string is in `src/i18n.ts`, in English and Chinese.**
7. **`window.__omt` is the test surface.** A new thing the player can do gets a hook and a step
   in `scripts/smoke.mjs`.

## 4. The camera problem, and the way through it

The key frames put the lamp beside the duck with the shadow straight behind the duck. That
breaks rule 2. In the game the lamp is in front of the duck, on a track that runs towards the
camera, and that is what makes the building small: the track takes up the lower half of the
picture.

Measured on the current set (wall 90 × 52 cm, duck at z = 40, lamp from z = 52 to 98):

- At a camera elevation of 25° the duck clears the foot of the building, but the track is long
  on screen and the building shrinks.
- A 30° lens close to the table enlarges the lamp end of the track by about 1.7 times.

Recommended, in this order:

1. A longer lens: field of view about 16° to 20°, camera further back. The track stops swelling
   towards the camera. `fitWide` and `placeCamera` in `stage.ts` use 30° today; make it an option.
2. Elevation about 18° to 20°. The duck's head then overlaps the lowest few centimetres of the
   wall. Ground-floor windows start at 3 cm, so check that a ground-floor target is never hidden
   by the duck from the camera.
3. If that is still not enough, a low plinth under the building (a void deck, as HDB blocks
   have) so the ground-floor windows sit above the duck. This moves every window, so it is a
   rules change under rule 3.

Do not move the lamp off the line through the duck to the wall to get the composition.

## 5. Work packages

Each is one PR against `main` (PR #15 first, then PRs on top of it or after it merges). Each PR
says what was checked and attaches screenshots at 1366 × 1024.

### S. One player (do first; it is small and it changes names everything else touches)

- Remove from the game everything that speaks of two people: the "Player 1" and "Player 2"
  tags, the two role cards on the opening card, "for two" in the scene's name and state, the
  words "one of you", "together", "agree" in the captions and the wrap-up, in both languages,
  and `twoHands` in the evidence record.
- Rename so the code says what it is: `duo.ts`, `duo.test.ts`, `play-duo.ts`, `?scene=duo`,
  the `duo.*` strings, the `.duo-*` styles and `body.duo` become `monster`. No alias is kept.
- Input stays as it is: a finger takes the nearer toy, and a second finger may take the other.
  A child can use one hand or two. Keys stay for the desktop.
- Check the rules for one hand: with only one thing moving at a time, every target in every
  wave must still be reachable without passing the shadow over a sleeper for longer than the
  wake time. If a wave fails that, change the wave's data and keep the test true; say so in the PR.

Accepted when no string, name or comment in the repository says two players, the smoke test
plays wave 1 and wave 2 with one pointer only, and all checks pass.

### A. Picture to the key frames

- Camera as in section 4.
- Art, through the manifest: sleeper asleep and awake (window interior, 7 : 8), curtains, the
  frightened neighbour if the present cut-outs do not hold up, a dark window pane without glare.
- Neighbouring blocks dark and quiet at night. Sky darker, as in the key frames.
- Lights-out wave: moonlit, only the target window warm.
- Replace the yellow floor rings and the player tags with something in the style of the set.
- Captions: a few words. Long teaching sentences belong to the wave title and the wrap-up.

Accepted when, at 1366 × 1024 and at 1180 × 820:

- the building is at least 68% of the picture's width;
- the lamp at both ends of its track, the duck at both ends of its rail and the clapperboard are
  fully on screen and can be dragged with a finger (target at least 60 px across);
- no ground-floor target window is more than a quarter hidden by the duck;
- the HUD is wave dots, one short line, the count and pause, and nothing else during play;
- side by side with the three key frames, the differences left are material quality only;
- unit tests, smoke test and build pass; the smoke test still plays scenes 01 and 02.

### B. Feel

- Sound for the shadow growing, a sleeper stirring, the cat, the scare.
- A beat of celebration that does not stop play for more than about a second.
- The meter dots readable from arm's length on an iPad.

Accepted on the user's playtest, not on a checklist.

### C. Keep what was learned

- Save and resume for this scene, as scenes 01 and 02 have.
- Evidence records per wave are already written; show them in the wrap-up.
- Smoke test plays all four waves, including a missed and a hit lights-out shot.

### Later, only after the user has played and agreed

- Rewrite `docs/roadmap.md` around this way of playing.
- Scene 01 (Lights Out) redone the same way.
- The other four units.

## 6. Debt, and when it is paid

Measured on 12 Dec: 7,600 lines outside assets and docs.

| Debt | Size | When |
|---|---|---|
| `src/v1/`, `v1.html`, `scripts/smoke-v1.mjs`, the `pixi.js` dependency: the first 2D prototype, no longer the game | about 2,000 lines, a quarter of the code | Now. Its own PR against `main`, independent of everything else. |
| Two ways of playing side by side: set up and watch (`play01.ts`, `play02.ts`) and live play (`play-monster.ts`) | about 870 lines against 530 | The day the user decides after playing. The way that loses is deleted, not kept as a mode. |
| `stage.ts` is one 1,180-line class that builds Scene 02's building, lamp, duck, cat and clapperboard for every scene, with an option flag for each difference | 1,180 lines | Straight after the decision above, before a second scene is built on the winning way. Target: a stage that knows light, camera, table and input; each prop a builder in its own file; a scene is a list of props plus its rules. |
| Art drawn in code as stand-ins inside scene files | small | Removed as each piece of art is delivered. |

Rules that keep new debt out:

- No new option flag on `Stage` without removing or replacing one, until the split above is done.
  The three added for this scene (`night`, `moon`, `clapper`) are the limit.
- A scene file stays under about 400 lines. Past that, something in it belongs in a shared
  module or should not exist.
- Do not tidy code that the next decision may delete.

## 7. How we work

- Codex implements and opens PRs. The PR text lists what was run and what was not.
- Claude reviews every PR in the order of section 0: the screenshots first, then sections 3
  and 6, then the package's acceptance list, and runs the checks itself. Findings go on the PR.
- Claude keeps this document true: one page that says where the whole thing stands.
- The user plays and merges. Nobody else merges.
- A question about rules, scope or architecture goes to Claude before code is written for it.
- Secrets (the Meshy key) never appear in code, commits, PRs or messages.
