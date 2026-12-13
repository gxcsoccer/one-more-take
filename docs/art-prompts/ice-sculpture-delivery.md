# 05 冰雕快递 · 机位和出图记录

> 旧版美术记录。现在的第 05 场是[冰鸭大救援](../plan/ice-duck-rescue.md)。

[看两张玩法图](../concept/ice-sculpture-delivery/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 排机位。冰雕复制了真实鸭子模型，换成冰材质，头上加了王冠。底景用 02 的帷幕。两座站台、车、衬板、玻璃罩、罩衣和红把手是临时模型。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。两张图各自从对应的实景试摆渲染图出发。操作图参考 [04 的材质和光线](https://github.com/gxcsoccer/one-more-take/blob/fddb2fbeb3b54b3e954a59af4157847839213b67/docs/concept/stars-bath-water/01-play.jpg)，预测图沿用首次操作图的材质。操作定稿把 4°C 银管上的霜改成水珠，去掉 38°C 铜管边的蒸汽。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![冰鸭朝右，前后两轮踩轨，木板往车底送](previews/ice-sculpture-delivery/05-play.webp) | ![车盘读数外露，罩内和车底都不透露结果](previews/ice-sculpture-delivery/05-choice.webp) | ![记者脚下有木桌，话筒避开第二站的木板](previews/ice-sculpture-delivery/05-press.webp) |

## 核对机位和接触

- **镜头**　移轴相机在 (5, 80, 218)，z = 0 处视野为 83.2 × 62.4，单位为片场厘米。罩子沿高度取椭圆截面。把鸭身和王冠的网格顶点变换到车厢里，按同高截面半径归一化。转身朝下一站后，最外一点约为 0.973，没有穿出玻璃。鸭脚底和托盘顶同高，约 8.555。
- **车底**　车轮轴高 3.041，轮半径 2.165，轮底与轨顶同为 0.876。车下的整块衬板在两根轨之间，底面和两站凸条顶同为 2.006。到站才接触。把车轮与底盘间的传热、罩内空气和外部光照当作各次相同的背景，试算只比较经过衬板和托盘的热。温度牌测托盘，冰鸭正在融化的部分按 0°C 处理。
- **操作**　桌上样块带动一整块衬板。往车底推时吸附，离开上一站才换板。提前拨红把手能预约下一次停车。未预约就滑过。排练时还能靠下一站补救，重复停靠会错过开拍。上方三盏灯表示门还会等多久。
- **预测**　左边一道杠和右边两道杠分别对应两站。给每站压下一块样板，把红把手拨向要停靠的站。三处都能在打板前改。两站的温度和托盘起温可见，关闭过程读数、水滴声、计时灯与王冠的反馈，到终点才倒回去揭晓。记录选板、停车、理由、读数、失误和重拍。试摆图按 1180 × 820 等比放入后，四块样板和刹车之间最近的中心距约 125 像素。点按整块，拨杆松手吸到对应一侧。记者在 1448 × 1086 的脚点约为 (1290, 982)。

## 为什么要在冷站换金属板

空车接力用两块热容量相同的托盘，初温 38°C 和 4°C。忽略对外传热，平衡时都是 21°C。正式运输改用恒温站台，站台下有控温装置，车只接触片刻。此时不要求站台和托盘达到同温。

以下是为选关卡做的**简化试算**。时间和热量用游戏单位，孩子只看水窝、王冠和温度。托盘热容量取 1，盘温为 T，站温为 S。每单位时间，站台传给盘的净热量为 k(S − T)，盘传给冰的为 0.02T。前一项为负时，热从盘传向站台。把后一项随时间累加，超过 2.88 时前脚失去支撑，王冠滑落。金属 k = 0.30，木板 k = 0.04，离站 k = 0。系数与滑落点只用于这台道具。试算用连续变化的读数，牌面显示四舍五入后的整数。

| 托盘起温 20°C | 两块衬板 | 停哪站 | 出第一站 | 出第二站 | 红毯尽头 | 冰累计吸热 |
| --- | --- | --- | --- | --- | --- | --- |
| 先 4°C 再 38°C | 金属、木 | 第一站 | 8.27°C | 9.26°C | 7.89°C | 2.58，保住 |
| 先 38°C 再 4°C | 木、金属 | 第二站 | 20.31°C | 8.35°C | 7.12°C | 2.69，保住 |
| 同上 | 金属、金属 | 第二站 | 24.28°C | 9.46°C | 8.06°C | 3.07，滑落 |

每站滑过接触 1 拍，盖章接触 4 拍，离站后走 8 拍红毯。操作图是另一趟排练，金属板在 4°C 站只滑过一拍，托盘从 20°C 降到约 15.55°C，显示 16°C。预测图重新装车。

两种站序各有 2 × 2 × 2 种摆法，分别用解析解和每拍一万步的数值模拟验算。每种站序各有一种成功，均匀独立盲选命中率为 1/8。全用木板或全用金属都失败。把起温改到 22°C 时，先热后冷的路线已无解，不能沿用这套阈值。可玩版还要另测手指容错、实际命中率和时长。

## 提示词

<details>
<summary>05 · 操作初稿</summary>

> Produce one gorgeous 4:3 landscape game still, full bleed, richly tactile tabletop miniature theater. Use IMAGE 1 as the binding 3D model and screen layout, its exact camera, silhouettes and positions. IMAGE 2 only sets the very high standard of gorgeous material finish and warm cinematic atmosphere. Build a wholly new royal ice train set on that varnished wooden stage with its tied-back deep teal velvet curtains. Dramatic warm edge lighting on brass set against a delicious icy cyan sparkle on the ice. Make this feel like an actual fantastical stop-motion film production still at toy scale. Lively, a little urgent, very funny, easy to read. In the dark soft focus background glimpse a few golden specks of an out-of-focus coronation banquet. No bath or bath props.
>
> Keep the thin dark blue-green top bar exactly as in image one, four circles on the left (two filled amber, two hollow), centered rounded ivory hand lettering exactly “Save the crown!” and “2/5” then two pause bars on the right. Hanging brass theater signal in upper right with two red bulbs glowing and one dark bulb.
>
> An exquisite CRYSTAL CLEAR thin glass bell cloche with small golden knob rests on the brass-rimmed ivory tray on a dark green miniature railway delivery trolley at center. INSIDE the cloche one extremely endearing translucent pale blue carved ICE SCULPTURE of the windup rubber duck from image 1 facing RIGHT, shaped as in image 1, one big glossy black eye glancing nervously up at her enormous precariously tipping gold crown with red rubies balanced on her round head. ICE bill, ICE key, ICE wing, ICE tail, all made of one glowing piece of translucent carved ice, bright caustics, a few brilliant hard cut highlights and tiny bubbles trapped inside, deep blue shadows. No yellow duck. A little glinting meltwater dripping from the front of her wing and a tiny puddle at her webbed feet. Everything inside the glass, no shape breaking the top silhouette. Both red spoked wheels sit squarely on the same brass straight foreground rail running horizontally across the image. Between the wheels a prominent brushed silver rectangular liner fits in a dark slot under the trolley. Directly attached to the tray above it a clear cream physical thermometer display reading “16°C”.
>
> Two stations like image 1, each one has its own LOW flat ribbed contact plate set BETWEEN the rails and a beautiful brass-trimmed bank of upright radiator pipes behind the track. On LEFT ice blue enamel and silver pipes with frost along the base and a breath of cold mist, station sign exactly “4°C” with one white vertical tally bar above it. On RIGHT red and copper pipes glowing amber from underneath with soft backlit curls of steam, station sign exactly “38°C” with two separate white vertical tally bars above. Huge readable black numerals on ivory.
>
> Preserve the foreground toys. Flat CLOSED striped blank clapperboard lying on wood at lower left. In front center on a small green wooden control box side by side two thick rectangular tactile sample blocks: left shiny silvery brushed metal with 3 engraved horizontal lines, right honey oak WOOD with conspicuous natural wavy grain, a little lifted. One small curved white gesture arrow from the wooden sample tip up to the slot beneath 16°C. The separate red ball brake lever with a white square stop symbol sits on a solid green base just right of these. Keep bottom right empty wood as in image 1. No other text, no annotations, no hands, people, lamps, cats or extra birds. Sharp, refined and inviting.

</details>

<details>
<summary>05 · 操作定稿，修正冷暖站管壁</summary>

> Make an extremely faithful tiny physical correction to this finished 4:3 landscape stage-game still. Use the first image as the master. Retain its excellent picture including composition, matching colors, cinematic miniature light, teal curtains, glinting brass rail, clockwork trolley, the single tremblingly tilted ruby crown, the entire delicate ice duck looking up, glass cloche, lever and foreground materials, the small single white gesture arrow and blank flat clapperboard. Preserve the HUD with “Save the crown!” (2 amber dots then 2 hollow dots, “2/5” and pause), two glowing red and one unlit bulb on the signal, station tallies and ALL ivory number plates “4°C” left, “16°C” center, “38°C” right. Image two is the original geometry as a guide.
>
> Only refine the two stationary radiators flanking the duck. Left hand blue and silver 4°C unit is above freezing. Clean away ALL white snow, ice and frost including every icicle and all mist on that blue radiator, the silver tubes and its lower flat contact plate. In its place show small glistening liquid dew drops beading on the cool polished silver and deep blue enamel. On the right 38°C unit reveal the lovely detailing and reflections of polished copper tubes in a deep red enamel frame, with golden edge lighting. Clean away all glowing fire, steam or smoke, it is a mildly warm stage, the pipes should just look like shiny copper with beautiful golden reflections. Preserve the highly legible temperature numerals. Keep all action, touches of wear, silly emotion of the duck, title and glowing gems intact. No changes to composition or any other part of the image.

</details>

<details>
<summary>05 · 预测</summary>

> A gorgeous full-bleed 4:3 landscape still of the next move in the same miniature stage game. IMAGE 1 gives EXACT composition, new 3D pose, visible objects, text and temperatures. IMAGE 2 provides the tactile craftsmanship, extraordinary detailed materials, colors, rich polished wooden table, side curtains, light, matching train car, and out of focus royal banquet backdrop. Keep identical scale, viewpoint and framing to image 1.
>
> Slim dark petrol blue HUD across top with four filled amber circles at left, rounded cream lettering “One stop. Where?” at center, “4/5” and pause bars at right. Brass stage signal top right now has THREE unlit dark round bulbs outlined in gold.
>
> At center, cover the entire bell cloche with a luxurious deep peacock green heavy opaque velvet cloth, gentle vertical folds, a slim gold braid hem, top finial poking out and a round rich burgundy patch bearing an ornate gold and jewel crown EMBROIDERED in gold thread. Hide the duck completely, no visible fresh water, no visible ice. The tray is on the same green golden carriage and the two red spoked wheels sit on the same rail. The gauge on the trolley clearly says “20°C”. A wide dark empty slot just beneath this gauge between the wheels. Absolutely no gesture arrow anywhere.
>
> Two stations in matching dark green enamel, brass and honey bronze, one on either side behind the track. They look identical apart from the numbers and tallies, NO colored clues, NO frost, NO glow, NO steam, NO ice. Two matching embossed bronze contact plates lie flat between the train tracks under each station. Bold precisely printed black on ivory: the LEFT station reads “38°C” with ONE white vertical stripe above, the RIGHT reads “4°C” with TWO white vertical stripes above. These are swapped relative to image 2. Please follow image 1 for all numbers.
>
> All-important foreground game controls from image 1. At far bottom left ONE small open black clapperboard standing upright, with a raised black-and-white striped hinged arm pivoting on its LEFT end. Large ivory chalk “ACTION!” on its black face. To its right TWO separate matching green and brass sample boxes resting side by side with a single separate red ball brake lever between them (white square stop icon). EXACTLY two rectangular blocks in each box: left shiny brushed silver with three straight grooves, right golden natural oak with wavy grain. Four sample blocks in total. A small raised green tag with ONE white vertical stripe above the first pair and a tag with TWO white vertical stripes above the second. Keep the lower right corner clear, only warm bare wood. No additional labels or digits or hands or characters or spotlights or arrows. A whimsical miniature guessing game, glowing old-fashioned craftsmanship with exceptional photoreal clarity and tactile detail.

</details>
