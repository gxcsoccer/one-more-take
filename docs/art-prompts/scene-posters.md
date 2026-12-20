# 选关海报 · 片场的十一张剧照

![按场次从左到右、从上到下，依次是锅盔、飞帽、月牙胡子、花浴帽、冰王冠、逃跑的胡子、湿信、红靴、小伞、饱嗝和奶油派。](previews/scene-posters/01-contact.webp)

11 张图都是 **960 × 720、4∶3 横幅、sRGB WebP**。图片共 **967,328 字节**，单张 85,014 至 89,966 字节。上面的联络表只放在文档里。点击场名可看单张原图。

| 片场 | 清单键 | 定格瞬间 | 字节 |
| --- | --- | --- | ---: |
| 01 [影子怪兽](../../public/assets/posters/scene-01.webp) | `poster-01` | 鸭影爬上三楼，厨师把空锅扣到了眉毛上。 | 88,686 |
| 02 [黑灯捉迷藏](../../public/assets/posters/scene-02.webp) | `poster-02` | 灯光师被自己管的灯照醒，帽子先跳起来了。 | 88,932 |
| 03 [给影子换装](../../public/assets/posters/scene-03.webp) | `poster-03` | 一片月牙给纸熊添了两撇胡子。 | 89,966 |
| 04 [大明星的洗澡水](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/public/assets/posters/scene-04.webp) | `poster-04` | 大鸭跳出水面，花浴帽还在半空，小鸭抬头等着。 | 87,006 |
| 05 [冰鸭大救援](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/public/assets/posters/scene-05.webp) | `poster-05` | 脚下化出一摊水，冰鸭的王冠滑向一只眼睛。 | 87,920 |
| 06 [特效机关师](../../public/assets/posters/scene-06.webp) | `poster-06` | 鸭子留在礼帽上，胡子先飞过了水面。 | 85,014 |
| 07 [水下邮局](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/public/assets/posters/scene-07.webp) | `poster-07` | 邮差用帽顶盖戳，信角碰了水，蓝墨洇开。 | 89,772 |
| 08 [搬场装车](../../public/assets/posters/scene-08.webp) | `poster-08` | 车开走了，司机帽却留给了红靴。 | 87,924 |
| 09 [植物明星撑三天](../../public/assets/posters/scene-09.webp) | `poster-09` | 大叶子已经挡住雨，鸭子又撑了一把小伞。 | 87,740 |
| 10 [一口饼干的大冒险](../../public/assets/posters/scene-10.webp) | `poster-10` | 一个饱嗝，吹走了摄影记者的帽子。 | 89,010 |
| 11 [替身特技日](../../public/assets/posters/scene-11.webp) | `poster-11` | 替身收起红鞋，跳过樱桃奶油派。 | 85,358 |

## 挂到选关卡片

[清单](../../public/assets/manifest.json)里的 `props` 组给每张图留了一个独立键。以第一场为例，`props["poster-01"]` 指向 `posters/scene-01.webp`，相对于 `assets/` 解析。用 [Art.texture](../../src/kit/assets.ts) 时传 `poster-01` 即可。卡片按场景身份选图，[放映顺序](../../src/scenes/index.ts)调整后仍让原场景带上自己的图。

- 画幅按 300 × 225 点设计，2× 屏幕显示 600 × 450 像素。整张等比缩放，标题用本地化字符串另排。片名、操作提示、读数和界面都没有印进图片。
- 每边预留 10%，主要动作落在原图 x = 96 至 864、y = 72 至 648 的范围内。圆角可以切到布幕和桌沿。试装用了 23 点圆角。
- 本次只登记资源。选关页尚未接图，进入首页时不会额外下载这 11 张图。

## 复现试摆

按下表的场号打开对应装配说明或片场源文件。02 用游戏里的 `buildSet`。其他镜头在独立试摆中使用原场景模型和 [Stage](../../src/kit/stage.ts) 的偏轴透视。保留玩法视角的朝向，按动作收紧画面，07 降低机位看印章，08 把掉落的道具移到近景。拍摄副本收起界面、文字牌和场记板上的文字，游戏素材保持原样。

坐标单位 cm，+Y 向上，+Z 向镜头，转角用弧度。原视窗 01 为 122.6 × 91.95，02 至 10 为 83.2 × 62.4，11 为 108 × 81。视窗中心 x 默认是 0，11 跟拍时为 6.59。先用表中的相机位置和中心高度设置 `Stage.reframe`。取景参数 `u, v` 是新中心在原画幅上的比例，从左上起算，`k` 是放大倍数。

| 场次 | 相机位置 | 中心高度 | u, v, k | 动作与摆位 |
| --- | --- | ---: | --- | --- |
| [01](https://github.com/gxcsoccer/one-more-take/blob/80defd2b6bc19775d03ff890cc6a4890cda54f7d/docs/art-prompts/scene01-night-set.md) | (-800, 570, 2000) | 13.8 | 0.519, 0.534, 1.07 | 第一波第 3 扇窗。灯 z = 64，鸭 x = −4，`cheer = 0.247`。保留金眼睛和大鸭影。 |
| [02](../../src/scenes/02/set.ts) | (-2.6, 36, 173) | 9.18 | 0.366, 0.417, 1.462 | 用 `buildSet` 的第二次搜寻，时钟 1.844 秒，瞄准 `face`，`startled` 开，电量 0.83。 |
| [03](scene03-wardrobe-props.md) | (136, 74, 234) | 9.18 | 0.692, 0.477, 1.697 | 灯口与幕上落点的投影横坐标为 −14.87 和 14.12。月牙沿光轴走到 0.348，转角 0。带试片的鸭子退场。 |
| [04](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/docs/art-prompts/scene04-bath-props.md) | (28, 96, 238) | 6.58 | 0.608, 0.451, 1.336 | 40°C 时让鸭子上跳 5.731。花帽在两位跟班头部中点偏 (−1.417, 7.458, 0.361)，倾角 0.286。留下小帽。 |
| [05](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/docs/art-prompts/scene05-ice-props.md) | (5, 80, 218) | 8.11 | 0.493, 0.411, 1.304 | 抵达终点，前脚融到末档，眼睛往下看。`CrownPivot` 转 −0.312，玻璃罩保持落下。 |
| [06](scene06-hat-props.md) | (7, 80, 222) | 7.777 | 0.557, 0.413, 1.597 | 取胡子飞行的 55%，帘幕未合。胡子放大 1.481 倍，落点局部 x = 27.32，弧高 2.939。 |
| [07](https://github.com/gxcsoccer/one-more-take/blob/66fbf2eea457bb019cd3080a0234a46661578166/docs/art-prompts/scene07-mail-props.md) | (9, 1.412, 99.5) | 25.541 | 0.566, 0.497, 2.042 | 用第 4 档、偏移 −1。信纸回升 1.919，章顶已松开，留湿角、墨迹和水珠。 |
| [08](https://github.com/gxcsoccer/one-more-take/blob/937ce0e1c1112c7d695d28678ab8ecf5743e78a9/docs/art-prompts/scene08-van-props.md) | (5, 44, 210) | 11.222 | 0.491, 0.55, 1.139 | 用落货镜头，货车放在 (−8.13, 0.089, 9.441)，航向 −0.046。红靴在 (−6.34, 0.071, 36.255)，道具组比例 1.211。 |
| [09](scene09-plant-props.md) | (8, 82, 228) | 8.025 | 0.601, 0.424, 1.209 | 第二天的雨，时钟 0.41，叶片展开。小伞按 `Snap` 扣到帽顶，比例 1.39。 |
| [10](https://github.com/gxcsoccer/one-more-take/blob/041d3d915efb8e1daa67b7562c2e134bbc158832/docs/art-prompts/scene10-cookie-props.md) | (0, 72, 232) | 7.777 | 0.334, 0.371, 1.412 | 停在打嗝动作的 70.1%。摄影帽飞起，留气流和星星，收起取景框、放大镜和帽上的字卡。 |
| [11](scene11-stunt-props.md) | (62, 92, 238) | 17.346 | 0.5, 0.5, 1 | 跳到全程 44.7% 时按下快门。身体局部 x = 15.819、y = 13.857，右侧发条鸭在 x = 29.741 的机位投影线上。 |

若原视窗左上偏移为 `(X, Y)`，尺寸为 `W × H`，用 `setViewOffset` 保持原完整画幅，子窗参数取

- 左上偏移 `(X + W × (u − 0.5/k), Y + H × (v − 0.5/k))`
- 宽高 `(W/k, H/k)`

在 1920 × 1440 的画布上渲染，按 2∶1 缩到目标尺寸后各自编码。逐张检查了主要网格在画面上的投影范围。例如厨师和红灯、灯光师的帽子、鸭脸和胡子、王冠、信封上的墨迹、戴帽子的靴子、花和小伞、飞走的摄影帽、红鞋和整只奶油派。另在根目录及 `one-more-take/` 子路径读取构建产物，按 1×、2× 两种密度核对了 300 点宽卡片的内容。
