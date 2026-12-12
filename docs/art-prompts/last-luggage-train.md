# 08 搬场装车 · 机位和出图记录

[看两张玩法图](../concept/last-luggage-train/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 搭台，沿用 02 的帷幕。站长帽、行李、量具、站钟、秤车、轨道、洞口和滚章是临时模型。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。两张成图各自从对应的渲染机位出发。操作图的材质参考 [05 的车和帷幕](https://github.com/gxcsoccer/one-more-take/blob/ccc60c0f0ff3a1a24e19f52c31b485ddc7a18d0d/docs/concept/ice-sculpture-delivery/01-play.jpg)。预测图沿用操作初稿的材质。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![秤在车上，左栏读活塞下面的空气体积，右栏读总高](previews/last-luggage-train/08-play.webp) | ![台车空着，两只样箱供选，票上是刚才装好空气各称一次的数](previews/last-luggage-train/08-choice.webp) | ![记者站在轨道外，话筒避开右箱和洞口限重牌](previews/last-luggage-train/08-press.webp) |

## 把行李票做出来

先试一件道具，收好再上下一件。秤在车上，归零时车上不留行李。把箱子推上秤，等指示稳定，拍秤面出一张票。按住提手时秤面会变，松开且卡扣扣住后才可出票。故意在未归零、手还按着或读数未稳时按一次，回放让孩子自己找出那张票怎么来的。

量筒也要亲自用。在桌面的定位环立好量筒，按住壶柄往里倒，松手即停。点读数环进入平视特写，上下拖到水面凹处的最低点再记数。量星星时先记水量，轻放入能沉底、不吸水的实心星星，完全浸没，再记水量。量空气时读密闭量筒的活塞下沿。读数环、提手和秤键都能先后单指操作。把整块行李票和整行体积牌都做成触点，四个档位放手吸附。试摆的两张行李票中心在 1180 × 820 等比显示时相距约 303 像素。

| 同一件样品 | 第一次 | 改一下再读 | 留下的证据 |
| --- | --- | --- | --- |
| 实心星星 | 圆箱里，量筒里水为 200 mL，浸入后 240 mL | 换方箱，再量仍相差 40 mL | 两张俯拍都是星形，体积不变 |
| 蓝水 | 圆箱 160 mL，俯拍圆形 | 全部转入方箱 160 mL，俯拍方形 | 形状随箱变，体积不变 |
| 空气换箱 | 圆箱 400 mL，连箱 238 g | 方箱 400 mL，连箱 268 g | 保持同样的温度、压力，轮廓随箱变。两箱外壳质量不同 |
| 空气压小 | 回到同一圆箱 400 mL、21 cm、238 g | 关口，压到 240 mL、17 cm，锁住，松手读到 238 g | 仍是同一份空气，占的空间变小，质量没变 |

这些是片场试拍数据。换箱时，两只空腔用短通道相接，一端活塞把原有空气推去另一端，目标端从贴底起退让。模型忽略接管死体积，断开时阀门关闭。空气随后分别占满两种形状的空间。要改变体积，还能单独压缩其中一箱。关口后既不抽气也不放气。画面上的小风纹是玻璃蚀刻。秤精度取 1 g，演示忽略空气浮力的细小差异。固体换位置、液面改变和活塞行程都用预排好的动作，整趟只需一辆车沿直轨前进。

## 哪一格能盖上章

| 压前 | 锁住再读 | 进洞时蹭到滚章 |
| --- | --- | --- |
| ![400 mL、21 cm、238 g](previews/last-luggage-train/08-before.webp) | ![240 mL、17 cm、238 g](previews/last-luggage-train/08-after.webp) | ![白签经过右柱伸出的绿色滚章](previews/last-luggage-train/08-stamp.webp) |

- **镜头**　移轴相机在 (−2, 85, 225)，z = 0 处视野为 83.2 × 62.4。量具、车和轨道作为一组等比放大 1.018 倍。下面沿用车上的厘米刻度。轮底和轨顶都在 0.766。车盘面高 7.479。按车盘面算起，横梁下有 18 cm。场记板和两只样箱底座都在轨枕外。记者在 1448 × 1086 试摆中脚点约为 (1290, 995)。
- **总高**　圆箱和方箱的内底面积都为 40 cm²。活塞下面的空间高为毫升数除以 40，另加底厚及提杆等固定高度 11 cm。外筒上沿不随活塞下降，四档都由提手最高处决定总高。400、320、240、160 mL 依次对应 21、19、17、15 cm。操作帧停在 19 cm，仍差一格。
- **白签**　签中心在提手顶下方 1 cm，绿滚章中心在车盘上方 16 cm。选择 17 cm 时等高。横向经过时，白签压进软滚面约 0.068 cm，提手本体仍有 0.040 cm 空隙。试摆中滚面与签面中心投到 (977, 317) 附近，相距约 0.72 像素。选择 15 cm 时，签中心低了 2 cm，碰不到滚章。
- **预测**　取孩子亲手记下的两张票和体积、总高对照表。票与实测不合时保留错读，倒回出票瞬间重测，不能自动补正确答案。预测时用两只空样箱代表两种装法，只有选中的箱子装上那份空气。成图直接点整块毫升牌，省掉试摆的小铜扣。保留票号、预定体积、实际三项读数、失败原因和重拍。

按质量不超过 250 g、能过梁、签能盖章逐项验算。两箱各四档，只有圆箱 240 mL 过关，均匀盲选为 1/8。再把圆箱和方箱装好后的质量换成 274 g 和 244 g，横梁换到 20 cm，滚章升到 18 cm，只有方箱 320 mL 能过。两趟都不能靠压到底或完全不压取胜。实际触点、盲选命中率和时长要在可玩版另测。

## 提示词

<details>
<summary>08 · 操作初稿</summary>

> Turn the FIRST exact game model into an exquisite polished full-bleed 4:3 landscape game still. Adhere very closely to the FIRST reference's 3D positions, scale, angles, apparatus and very specific numbers. Image TWO is a style reference only for the beautiful patinated gilt, rich teal curtains, toy railway trolley, vivid rim lights and wooden table in the same miniature stop-motion theater. New scene: a tiny handcrafted Victorian railway platform at golden hour. A faint out-of-focus silhouette of an antique locomotive far in the background with one curl of steam, a few glowing warm windows, through deep teal velvet curtains. Air of delightful last-minute urgency. No ice duck, cloche or radiators from scene two.
>
> Top narrow petrol HUD identical to the first image: 2 filled amber circles then 2 hollow circles, round hand-lettered cream “Mind the tunnel!” centered, “2/5” and two cream pause bars right. Left third one adorable lacquered yellow wind-up duck wearing an oversized navy train conductor's peaked cap with tiny gold star, a red satin bow tie, orange bill frowning slightly, ONE bright eye looking anxiously to the RIGHT at the handle. Brass key on back, feet on the two stacked travel trunks BEHIND the rails. A small vintage brass station clock with only black ticks hanging above and beside the conductor's cap, red minute hand pointing to eleven, black hand pointing to two.
>
> The train rails run DIAGONALLY from bottom left into the dark opening of a brick tunnel at RIGHT. One little red spoked wheeled toy flatbed car sits on the rails. Its wheels must rest directly on the rails. Its deck is a metal weighing platform. Black physical scale display on the side of the car facing the viewer says exactly “238 g” in large cream letters, and a red scale-zero button with a white ring at its right. One clear glass graduated dry AIR cylinder sits upright on the car. A dark piston disk fitted inside the cylinder at the second row with a straight steel rod sticking straight up through the top rim, and a single chunky navy blue T grip with a small blank ivory label on the front. One short white curved gesture arrow points DOWN beside the navy handle. Gold trim. The cylinder is clear, transparent, filled only with invisible air, with a small etched white gust-of-wind emblem on the glass at lower center. No liquid in it.
>
> Critical label details on the cylinder: Copy the exact TWO tidy upright columns of big black numbers in cream rectangles, one either side of the air cylinder, just as in image 1. Left column from top to bottom reads “400”, “320”, “240”, “160”, “mL”. Right column from top to bottom reads “21”, “19”, “17”, “15”, “cm”. The one thin RED HORIZONTAL POINTER line crosses only the SECOND row of both columns, exactly joining 320 to 19 along the lower edge of the piston. Preserve every number and the 4 row positions.
>
> Right third of frame detailed red brick railway tunnel in perspective, warm brick courses, dressed stone, a dark opening leading AWAY to the right, tracks clearly running into it, black and yellow hazard stripes above the entrance. Just under that lintel a clearly visible small emerald GREEN INK ROLLER on a horizontal brass axle attached to the NEAR jamb, at the height of the paper label on the handle. Big rectangular brass-framed ivory sign on the brick post reads exactly “18 cm” then “250 g” beneath it. A blank striped movie slate lies CLOSED flat on the wood at lower left in front of, off the tracks. The lower right and bottom center are just beautiful EMPTY varnished tabletop. No other numbers or type, no hands or people, extra birds or boxes. Aim for excellent readability, lifelike miniature craftsmanship and distinct depth.

</details>

<details>
<summary>08 · 操作定稿，去掉背景灯柱</summary>

> Make one tiny correction to an already polished 4:3 miniature train station game photograph. Image 1 is the master, image 2 shows its exact 3D blocking. Preserve the first image's perfect composition, cinematic light, patinated tactile realism, poses, foreground set, rail alignment, control positions, teal velvet curtains and tiny details. Keep all the beautiful stage props and every letter and number exactly as in image 1. The ONLY change is in the distant out-of-focus painted backdrop. Remove all three decorative antique lamp posts, at far left behind the duck, right underneath the brass hanging clock, and the one directly behind the white gameplay arrow, continuing the empty platform and golden sunset glow in these areas. Retain the faint silhouette of the distant steam train and its plume of smoke. No individual light fixtures or lamps. Ensure the hanging clock still hangs only from its two thin wires. No other changes. Especially preserve the beautiful wind-up conductor duck, scale, green ink roller, tunnel and all apparatus and exact text. HUD “Mind the tunnel!” and “2/5”, two amber and two empty dots, pause. Four rows of cream labels left “400”, “320”, “240”, “160” then “mL”. Matching right rows “21”, “19”, “17”, “15” then “cm”. The red line stays only between “320” and “19”. Scale “238 g”. Clearance sign “18 cm” then “250 g”. Keep the blue piston handle, dry transparent glass and the short curved white arrow pointing down next to it. No other changes, no new text and no additional objects.

</details>

<details>
<summary>08 · 预测，改由孩子直接选票和毫升牌</summary>

> A second still of a gorgeous handcrafted railway game set. A single full bleed 4:3 landscape museum-quality miniature film photograph. The FIRST picture dictates exact new 3D pose and positions. Use the SECOND for matching lighting, colors, tactile materials and patinated craftsmanship. It is twilight at the Victorian station, beautiful soft focus silhouette of a small departing steam train in the distance with a little puff of white steam and a few golden window lights. Distant peach glow behind a soft blue evening sky. Clear quiet dark background with no lamp posts, no lanterns. Rich tied teal velvet curtains around the set. NO extras or props not in the first picture.
>
> Top narrow petrol blue bar with FOUR filled amber dots, rounded cream “Last train!” centered and “4/5” with two ivory pause bars on right. One larger hanging brass station clock with simple black ticks only, red long hand to eleven, black short hand to two. The same precious bright yellow windup conductor duck on the left on two luggage trunks behind the track, orangey bill turned toward the RIGHT, blue peaked conductor cap bearing a gold star, red bow tie, brass key. It's the last train, she looks comically anxious. Keep the SAME diagonal toy railway track in perspective going from bottom left to a very dark brick tunnel opening on the right with black and yellow clearance stripes, green little ink roller on its gold swivel arm and the same ivory gate sign. Two lines of black lettering, EXACTLY “18 cm” over “250 g”. Park the completely EMPTY flatbed cart on the rails behind the choices, with no scale readout visible.
>
> The entire foreground is new and dictated by reference 1. Show TWO selectable miniature luggage cases side by side on the workbench, one on a blue platform at left and one on a red platform at right. The blue one is a transparent ROUND glass cylinder with brass rims and a blue T grip at the top of a straight vertical silver piston rod. The red one is a clear SQUARE glass box with four straight gold edges and square top, red T grip at the top of a straight silver piston rod. Blank cream label on each grip. Brass piston disk raised all the way on each to the upper rim of the case. A few horizontal measurement ticks on each. Both clear DRY transparent so we can see the background through them, NO liquid, no colored fill. The left blue base has a large cream “A” on blue next to a paper baggage label that says “238 g” in black. The right red base has a large cream “B” on red next to a paper baggage label that says “268 g” in black. Between them a single narrow vertical brass framed selector, with a column of cream plaques all easily visible, black letters exactly from top to bottom: “mL”, “400”, “320”, “240”, “160”. All four selectable numbers unmarked, this column does NOT have a red line. Keep these exact digits.
>
> At far bottom left set the striped black movie slate UPRIGHT, not on the tracks, with the raised striped arm open to the right on its LEFT hinge and “ACTION!” in big ivory chalk letters. Leave lower right totally bare polished wood. No arrow, no new numbers, no other animals, people, hands or controls. Keep the full contents within the frame, readable and full of sparkling photographic atmosphere.

</details>
