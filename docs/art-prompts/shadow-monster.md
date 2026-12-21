# 影子怪兽的夜景贴图

用内置 ImageGen 生成，风格参考[夜场关键帧](https://github.com/gxcsoccer/one-more-take/pull/16)。先画暖窗和卧室，再从各自首稿改出受惊和惊醒的姿态。窗帘与人物共用一张贴图，窗框、窗台、猫和投影由场景负责。

[素材清单](../../public/assets/manifest.json)引用六张 WebP。人物为 280 × 320，窗纸为 140 × 160，宽高比都与画面里的窗户相同。立面单元为 320 × 320，在墙面横向重复七次、纵向重复四次。

## 续拍、重拍记录和声音

| 续拍与结算 | 1366 × 1024 | 1180 × 820 |
| --- | --- | --- |
| 暂停后离开，再回到第六个目标 | [英文](previews/shadow-monster/1366x1024-continue.jpg) | [中文](previews/shadow-monster/1180x820-continue.jpg) |
| 两次拍错、四次命中 | [结算](previews/shadow-monster/1366x1024-wrap.jpg) | [结算](previews/shadow-monster/1180x820-wrap.jpg) |
| 对照摆法、黄条、实际眼高和遮窗比例 | [记录](previews/shadow-monster/1366x1024-details.jpg) | [记录](previews/shadow-monster/1180x820-details.jpg) |

黄条始终留在真实的目标高度。换题时两头的折边短暂变亮、加宽，纵向不动。
最窄的一条在开灯排练时出现，目标高度为 19.5 到 21.5 厘米。两个屏幕上的
灯把手分别有 76.5 和 61.4 像素的可用行程。

**音效来源与授权**　11 个音效由本项目的 [生成脚本](../../scripts/foley.mjs)
直接合成。只有波形、固定种子的噪声和振幅包络，未使用外部采样、付费素材或第三方音色库，
无额外的第三方授权或署名要求。单声道、24 kHz、16 位 PCM WAV，共 205,588 字节。
运行 `node scripts/foley.mjs` 可重建。替换时改 [清单](../../public/assets/manifest.json)
的 `audio` 项。缺少某一项时只有该项静音。

- [拍板](../../public/assets/audio/clap.wav)和[抓握](../../public/assets/audio/grip.wav)用两次短促的木块敲击区分力度。
- [放大](../../public/assets/audio/grow.wav)和[缩小](../../public/assets/audio/shrink.wav)采用相反的滑音。关灯时只保留固定抓握声。
- [翻身](../../public/assets/audio/stir.wav)、[猫警告](../../public/assets/audio/hiss.wav)和[惊醒](../../public/assets/audio/wake.wav)分别用轻声哼鸣、气声、上扬的双音。
- [跳跃](../../public/assets/audio/hop.wav)、[命中](../../public/assets/audio/hit.wav)、[重拍](../../public/assets/audio/miss.wav)和[杀青](../../public/assets/audio/wrap.wav)各自对应一次画面变化。

## [暖窗里的邻居](../../public/assets/monster/target-waiting.webp)

Use case: stylized-concept. Reproduce a miniature stage art detail as a full-bleed game texture plane. The reference is a view of the ENTIRE original game to match, but export only ONE isolated window INTERIOR filling the whole image edge to edge. Portrait proportion seven wide by eight high. No exterior building, frame, windowsill, mullions, glass reflections, empty margins, collage, room furniture, extraneous decoration, letters, logos, watermark or interface. Straight-on, flat, orthographic. A theatrical shallow relief of real layered cut construction paper, fine visible warm fibres, charming handmade asymmetry, paper edges and delicate contact shadows. Original friendly childlike stop-motion design. Simple bold shapes, dramatic strong silhouettes, readable in a tiny 65 pixel window. Make the glowing target room in the centre. Only a warm, luminous honey-gold full-frame backdrop with a gentle radial paper texture, a pair of parted, hand-folded coral and brick-red paper stage curtains which touch the top and outer left and right edges of the image, each gathered around 67 percent of the way down with a narrow golden tie. Open curtains on the left and right frame the head of ONE big cute cut-paper NEIGHBOUR: waist-up paper figure exactly like the person in the bright window of the reference. She leans forward expectantly facing us. Round peach face, short simple dark brown bob cut and a centre part, tiny upturned nose, small round dark eyes and sweet closed-mouth curious smile. Warm yellow jumper with cream collar. Hands rest low at bottom. Head and chest centered, head occupies 65% of width, cream edge light, short neck. Lower chest cropped by bottom edge. No text, no shadow of a duck. Entirely lit from the room.

## [邻居受惊](../../public/assets/monster/target-scared.webp)

Edit this exact cut-paper window texture in place for the startled pose of the SAME neighbour. Keep the portrait crop 7:8, identical glowing honey paper backdrop, parted coral curtains, character identity, yellow jumper, same face size, hair and tactile paper finish. She just got a delightful little fright! Her mouth becomes a BIG DARK ROUND O, wide open. Eyebrows up. Two separate large paper hands fly up at the sides of her face with flat palms out and 5 simple splayed rounded fingers on each hand. Make it wonderfully readable, a warm playful scare. Do not change anything else. No text, no border, no added objects.

## [入睡](../../public/assets/monster/window-sleeper-asleep-1.webp)

Use case: stylized-concept. Reproduce a miniature stage art detail as a full-bleed game texture plane. The reference is a view of the ENTIRE original game to match, but export only ONE isolated window INTERIOR filling the whole image edge to edge. Portrait proportion seven wide by eight high. No exterior building, frame, windowsill, mullions, glass reflections, empty margins, collage, room furniture, extraneous decoration, letters, logos, watermark or interface. Straight-on, flat, orthographic. A theatrical shallow relief of real layered cut construction paper, fine visible warm fibres, charming handmade asymmetry, paper edges and delicate contact shadows. Original friendly childlike stop-motion design. Simple bold shapes, dramatic strong silhouettes, readable in a tiny 65 pixel window. Make the serene cool-blue sleeping room at LEFT of the glowing window. One sleeping miniature paper neighbour, a young man with dark brown short wavy hair, warm tan skin, in serene RIGHT-FACING SIDE PROFILE with closed eyelids drawn as a simple arch, relaxed smiling mouth. Only head poking out of the blanket. His large head fills middle left, nestles against a pale denim-blue pillow near the lower-left corner, taking ~54% of tile width, lying on his back. Tucked snug below a curved medium blue folded paper quilt with a single fine lighter trim along top of quilt. Blank night navy paper background fills to edges. Keep UPPER RIGHT spacious and dark for sleep marks. Add just THREE precise, large pale ice blue paper letters climbing in a diagonal above his nose, small to big, z Z Z. Make the topmost Z 24% of image height, each smaller by a fifth. Exact letters 'zZZ', nothing else. Crisp shapes. Only sleeping person, pillow, blanket, paper letters and dark navy blue background. Do NOT include any cat, curtains, bars, or house.

## [惊醒](../../public/assets/monster/window-sleeper-awake-1.webp)

Edit this exact children's paper-cut miniature game asset. New pose: that SAME character with exactly the same hair and face has just WOKEN UP, sitting upright, facing forward, centered behind the same blanket. Big white round eyes, dark pupils fully open, dark brows angled in mild indignation, little unhappy frown as if woken by noise. Face occupies 55% of the frame. Replace all the zZZ with one small but bold pale lemon paper exclamation mark ! in the top right beside his hair. Retain the blue quilt with its pale rolled trim, navy cut-paper backdrop, pillow at lower left, same handmade warm tan paper tones, same materials and exact 7:8 portrait full bleed crop. Keep everything else.

## [哑光窗纸](../../public/assets/monster/night-pane.webp)

Create one full-bleed miniature MATERIAL SAMPLE for a dark unlit miniature window pane, 7:8 portrait. This image will be used as an albedo texture on 28 tiny panes, each only 68 px wide on a miniature night tabletop film set. The entire frame must be ONE piece of matte, nearly black, dark ink navy mounting card with tactile, tiny wispy fibrous cotton paper structure, soft dusky petrol-indigo undertone. Very subtle, even and restrained, paper fibres barely catching midnight blue light. The corners very slightly darker as if recessed. Front-on orthographic macro swatch edge-to-edge. No exterior, frame, edges, crossbars, text, gradient stripes, other objects, people, glare, reflection, obvious light marks, cast shadows or highlights. The result should look like a very dark blue flat swatch of paper, subtle variations in the fibres the only detail.

## [纸板立面单元](../../public/assets/monster/night-bay.webp)

Use case: stylized-concept. Extract an element of the PHYSICAL house model in the reference into an orthographic one-to-one square 1:1 texture swatch. Show just ONE square module of warm cream chipboard from a miniature movie-set dollhouse facade, viewed exactly frontally. Full bleed square, neutral white light, nearly uniform ambient occlusion and beautifully tactile hand cut layered paper, realistic tiny flecks pressed into cardstock. For use as a repeated color texture in a real 3D game.
The whole image shows one cream-buff handmade card panel, a slightly recessed very pale blank sunken rectangular area in the center, layered matte biscuit tan paper moulding around that area with tiny inner bevels. A very thin vertical join of two paper layers sits at each far outer edge. Thick gently worn handcut edges, tiny round brass brads set near the outer corners, a corrugated detail along a narrow ledge and subtle occlusion shadows. The BLANK central unprinted, empty pale rectangular area is roughly 58% as wide and 66% as tall as the whole square, exactly centered. This area gets a real glass window in the game later. Leave this face empty, pale cream, continuous. Retain blank panels around it. Neutral bone and biscuit paper monochrome, low key wear, very shallow relief. No colored stripes, no openings, no windows, no black glass, no lettering, no text, no props, no toys, no figures, no perspective, no diagonal or strong light source. Must tile at sides. Beautiful set decoration department craftsmanship.

## 单人版 · 17 个目标

以下画面来自浏览器单指试玩。先[看黄条调影子大小](previews/shadow-monster/1180x820-height.jpg)，再[避开两位熟睡的邻居](previews/shadow-monster/1366x1024-hush2.jpg)，
然后[同时遮住两扇窗](previews/shadow-monster/1366x1024-cat-wide.jpg)。[猫换窗台](previews/shadow-monster/1180x820-hop.jpg)发生在两题之间。

| 预测 | 浏览器实拍 |
| --- | --- |
| 开灯排练 | [金眼睛对齐楼边的黄条](previews/shadow-monster/1366x1024-rehearsal.jpg) |
| 关灯摆位置 | [先看黄条和亮窗，再拍场记板](previews/shadow-monster/1366x1024-predict.jpg) |
| 第一次偏到右侧 | [提示鸭子向左](previews/shadow-monster/1180x820-side.jpg) |
| 第二次高度不够 | [提示灯靠近鸭子](previews/shadow-monster/1366x1024-miss.jpg) |
| 重拍命中 | [大屏](previews/shadow-monster/1366x1024-high.jpg) · [小屏](previews/shadow-monster/1180x820-high.jpg) |
| 下一题需要更小的影子 | [灯要后退](previews/shadow-monster/1366x1024-low.jpg) |

另用测试场景检查灯轨的近端。[灯和鸭子在同一条线上](previews/shadow-monster/1180x820-centred.jpg)时鸭头仍然可见。
[两个把手距离最近时](previews/shadow-monster/1180x820-grips.jpg)，白色虚线圈表示直径 60 像素的触控区，只有测试截图加了标记。

## 第一版单人夜场 · 15 个目标

以下是浏览器里用一根手指依次拖灯和鸭子时截下的画面。左右端点和最大遮挡三张都以同一扇一楼窗户为目标，方便看清鸭子在镜头前挡住了哪里。判定依据是光源到窗户之间的遮挡。

| 画面 | 1366 × 1024 | 1180 × 820 |
|---|---|---|
| 亮窗受惊 | [大屏](previews/shadow-monster/1366x1024-big.jpg) | [小屏](previews/shadow-monster/1180x820-big.jpg) |
| 睡着的邻居和猫 | [大屏](previews/shadow-monster/1366x1024-cat.jpg) | [小屏](previews/shadow-monster/1180x820-cat.jpg) |
| 熄灯预测 | [大屏](previews/shadow-monster/1366x1024-dark.jpg) | [小屏](previews/shadow-monster/1180x820-dark.jpg) |
| 鸭子在左端，灯在近端 | [大屏](previews/shadow-monster/1366x1024-left.jpg) | [小屏](previews/shadow-monster/1180x820-left.jpg) |
| 鸭子在右端，灯在远端 | [大屏](previews/shadow-monster/1366x1024-right.jpg) | [小屏](previews/shadow-monster/1180x820-right.jpg) |
| 鸭头挡住窗台上方 | [大屏](previews/shadow-monster/1366x1024-overlap.jpg) | [小屏](previews/shadow-monster/1180x820-overlap.jpg) |

另见[场次列表](previews/shadow-monster/1366x1024-list.jpg)、[关灯找光原型](previews/shadow-monster/1366x1024-scene01.jpg)、[英文开场](previews/shadow-monster/1366x1024-intro.jpg)、[中文开场](previews/shadow-monster/1366x1024-chinese.jpg)和[第二波](previews/shadow-monster/1366x1024-hush.jpg)。
