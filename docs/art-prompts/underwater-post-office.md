# 07 水下邮局 · 机位和出图记录

[看两张玩法图](../concept/underwater-post-office/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 搭台。底景用 02 的帷幕。水缸、倒罩、邮带、帽子、章、秤、软管、气键和卷帘是临时模型。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。两张都从各自的低机位渲染起稿。操作图沿用第一稿的材料，预测图沿用新操作图的材料。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![向上看，信纸平铺在印面上方，右角单独下垂](previews/underwater-post-office/07-play.webp) | ![卷帘挡住倒罩，秤和计量窗露在外面](previews/underwater-post-office/07-choice.webp) | ![记者踩在干桌面上，不挡秤、气键或仪表](previews/underwater-post-office/07-press.webp) |

## 从邮戳下面看

- **印面**　移轴相机在 (4, 6.5, 99.5)，z = 0 处视野为 83.2 × 62.4，单位为片场厘米。能看到信封朝下的正面。操作图上蓝圈和章的横向中心约在第 754 和 756 像素。纸角在右侧单独折下。以下两张试摆直接检查印面和蓝圈能否重合。
- **来信**　下水前把信夹装进罩顶的干槽，沿内部邮带递送。到站才把这一封平压到对应高度。信夹收回干槽后再走下一封，信不穿过外面的水。挂杆长短决定印面高度。帘外的两封是提示用的样张，底边相对虚线的距离代表夹子的落差。
- **进出气**　罩子停在同一深度，下口敞开。鸭子沿竖向导轨浮动。红键开右侧顶阀，水从下口补进，气泡在罩顶上方升起。蓝键控制气罐向罩内送气，软管绕过缸沿，从罩顶左侧接入。两只键都装在桌面上，孩子不用碰秤盘。松手即停，拨错方向能在落印前救回来。
- **遮挡**　卷帘支架扣住缸沿。遮住罩子后，露出罐、秤、两只气键和计量窗。场记板左端为轴，举起时不挡秤面。1448 × 1086 试摆中，记者脚点约 (1300, 1021)，在玻璃前方，离开右侧红键。

## 先接低夹，再接高夹

| A · 只补一次气 | B · 接着排两次气 |
| --- | --- |
| ![低夹落印，秤为 312.4 g，进水计量为 0 mL](previews/underwater-post-office/07-contact-a.webp) | ![高夹落印，秤仍为 312.4 g，进水累计为 1000 mL](previews/underwater-post-office/07-contact-b.webp) |

卷帘外，孩子依次用气键调节，再按各自的蜡封锁住预测。帘内先把夹子抬起，等水面平稳再落印。压坏或沾湿的结果留到打板才揭晓。保留两个动作序列、两次读数和两个落印特写，失败也能回放。

| 时刻 | 秤上读数 | 排气时累计进水 | 罩内水位 | 信底高度 |
| --- | --- | --- | --- | --- |
| 刚放下卷帘 | 313.0 g | 0 mL | 12.06 cm | 上一封 24.86 cm |
| A 到站 | 312.4 g | 0 mL | 10.82 cm | 23.62 cm |
| B 到站 | 312.4 g | 1000 mL | 13.30 cm | 26.10 cm |

- **称量**　操作图和预测图隔了几封信，秤由 314.8 g 变到 313.0 g。每次补气约减 0.6 g。312.4 g 是这台玩具的供气下限，罐里仍有空气。软管由独立支架承托，罐口留松弯。两次都按同一接管状态校准，放开按钮、气流停止、读数稳定后才记数。让孩子在排练时再单独称一次加气前后的同一只干硬罐，保留相同的阀盖和附件，排除软管拉力。
- **量体积**　直壁内腔底面积为 28.8 × 14.0 cm²。先在同底面积的量槽里用量筒标出 500 mL 的高度，约为 1.24 cm。鸭子自由漂浮时，排开水的体积基本不变。计量窗显示排气时通过下口的进水量，只累计该方向。操作图里刚进了约 500 mL。排气的气泡不会回到罐里。质量变化和水位变化是固定深度下分别标定的模拟值，换深度或换设备都要重新标定。
- **接触**　从缸内基准面起算。章顶比自由水面高约 13.003 cm，接触时可回缩。试了低、中、高三种信夹，共 18 个机位状态，范围到每种信夹第一次湿纸为止。成功时章杆回缩约 0.203 cm，纸角离水面约 0.628 cm。A、B 两次落印中，模型的章顶和目标中心分别重合于 (755, 481) 和 (755, 439) 附近。成图不用于碰撞判定。
- **预算**　这次盲拍每封最多两次操作。把不按、补、排、补补、补排、排补、排排两两组合，共 49 条。按两封连续、余气耗完后再次补气即需换罐的规则逐条验算，只有「补」接「排排」同时命中。反过来先高后低，就要给足两口余气，正确路线换成「排」接「补补」。这些结果来自离散模型。真实操作的容错、随机命中率和时长仍需在可玩版上测。

## 提示词

<details>
<summary>07 · 在信封下面看着邮差够邮戳</summary>

> Produce one gorgeous 4:3 landscape miniature game photograph, full bleed. TWO references. The FIRST is the binding 3D blockout. Absolutely preserve the LOW camera, each new position and number and exact mechanics in image one. The SECOND reference is ONLY for production value and MATERIALS, the sumptuous warm walnut studio, midnight petrol velvet, real glass, gilt edges with little nicks, dappled luminous turquoise water, bright bouncing light, real sand, red corals, soft brass reflections and tactile enamel toys. We moved the camera down and redesigned the machinery since image 2. Do not copy its camera angle, its right hanging envelope, its disconnected tank or its slider.
>
> FIRST PRIORITY. Center the gag on the PHYSICAL CONNECTION of a floating mail duck to his letter. The low game camera is UNDER the letter. Just inside the top of the air pocket is exactly ONE big, wide, ivory AIRMAIL ENVELOPE pressed HORIZONTALLY FLAT against the underside of the overhead brass carriers. Lie that letter like the underside of a ceiling, NOT on a wall. It spans most of the bell, x42 to 72 percent, y39 to 45 percent. We clearly see its single DOWNWARD FACING foreshortened broad face, a flat wide trapezoid in perspective edged in diagonal red and blue airmail stripes, its flap seams and red wax dot on its right half. On the underside of THIS horizontal envelope is a bold empty NAVY BLUE outline target circle seen in perspective as a flattened oval centered at x52%, y42.5%, PRECISELY ABOVE the stamp. Two brass clips hold that envelope up. ONLY ONE THIN striped corner tab of the paper droops down at its FAR RIGHT end. It's a narrow stripe of paper 3% frame width. It stops ABOVE the inside water. No envelope besides the horizontal one in the tank, no letter hanging on the back wall, nothing on the right wall.
>
> Under that target circle one adorable yellow wind-up mail duck, in left profile with a brass back key, sharp orange beak, single shiny expressive black eye glancing UP and a navy postman's cap with little envelope emblem. Attached on TOP of his cap is a short vertical brass shaft with flat round BLUE rubber stamp pad facing UPWARD. Top of stamp centered at x52%, y48% frame, in line with the target circle DIRECTLY ABOVE. A visible amber air gap between circle and pad. Bright cheerful humor and anticipatory expression, toy just bouncing up.
>
> The aquarium stretches from x25 to 89% in brass frame. Sparkling OUTER water surface HIGH at y22%. Inside that huge full turquoise tank, a second much smaller rectangular transparent bottom-open diving bell FULLY below the outer water. Its flat metal roof at y34% is held underwater by two dark fixed struts. Lower edge open with a narrow brass rim, no floor. A clear warm golden pocket of AIR with a SECOND bright rippling LOW horizontal waterline right across the duck belly at y67%, head and envelope both dry, orange feet submerged BELOW the open rim. Luminous glints and caustics. Tiny red coral and kelp on sand below and beside it. Exactly one short trail of clear bubbles escaping the one little OUTLET on the TOP RIGHT OF THE BELL at x71%, rising into the water above that roof. No other air bubbles in the tank.
>
> New gameplay props EXACTLY as first reference. On the far LEFT one dry red metal cylinder with envelope badge on round brass postal scale on a teal travel box clearly reading “314.8 g”. VERY IMPORTANT, ONE thick dark BLUE flexible air hose with visible brass fittings is connected to the top of this red can. Follow image 1 exactly. Hose curves upward in a slack graceful arc OVER THE TOP LEFT rim of the aquarium, anchored to a brass hook there, then visibly bends down INSIDE the aquarium crossing the high surface into the separate INLET fitting on the TOP LEFT of the submerged bell roof. Show this connection clearly, no cut ends. In the foreground a tactile brass trimmed dark green desk console. Big BLUE squishy pushbutton on the left marked “IN” in ivory, one large dark counter in the middle with exact “500 mL”, big RED pushbutton on right marked “OUT” in ivory. No slider. Far lower left a small standing CLOSED movie slate black and ivory stripes, NO words yet. Clear bottom right foreground for another figurine.
>
> Slender top bar dark petrol with two amber dots and two hollow dots at left, cream handwriting “Stamp it dry!” centered, then at right “2/5” and pause bars. No other numerals, text, UI, hands or characters. Make sure this image reads immediately as a beautifully photographed vintage interactive toy with ONE letter overhead and ONE hose.

</details>

<details>
<summary>07 · 一口气，两封信</summary>

> Make the second 4:3 full bleed landscape still of a lavishly handcrafted stop-motion game. FIRST reference is the new locked pose and all changed text, letter elevations, black roller and machinery. SECOND image is the previous finished frame. Use its exact varnished walnut tabletop, shimmering golden reflections, blue diving bell hose, scratched red enamel can, turquoise aquarium on its dark green base, corals and sea highlights, slender deep petrol HUD and gold rail on teal curtains. Preserve continuity precisely. A tense last mission for two letters and only one breath left in the air can. No additional items.
>
> Headline in the dark slim header now exactly “Two letters left!” in warm cream rounded handwriting, FOUR filled gold circles at left then “4/5” and pause icon on right. As in image 1 the small black-and-ivory cinema slate on the lower left is now OPEN, its striped lever raised towards the RIGHT on a gold pin at its LEFT hinge, black face chalked “ACTION!” large and sharp.
>
> The exact SAME red sealed enamel canister with letter badge stays on the brass balance plate on the far left, same size, shape and attached blue hose. The scale now reads exactly “313.0 g”. Keep the gently looping blue hose continuous over top LEFT corner of tank, held by its brass bracket. It descends into the tank BEHIND the blind. The same beautiful thick glass tank with sparkling luminous water surface high across it, golden sand, coral and kelp at the bottom sides. Keep the side bands visible. Water is now still, NO bubbles. Outside the tank at bottom center keep the identical pair of console buttons and same size. Big BLUE tactile button labelled “IN” on LEFT, dark mechanical counter in the MIDDLE now reading exactly “0 mL”, RED tactile button labelled “OUT” on RIGHT. No slider or arrow.
>
> The new prop as shown in image one is crucial: A big dark NAVY BLUE cloth roller blind hangs across the FRONT OUTSIDE of the aquarium, two vertical brass supports from the TOP tank rim down to the two ends of the roller. A narrow airmail red and ivory striped top and bottom trim, brass weighted bar with a pull ring at bottom. It covers the entire inner diving bell, so NO duck, stamp or inside waterline visible at all. Leave both sides of aquarium exposed. On that blind there are TWO PHYSICAL SAMPLE AIRMAIL ENVELOPES with fine red and blue diagonal edges, ivory folded paper, little red wax dot each. Clip them to the blind with their own brass pegs from the SAME horizontal top edge, different hanging lengths. LEFT ENVELOPE hangs distinctly LOWER from the longer string than the one on the RIGHT. Follow the exact first reference. A subtle golden HORIZONTAL DASHED LINE extends across behind the envelopes at HALF the height of blind. The BOTTOM EDGE of the LEFT envelope sits a clear step BELOW the dashed line, and the BOTTOM EDGE of the RIGHT envelope sits the SAME step ABOVE the dashed line. A small rectangular gold frame with cream “A” immediately BELOW the left envelope, a second with “B” immediately BELOW the right. In the lower middle of the blind a separate little brass square with just “?”. Precise tidy physical props with real contact shadows. No letters written on the envelopes, no other graphics. Keep all cues distinct and readable. Lower right of table bare wood for a future character. No people, no hands, no duck visible. Ensure original warmth and crisp clarity of second reference.

</details>
