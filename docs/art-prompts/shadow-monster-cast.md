# 01 影子怪兽 · 窗里看戏，窗外采访

![六位邻居的三段反应、三位记者的四种表情、片场实拍和中英文样报](previews/shadow-monster-cast.jpg)

[双窗与黑猫](previews/shadow-monster-cast-pair.webp) · [收工合影](previews/shadow-monster-cast-trio.webp) · [单人采访](previews/shadow-monster-cast-solo.webp) · [灯和鸭子都到端点](previews/shadow-monster-cast-edge.webp)

[清单](../../public/assets/manifest.json)的 `props` 新增 32 张 8 位 sRGB WebP，共 1,630,118 字节。样报和试摆图只放在文档里。下方的姿态名可以点开看原图。

## 给第二次受惊留个包袱

同一个人第一次被吓到只露线索，第二次才揭晓。比如先让兔耳冒出来，等两扇窗必须一起命中时，再让白兔和魔术师同时张嘴。别在一次命中里把两张都播完。双窗可各用一个角色，重拍时保留演员和当前反应级别。

| 编号与角色 | waiting | scared | spooked |
| --- | --- | --- | --- |
| 1 · 厨师 | [抱着空锅](../../public/assets/monster/target-1-waiting.webp) | [倒扣在头顶上方](../../public/assets/monster/target-1-scared.webp) | [把空锅当头盔，压到眉毛上](../../public/assets/monster/target-1-spooked.webp) |
| 2 · 银发邻居 | [戴圆眼镜看戏](../../public/assets/monster/target-2-waiting.webp) | [眼镜滑到鼻尖](../../public/assets/monster/target-2-scared.webp) | [眼镜弹到额头上方，双手捧脸](../../public/assets/monster/target-2-spooked.webp) |
| 3 · 睡帽男孩 | [抱着小熊](../../public/assets/monster/target-3-waiting.webp) | [搂紧小熊](../../public/assets/monster/target-3-scared.webp) | [藏在小熊后面，换小熊冲镜头笑](../../public/assets/monster/target-3-spooked.webp) |
| 4 · 魔术师 | [托着空礼帽](../../public/assets/monster/target-4-waiting.webp) | [兔耳从帽口冒出](../../public/assets/monster/target-4-scared.webp) | [白兔和他一起张嘴](../../public/assets/monster/target-4-spooked.webp) |
| 5 · 红发鼓手 | [头发贴着发箍](../../public/assets/monster/target-5-waiting.webp) | [抓住背带，头发往两边翘](../../public/assets/monster/target-5-scared.webp) | [身子一缩，头发直立到顶](../../public/assets/monster/target-5-spooked.webp) |
| 6 · 扇子姑娘 | [手里一把收好的纸扇](../../public/assets/monster/target-6-waiting.webp) | [扇子啪地打开](../../public/assets/monster/target-6-scared.webp) | [举起扇子，只露一只眼睛](../../public/assets/monster/target-6-spooked.webp) |

- 键名为 `target-{1…6}-{waiting|scared|spooked}`。每张 280 × 320，不透明，窗帘已画在内景中。沿用 [Facade](../../src/kit/props/facade.ts) 的 7 × 8 cm 窗卡，中心对准窗心，z = 0.9 cm。原位同时换 `map` 和 `emissiveMap`，发光色 0xffebc9、强度 0.93，继续接收实景阴影。
- 按完整三张选角。少一张时优先换另一套完整的，整组都不可用再沿用旧的 `target-waiting` 和 `target-scared` 或原有占位。避免同一拍中途换脸。蓝色卧室沿用[熟睡的邻居](scene01-sleepers.md)。
- 下图取自 1024 × 768 的真实镜头，每扇窗约 59 × 67 像素。各组三张从左到右依次是等待、初惊和再惊。左列 1–3，右列 4–6。

![按游戏尺寸裁下的十八个窗内画面](previews/shadow-monster-cast-scale.webp)

## 记者站在桌边

| 编号与标志物 | idle | asking | pleased | puzzled |
| --- | --- | --- | --- | --- |
| 1 · 黄外套 · 话筒 | [等候](../../public/assets/press/reporter-1-idle.webp) | [提问](../../public/assets/press/reporter-1-asking.webp) | [高兴](../../public/assets/press/reporter-1-pleased.webp) | [疑惑](../../public/assets/press/reporter-1-puzzled.webp) |
| 2 · 红帽子 · 纸笔 | [等候](../../public/assets/press/reporter-2-idle.webp) | [提问](../../public/assets/press/reporter-2-asking.webp) | [高兴](../../public/assets/press/reporter-2-pleased.webp) | [疑惑](../../public/assets/press/reporter-2-puzzled.webp) |
| 3 · 蓝贝雷帽 · 相机 | [等候](../../public/assets/press/reporter-3-idle.webp) | [提问](../../public/assets/press/reporter-3-asking.webp) | [高兴](../../public/assets/press/reporter-3-pleased.webp) | [疑惑](../../public/assets/press/reporter-3-puzzled.webp) |

- `reporter-{1…3}-{idle|asking|pleased|puzzled}`，384 × 512，透明底，面向画面左侧。每人四帧同一比例。以左上为像素原点，把两鞋下缘的中点 (192, 488) 对准桌面。实测 12 张的脚底基线一致，中点横差最多 0.5 px。
- 用平行于成像面的竖卡，高为 H、宽为 0.75 H，中心抬到 232 H / 512。沿用 [01 移轴机位](../../src/scenes/01/view.ts)时，卡面法线朝 +Z。示例用透明基础材质，alphaTest 为 0.066，关深度写入，保留深度测试。每只鞋下各垫一小块接触影，再铺一块稍宽的柔影。卡片放在光路以外，避免把记者的影子投到楼上。记者不参与道具点击和遮光判定。
- **三人合影**　收工先关掉聚光灯，留桌面环境光，再让三位记者上场。灯车停在 z = 83，鸭 x = −10。三人的脚依次放在 x = 14、23.9、33.8，z = 51，H = 14.6，单位 cm。灯车和鸭子自由走动时会挡到合影中的人。
- **单人提问**　全场结束后一次请一位站在 (11.6, 0, 102)，H = 14.4。等候、提问、重演答案、给出表情。重演时保留原来的光路和操作范围。疑惑时是一起想想，三人都没有嘲笑动作。

## 《片场快报》号外

[英文空版](../../public/assets/press/newspaper-en.webp) · [中文空版](../../public/assets/press/newspaper-zh.webp) · [英文样报](previews/shadow-monster-cast-en.webp) · [中文样报](previews/shadow-monster-cast-zh.webp)

`newspaper-en` 和 `newspaper-zh` 同为 1536 × 1152 的不透明底纸。先画底纸，再填本次拍摄的照片及本地化标题。样报文字只演示排版。每张照片都在 4∶3 裁框内居中铺满，保留人物和窗台。缺图时保留原有网点与取景角。

| 位置 | 左上角 x, y | 宽 × 高（px） |
| --- | --- | --- |
| 本期标题 | 64, 202 | 1408 × 180 |
| 第 1、2、3 张照片 | 64、544、1024，y 均为 420 | 448 × 336 |
| 可选图注 | 148、628、1108，y 均为 776 | 364 × 54 |

## 制作与试摆

在 [eedd444](https://github.com/gxcsoccer/one-more-take/tree/eedd444322ac50cbf07407c84176cabc9fa91bdf) 的临时页面中直接载入 Stage、Facade、灯车、发条鸭、猫、场记板与 01 的判定，替换窗卡并加上记者。先用同一机位的简单立体人偶确定俯角和朝向，再用透明成稿检查。三人合影时聚光灯已关闭，单人镜头演示灯亮后的重演。两张都隐藏了界面。实际访谈流程待接入。

- 1024 × 768、1180 × 820、1366 × 1024 三档视口各拍 36 张。18 张窗卡都在真实受光材质上核对过。双窗试拍时两扇都达到遮光判定，熟睡的邻居和猫都没被吵醒。
- 单人站位把 12 个姿态逐个放在灯车 z = 98、鸭 x = 30 的同一画面里，再用一个姿态检查另一端。1024 × 768 上，人物有效轮廓与红灯或鸭子的屏幕包围框至少相隔 9 px。合影只测了上面的固定组合。检查以桌面 Chrome 为准，未测 iPad 真机。
- 报头、摄影机印章、胶卷、底纹和套印线在本地绘制。用真实窗卡的渲染裁片试填了两个语种，核对三张照片的位置与字形。空版不含示例标题、照片或答案。

<details>
<summary>人物绘制提示与修稿要点</summary>

内置 ImageGen，参考[原暖窗](../../public/assets/monster/target-waiting.webp)和[原受惊姿态](../../public/assets/monster/target-scared.webp)。按三联画和四格图分别输出，再切格、统一脚底、编码。未调用付费建模服务。

**Windows**  Make ONE wide production sprite strip of 3 consecutive cut-paper game textures. Exact 21:8 landscape aspect ratio. The whole canvas consists of THREE equal portrait tiles side by side touching, no gaps, aligned on a grid exactly at thirds. Each tile individually is a glowing portrait 7:8 window INTERIOR exactly like the reference. the identical full bleed honey yellow paper backdrop, folded coral-red paper stage curtains just at the sides EACH time, tied at two thirds. Bright flat amber light with small layer contact shadows, fibrous construction paper, delightful hand-cut craft. NO exterior, frames, dividers, strokes, border, white, text, marks, FX icons, rays or ground. Every bit including top and bottom filled. No human fingertips. Export for a children's tabletop stop-motion set, same large simple shapes and miniature silhouette readability at 60 pixels as references.

1. A brown-skinned young adult cook, rich black swept-up short curly hair, neat little crooked black moustache, dark teal shirt, white apron straps. One empty turquoise two-handled blue enamel soup pot with a white rim and no lid. LEFT — calm cheerful cook, both hands holding his pot right way up at chest level in front. MIDDLE — eyes wide, mouth round O below the moustache, hoists the same pot high just over his own hair, upside down, by the two little side handles. RIGHT — hides his head UNDER that upturned pot like a helmet. Bottom of pot on top, white rim below it resting across his eyebrows, both hands hanging on to the side handles. Only two big surprised eyes, moustache and tiny o peeping out below. Make the very readable upside-down pot helmet the punchline.
2. A round older lady with light golden skin, fluffy cloud of silver white hair done up in a round bun, cherry-red huge circular spectacles, plum-purple cardigan, pale polka dot neckerchief. LEFT — She is quietly smiling, her round glasses on the bridge of her nose. MIDDLE — her eyebrows rise in two plump arches, a little dark o of surprise, glasses tip a little askew down to the tip of her nose. RIGHT — with a huge comical gasp BOTH hands fly to her cheeks, her big round spectacles have bounced dramatically up in the air tilted above her now bare eyes, resting against hair near the top of her bun. Show exactly ONE red pair in each, no glasses left on her nose in last pose. Keep the white bun and flying glasses fully inside their panel.
3. Little boy with dark warm brown skin, short cropped black hair under a sky blue night cap with a single big white bobble, mint green striped pajamas, and his one little biscuit-brown plush teddy with round dark brown ears and oversized pale muzzle. LEFT — simple gentle closed smile like a single curved dark stroke, smooth cheeks, holding the teddy normally in front of his chest with its face pointed at us. MIDDLE — delighted surprise with small O mouth, he clutches his teddy tightly up to one cheek, squashing it in an affectionate hug. RIGHT — the boy now ducks DOWN and shields his whole face with his teddy! Only two very wide eyes and the blue night cap peeking right over the top of teddy's head. Facing us the teddy is front and centre, big unflappable stitched smile, arms splayed, with the little boy's two hands gripping it. No human mouth visible in last tile.
4. An adult magician with warm tan skin, a neat black side part, a tall black paper top hat with a red band, a cherry red bowtie, dark midnight tux. His one small white hand puppet rabbit will pop up from the hat. LEFT — bows slightly and holds the tall empty black hat, opening up at chest, smiling. MIDDLE — mouth a little dark O, two tall upright white rabbit ears with pale pink inners poke up and out of hat at chest. RIGHT — a surprised white bunny pops high out of the hat, in FRONT of his chest to one side. BOTH rabbit and magician now share the same very surprised round open mouth and wide eyes as if the rabbit is copying him. Keep ears fully inside. No hat on the man's head.
5. One lady rock drummer with a raspberry headband around short fluffy vivid dark auburn hair that will stand straight up! Light golden skin, blue denim overalls over cream and cherry-red striped shirt. LEFT — round tidy bob with red band, calm smile. MIDDLE — hair has lifted up in two rounded side puffs, surprise with O mouth and raised eyebrows, shoulders raised. RIGHT — her whole mop of dark auburn hair springs straight UP vertically into an outrageously tall row of flame-shaped but rounded paper tufts with the red band still around her brow. She sinks down low between her shoulders to make room for her astonishing hair, white round eyes, big round O. All hair completely within tile on top. No fire, no instrument, no accessories.
6. A girl in blue with two short pigtails and a cream fan printed with indigo dots. Closed fan in both hands. Open it to her chin. Lift the open fan until only one eye peeks over the edge. Keep the same radius and grip.

修稿时去掉倒扣锅顶多出的椭圆，兔子从礼帽正中探出，扇面展开后保持大小。男孩加蓝睡帽，与厨师的卷发轮廓拉开距离。

**Reporters**  Production GAME SPRITE ATLAS on an actually TRANSPARENT alpha background. Four separate full-body stop-motion paper toy cutouts of the SAME little reporter, EXACTLY 2×2 equal grid on a 3:4 canvas, one centered in each quadrant, no grid lines, no overlap. They occupy 85% of each cell height. Leave an unmistakable moat of TRANSPARENT empty space ALL around every fully separate figure and between every cell. Empty clear background. NO shadows on ground, no stand, scene, base, frame, outline, lettering, logo, punctuation, emotion marks or stray pieces. Contiguous sticker silhouettes without white borders. Crisp hat through two complete feet in each cell.
The first reference gives the camera direction. match the direction and tilt of the small 3D people at bottom RIGHT. Draw ONLY this one much more charming finished reporter in four poses. ALWAYS standing in the same footprints on the right side of the set, looking toward screen LEFT in relaxed front THREE QUARTER view from roughly SIXTEEN degrees ABOVE their head. See clearly a bit of the TOP of hair, shoulders, both shoes, and both eyes. Bodies and BOTH shoes aimed diagonally screen left toward us. Nose left of face centre. Large plump head nearly half total height. Feet planted, two short stubby legs. Keep hair, outfit, scale, viewing angle, hands, accessories and shoes IDENTICAL between all four. Second reference is actual character material is delightful layered cut construction paper, tactile fibers, raised bevels along the hand-cut paper, small paper contact shadows on clothes, large simple bold graphic shapes, flat warm lighting, little round dark bead eyes and legible expressions. Friendly film crew, never startled or judgmental.

1. One lively female radio reporter, deep warm brown skin, thick near-black corkscrew curl fringe pulled into one huge round puff high at the back, little golden star hair clip, rich yellow double-breasted pea coat with cream collar, turquoise scarf, deep navy trousers, cocoa brown lace-up shoes. Holds ONE black handheld interview microphone with a big round dark charcoal foam top and a vivid red band, clearly visible out to screen left in all poses. TOP LEFT idle — eyes open, gentle closed smile, holding the microphone down at waist. TOP RIGHT asking — bright open mouth, eyebrows raised, leaning forward, stretching the microphone out towards screen LEFT to interview us. BOTTOM LEFT pleased — happy closed crescent eyes, BIG beaming open smile, microphone stays low, her other hand up in a triumphant little fist beside her head. BOTTOM RIGHT puzzled — eyebrows at different angles, adorable small wavy mouth, head tilted, one finger touching chin and microphone lowered. No words or symbols.
2. One keen young adult newspaper journalist, short neat dark auburn hair and round brass spectacles, light golden skin. Wears brick red newsboy flat cap with folded seams, turquoise blazer with ivory lapels over a white shirt and mustard bow tie, dark brown pants, warm brown low shoes. Has ONE tiny upright ivory top spiral notepad with blank pages in one hand and ONE short orange pencil with pink eraser in the other.  TOP LEFT idle — eyes open, closed gentle smile, looks screen left, notebook and pencil folded against his chest. TOP RIGHT asking — mouth open in lively question, eyebrows up, leans forward a bit and raises pencil towards screen LEFT, pad in the other hand. BOTTOM LEFT pleased — joyful closed crescent eyes, big open smile, writing enthusiastically on notepad, pencil touching page. BOTTOM RIGHT puzzled — tilts head with raised single eyebrow, tiny wiggly unsure mouth and taps eraser against his cheek, notepad stays in other hand. No words or symbols.
3. A short, round, older female press photographer with peach tan skin, pearl-white bob haircut with curled-under ends and bangs, a dark navy beret tipped slightly to one side, jaunty tomato-red jacket, light yellow scarf, dark indigo trousers and round dark navy shoes. In all four poses she carries the same ONE black-and-silver retro box camera with a big SINGLE round turquoise-glass lens, in front on short dark neck strap, lens facing screen left and towards us.  TOP LEFT idle — eyes open, gentle closed smile, hands supporting camera hanging at her belly. TOP RIGHT asking — eyebrows up, leaning forward mouth open in a lively question, holding camera at chest height below face, one hand palm up to ask "what do you think?". BOTTOM LEFT pleased — happy crescent eyes, HUGE open smile, gives one big thumbs up and the other arm keeps camera at belly. BOTTOM RIGHT puzzled — tilts head, one eyebrow arched, uncertain squiggly mouth, one hand against cheek, other holding camera. No symbols or writing.

</details>
