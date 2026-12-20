# Engine `elements`: one small world for Heat and Matter (11 objectives)

Claude session, 2026-12-21. Build after `grow`. Read docs/roadmap.md on branch docs/roadmap-1214 section 3 first: no shell, no characters, no text during play, continuous touch, the world answers at once, one to two minutes a level, three stars.

Covers T01 to T07 (heat) and M01 to M04 (matter), plus I02 I03. Two worlds in the hub, one engine, levels are data.

## The world

A side-on 2D world made of small cells (think a tidy "falling sand" toy, roughly 160 x 120 cells shown crisp, not noisy), simulated at a fixed step. Every cell has a material, a temperature and, for the fluids, an amount.

Materials: metal (copper-coloured), wood, plastic, rubber, glass (walls of containers), stone, ice/water/steam (one substance, three states), air, wax (melts low, for variety), and fixed heat sources: flame, hot plate, sun patch; cold source: ice pack / freezer plate.

Rules, each one visible:
- Heat: every step, heat moves between touching cells from hotter to colder, fast through metal, slowly through wood, plastic, rubber, glass and air (air being the slowest). Temperature is drawn as glow: cold blue-black, body warm dull red, hot orange, very hot white. No arrows, no numbers unless the probe is used. Two things left touching end at the same temperature and the glow evens out (T03).
- State: ice becomes water at 0, water becomes steam at 100, and back. While melting or boiling the cell's temperature holds (keep that honest; nothing is said about it). Wax melts at 60.
- Solids keep their shape and can be dragged as rigid pieces (when the level marks them loose). Liquids fall, spread and level, taking the container's shape, and their total amount never changes. Gases spread to fill whatever space they are in and can be squeezed by a piston: use amounts per cell so a full cell of water cannot take more (the piston stops dead) while air packs denser (drawn darker) and pushes back.
- Matter takes space: water cannot enter a cell holding trapped air (the upturned cup stays dry inside). Matter has mass: a balance in some levels tips with amount, air included (a pumped ball is heavier).
- Expansion: metal bars are drawn longer when hot, shorter when cold, exaggerated about 8 percent so it reads, and they push what they touch. Liquid in a thin tube rises when warmed (this IS the thermometer). Trapped air swells when warmed and lifts a lid or a float.

## The child's hands (per level only one or two of these are offered)

- Drag a loose solid piece (a metal bar, a wooden block, a rubber mat) and drop it; it snaps to the cell grid.
- Paint a material with the finger from a small limited supply (for example 30 cells of metal): this is the "build a heat path" verb.
- Hold a finger on a source to turn it up while held (flame grows), or drag the source.
- Dig or pour: tilt a container by dragging its handle; open a valve by tapping it.
- Drag the probe: a thermometer with a tip; where it rests it shows a number and draws a small running line (the data logger) on a strip at the edge (T04).
- Push a piston.

## Goals, shown as pictures only

A target is a small outlined icon on the thing: an ice block with a key inside (melt it), a seedling under a glass (keep it below a mark: do not cook it), a float that must reach a line, a measuring cylinder that must end at a mark, a balance that must level, a lamp that lights when a metal bar grows long enough to close a gap.

Stars: done; done with material to spare, or without the protected thing ever passing its mark; done under a par time (generous). Fail is soft: reset button always there, instant.

## Level list, first version (Heat 8, Matter 7). Each introduces one idea, wordlessly, then twists it.

Heat
1. Flame on the left, ice with a key on the right, a gap. One loose metal bar and one wooden stick of the same size. Either can be placed; metal melts the ice in seconds, wood barely warms. (T07, T03)
2. Paint a metal path round an obstacle to the ice; supply is limited, so the path must be short. (T07)
3. Protect: a flame must melt the ice, but a wax figure sits near the path. A rubber/plastic mat or an air gap between keeps it cool. First level with something to keep cold. (T07 insulators: plastic, air, rubber)
4. Three sources: sun patch, hot plate, flame, plus things that look warm but are not sources (a blanket, a mirror). Drag the ice to the one that melts it fastest, and learn the blanket does nothing by itself: wrap the ice in the blanket and it melts SLOWER. (T01, T07)
5. Hot and temperature: a small very hot nail and a big warm block. Drop each into equal cups of cold water with the probe in: the small hot nail barely warms the water, the big warm block warms it more. The goal is a marked water temperature. (T02, T04)
6. Mixing until the same: two tanks, hot and cold, a gate between; open it and they settle at one temperature shown by the probe; choose which of three hot tanks to open to land the cylinder in the marked band. (T03, T04, I02)
7. Expansion: a gap in a bridge of metal; heat the bar so it grows to carry a ball across; then a jammed ball in a ring: heat the ring, not the ball. A tube thermometer is built by the child from a bulb and tube: warm it and the level rises. (T05)
8. States: a float must be lifted: melt ice to water to raise it; then boil water so steam drives a little wheel; then freeze water in a mould to make a bridge shape. Finale combining a path, an insulator and a state change. (T06, T05)

Matter
1. Solids keep their shape: fit three loose solids through matching gaps to weigh down a plate; they do not squeeze or flow. (M02)
2. Liquids take the shape: pour the same water through three odd vessels in turn; the measuring cylinder at the end always reads the same. The goal mark tells how much to let through. (M02, M03)
3. Which holds more: a tall thin vessel and a squat wide one; fill a tank to a mark using the one that holds the right amount, found by pouring into the measuring cylinder first. (M03, I02)
4. Air takes space: push an upturned glass down into water to carry a dry thing to the bottom; tilt it and the air bubbles out and water rushes in. Then: water will not go down a funnel into a sealed bottle until the air has a way out. (M01)
5. Gases fill and squeeze: open a valve and the gas spreads through every chamber; a piston squeezes gas into a small space, but will not move on water. Use that to choose which cylinder to push to lift a weight. (M02)
6. Air has mass: a balance with two identical balls; pump air into one and it sinks. Level the balance by letting air out or adding a small solid mass; read the mass on the scale. (M01, M03)
7. Sorting finale: a mixed delivery (stones, water, gas) must each end in the right kind of container to cross a bumpy conveyor: the open tray keeps solids, loses water at the tilt and loses gas at once; the cup keeps water; only the sealed tank keeps gas. (M02)

## Truth notes

Exaggerations (bar length, speed of melting) are fine; directions and orderings must be right. Never show cold "flowing". The blanket and insulators slow heat both ways. Steam is invisible in reality; draw it as pale wisps and leave it. Temperature holds during a change of state.

## Order of work

Day 1: the sim core with tests (conduction ordering by material, equal final temperature, conservation of liquid amount, gas fill and compress, state changes), plus Heat level 1 playable and pinned. Send me the URL that day. Day 2: Heat 2 to 8. Day 3: Matter 1 to 7. Levels as data files; one renderer.

Performance budget: 60 fps on an iPad at this grid; do the sim on typed arrays, render to one canvas texture.

Tell me before building if any rule above cannot be simulated simply and honestly; propose the cut.
