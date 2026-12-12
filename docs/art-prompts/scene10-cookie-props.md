# 10 一口饼干的大冒险 · 两格底片

![白色四角停在小肠，放大镜里的金点穿过肠壁。桌上的相机指向同一处，底片还空着两格。](previews/scene10-cookie-props/01-play.webp)

[玩法定稿](../concept/cookie-paparazzo/README.md) · [五次取景和拍摄规则](cookie-paparazzo.md) · [资源清单](../../public/assets/manifest.json) · [H02、H03、I03](../curriculum/P4-objectives.csv)

**这口饼干，只能按两次快门。** 第一次要拍营养进入身体。看金点穿过小肠壁，进了下面的红色血管。现在按！第二次要拍余物里的水。别急着连拍，先跟余物走到左下角的接头。

![巧克力饼干还在嘴边。右侧两张委托各有一副取景框，人偶上没有作答提示。](previews/scene10-cookie-props/02-prediction.webp)

这次先押两处。给两张委托各选一个位置，拍板前还可以换。拍板后让食物自己走，经过哪一处，相机就在那里拍一张。

独立 3D 试摆，尚未接入玩法。进 10 时通过 [Art.model](../../src/kit/assets.ts) 按需取用，33 个 GLB 共 **3,040,292 字节**，贴图内嵌。共用套件的桌面、发条鸭、场记板、记者、报纸空版，以及 02 的 `blackout-stage` 和 `viewfinder-corner`。五个近景可以只取当前一个，报纸和下面的 WebP 供文档对照。

## 复现试摆

单位 cm，+Y 向上，+Z 向观众，角度用弧度。下文省略清单键前缀 `cookie-`。模型独立放置时最低点为零。装配时先定旋转和缩放，再把指定挂点对到目标。先在每件内部取节点，再嵌套挂件，尤其注意 `Back`、`Path` 和 `Pivot` 这些同名点。

主图用 [Stage.reframe](../../src/kit/stage.ts) 移轴相机，旋转为零。1448 × 1086 下垂直视角 15.318681°，偏移 (0, 64.223)，图层掩码 15。

```ts
stage.camera.near = 100
stage.camera.far = 1200
stage.warmth = 1
stage.grade(0x9c6845, 0.283, 1.046, { strength: 0.074, radius: 0.4, threshold: 1.183 })
stage.reframe(aspect => ({
  pos: new THREE.Vector3(0, 72, 232),
  width: Math.max(83.2, 62.4 * aspect),
  height: Math.max(62.4, 83.2 / aspect),
  centreX: 0,
  centreY: 7.777,
}))
```

- 背景 #060706，环境反射 0.178。底景放在 (0, 0, −12.810)，关 `ExitAlcove`、套件台灯及其光斑。`velour` 根放 (0, 0, −9.290)，`Cloth` 保留贴图，换不受光材质乘 0.854，关投影和收影。
- 半球光 #8cbae0 / #3a2c24，强度 0.294。主光 #ffdda8，强度 1.174，从 (−51, 120, 109) 指向 (0, 14, 18)。阴影 2048²，左右 ±62，上下 ±50，近远面 4 和 325，bias −0.000082，normalBias 0.029，半径 4。接入时注意套件逐帧重置工作灯颜色，可以另挂暖主光。
- 下表补光都关阴影，衰减为 0。书、木座、三个支脚、右侧底座、底片和快门下补软接触影。

| 光色 | 强度 | 世界位置 → 目标 | 半角 | 距离 | 半影 |
| --- | ---: | --- | ---: | ---: | ---: |
| #ffedca | 1.310 | (51, 43, 56) → (18, 17, 26) | 0.694 | 137 | 0.812 |
| #ffc973 | 2.540 | (−15, 52, −17) → (0, 19, 18) | 0.974 | 116 | 0.716 |
| #bee6ff | 0.824 | (−40, 38, 65) → (−26, 12, 14) | 0.684 | 96 | 0.783 |
| #ffb661 | 1.207 | (−63, 38, 37) → (−32, 14, 17) | 0.677 | 91 | 0.807 |

| 物件 | 主图位置 | 装配 |
| --- | --- | --- |
| `player.Desk` | (−0.417649, 0, 30.556) | 全人偶等比 0.974。`profile-head.Nape` 挂 `Head`，`pin-note.Paper` 挂 `Hook`，旋转 (0, −0.145, −0.166) |
| `books.Desk` | (−26.382775, 0, 21.214) | 发条鸭放 `Perch`，脚底高 5.667，缩放 1.018，绕 Y 转 −0.185 |
| `cap.Head` | 鸭脚底世界坐标加 (2.83 × 1.018, 15.392 × 1.018, 0.475) | 缩放 1.018，旋转 (0.073, −0.185, 0.19)，在 `Press` 写 PRESS |
| `tripod.Desk` | (−19.436115, 0, 39.555) | 云台轴心高 11.487。机身 `camera.Pivot` 贴云台 `Pivot` |
| `easel.Desk` | (23.728493, 0, 20.732) | 球头已带角度。操作挂 `loupe.Pivot`，预排换 `desk.Pivot`，都接 `Swap` |
| `film.Desk` | (−4.873087, 0, 48.617) | `Photo1` 和 `Photo2` 初始都空。拍过才换图，保留照片比例 |
| `shutter.Desk` | (8.287186, 0, 48.210) | 按下时 `Button` 沿局部 Z 退 0.336。`Press` 投影约 (907, 931) |
| 场记板 | x = −26.923239，z = 49.688 | 彩排缩放 0.398，旋转 (−π/2, 0, −0.252)，收臂、去字。预测缩放 0.465，旋转 (−0.176, 0.094, 0)，开臂 0.373。最低点均为 0.008 |

## 人偶上的五站与相机的五次转向

每一站在 `player` 上都有三个节点。`Seat` 接模型，`Mark` 给手指选，`Aim` 给相机瞄准。坐标以人偶自身为准。下表最后一列为主图各站正演到动作中间时的首个实物命中。

| 部位 | 接到人偶 | 节点前缀 | 瞄准点 (x, y, z) | 水平角 / 俯仰角 | 镜头先碰到 |
| --- | --- | --- | --- | --- | --- |
| 口 | `teeth.Jaw` → `BiteSeat` | `Bite` | (−4.285, 28.230, 2.260) | 2.00022 / −0.77556 | 下排牙齿 |
| 食道 | `throat.Sleeve` → `PushSeat` | `Push` | (1.139, 25.191, 2.185) | 1.89975 / −0.55032 | 管壁 |
| 胃 | `stomach.Back` → `MixSeat` | `Mix` | (3.079, 19.619, 2.992) | 1.84043 / −0.32205 | 胃壁 |
| 小肠 | `small-bowel.Back` → `GainSeat` | `Gain` | (0.130, 10.260, 3.144) | 1.87149 / 0.07438 | 金点 |
| 大肠 | `large-bowel.Back` → `DrySeat` | `Dry` | (7.856, 9.710, 3.600) | 1.77390 / 0.07439 | 紫色外圈 |

把俯仰组挂在三脚架的 `Pivot` 上。先把相机自身 `Pivot` 移到组的原点。镜头朝局部 +Z。令 d 为从云台轴心到目标的世界单位向量，`Pan.rotation.y` 取 atan2(d.x, d.z)，俯仰组绕 X 转 −asin(d.y)。若直接转机身，每次都要重新贴合轴心。用 `Lens` 到 `Axis` 的方向发射射线，只检查人偶和食物的可见网格。五个角度下镜头正面都背向观众。

白框由现有 `CornerPivot` 克隆四次。从左上顺时针每次绕 Z 转 −π/2。框心取 `Mark` 的局部 x、y + 0.375 和 z = 4.412。按口到大肠的顺序，框宽高为 8.454 × 4.614、4.638 × 5.939、8.979 × 6.878、10.129 × 7.922、5.217 × 9.562。单角缩放 2.064，食道用 1.477，再跟随整个人偶的 0.974 缩放。点线从右侧框边连到圆镜 `Lead`。

## 开拍前，卡片只说想拍什么

![先放一个框，再放第二个。下排左边把两次取景对调，右边更换了委托。都还没开吃。](previews/scene10-cookie-props/03-frames.webp)

`desk.Seat1/2` 各接一张 `brief.Back`。`Caption` 画本地化委托，`Icon` 放动作图案和一组 4.58 × 4.591 的取景角。`badges` 在 `Crush`、`Squeeze`、`Stir` 中只开一个，另两种委托用三颗 `grain` 或一颗 `drop`。整张卡都可拖，原卡留图案给孩子核对，框和同一个缩小图案标在所选部位。

拍板前饼干 `Centre` 对准 `teeth.Offer`，旋转 (0.074, −0.298, 0.23)，等比 1.476。相机固定看人偶局部 (−0.187, 16.425, 2.232)，权当停机位。收起圆镜，底片保持空白，快门暂歇。两个框不能占同一处。选择、交换、撤回都只动框和图案。

拍板后按食物经过的先后消耗底片，冲印时按委托编号交片。例如上卡约大肠，下卡约小肠，先洗出来的那张要交给下卡。

## 一口食物怎么走

人偶上沿 `Path1…n` 依次走，五站各有 8、12、12、33、33 个点。先转到人偶局部空间，再分段取 Catmull–Rom 曲线的弧长比例。物理接头依次是 `Swallow/Intake`、`Cardia/FromThroat`、`Gate/Start`、`End/Start`。食物标记浮在剖面上供跟拍，前面三组相邻的路径端点取均值后共用。最后一组绕过侧口凸缘，细管最后三个点 z 改为 3.786、4.084、4.113，细管终点和粗管起点共用 (−7.656, 5.426, 4.113)。

近景把对应放大件的 `Screen` 接到 `loupe.Source`。小肠和大肠各自的 `Vessel` 接 `vessel.Back`。操作图取小肠这段进度 0.52，余物标记在细管行程约 40.46% 处。近景按实际走到的部位切换，提前或落后一站就让圆镜拍下那里的空景。下面的进度用于对齐样片，整段变化都可拍。

**口。** 近景 `bite` 的 `Upper` 下移 2.023，`Lower` 上移 1.852 后放回。`Tongue` 在后半段抬起。`biscuit` 换成几颗 `crumb`，蓝滴表示唾液。手指拖镜头，食物按自己原来的顺序走。

![咬之前还有一整块饼干，合齿后变成一排湿碎块。](previews/scene10-cookie-props/04-bite.webp)

**食道。** 人偶颈部 `Line` 高 25.191。放大件 `push` 两边的 `L1…15`、`R1…15` 从上到下排列。让食团中心从 y = 4.267 移到 −4.157，收缩中心在食团上方 2.374。每段管壁按它离收缩中心的距离 d 向内移 1.926 × exp(−(d / 1.053)²)，同步把横向缩放加到 1 + 0.216 × exp(−(d / 1.053)²)。`Wave` 跟着收缩中心，横线不动。食团经过横线时，人偶标记走到食道曲线约 32.05% 处。

![上排看食团和收缩处先后越过短横线，下排是同一时刻的颈部剖面。](previews/scene10-cookie-props/05-push.webp)

**胃。** `mix.Wall` 收缩，`Pool` 接住碎块和胃液。碎块绕 `Stir` 移动、逐渐变小，最后才从 `Batch` 伸出一小段，送向浅色细管。

![左边还有独立碎块，右边已经搅成糊，少量混合物向出口移动。](previews/scene10-cookie-props/06-stomach.webp)

**小肠与大肠。** 在 `absorb` 里，金点按 `Inside → Through → Blood → Ahead` 经过绒毛剖面。这些点表示可以吸收的营养，这张样片以葡萄糖为例。饼干和碎块都留在消化道里。蓝滴在小肠也会被吸收。第二张委托特意要求继续追着余物走，观察大肠从余物里吸收更多水分。

![上排在小肠，看金点和蓝滴经过肠壁。下排在大肠，水滴离开余物，剩下的部分逐渐成形。](previews/scene10-cookie-props/07-absorb.webp)

`remnant.Core` 沿细管走到 `SideInlet`，带三颗蓝滴一起转弯，沿人偶左边的粗管向上。放大件 `wring` 在 `Entry` 附近接住余物。逐颗将 `drop` 从余物一侧送到 `Through` 和 `Blood`，让余物本身继续往 `Out` 走。每颗水滴的出发位置都要看得见。

![同一小团余物沿浅黄管向左移动，经过粗管侧口，转向上方。三颗水滴也跟着过去。](previews/scene10-cookie-props/08-side.webp)

近景相机清掉移轴，近面 2.12，对准 `loupe.Focus`。眼位沿圆镜局部 +Z 后退 45.3，目标处可见高度 16.927。颈部图瞄准 `PushMark` 的世界位置加 (0, 0.214, 0.173)，眼位差 (−0.647, 1.318, 38.313)，可见高度 9.541。接头图对准人偶局部 (−3.118, 7.672, 3.246)，眼位差 (−1.174, 2.151, 36.723)，可见高度 11.543。垂直视角都是 2 × atan(可见高度 / (2 × 眼距))。

## 快门按早了也要洗出来

![上排洗出一张、两张。下排左边连拍两次金点，右边留了一张给余物里的水。](previews/scene10-cookie-props/09-darkroom.webp)

用按下快门时那一帧的圆镜内容填 `Photo1/2`，一按就用一格。拍错也留下，第二张洗完，余物还要继续走。试摆用这套放大件实拍出底图，再映回底片。字面和照片位的宽高在 `userData.width`、`height`，保留 UV，正面朝局部 +Z。机背 `GroundGlass` 朝局部 −Z，可以另放一份照片。

**把问题钉在原处。** 从肩上拖走 `pin-note`，留下 `Tack`，用 `question.Snapshot` 显示落钉那一格，`Quote` 开始留白。保存部位、那一格的照片和孩子实际输入的文字。第二张只演示回看时的排版。

![在大肠旁留下照片，先空着文字。回看时照片没变，下方出现当时写下的问题。](previews/scene10-cookie-props/10-notes.webp)

**漏拍的花絮。** 收起白框，`gust.Puff` 对准人偶 `Puff`，旋转 (−0.124, 0.282, 0.242)。让风线先出来，记者帽再飞向左上。从原来的帽座加 (−2.354, 6.381, 0.516)，转到 (0.189, 0.056, 0.582)。三格照片分开拍，套用已有[报纸空版](../../public/assets/press/newspaper-en.webp)。和正式采访的三张照片分开保存。

![一口饼干，一阵大嗝，PRESS 帽飞离鸭头。](previews/scene10-cookie-props/11-extra.webp)

**收工采访。** 每次只上一位 `reporter-1/2/3-asking`，图面宽 9.9525，高 13.27，中心 (21.389173, 6.013, 46.23)。可以先回看食道那两道短横线，再请孩子指出食团哪一侧在收紧。

![记者站到右前方，能同时看见快门、底片和放大镜。](previews/scene10-cookie-props/12-report.webp)

## 检查范围

- 68 张套件试摆中最多 48,258 个可见三角面，含背景和套件。沿镜头轴线核对五个目标，另扫 81 个俯仰位置，验证支点重合。五段路径各取 241 点，四个交接处坐标连续。
- 食道放大件取 161 个姿态，最窄处始终跟在食团后方，与食团中心沿 Y 至少相隔 1.91 cm。人偶和圆镜中，食团在横线上下的判断一致。
- 两张委托指向不同部位，有 20 种摆法。按定稿去掉只要求头尾的两种委托顺序，18 组各验 20 种摆法，共 360 次。每组都只有一种交片方式两张全对。
- 1448 × 1086、1180 × 820、1024 × 768、1280 × 720 各拍 20 种双框、3 种空框或单框和 6 组换委托。保持可见选择不变，改掉隐藏进度、底片、目标和飞帽状态，拍板前合计 116 对逐像素一致。
- 在 1180 × 820 下，五处中心最小间距约 90.34 px，两张卡图案上下相隔约 120.33 px。四种尺寸都能分开放下 52 × 52 的触点。实际拖动、答题、问题保存、读档和回放还需要可玩版验证。

## 按需取用

| 道具与清单键 | 宽 × 高 × 深（cm） | 三角面 | 文件（字节） |
| --- | --- | ---: | ---: |
| 底座、衬衣和五个目标 [`cookie-player`](../../public/assets/models/cookie-player.glb) | 26.292 × 26.641 × 7.177 | 2,228 | 251,520 |
| 人偶侧脸与衣领 [`cookie-profile-head`](../../public/assets/models/cookie-profile-head.glb) | 15.258 × 16.431 × 4.539 | 3,232 | 346,404 |
| 牙齿、舌头和咽部入口 [`cookie-teeth`](../../public/assets/models/cookie-teeth.glb) | 6.764 × 3.403 × 1.377 | 1,206 | 44,704 |
| 带刻线的食道 [`cookie-throat`](../../public/assets/models/cookie-throat.glb) | 2.635 × 7.756 × 2.287 | 1,182 | 58,696 |
| 胃与出口 [`cookie-stomach`](../../public/assets/models/cookie-stomach.glb) | 9.715 × 6.621 × 2.11 | 612 | 77,248 |
| 浅黄小肠 [`cookie-small-bowel`](../../public/assets/models/cookie-small-bowel.glb) | 13.793 × 13.806 × 2.531 | 2,660 | 103,896 |
| 紫色大肠和侧口 [`cookie-large-bowel`](../../public/assets/models/cookie-large-bowel.glb) | 18.351 × 14.639 × 3.44 | 2,964 | 141,700 |
| 巧克力饼干 [`cookie-biscuit`](../../public/assets/models/cookie-biscuit.glb) | 2.071 × 2.038 × 0.586 | 1,332 | 73,920 |
| 饼干碎块 [`cookie-crumb`](../../public/assets/models/cookie-crumb.glb) | 1.963 × 1.754 × 1.562 | 88 | 3,700 |
| 营养金点 [`cookie-grain`](../../public/assets/models/cookie-grain.glb) | 1.902 × 2 × 1.902 | 88 | 3,776 |
| 水滴 [`cookie-drop`](../../public/assets/models/cookie-drop.glb) | 1.716 × 2.704 × 1.52 | 136 | 4,704 |
| 带水余物 [`cookie-remnant`](../../public/assets/models/cookie-remnant.glb) | 3.725 × 1.581 × 1.545 | 420 | 11,076 |
| 三本精装书 [`cookie-books`](../../public/assets/models/cookie-books.glb) | 16.165 × 5.667 × 11.293 | 1,530 | 159,516 |
| 鸭记者帽 [`cookie-cap`](../../public/assets/models/cookie-cap.glb) | 11.883 × 4.484 × 9.699 | 1,720 | 135,300 |
| 三脚架与转台 [`cookie-tripod`](../../public/assets/models/cookie-tripod.glb) | 7.863 × 12.113 × 6.148 | 1,008 | 104,236 |
| 皮腔相机和闪光灯 [`cookie-camera`](../../public/assets/models/cookie-camera.glb) | 6.521 × 10.289 × 8.645 | 2,784 | 203,176 |
| 双格底片 [`cookie-film`](../../public/assets/models/cookie-film.glb) | 16.425 × 5.497 × 6.014 | 768 | 104,892 |
| 红快门 [`cookie-shutter`](../../public/assets/models/cookie-shutter.glb) | 8.022 × 5.185 × 7.94 | 1,118 | 85,364 |
| 肩上的问号和图钉 [`cookie-pin-note`](../../public/assets/models/cookie-pin-note.glb) | 3.905 × 4.18 × 1.386 | 688 | 32,128 |
| 右侧共用支架 [`cookie-easel`](../../public/assets/models/cookie-easel.glb) | 12.647 × 18.609 × 8.511 | 638 | 80,580 |
| 放大镜外框 [`cookie-loupe`](../../public/assets/models/cookie-loupe.glb) | 20.611 × 20.593 × 2.586 | 1,824 | 125,296 |
| 委托架 [`cookie-desk`](../../public/assets/models/cookie-desk.glb) | 20.592 × 18.987 × 1.099 | 424 | 77,032 |
| 单张委托 [`cookie-brief`](../../public/assets/models/cookie-brief.glb) | 19.082 × 7.562 × 1.023 | 342 | 57,104 |
| 问题照片与原话卡 [`cookie-question`](../../public/assets/models/cookie-question.glb) | 14.517 × 8.915 × 0.601 | 200 | 67,260 |
| 小肠放大件 [`cookie-absorb`](../../public/assets/models/cookie-absorb.glb) | 15.096 × 3.95 × 1.915 | 1,888 | 99,060 |
| 红色血管 [`cookie-vessel`](../../public/assets/models/cookie-vessel.glb) | 12.611 × 2.954 × 0.995 | 960 | 25,108 |
| 暗绿布景 [`cookie-velour`](../../public/assets/models/cookie-velour.glb) | 85.087 × 41.008 × 0.206 | 14 | 105,768 |
| 口腔放大件 [`cookie-bite`](../../public/assets/models/cookie-bite.glb) | 15.832 × 15.832 × 2.913 | 2,196 | 84,776 |
| 食道放大件 [`cookie-push`](../../public/assets/models/cookie-push.glb) | 11.722 × 15.083 × 2.098 | 2,556 | 164,072 |
| 胃放大件 [`cookie-mix`](../../public/assets/models/cookie-mix.glb) | 15.239 × 13.55 × 2.484 | 1,184 | 98,508 |
| 大肠放大件 [`cookie-wring`](../../public/assets/models/cookie-wring.glb) | 16.021 × 2.666 × 2.185 | 1,242 | 59,668 |
| 大嗝的风线和星星 [`cookie-gust`](../../public/assets/models/cookie-gust.glb) | 14.205 × 7.362 × 2.116 | 724 | 19,648 |
| 三种动作徽记 [`cookie-badges`](../../public/assets/models/cookie-badges.glb) | 3.435 × 3.026 × 0.89 | 804 | 30,456 |
| 合计 33 件 | | 40,760 | 3,040,292 |
