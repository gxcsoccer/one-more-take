# One More Take! · 再拍一条！

A tabletop film set for one child on an iPad. Each scene puts a Singapore Primary 4 science idea in the director’s hands.

**Scene 01 · Shadow Monster** is playable in English and Chinese. Move the spotlight and a wind-up duck to cast a giant shadow, scare a neighbour and keep the cat asleep. Then predict where the shadow will fall with the lamp switched off.

[Scene plan](docs/plan/shadow-monster.md) · [Pictures and sounds](docs/art-prompts/shadow-monster.md) · [Roadmap](docs/roadmap.md) · [Primary 4 objectives](docs/curriculum/P4-objectives.csv)

## Play locally

```sh
npm ci
npm run dev
```

Open the network URL on an iPad on the same Wi-Fi. Use landscape orientation. Choose Shadow Monster or open `?scene=monster` directly.

- Drag either toy with one finger. Cover each glowing window and line up the gold eye with the yellow tape. With the light off, move the toys before tapping the board.
- On desktop, W and S move the lamp, the left and right arrows move the duck and Space taps the board.
- Pause to mute or return to the lot. Continue from the last target on the same device. At wrap, open the take book to compare predictions and see the results. The reporters have three optional questions.

## Check the game

```sh
npm run typecheck
npm test
npm run build
npm run smoke
```

The playthrough uses local Chrome, runs its own Vite server and saves screenshots in `qa-out/`. It checks the lamp wheels, cat geometry, touch targets, all four waves, a wake, two misses, reloads, reporter questions and replay. The browser tests do not measure how long a child needs.

## Layout

| Path | Responsibility |
| --- | --- |
| `src/sim/` | Straight rays, the duck’s solid geometry and the surface samples for the cat |
| `src/kit/stage.ts` | Table, room light, rendering and camera projection with framing supplied by the scene |
| `src/kit/props/` | Reusable models, animation and grip positions |
| `src/kit/run.ts`, `input.ts`, `hud.ts`, `quiz.ts` | Shared timing, prediction and reveal, controls, cards and reporter questions |
| `src/kit/save.ts`, `evidence.ts` | Device preferences and an atomic per-scene checkpoint with its evidence |
| `src/scenes/01/` | Scene assembly, data, verdicts, hints and tests |
| `src/i18n.ts` | Shared copy and science terms in both languages |
| `public/assets/manifest.json` | Textures, models and sounds. Missing art retains a stand-in and missing sounds are silent. |

The number printed on a slate is independent of the storage key. Older `?scene=01` and `?scene=02` links return to the lot. Their saved takes and evidence stay on the device unchanged. Shadow Monster resumes from `omt.scene.monster.v1`.
