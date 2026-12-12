# 04 大明星的洗澡水 · 机位和出图记录

[看两张玩法图](../concept/stars-bath-water/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 搭了这一桌。背景取自 02 的帷幕，三只鸭都用同一个发条鸭模型，缩小两只当跟班。浴缸、浴帽、壶、探针和毛巾是临时几何体。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。两张成图都以各自的机位渲染为第一张参考。操作图的材料参考取自 [02 黑灯捉迷藏](https://github.com/gxcsoccer/one-more-take/blob/b64eb736604d7192c51e09930218603291bea448/docs/concept/blackout-hide-and-seek/01-play.jpg)，预测图沿用操作图的材料。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![蓝壶绕铜轴转，水柱落进浴缸左端](previews/stars-bath-water/04-play.webp) | ![两把壶直立在矮箱上，毛巾挡表](previews/stars-bath-water/04-choice.webp) | ![右侧记者的脚落在木桌上，离开表和壶](previews/stars-bath-water/04-press.webp) |

## 核对机位

- **桌面**　移轴相机位置 (28, 96, 238)，在 z = 0 处的视野为 83.2 × 62.4，单位为片场厘米。前景右侧留空。1448 × 1086 试摆中，记者脚点约 (1281, 975)，鞋底和阴影都在桌面上，话筒避开缸脚。正式进场时量过水的道具留在左侧。
- **操作**　蓝壶在支架上，倾倒时壶盖扣住。试摆壶嘴高 18.18，缸沿顶高 14.80。水柱从缸沿上方越过，落进缸内两只小鸭左边。红桶里探针的尖端浸在水中，离开桶壁和桶底。画面中只用液态水，颜色不给冷热答案。
- **预测**　低箱上的两只壶先直立。大小壶的手柄和壶嘴前后错开。选定后把壶提过缸沿，壶嘴对准水面再倾倒。场记板从平放合拢变为立起待拍，铰链在左。红灯从两盏变一盏。缸身上的 35°C 是操作前留下的读数。毛巾盖住整块表，松手锁定水量，再打板揭晓。

## 这一次，为什么第三声停手

这条用定量出水嘴。小杯装一份，大壶装六份，每份水的质量相同。初始缸内有十二份 35°C 的水。为这次演示忽略热损失、容器吸热及水的比热变化，充分混匀。加入 n 份 50°C 的水后，读数用 (12 × 35 + n × 50) ÷ (12 + n) 计算。这个式子留给做模拟的人。孩子在排练时就能看到表针变化。

| 加入份数 | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 混匀后 °C | 35 | 36.15 | 37.14 | 38 | 38.75 | 39.41 | 40 |
| 表上整度 | 35 | 36 | 37 | **38** | 39 | 39 | 40 |

小杯全倒只到 36°C。大壶从不倒到倒空，只有第三格命中。可让拖动距离控制档位，别让时间控制水量。若把零到六做成七个等宽、能锁定的落点，每格在 1180 × 820 下留 44 像素，整条轨道长 308 像素，均匀落点命中率为 1/7。零档也要能提交并演出原来的一缸水。这里算的是设计值，实际手势容差、命中率和时长仍待可玩版验证。

每条同时留温度计读数、探头随时间的曲线和加水前后两列记录。采访时可以让片场把两次相同起点的排练并排回放，能量流动箭头从较热的水指向较冷的水，温度由表显示。

## 提示词

<details>
<summary>04 · 先量再倒</summary>

> Create one exquisite full-bleed 4:3 landscape gameplay image for a tactile miniature theatre game, the funniest instant of a movie star's bath. Image 1 is the EXACT 3D pose, camera, framing, gameplay and sizes to keep. Turn its plain shapes into luminous, beautifully worn, real handcrafted miniatures, with the same level of extraordinary photographic detail, vintage velvet curtain and crisp top HUD as image 2. Use image 2 for texture and light quality ONLY. This new set is a jewel-toned luxury hotel bathroom film set, filled with warm golden stage light, turquoise water reflections, ivory bubbles, gleaming little brass edges. In deep soft focus behind it, just a tiny glimmer of a dressing-room bulb mirror and rich dark tile, no other equipment from the second scene.
>
> Preserve a slim dark petrol blue top bar with four dots (2 amber then 2 hollow), centered cream round hand-lettered demand exactly “36°C, please!” then “2/5” at the right and two pause bars. No other screen graphics except one small curved ivory gesture arrow above the jug handle. Keep the hanging brass box at upper right, two round red patience bulbs glowing followed by ONE dark bulb.
>
> Exactly THREE yellow windup tin ducks in the entire scene. The big star fills center right, a gleaming vintage yellow wind-up bath duck in profile looking LEFT toward the stream with one black glass eye, HIGH ARCHED SINGLE PAINTED EYEBROW, a comically impatient imperious expression, lipstick-orange bill just open in mid-quack, little brass wind-up key on back, visible round wing. Enormous billowy raspberry pink ruffled shower cap with small ivory polka dots and big white daisy. Keep the ducks' glossy scuffed yellow toy paint. Her TWO TINY attendants are in the water at her left, one in a miniature teal-blue frilled bath cap facing LEFT, the other in a lavender one facing RIGHT. One has got an absurd little foam moustache, the other holding its breath. Show their faces clearly just above the rim. A few glistening bubbles drifting up. Teal enamel bathtub, thick ivory rolled rim, gilded thin trim, brass feet planted on polished wood, bright aqua rippling water just below the edge. In the CENTER of the outside of the tub the giant brass-rimmed cream thermometer dial has a single red needle just left of the green mark, blue arc on left, red arc on right, large readable exact “34°C” on lower half.
>
> Far left lifted BLUE lidded enamel pouring kettle, all the way tipped to the right, shown balanced on a sturdy visible brass cradle pivot extending up from the green wooden box, with large tactile curved brass handle at upper left, arrow right over the handle, snub spout pouring ONE visible clear continuous arc of water into the LEFT end of the bath, splashing INSIDE the tub at the end of the stream. A large legible physical ivory tag on that stand with “50°C” in dark black. In front below is a deep RED enamel bucket of plain still water. A single thin straight metal thermometer probe is planted in its water like image 1, with a large rectangular ivory meter face directly attached to the rod, reading exactly “24°C” in black. No ice. Preserve the exact striped black-and-ivory movie clapperboard lying closed and flat on the wood in front at bottom left with no writing. Keep foreground lower right EMPTY varnished wood for future character, as image 1. No towels on tub, no humans, no hands, no cat or lamp, no additional characters, no extra text or digits. Commercial stop motion still, dramatic rim light and readable silhouette, wonderfully real, clean composition.

</details>

<details>
<summary>04 · 遮住表再倒一次</summary>

> Produce the second beautiful full-bleed 4:3 landscape frame for this stop-motion game, ONE POUR to get a furious movie star's bath water perfect. FIRST image is the 3D POSE LOCK with the changed props and all new numbers, exactly preserve this composition. SECOND image is the finished frame 1. Take its sumptuous photographic detail and lighting, exact background, top bar styling, golden dressing mirror lights, warm flares in dark teal velvet curtains, scratches on walnut, identical cast and bathtub, keep their identity. A few tiny soap bubbles. Very tactile, whimsical.
>
> The thin dark petrol-blue HUD on top has FOUR AMBER filled circles at left, center hand-lettered cream “One pour · 38°C”, at right “4/5” then two pause bars. Upper right patience lamp on brass wires, three sockets, ONLY THE LEFTMOST lit red with two tiny ivory urgency ticks beside it. The other two dark, her last nerve.
>
> NEW CHOICE. Everything to the left MUST follow the first reference, no red bucket, no stand, no tipped jug, NO stream at all yet. Two different-size upright, open-topped blue enamel pouring vessels, on one low green brass-edged case. Both full of water, gleaming clear flat water surfaces just inside the rims. EXACTLY two vessels, no lids, both with chunky curved brass loop handles on their LEFT, short upcurved spouts ending just above the top of each vessel on the RIGHT. Closest to far left a SMALL mug, one serving, with a cream tag ON the front reading exactly “50°C”. Next to it on the right a much TALLER broad blue pitcher with the exact same cream tag reading “50°C” left of center on the front. KEY DETAIL, SIX equally spaced distinct short HORIZONTAL WHITE measuring dashes painted in a vertical column on the RIGHT edge of the TALL pitcher only, visible beside the tag. Six dashes from top to bottom. They don't cross the tag. Separate handles and spouts.
>
> At center right same three and only three ducks in the same clawfoot tub. The big glossy vintage yellow duck with a brass wind-up key is in left facing profile. Her glorious enormous pink polka-dot shower cap with white daisy is now askew, she has folded her tin wing and tips her chin up, eyebrow raised, bill clamped shut, comic impatient last-straw side-eye at those jugs. Her tiny attendants in their teal and purple frilled caps are looking up at her with their little wings pressed up to their ears anticipating the squawk. Keep duck heads clearly above the white rim.
>
> HIDE THE ENTIRE DIAL with a red terry bath towel draped on the front, brass clip on top, cream double stripe and a little brass pull ring on its bottom. NO needle, numbers or dial visible under the towel. Immediately LEFT of towel a tilted small dark chalkboard on the tub reading exactly “35°C” in bold ivory writing. In the foreground lower left, right of the pitchers and left of towel, the large movie slate now stands OPEN with black-and-ivory striped hinged arm raised to RIGHT as in the 3D pose, gold hinge at LEFT, black face clearly reading “ACTION!” in bold ivory chalk. Keep space under the jugs' handles. Right front area empty walnut wood as before. No people, no human hands. No other letters or digits, no arrows or panels. Emphasize the tense pause BEFORE the player makes a move.

</details>
