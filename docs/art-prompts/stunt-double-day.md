# 11 替身特技日 · 机位和出图记录

> 这是早期跑道版的设计存档。七关版的场景、操作和实拍画面见[替身特技日](../plan/stunt-double-day.md)。

[看两张玩法图](../concept/stunt-double-day/README.md)

在本地临时页面用 [片场组件 eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf/src/kit) 的 Stage、Duck 和 Clapper 排了两次机位。两次都在 02 的帷幕下。木偶、跑道、奶油派、软垫、胸口的五套机关和小幕布都是这次另搭的试摆模型。右前方用 [#38 的话筒记者](https://github.com/gxcsoccer/one-more-take/blob/3b5d8a7fcec5771f0441da3f22363b23882bcac0/docs/art-prompts/shadow-monster-cast.md) 试站，脚下加接触阴影。记者只在拍完后入场。每张成图以自己的 3D 机位为第一张参考，操作图沿用 [04 的材质](https://github.com/gxcsoccer/one-more-take/blob/fddb2fbeb3b54b3e954a59af4157847839213b67/docs/concept/stars-bath-water/01-play.jpg)，预测图再参考操作图。

| 操作机位 | 预测机位 | 采访站位试摆 |
| --- | --- | --- |
| ![后脚踩实，绿插头悬在空口下，前脚还没碰到奶油](previews/stunt-double-day/11-play.webp) | ![两脚踩实，小红幕遮住接口，三张特写留在桌沿](previews/stunt-double-day/11-choice.webp) | ![采访时，话筒和鞋底都避开前景的照片](previews/stunt-double-day/11-press.webp) |

## 核对机位

- **镜头**　移轴相机在 (16, 92, 238)，z = 0 处的视野为 83.2 × 62.4，单位为片场厘米。鸭导演面朝左，双脚踩箱顶，钥匙在背上。它在跑道后方，木偶能落到派右侧的红垫上。记者放在垫子前的木桌，1448 × 1086 试摆中脚点约 (1301, 998)，话筒离最右一张照片还有空隙。
- **两次屈膝**　试摆按髋、膝、踝的转轴距离核对。两条大腿各长 5.903，两条小腿各长 6.270，两张图摆腿时都保持这组长度。跑道顶面高约 2.512。操作帧后鞋底最低点高约 2.512，前鞋底约 7.828，鞋尖与樱桃分开。预测帧两只鞋底都回到约 2.512。数据来自试摆几何体，成图再用肉眼检查鞋、膝盖和接触阴影。
- **能碰哪里**　操作帧有四个接头扣紧，绿插头和右端插孔之间留了空隙。引导箭头只出现在学动作时。把整截插头和底座做成能抓的目标，按下后稳定插孔相对手指的位置，靠近就吸附。松手后才需要点起跳，保留提前按下的时间窗口。到预测帧撤走按钮，把平放的场记板立起，左端铰链开合。红幕盖住五个接头，五个机关仍可观察。

## 机关怎样演

把人的不同功能分配给玩具的零件。喇叭声、珠子、卡扣声和帽子上的星星都是片场道具。让孩子先看到正常的一次，再只改变一处。每次试动都能慢放，听不见「咔」也能看到两根白杆没跟着动。

- **吃过早饭再上场**　让早餐仓先转一段，示意消化和吸收，接着看标记进入运输回路。把这些过程压缩成镜头。避免表现成吃一块饼干就立刻给腿上满发条，也不要把整块饼干送进血管。
- **助跑和爬高**　玩具一跑快，风箱一开一合，泵也加快。给它们各自的节奏。放大时可沿气路追到气体交换处，再沿血液循环看到氧气和营养物质被送往肌肉。空气和血液各走各的路。
- **起跳和鞠躬**　线轮收绳牵动支架。把绳子松开与拔掉支架上的连接分别拍一次。前者绳松，后者绳紧，两次红鞋都没离地。真实肌肉牵拉骨骼，玩具把这个关系放大给镜头看。所有失误都由玩具停机或软垫接住，木偶毫发无伤。机关故障的先后顺序仅适用于这台玩具。

**预测记录**　锁定一个机关、一张结果照片，保留选择、理由、实际先发生的变化和重拍。示例有五个机关、三张照片，须两项同时正确。均匀独立盲选且只有一对答案时是 1/15。轮换哪根线断开、照片内容和位置，别让同一位置总能奏效。能否靠声音、颜色或固定动作蒙混过去，须在可玩版上另测。

## 提示词

<details>
<summary>11 · 抢在白线前接好</summary>

> Art direct this exact posed 3D gameplay mockup in FIRST image into a fully finished, touchable, lavish 4:3 landscape frame for an original children's stop-motion stunt game. THE POSE AND OBJECTS OF FIRST IMAGE MUST STAY. Use second image for the very high quality of the miniature photography, vintage character materials, light and screen style ONLY. We are in a stunt show at the miniature film studio. Rich midnight teal velvet curtain and brass rail, warm glinting walnut tabletop, in deep soft focus behind the runner a softly lit circus backcloth with small amber star bulbs, suspended bunting. Nothing from the second setting such as water or bath items. Punchy warm side lighting, soft rim and bounce, contact shadows touching every sole and prop. Tactile enamels and real wood grain, playful motion.
>
> Slim dark petrol HUD, four dots on the left (two amber, two hollow), cream hand-lettered title exactly "Jump the pie!" and to the right "2/5" plus two pause bars. No extra interface. One casual curved hand-drawn ivory arrow from the loose green connector to its empty socket.
>
> The hero is one charming jointed varnished wooden stuntman toy running to the RIGHT, about to jump. Small brass joints, ginger maple, pin eyes, cocky raised eyebrow, big comical curly stick-on BLACK MOUSTACHE, white painted stunt helmet with a red racing stripe and a brass star, scarlet cloth scarf streaming to the LEFT. Exactly two arms, two articulated legs with cherry red boots, white stars and ivory soles. Pump one fist. Back foot clearly planted on red runway. One raised red sneaker hovering in the air to the LEFT of the pie, no contact at all. Keep his large rectangular red and brass CUTAWAY COSTUME facing us, with its open dark teal chest box, exactly matching first reference.
>
> FIVE mechanisms inside ONLY, big and separately readable, spaced apart in exactly this layout. Top left a BLUE accordion bellows with short brass air horn pointing LEFT, top center a transparent golden glass breakfast chamber with a single little round biscuit and crumbs, top right a bright shiny RED closed loop of tubing around a horizontal gold piston pump with a few white beads in the tube. Lower left two IVORY wooden bars hinged like a bent knee with one brass joint. Lower right ONE spool of coiled GREEN braided cord. A short row of FIVE round brass rimmed ports along the bottom of chest. From left to right IVORY seated cap, BLUE cap, YELLOW cap, RED cap, then a single empty DARK HOLE rimmed in vivid green. The most important interactive detail: ONE short loose thick GREEN cable from the green spool dangles in a U ending in one big rounded green handle with a single blunt brass plug pointing UP just below the empty hole. A gap is visible. One clear short curved ivory arrow sweeps UP from next to the plug to the green opening. No other wires or gauges.
>
> Obstacle in front of him to his right: a ludicrously large real whipped cream pie with ONE bright red cherry on top in a fluted golden pie tin, NOT foam balls, a tempting patisserie swirl of ivory whipped cream. Beyond the pie to the right a low thick scarlet satin tufted landing cushion with gold piping. Behind it and off the track, one and only one little glossy yellow windup duck director in a very serious tiny navy captain's peaked cap watches LEFT from a dark teal gold star box, with orange feet on top and a brass winding key. At the front exactly like first reference, flat CLOSED striped movie slate with NO text lying flat at bottom left. Beside it one big real crimson arcade pushbutton with a brass bezel on its base and clear cream lettering “JUMP!” on its near face, no glow obscuring letters. Keep empty varnished wood at bottom right. No other text, no other characters, no hands. One thrilling instant frozen just before takeoff.

</details>

<details>
<summary>11 · 红幕背后拔掉一根线</summary>

> New 4:3 landscape stop-motion gameplay still. First image is the EXACT 3D lock for the changed pose and new objects. Second image shows the finished play shot of the same game. Match the extraordinary wood, felt, red enamel, brass scratches, sumptuous velvet, distant gold star bulbs in soft focus, raking golden light and props of the SECOND reference. It is a very funny tense freeze BEFORE the jump. Preserve the big wooden stunt star's identity, little curled black false moustache, racing helmet, streaming red scarf.
>
> Slim dark petrol HUD top strip as in image 1 with FOUR filled gold dots on the left, warm cream hand-lettering “What fails first?” centered, and “4/5” plus two pause bars on the right. No other UI. Freeze him in the new crouched pose of the FIRST reference with bent knees and BOTH red star sneakers now firmly on the red run-up mat on wood, clear of foreground cards and clapper. BOTH feet LEFT of the intact cream pie. Both articulated maple arms with turned wooden fists, one raised and one down. His face has a brave little anxious look, one raised eyebrow and one tiny pearl of sweat on temple. Preserve the full red chest case facing us and its five big separate devices in same places as the second image. From upper left, horizontal turquoise bellows with gold air horn, glass breakfast chamber with biscuit, closed red pump loop with three bright ivory beads, below left an ivory V of two bars hinged at one gold knee bolt, lower right green cord winding spool. Sneak two tiny cream sound ticks near the brass horn and motion flicks on the green reel.
>
> CRITICAL CHANGE. Hang a width-spanning short pleated scarlet velvet mini theatre curtain with a gold hem from a horizontal little brass rod across the whole bottom edge of the chest. It covers ALL five sockets completely, above the knees, exactly as first image. One brass framed red tag on it with one bold cream “?”. No cables, loose plugs, ports, colored buttons or arrows visible. No green cord hanging. The little drape covers only that one bottom row, so all five mechanisms are fully readable above it. Keep the single windup yellow duck director in its little dark hat facing LEFT on top of the star box with its orange feet touching, waiting for the result. Same high swirl of cream and ONE red cherry, untouched in the gold pie tin, same padded scarlet landing cushion.
>
> In the foreground there is NO pushbutton now. At far bottom LEFT, the real movie slate is now UPRIGHT and OPEN as in reference one, gold hinge on LEFT, striped arm lifted towards RIGHT, correct “ACTION!” in bold cream lettering in black face. Next to its right exactly THREE EQUAL-sized separate white-bordered miniature photo prints propped at the same angle on the table like the first reference, all with dark petrol backgrounds, all clear, none highlighted, no labels, no extra photos. Left photo shows a closeup blue accordion bellows with attached little gold air horn. Middle photo shows a complete red tubing loop around one brass piston with a white bead in that circuit. Right photo shows a single red star sneaker with its ivory sole on a runway line. Large bold readable images, tactile vintage film proofs, not text. Keep the right foreground beyond photos clean amber walnut wood, area in front of cushion reserved for a future figurine. No other text, people or real hands. Precise playful physical craft, a decision that feels like a movie cliffhanger.

</details>
