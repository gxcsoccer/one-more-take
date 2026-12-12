# 07 水下邮局 · 机位和出图记录

[看两张玩法图](../concept/underwater-post-office/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 试摆。底景用 02 的帷幕。水缸、倒罩、邮差帽、印章、纸条、卷帘、拨杆和秤是临时模型。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。操作图的材料参照 [04 的片场](https://github.com/gxcsoccer/one-more-take/blob/fddb2fbeb3b54b3e954a59af4157847839213b67/docs/concept/stars-bath-water/01-play.jpg)。两帧都从真实机位起稿。预测图最后按修订机位加了支架，缩小了铜环。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![外水面在上，罩内水面贴着鸭肚子，气泡从顶阀升起](previews/underwater-post-office/07-play.webp) | ![遮住倒罩，铜星保留上次的位置，场记板打开](previews/underwater-post-office/07-choice.webp) | ![记者站在水缸前的干木桌，不穿过玻璃](previews/underwater-post-office/07-press.webp) |

## 核对机位

- **一只倒罩**　移轴相机位置 (1, 61, 247)，在 z = 0 处的视野为 83.2 × 62.4，单位为片场厘米。罩顶在外水面之下，两根撑杆接到缸沿横梁。下口只有边框，中间畅通。按下倒罩时先兜住空气，一部分水进入并压缩空气。到挡块处等水面稳定，再开始拨阀。
- **两处水面**　缸外侧看到高水面，鸭子浮在罩内低水面。两个水面各自水平。顶阀开启，气泡从阀口向上走，罩内水面上升，旁边的水面会稍降。每一档由罩内水位触发关阀，气泡只表示有空气排出，不能靠数气泡量体积。
- **纸和章**　信纸一端平贴在罩顶下方，印面朝上对着这段纸。另一端在鸭子右边垂下来，避开钥匙。邮差沿隐藏的竖向导向件浮动，印面接触纸后章杆可回缩。水碰到右下纸边才会洇墨。上提取件时先关阀，信纸留在罩内的空气里。
- **揭晓**　卷帘在缸外，两个支架扣到缸沿。帘上夹的是放大的上次印样。铜星记上次的位置。拨杆归零，摆好后打板才放气并收帘，动作和结果一起拍。场记板左端为轴，打开时避开秤面。1448 × 1086 试摆中，记者脚点约 (1307, 975)，在玻璃前的干桌面上，避开拨杆。

## 同一个挡块，换一根章杆

把「倒罩控制空气」做成一趟送信。前几轮能看着鸭子升，随时停手。最后一次先给孩子看拆环的动作，再遮住罩子。只有章杆长度改变。不给拨杆上色提示答案。下一轮可换回铜环，另拍一张原始印样，再出题。

试摆使用直壁内腔，截面 28.8 × 14.0。拨一档水面升 1.24。鸭子还在自由漂浮时，排开的水量不变，这段高度对应约 500 mL 进水量。实做可在校准镜头让孩子用量筒量水，在同截面槽中标这段高度。触纸后按实际接触和水位判，避免把排出气体的体积、质量和档位当成同一个量。

| 试摆 | 0 至 2 档 | 3 档 | 4 档 | 5 至 6 档 |
| --- | --- | --- | --- | --- |
| 带铜环的长章 | 够不到 | 清楚，纸干 | 压糊 | 经过第 4 档就退信 |
| 拆环的短章 | 够不到 | 差约 1.04 cm | 清楚，纸干 | 纸角入水，退信 |

- **检查方法**　在临时页面分别摆两种章杆、七个档位。每次记录水面、印面和纸角的位置。水位从 7.10 起，纸底面高 24.86，侧边最低处高 12.688。长章在水面以上约 14.243，短章约 13.003。试摆时章杆受压约 0.203 就能留下清晰印记，达到 0.51 算压糊。遇到坏信就截停，纸角入水时优先演洇墨。这里的阈值属于玩具机关。
- **接触检查**　长章第三档、短章第四档，水面分别高 10.82、12.06，纸边分别高出水面约 1.87、0.63。检查了十四次试摆，印面都停在纸下。两种长度各有一个成功档位。若七档有效宽度相同，均匀盲选各命中 1/7，两端都不中。实际触摸范围、速度和时长留给可玩版实测。
- **两次称量**　备用硬罐与水缸互相独立。先把空秤归零，罐子上秤，读数稳定后记 312.4 g。加气完成，关阀、卸管，等同一只罐在同样条件下再称，得到 313.6 g。两次阀盖和附件相同，秤上只有干罐，秤盘离开旁边的缸。两张图用的是模拟读数。保留秤和量筒各自的记录。

## 提示词

<details>
<summary>07 · 浮起来，还差一点</summary>

> Produce ONE extraordinary full-bleed 4:3 landscape stop-motion gameplay image of a miniature underwater post office. First reference is the EXACT posed 3D frame, camera and all gameplay geometry, preserve it precisely. Second reference is for the look of the crafted miniature set, dark petrol velvet curtains on a brass rail, warm golden footlights on wood, vintage enamel textures, tactile film props and slender HUD only. The new setting is a richly luminous undersea turquoise aquarium on a miniature varnished walnut table, with a very smart little duck postman struggling to get his letter stamped. Think real etched glass, bright rippling water caustics, glints on glass and polished brass edges, lamp-lit bubbles, enchanting deep aqua and delightful gold reflections, rich shadows. Nothing from the bath setting. Clean silhouettes.
>
> Thin top bar dark petrol blue with four dots (two amber, two hollow), centered cream hand-lettering exactly “Stamp it dry!” and on right “2/5” then pause bars.
>
> MANDATORY PHYSICS. One big brass-cornered aquarium, FULL nearly to the top, high horizontal OUTER waterline at y=22% of screen. Teal underwater all around, sparkling little red coral sprigs and green plants at bottom left and bottom right on fine sand. In its middle there is a SMALLER RECTANGULAR UPSIDE-DOWN clear diving bell, suspended by two dark posts from the brass rail, completely underwater. Flat horizontal solid roof at y=34%. The brass-rimmed bottom of the bell is WIDE OPEN at y=68%, hanging well above the sea bed, no glass floor or tray, water can enter freely from below. The bell traps a clear warmly lit golden AIR pocket. Distinguish the TWO waterlines beautifully: inside the bell BRIGHT rippling water BEGINS LOW, across the floating duck's belly at y=63%, just above the bell's bottom rim. Outside the bell, HIGH water covers the entire tank up to near its top. The surrounding chamber reads as blue water, the pocket is warm transparent clear air. One short open brass vent on the TOP LEFT of the bell roof directly under a short vertical trail of brilliant bubbles escaping up from this vent only. Show the bubbles IN THE WATER ABOVE THE ROOF, none inside the duck's dry air space.
>
> Exactly ONE delightful real glossy yellow vintage wind-up duck floats in this low inner water. Preserve its LEFT facing profile, one keen black eye glancing UP, orange bill, round tin wing, little brass key on back, lower belly and feet submerged. It wears a navy postman's peaked cap with a tiny envelope badge. Attached vertically ABOVE that cap, a short thick telescopic brass stem with a single removable gold collar, crowned by a dark BLUE ROUND RUBBER STAMP pad facing UP, just as in image 1. Important visible GAP above that pad. Under the flat roof a SINGLE long ivory folded airmail letter clipped in place. Its target section lies FLAT against the underside of the roof running horizontally over the duck with a slim red and blue striped edge, directly above the blue stamp. Its right-hand paper flap hangs vertically DOWN on the RIGHT of the duck, clear bold red-blue bordered cream envelope with red wax seal. Leave its lower edge hanging DRY a little ABOVE the inner waterline, no water touching the paper.
>
> Outside the tank at far LEFT a single sealed cylindrical red enamel mail canister with simple envelope badge and brass valve sitting on a small brass postal scale, on green case, EXACT readable scale reading “312.4 g”. No hoses. On the wood foreground long dark teal brass trimmed manual slider matching reference. Exactly SEVEN equally spaced brass detents from left to right with a big red spherical physical handle in the SECOND detent FROM LEFT. Face has numeral “0” at far left, seven vertical graduation strokes, numeral “6” at far right, no other numbers. One small sketched cream arrow from red ball pointing right. Closed striped movie clapper lying FLAT without words at bottom left of table. Lower right keep bare wood free for a later character. No people, no other animals, no other text, no extra devices, no panels, no ocean horizon. Clear, bright and beautiful, caught right in the action.

</details>

<details>
<summary>07 · 预测时放下卷帘</summary>

> Produce the SECOND 4:3 landscape gameplay frame of this real miniature underwater postal game. Use the FIRST image for EXACT changed geometry and pose. SECOND image is the preceding beautiful finished shot. Preserve that precise framing, beautiful glints of undersea turquoise, worn enamel with handmade scratches, brass glass tank with clear rippling high waterline, red coral over sand, felt theatre curtains, brass edge lights, deep darks, varnished wood reflections. Stage the last prediction, the anticipation just BEFORE the player drags the lever and opens the brass movie slate. Match the photographic craftsmanship of reference two.
>
> Thin dark petrol header now with FOUR amber filled dots at left, centered warm cream hand-lettered wording exactly “One ring shorter” and at right “4/5” plus pause icon.
>
> CHANGE. As in the first reference a magical dark marine BLUE CANVAS ROLLER BLIND has been pulled down on the OUTSIDE FRONT of the aquarium entirely hiding the smaller bell, the duck, the inside waterline and the letter. No real duck visible, no bubbles, no visible feedback behind the blind. Clear airmail red and ivory diagonally striped trims, brass roller across the top and weighted brass bar at the bottom with one pull ring. Blind only spans central two thirds of aquarium. Keep luminous underwater strips at LEFT and RIGHT, outside waterline near brim ABOVE it, coral and kelp left and right visibly underwater. The blind is supported at each upper end by hooked brackets on the tank frame. A large single slightly crooked dry ivory sample postcard with red and blue airmail border is clipped onto the blue blind with one golden clip. Across the sample card, a comical big BLUE ink POSTMARK, a slightly imperfect circular ring of ink containing one solid flat 2D duck stamp silhouette, left-facing in its peaked postman's cap. No words on card. To the RIGHT of that postcard on blind hangs ONE very obvious chunky gold brass spacer collar shaped as a thick short hollow cylinder with a visible hole, on one small brass peg. A little enamel badge below the card bears a cream “?”. Same rectangular aquarium brass mount. Keep the blind and paper looking OUTSIDE the water.
>
> Far left scale on dry table has the SAME one sealed red enamel mail canister with a tiny envelope badge, brass valve with no hose attached, same size and shape, exact NEW mass on its black face “313.6 g”. Keep it entirely legible.
>
> Foreground manual brass slider same long track. Red ball knob now ALL THE WAY LEFT in the ZERO slot, SIX other detents exposed to its right. Front dark teal face with “0” in left dark square, three evenly spaced tall thin cream strokes, one gold STAR glyph exactly at center marking the last good stop, then three more evenly spaced strokes and “6” in the far right square. Seven positions from zero to six inclusive, as in the FIRST picture. No arrow, no other numbers. Black clapperboard now stands UPRIGHT at far lower left, gold hinge at LEFT, striped arm raised toward the RIGHT, black face reads exactly “ACTION!” in bold ivory chalk. Lower right preserve open rich amber tabletop in front of aquarium. No people, no extra animals, no hands, no additional panels or lettering. A crisp tactile toy theatre unbroken scene.

</details>

<details>
<summary>07 · 把卷帘支架固定到缸沿，收小铜环</summary>

> The FIRST image is a finished 4:3 landscape miniature game frame. Preserve its original clarity, exact composition and all objects and lettering except for TWO small engineering fixes, following the revised physical rig in the SECOND reference.
>
> 1. Support the roller blind. EXACTLY as in the SECOND reference, add TWO sturdy VERTICAL polished brass bracket straps on the outside of the front glass. These must fully connect the roller's brass left and right ends to the HORIZONTAL BRASS RIM of the aquarium above. A solid thin vertical bar at each roller end, with a broad square brass clamp at the top gripping the top front tank rail, brass bolt at the bottom holding the roller end. Both supports cross IN FRONT OF the surface waterline, clearly visible from top to bottom. No suspension in midair. Preserve the two existing black supports in the water behind them.
>
> 2. Shrink the single separate brass spacer hanging on its pin to the RIGHT of the postcard to about 55% of its present diameter, sized for a little rubber stamp handle, as in second reference. Still an easily seen thick hollow gold ring with a visible hole.
>
> Keep EXACT first reference throughout the rest, including the glorious enamel, golden reflection on wood, bright aquarium, luminous underwater caustics, glowing highlights, sharp quality. Retain FOUR lit amber HUD dots, exact title “One ring shorter”, “4/5”, pause bars. The same paper postcard with a flat stamped blue postal duck, the same question mark badge and canvas blind. Keep the scale reading “313.6 g”, keep the clapper at left open and reading “ACTION!”. Same foreground metal track face with a red ball at the left stop, “0”, three vertical marks, a gold star at dead center, three vertical marks, “6”. No other letters or additions.

</details>
