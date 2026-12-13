# 11 替身特技日 · 胡子先到

> 这是早期跑道版的设计存档。八关版的场景、操作和实拍画面见[替身特技日](../plan/stunt-double-day.md)。

![木偶后脚压实白线旁的跑道，前鞋抬起。胸箱右边只剩一个空孔，绿插头垂在它下方。](previews/scene11-stunt-props/01-play.webp)

[玩法定稿](../concept/stunt-double-day/README.md) · [模型边界](stunt-double-day.md) · [清单](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/manifest.json) · [课程 H01、H03、I04](../curriculum/P4-objectives.csv)

**先看绿绳，再看白杆。** 排练时绿绳一收，两根白杆张开，红鞋蹬地。导演在小幕布后动过一个接头。让木偶再试一次，孩子要指出该查哪个机关，再押一张最先出问题的特写。

![两只鞋都回到跑道，红幕盖住所有接头。场记板立起，三张照片依次拍风箱、泵、鞋。](previews/scene11-stunt-props/02-prediction.webp)

图为独立 3D 试摆。按 [Art.model 和 Art.texture](../../src/kit/assets.ts) 进入 11 时再加载。22 个模型和 6 张可换照片共 **3,088,436 字节**。手臂、腿、鞋、相纸各加载一份再克隆。复用套件的鸭、场记板、桌面、02 的 `blackout-stage` 和记者。模型不带灯、答案或计分状态。

## 先把木偶装起来

单位 cm，+Y 向上，+Z 朝观众，角度用弧度，左右按观众视角。模型原点在底部。表内箭头左边是零件上的点，右边是接收点。先定姿态和缩放，再让两个点在同一坐标系重合。每次从对应零件查找节点，例如鞋和白木架各有自己的 `Upper`。

| 模型 | 挂接 | 动作 |
| --- | --- | --- |
| 胸箱 | `Centre` → 躯干中心 | `Torso` 的原点就是胸箱中心。五个机关的 `Mount` 分别接 `AirMount`、`FoodMount`、`PumpMount`、`FrameMount`、`ReelMount`。 |
| 脸、围巾、胡子 | `NeckPin` → `Neck`，`Tie` → `ScarfSeat`，`Glue` → 头部 `Moustache` | 转 `Head`，眉、眼和嘴分别可动。游玩隐藏 `Sweat`。两条巾尾可以分开摆。 |
| 两臂 | `Shoulder` → `ShoulderL/R` | `Shoulder → Elbow → Wrist`，两段长 5.8、5.71，骨段朝局部 −Y。 |
| 两腿、两鞋 | `Hip` → `HipL/R`，`AnkleSeat` → `Ankle` | `Hip → Knee → Ankle`，两段长 5.903、6.27，朝局部 −Y。先解膝，再抵消脚踝的世界旋转摆鞋。鞋尖朝 +X，平放时踝高 3.558。 |
| 小红幕 | `Rail` → `Drape` | 游玩整件隐藏。预测让 `Hem.scale.y = 1`，显示 `Badge`。揭幕缩到 0.094，收起徽章。 |
| 帽、箱子、红垫 | 鸭脚 → 箱顶 `Deck`，帽的 `HatSeat` → 鸭局部 (2.54, 15.525, 0) | 箱高 7.69。爬台阶时再取一个箱子。落垫时从 `Landing` 读当前高度，压缩 `Cushion` 后再读。 |

## 从插头到起跳

![从左上到右下，勾住握把、提起转向、铜针缩回、松手扣住。](previews/scene11-stunt-props/03-dock.webp)

1. **选孔。** 从左到右依次是白木架 `Frame`、蓝风箱 `Air`、黄早餐仓 `Food`、红泵 `Pump`、绿线轮 `Reel`。各有 `Socket*`、`Seated*`、`Collar*`。接好时显示圆帽，空孔时改显彩圈。本图只松开绿线。换色时克隆插头材质，线由机关的 `Hose` 画到插头的 `Cable`。
2. **提起。** 抓住 `Grip`。图中它在胸箱局部 (5.881, −9.514, 8.763)，插头的 XYZ 转角为 (0.008, 0.022, −0.343)。绿孔中心在 (6.752, −4.966, 4.609)。保留按下时的指尖偏移。绿线从线轮的 `Hose` 出来，依次过 (9.496, −1.917, 4.892)、(10.119, −5.989, 5.763)、(9.539, −11.862, 7.632)、(7.256, −12.377, 8.271)、(5.719, −11.617, 8.619)，接到 `Cable`。试摆线半径 0.309。
3. **扣入。** 把握把提到孔前 (孔 X, −4.966, 9.381)，让铜针局部 +Y 转向胸箱 −Z。插头 XYZ 转角归到 (−π/2, 0, 0)，再沿 −Z 推至握把 Z = 5.939。`Collar` 贴住孔沿时，`Plunger.scale.y` 从 1 收至 0.24。让 `s` 为插头肩部 `Collar` 比孔中心靠前的距离，轴向推进时用 `min(1, (s + 0.2278) / 1.52)`。铜针尖 `Tip` 与孔底仍隔 0.0592。松手切回对应的圆帽。
4. **起跳。** 按 `Touch`，`Press` 沿 Y 下移最多 0.969，再弹回。`Legend` 是贴在弧面上的空白网格，试摆给它换上透明底的 JUMP!。引导箭头只在学接线时画。起跳键与插头分开操作。

## 同一双鞋，两个故障

![左列线轮松，白杆不张开。中列线已拉紧，木架断开。右列接好再收线，白杆张开，右鞋离地。](previews/scene11-stunt-props/04-together.webp)

从 `TakeUp` 到 `Pull` 另画一段传力线。左列让线下垂，右端绿孔空着。中列收紧线，左端白孔空着，`Catch` 沿 Z 退出 0.312，白杆停在原处。右列才同时驱动白杆与红鞋。`Spool` 绕 X 转，白杆在同一个 `Hinge` 下绕 Z 转，上下杆角度从 −0.3585、+0.3585 变成 −0.1035、+0.1035。预测时不给空孔特效。

**防止看影子猜答案。** 红幕盖好后，关掉圆帽和彩圈子网格的 `castShadow`，保留幕和机关。固定其余姿势，比较全接、逐个拔掉、全拔这七种状态。1448 × 1086、1232 × 924、1180 × 820、1024 × 768 逐档对照，幕前七张图的 RGB 完全相同。揭幕后，最小画幅下五个孔各自有 757–807 个像素发生明显变化（孔中心半径 0.027 倍画面高度内，任一通道相差至少 20）。全拔只作遮挡校验。

![上排是风箱打开、合拢与早餐仓。下排是交换后的氧气标记、送往手臂的小珠和鞋底白边。](previews/scene11-stunt-props/05-flow.webp)

- **早餐仓。** 转 `Grinder`，让 `Biscuit` 逐渐变小，露出 `Crumbs`。用小标记 `Nutrient` 从 `Absorption` 跟到 `NutrientIn`。整块饼干留在仓里。
- **风箱。** 沿 X 拉 `Handle`。设 `k = Pleats.scale.x`，取 0.616–1.042，手柄局部 X = −2.111 + 4.111k。空气从 `Horn` 进出。放大交换过程时，另跟一颗氧气标记从 `Exchange` 到 `OxygenIn`，不要把气路和循环管连成一根管。
- **红泵。** `Piston` 沿 X 走 −1.137 至 1.118。用 `stunt-pump.userData.loop` 建闭合的 centripetal Catmull–Rom 曲线，按弧长取点。坐标属于 `Circuit`。三个 `Bead*` 取各自的 `phase` 加本拍进度，绕一圈回到 0，再沿局部 Z 加各自的 `front`。跟拍到 `ToArm`、手臂 `ArmIn`，也可接 `ToReel`。风箱与泵各有节奏。

## 跑道、跳跃和落垫

![爬上箱子，按键，越过奶油派，双脚落垫再鞠躬。](previews/scene11-stunt-props/06-jump.webp)

跑道 `Marks` 高 2.512，`Track` 沿 X 移动，白线间距 4.444。爬高时在跑道上另放一个 0.768 倍的箱子，箱顶和右鞋底都高 8.41792。跳跃时撤掉台阶。着地后让 `Cushion.scale.y` 从 1 变为 0.61，两只脚底一起从 4.282575 降到 3.055411。保持鞋底平，屈膝鞠躬。

<details>
<summary>一条越过派的试摆路线</summary>

以 `O = (−8.850975, 0, 24)` 为跑道参照点。用 `t` 表示离地到接触软垫的进度，从 0 到 1。下表各行在两端间线性插值，再叠加表中位移。局部坐标轴平行于世界坐标轴，`s = sin(πt)`。

| 点 | 起点 | 终点 | 额外位移 |
| --- | --- | --- | --- |
| 移动原点相对 O | (0, 0, 0) | (35.388227, 1.770575, 0) | (0, 52.856t(1−t), 0) |
| 胸箱中心相对移动原点 | (0, 20.94, 0) | (0, 21.561, 0) | 无 |
| 左踝相对移动原点 | (−12.332, 6.07, 0.523) | (−3.758, 6.07, 2.424) | (2.411s, 3.362s, 0) |
| 右踝相对移动原点 | (11.021, 11.802, −1.292) | (1.525, 6.07, −2.394) | 无 |

胸箱 XYZ 转角从 (0.049, 0.067, −0.117) 变到 (0.049, 0.067, 0.036)。鞋的世界 Y 转角保持 −0.214，左鞋 Z 取 −0.337s，右鞋 Z 取 0.304(1−t)。触垫后才压垫。

用两只鞋和整只派的实际三角面量距，腾空段等间隔测了 241 个位置，最近 1.6625 cm。按上式，鞋上任一点对 t 的位移变化率小于 95 cm（计入绕脚踝旋转）。到最近采样点最多跨 1/480，扣掉 95/480 仍剩 1.46 cm 以上。压垫段再测 41 个位置，最近约 1.1553 cm。这组数只验证上面的路线，改变起跳点或垫子位置后需重测。

</details>

![木偶坐在跑道上的软垫，胡子飞出去，最后扣在鸭嘴上。](previews/scene11-stunt-props/07-miss.webp)

失误时在跑道上复用缩小的垫子。把胡子从 `Moustache` 摘下来。鸭子绕 Y 转到 π + 0.573。胡子 `Glue` 飞到鸭局部 (8.41, 11.058, −1.239)，胡子的世界 XYZ 转角 (0.144, −0.521, −0.019)，倍率 1.037。木偶仍坐着，奶油和樱桃都留在盘里。

## 换一条，再采访

![左边换成线轮、木架、早餐仓三张照片。右边揭幕后把问号留给木架，记者从右侧进场。](previews/scene11-stunt-props/08-report.webp)

相纸用同一份 `stunt-photo`，替换 `Print` 的材质。六张照片都用这批模型另设机位渲染，560 × 400，sRGB，UV 上沿为 v = 1。用 `Art.texture` 的默认朝向即可。三张同尺寸，无选中态，按拍次换内容和次序。拍完后把 `Badge` 交给孩子，吸到某个机关的 `Mark`，记录他提出的问题。采访时再放入已有记者。

| 试拍特写 | 可换的另一组 |
| --- | --- |
| [风箱 · stunt-proof-air](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-air.webp) | [线轮 · stunt-proof-reel](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-reel.webp) |
| [红泵 · stunt-proof-pump](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-pump.webp) | [白杆 · stunt-proof-frame](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-frame.webp) |
| [红鞋 · stunt-proof-shoe](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-shoe.webp) | [早餐仓 · stunt-proof-food](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/props/stunt-proof-food.webp) |

## 复现两张主图

**机位。** [Stage.reframe](../../src/kit/stage.ts) 取相机 (16, 92, 238)，旋转归零，朝 −Z，zoom 1，近远面 100 / 1200，图层 0–3。`centreX = 0`，`centreY = 8.051`，`h = max(62.4, 83.2 / aspect)`，`w = h × aspect`。1448 × 1086 的垂直视场角 14.93691°，`setViewOffset(w, h, -16, 83.949, w, h)`。跳跃分镜有拉远。

**共用摆位。** 下表以 O = (−8.850975, 0, 24) 为参照点。 `blackout-stage` 沿 X 移 2，隐藏 `ExitAlcove`。篷景放 (0.94, 0, 0.091)。跑道、派、落垫均在 Y = 0、Z = 24，X 分别为 −17.566975、12.573303、26.537252。导演箱 (24.09964, 0, 6.22)，鸭子缩放为 0.689 倍，绕 Y 转 π + 0.323，脚底高 7.69。帽子按世界尺寸挂，根绕 Z 转 0.068。

| 摆位 | 游玩 | 预测 |
| --- | --- | --- |
| 胸箱中心（世界） | (−8.850975, 20.94, 24) | 同左 |
| 胸箱 XYZ 转角 | (0.049, 0.067, −0.117) | (0.049, 0.067, −0.032) |
| `Head` 局部 XYZ 转角 | (0.039, 0.374, 0.142) | (0.039, 0.35, 0.142) |
| 左、右手腕（胸箱局部） | (−18.639, −2.829, 1.044)、(17.121, 6.794, 1.033) | (−11.556, −5.544, 1.825)、(16.062, 2.458, 2.149) |
| 左、右踝（相对 O） | (−12.332, 6.07, 0.523)、(11.021, 11.802, −1.292) | (−7.745, 6.07, 1.703)、(4.246, 6.07, −1.587) |
| 左、右鞋的世界 Z 转角 | 0、0.304 | 0、0 |
| 场记板根（世界） | (−22.84337, 0.395, 40.421)，倍率 0.516 | (−22.40611, −0.52821, 41.266)，倍率 0.592 |
| 场记板 XYZ 转角 | (π/2, 0, π−0.252)，闭合 | (−0.176, 0.12, 0)，上臂绕 Z 抬起 0.373 |

两鞋世界 Y 转角均为 −0.214。用两段长度解关节。设从髋到踝的世界向量为 d，膝朝 (−d.y, d.x, 0) 弯。肩到腕取反向解肘。后脚、预测时两只鞋底都在 2.512，抬起的鞋底高 7.742。游玩时按钮在 (−3.18659, 0, 40.32)。预测时三张相纸放在 Y = 0、Z = 42.009，X 依次为 −7.64491、3.48375、14.61242，绕 Y 分别转 −0.049、0.02、0.08。采访时记者在 (30.33106, 0, 39.12)，高 13.4。

<details>
<summary>灯光和曝光（合成时的值）</summary>

关掉套件默认轮廓灯和灯车。背景 #060706，桌面 #ad8462，粗糙度 0.331。篷景不投影也不接影，除灯泡外的材质线性颜色乘 0.522。半球 #8cbae0 / #3a2c24，强度 0.158。方向光 #ffce8a，强度 0.681，(−83, 111, 26) → (0, 14, 18)。PCF 阴影 2048²，左右 ±62，上下 ±50，近远 4 / 325，bias −0.000212，normalBias 0.034，radius 3.138。

| 聚光位置 → 目标 | 颜色 | 强度 | 距离 | 半角 / penumbra |
| --- | --- | ---: | ---: | --- |
| (23, 47, 2) → (12, 19, 23) | #ffae52 | 4.851 | 84 | 0.792 / 0.83 |
| (−27, 36, 7) → (−9, 22, 21) | #ffb967 | 3.823 | 67 | 0.784 / 0.83 |
| (36, 27, 58) → (19, 14, 21) | #ffce74 | 0.387 | 66 | 1.073 / 0.83 |
| (7, 17, 24) → (7, 46, −3) | #81baf0 | 1.793 | 77 | 0.929 / 0.83 |
| (−12, 33, 49) → (−8, 21, 25) | #ffd7a2 | 1.004 | 31 | 0.624 / 0.83 |
| (−36, 47, 38) → (−9, 19, 24) | #ffddac | 1.863 | 58 | 0.574 / 0.481 |
| (28, 31, 43) → (19, 8, 20) | #ffe4af | 1.112 | 47 | 0.721 / 0.626 |

聚光 decay 均为 0。只有第六盏聚光投影，1536²，近远 2 / 58，bias −0.000103，normalBias 0.031，radius 3.91。脚下及道具底部再贴接触阴影。环境用 `RoomEnvironment` 生成 PMREM（σ = 0.04），强度 0.141。ACES Filmic 曝光 1.031，Bloom 强度 / 半径 / 阈值 0.101 / 0.4 / 1.077。注意套件的 `Stage.render` 会重设灯色、台面色和 Bloom 强度。

</details>

## 交付清单

| 道具与清单键 | 宽 × 高 × 深（cm） | 三角面 | 文件（字节） |
| --- | --- | ---: | ---: |
| 五孔胸箱 [`stunt-chest`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-chest.glb) | 20.901 × 15.83 × 8.688 | 3,192 | 281,376 |
| 蓝风箱与喇叭 [`stunt-air`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-air.glb) | 6.932 × 3.704 × 3.704 | 1,504 | 129,300 |
| 早餐仓 [`stunt-food`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-food.glb) | 3.226 × 5.233 × 3.226 | 1,442 | 66,720 |
| 红泵与小珠 [`stunt-pump`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-pump.glb) | 7.59 × 4.745 × 2.136 | 1,190 | 107,624 |
| 白木架 [`stunt-frame`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-frame.glb) | 5.495 × 4.251 × 1.83 | 688 | 83,032 |
| 绿线轮 [`stunt-reel`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-reel.glb) | 6.651 × 3.061 × 3.077 | 1,576 | 109,904 |
| 伸缩插头 [`stunt-plug`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-plug.glb) | 2.252 × 4.044 × 2.252 | 654 | 44,348 |
| 小红幕与问号 [`stunt-curtain`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-curtain.glb) | 21.244 × 4.645 × 1.472 | 2,490 | 133,744 |
| 木头脸与星盔 [`stunt-head`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-head.glb) | 9.624 × 10.353 × 10.057 | 2,894 | 349,280 |
| 卷胡子 [`stunt-whiskers`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-whiskers.glb) | 7.008 × 1.706 × 1.633 | 504 | 11,552 |
| 双尾围巾 [`stunt-scarf`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-scarf.glb) | 22.371 × 5.912 × 5.696 | 1,198 | 94,512 |
| 手臂与拳头 [`stunt-arm`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-arm.glb) | 3.131 × 14.399 × 3.024 | 892 | 85,244 |
| 髋、膝、踝 [`stunt-leg`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-leg.glb) | 2.93 × 14.852 × 3.235 | 820 | 81,836 |
| 红鞋 [`stunt-shoe`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-shoe.glb) | 7.141 × 3.082 × 3.597 | 834 | 188,640 |
| 跑道与白线 [`stunt-runway`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-runway.glb) | 36.62 × 2.555 × 11.861 | 672 | 162,324 |
| 樱桃奶油派 [`stunt-pie`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-pie.glb) | 14.267 × 11.674 × 14.328 | 4,710 | 249,148 |
| 落地软垫 [`stunt-pad`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-pad.glb) | 13.224 × 4.283 × 13.736 | 2,104 | 177,928 |
| 导演箱与台阶 [`stunt-crate`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-crate.glb) | 11.696 × 7.69 × 9.526 | 618 | 114,104 |
| 导演帽 [`stunt-cap`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-cap.glb) | 7.134 × 2.716 × 6.499 | 771 | 70,436 |
| 起跳按钮 [`stunt-button`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-button.glb) | 10.893 × 4.931 × 10.948 | 1,440 | 172,700 |
| 空白相纸与背撑 [`stunt-photo`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-photo.glb) | 10.337 × 7.113 × 5.231 | 106 | 32,852 |
| 马戏篷布景 [`stunt-tent`](https://github.com/gxcsoccer/one-more-take/blob/24f88812e48a159c95784446ec7ec5d8a2547843/public/assets/models/stunt-tent.glb) | 78.981 × 32.493 × 1.551 | 1,849 | 120,892 |
| 合计 22 件 | | 32,148 | 2,867,496 |

模型共 2,867,496 字节，六张特写共 220,940 字节。所有 GLB 都以厘米为单位，贴图内嵌，最长边 256 px。glTF Validator 零错误、零警告。47 张试摆的可见几何最高 48,810 三角面，含复用的套件道具和背景。以上数值来自独立试摆，11 还需接入玩法后再测手势、反应时间和真机帧率。
