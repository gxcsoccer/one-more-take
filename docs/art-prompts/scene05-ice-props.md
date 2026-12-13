# 05 冰雕快递 · 陛下，您的王冠在往下滑

> 旧版美术记录。现在的第 05 场是[冰鸭大救援](../plan/ice-duck-rescue.md)。

![冰鸭驶离冷站，盘温 16°C。金属板仍在车下，手边的木样板刚抬起。](previews/scene05-ice-props/01-play.webp)

[玩法定稿](../concept/ice-sculpture-delivery/README.md) · [机位和试算](ice-sculpture-delivery.md) · [清单](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/manifest.json) · [T03、T07、I01、I04](../curriculum/P4-objectives.csv)

**把木样板推上去，赶快经过热站。** 第一趟可以看盘温补救。下一趟把两站对调，车下的衬板、王冠和计时灯都不给提示。给两站各选一块板，把红把手拨向要停下来盖章的那一站。两次可以选同一种板。

![两站都刷了绿漆。第一站 38°C，第二站 4°C，盘温 20°C。罩住冰鸭，红把手居中。](previews/scene05-ice-props/02-prediction.webp)

独立 3D 试摆，尚未接入关卡。进入 05 时再通过 [Art.model](../../src/kit/assets.ts) 取所需模型。22 个 GLB 共 **4,308,544 字节**，贴图内嵌。桌面、场记板、02 的 `blackout-stage` 和记者沿用现有资源。空车支座和接扣可等到排练再取。预览图放在文档目录，游戏无需加载。

## 复现试摆

两张主图共用 [Stage.reframe](../../src/kit/stage.ts) 的移轴相机。单位 cm，+Y 朝上，+Z 朝观众，角度用弧度。对齐时先定姿态与缩放，再用模型上指定挂点的父空间坐标做平移。装好后再转动子件。挂点从对应实例内查，左右按观众视角。

```ts
stage.reframe(aspect => ({
  pos: new THREE.Vector3(5, 80, 218),
  width: Math.max(83.2, 62.4 * aspect),
  height: Math.max(62.4, 83.2 / aspect),
  centreX: 0,
  centreY: 8.11,
}))
```

- 1448 × 1086 时相机零旋转，近远面 100、1200，垂直视角 16.28964°，视口偏移 (−5, 71.89)，图层掩码 15。保留移轴，别再调 `lookAt`。关掉套件鸭子和聚光灯。底景放在 (0, 0, −10.46)，隐藏 `ExitAlcove`。`ice-palace` 放在 (0, 0, −7.97)，先藏 `RedCarpet`。
- 背景 #060706。桌面顶面颜色 #99734d、粗糙度 0.307。套件环境反射强度 0.156，ACES 曝光 1.064。Bloom 强度 0.082、半径 0.4、阈值 1.26。车、台、手柄和鸭脚下加软接触阴影。
- 半球光天色 #8cbae0、地色 #3a2c24、强度 0.213。主平行光 #ffcca0，从 (−60, 119, 89) 照向 (0, 14, 18)，强度 0.927。阴影 2048²，水平 ±62，垂直 ±50，近远 4、325，bias −0.000082，normalBias 0.037，radius 2.921。下表五盏补光均为零衰减、无投影的聚光灯。

| 色值 | 位置 | 照向 | 强度 | 半角 | 羽化 | 距离 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| #cef5ff | 45, 56, 31 | 0, 19, 14 | 1.73 | 0.468 | 0.79 | 135 |
| #ffcf83 | −24, 48, −10 | 0, 20, 14 | 2.313 | 0.674 | 0.853 | 115 |
| #ffb05a | 29, 42, 2 | 12, 18, 14 | 2.392 | 0.77 | 0.825 | 77 |
| #ffc06b | −26, 31, 2 | −19, 13, 14 | 1.346 | 0.73 | 0.85 | 64 |
| #ffe4c2 | −16, 47, 76 | 0, 4, 35 | 1.188 | 0.748 | 0.862 | 132 |

## 先装轨道，再装车

轨道与车各用独立父组。下面的坐标都是模型加载后外层组的位置。用挂点时取表里的对齐关系即可，别再加一次底部偏移。

| 模型 | 主图位置或对齐关系 |
| --- | --- |
| `ice-rail` | (0, 0, 14.326)。两轨在局部 Z = ±7.746，轨顶 Y = 0.876 |
| `ice-station` × 2 | (−26.279879, 0, 14.326) 和 (26.040121, 0, 14.326)。管排已后移 14.05 |
| `ice-platform` × 2 | 每个 `Street` 对齐同站 `Siding`，即根高 0.396。`Contact` 高 2.006 |
| `ice-signal` | `Centre` 对齐 (26.260917, 30.061, 14)。从左到右 `Lamp1…3`，操作图只亮前两盏 |
| 车组 | (−0.119879, 0, 14.326)，沿 X 走。以下各行使用车组局部坐标 |
| `ice-carriage` | `Travel` 对齐组原点，根高 0.876。操作时藏 `Shutter`。四轮轴高 3.041，轮半径 2.165 |
| `ice-liner-*` | 整块板的 `Sole` 对齐车的 `Liner`，即 (0, 2.006, 0)。顶面高 5.165。操作图是 `steel` |
| `ice-tray` | `Deck` 对齐车的 `Deck`，根高 5.0515，盘面高 8.555 |
| `ice-cloche` | `Lid` 对齐盘的 `GlassSeat`，根高 8.72。起罩时整件沿 +Y 提离 |
| `ice-queen` | `Soles` 对齐盘的 `Sculpture` (−0.31, 8.555, 0)，统一缩放 1.108，绕 Y 转 −0.236 |
| `ice-crown` | 挂在女王的 `CrownPivot` 下，局部位置 (0, 2.77, 0)，局部缩放 0.946。操作图让挂点绕 Z 转 −0.188 |
| `ice-puddle` | (−0.31, 8.557, 0)，同女王朝向和缩放。常态藏 `LastChip` |
| `ice-veil` | 预测时 `Trolley` 对齐车组原点，根高 8.591537，露出顶部金钮 |
| `ice-stamp` | 盖章后 `Pin` 对齐 (7.321, 6.618, 8.857)。只亮相应的 `One` 或 `Two`，章跟车走 |

前轮 `WheelLNear`、`WheelRNear` 按位移 Δx 局部绕 Z 转 −Δx / 2.165，背面的 `WheelLFar`、`WheelRFar` 用相反符号。以原始四元数为起点。板宽 12.772、高 3.159、深 12.3，车轮留在凸条两侧，轮缘与站台横向隔开约 1.72。车停在站中心时板底与凸条相贴。离站后再换板，车轮、罩内空气和灯光在各次比较中保持一致。

![抽掉车身看金属板和木板怎样压住站台凸条。装回车身，金属板这趟只滑过，木板这趟已在第一站盖章。](previews/scene05-ice-props/04-contact.webp)

## 两次选板，一次盖章

每站各用一套管排和站台，先克隆材质再改色。`StationPaint`、`TubeMetal` 依次取冷站 #116297、#e2f4ff，热站 #bd1516、#ff8945，预测两站都用 #0e6559、#ffb359。4°C 只见液态 `Dew` 和 `PadDew`，车身靠近先藏台面的水珠。38°C 只见铜管反光。预测时两边都收起水珠。`Tally` 下的 `One`、`Two` 二选一，跟站序走。

`StationReadout` 和 `TrayReadout` 的子网格留有 UV。用运行时的 `canvasTexture` 写站温和**托盘温度**。宽高依挂点的 `userData.width / height`，米色 #fff1cd 底、深褐 #1a0c09 字，读数四舍五入到整数。冰正在融化的部分按 0°C 处理。

| 手边的物件 | 操作 | 预测 |
| --- | --- | --- |
| `ice-console` | (−2.536922, 0, 39.621)，藏 `Tally` | 左右 X 各为 −11.385572、13.180068，Y = 0，Z = 39.12。根 X 缩放 17.122 / 24.77，`Rake` 的 Y 缩放 0.872。分别亮一杠、两杠 |
| `SlotL` / `SlotR` | 各放一份衬板副本，局部 Z 为 0.121、1.548 | 未选 0.383，按下 0.117。只显示已选侧的 `SelectedL` 或 `SelectedR` |
| `ice-brake` | (15.578864, 0, 38.39)，`Lever` 绕 Z 转 −0.333 | (0.928899, 0, 40.5)。0 待选，+0.333 停第一站，−0.333 停第二站 |
| 套件场记板 | (−25.100248, 0.413, 40.403)，XYZ 转角 (π/2, 0, π−0.252)，缩放 0.54，合板空白面朝上 | (−25.100248, −0.433105, 40.403)，转角 (−0.176, 0.178, 0)，缩放 0.487，抬臂 0.373，显示 ACTION! |

样板相对槽口绕 X 转 π/2，局部缩放 (10.756 / 12.772, 1.822 / 3.159, 5.18 / 12.3)，只改 Z 行程。左金属右木，可交换。车底实板保持原尺寸。操作图用一个短白箭头从提起的木板指向车底，吸附就收起。预测时去掉箭头，两个调度台分别保存选择，允许重复。整块样板与 `StopBall` 可点按。主图的五个中心依次约为 (373, 901)、(545, 901)、(901, 901)、(1073, 901)、(724, 865)。1180 × 820 下最近约 130 px。拨杆从左到右试了 31 个角度，离台边至少 0.20 cm。

![上排冷站从左换到右，孩子跟着改选板和把手方向。下排两站都选金属，以及打板后收起盘温的状态。](previews/scene05-ice-props/03-route.webp)

**先封住结果，再改内部状态。** 显示罩衣和 `Shutter`，保留 `BellHandle`，隐藏 `Dome`、冰鸭、王冠、水窝、整块实板、印章和三盏灯。站温一直可读。打板前显示 20°C，退回起点时藏 `TrayReadout`，过程音效也停掉。终点重新显示冰鸭和读数，回放找第一次歪冠。透明件克隆材质，关闭写深度和投影，冰与水按 renderOrder 3、玻璃按 8 绘制。控制台的勾只反映玩家自己的选择。

## 同样是 8°C，怎么有一顶王冠滑了

![上排两块牌都显示 8°C。左边王冠在头上，右边前脚已化小。下排是换序后保住王冠的 7°C，和开罩后从王冠下探出的鸭嘴。](previews/scene05-ice-props/07-ending.webp)

上排两趟的**站序不同**。左边先 4°C 后 38°C，第一站金属停、第二站木板过，终温 7.89°C。右边先 38°C 后 4°C，两站都用金属，第二站才停。终温降回 8.06°C 时，早先融掉的冰已经回不来了。两块牌都显示 8°C。要单独看第一块板的作用，比较右上与左下，保持先热后冷、第二站金属停车，只把第一块换成木板。

| 20°C 出发 | 先后两板 | 盖章 | 出第一站 | 出第二站 | 红毯尽头 | 冰累计吸热 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 4 → 38 | 金属、木 | 一 | 8.27 | 9.26 | 7.89 | 2.578，保住 |
| 38 → 4 | 金属、金属 | 二 | 24.28 | 9.46 | 8.06 | 3.070，滑落 |
| 38 → 4 | 木、金属 | 二 | 20.31 | 8.35 | 7.12 | 2.686，保住 |

沿用定稿试算，站温 S，盘温 T。每拍变化率为 `k(S−T)−0.02T`，累计给冰的热量是 `0.02T` 对时间的积分。金属 k = 0.30，木板 0.04，离站 0。滑过 1 拍、盖章 4 拍、红毯 8 拍。超过 2.88 才失去支撑，按连续读数算，别把牌面的整数代回去。表中两种站序的 16 种安排用解析解和每拍一万步各算一次，每种站序各一解。先热后冷起温改到 22°C 就无解。这些系数只用于道具。操作主图来自另一趟排练，金属板在 4°C 只滑过一拍，20 降到 15.55，显示 16。

![脚边水窝先长大，再失去支撑。下排从仰头看王冠，到往前倾，最后提罩只看见王冠下的鸭嘴。](previews/scene05-ice-props/06-support.webp)

- 水窝跟累计吸热走。`Toe` 先长，`Heel` 后长，`Runoff` 最后连成一片。试摆用外观进度 w，仅改 X、Z 缩放，依次为 `min(1, 0.276+w)`、`max(0.001, w−0.082)`、`w`。开局可先隐藏，操作图 w = 0.367。降温只能让水窝长慢些。
- 王冠轻晃和**失去支撑**分开。滑落回放用 t 从 0 到 1，`FrontIce.scale.y = 1−0.444t`，`Bow.rotation.z = −0.127t`，`CrownPivot.rotation.z = −0.031−0.281t`。`RearIce` 不动。`GazeNear`、`GazeFar` 改为向下看，`Drop` 从嘴尖掉下。罩内停在初歪。按导出的网格取 241 个姿势，最低点都在盘面，最大归一化椭圆半径 0.980。每隔 12 个姿势再测三角网格，21 次与玻璃的最小间隙约 0.187 cm。
- 到终点撤站、调度台和信号，显出 `RedCarpet`，轨道和车组一起抬高 0.048。失败时先提罩，再切近景。藏女王、显 `LastChip`，水窝铺开。车内新建父组 (0.338, 8.571, 0)，绕 Y 转 −0.152。把 `Bill` 和王冠各复制一份到里面。鸭嘴 (2.081, 0.997, 0.327)，转角 (0, −0.296, 0.029)，缩放 1.547，藏 `Drop`。王冠 (0, 1.571, 0)，转角 (0.042, 0.281, 0.137)，缩放 1.249。镜头看向车内 (0, 10.922, 0)，相机相对它偏 (19, 13, 64)，目标处视高 23.511。

## 同一只鸭子，只换衬板

![左上是试车前的完整车身。移开车壳和鸭子看接触面，依次为直槽金属、波纹木材、同心圈塑料、封闭空气夹层和人字纹橡胶。](previews/scene05-ice-props/05-materials.webp)

五块板用同一组顶点，纹样和螺钉只画在表面。蓝绿色板的封边和圆圈代表密封的静止空气层。孩子提出问题后再锁住相同的冰鸭、托盘、站温、起温、车速、路线、停靠时长和板尺寸。并排看同一时刻的盘温与水窝。图中只比较外形与接触，另外三种材料没有预设快慢、系数或胜负。

## 空车接力

![先挂箭头，再把盘扣到一起。上排 38 与 4 变成 29 与 13，再同为 21。下排换边重挂，终点仍能看原来押的方向。](previews/scene05-ice-props/08-relay.webp)

撤轨道、车身、站台和冰。`ice-relay` 两份，Z = 22.217，X = −0.119879 ±18.076，各把 `ice-tray.Deck` 对准支座的 `Tray`。`Token` 下只显 `Arrow` 或 `Equal`。箭头默认向上，绕 Z 转 π 朝下。不变用两横。两边独立选，保留原判断到回放。

把支座移至 X = −0.119879 ±15.91，`ice-latch.Trolley` 放在两者正中、Y = 0，接扣 `Bridge` 高 8.53，两端恰好贴住盘沿。扣好才开表。两盘热容量相同，忽略对外传热，一边失去多少另一边就得到多少，38°C 和 4°C 最终都是 21°C。图中 29°C、13°C 是中途一帧。上排终点切到同温后的变化方向，下排终点保留孩子先前的箭头。交换托盘后重挂，不能按左右位置自动填。

## 门开以后再采访

![记者站在右边，木板还在车下，通行章留在盘温旁边。](previews/scene05-ice-props/09-report.webp)

复用 `reporter-1-asking`，高 13.4，脚点 (27.649656, 0, 38.45)，1448 × 1086 中约 (1290, 982)。采访时拿同一时刻的两张照片比较。若车速和材料都改过，两项都指出来，让孩子再选一次。

## 交付清单

47 个试摆镜头中最多可见 43,611 个三角面，包含底景、重复件和场记板。1448 × 1086、1180 × 820、1024 × 768、1280 × 720 各比较六张封罩画面，保持玩家选择不变，更换内部衬板、盘温、水窝、王冠、灯数和章，组内像素差均为零。换站温只改两块数字牌。此处验证了挂载和遮挡，触控容错与实际通过率留到关卡接入后测试。

| 道具与清单键 | 宽 × 高 × 深（cm） | 三角面 | 文件（字节） |
| --- | --- | ---: | ---: |
| 冰鸭女王 [`ice-queen`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-queen.glb) | 19.082 × 16.232 × 11.539 | 4,754 | 513,860 |
| 红宝石王冠 [`ice-crown`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-crown.glb) | 9.853 × 4.916 × 9.609 | 4,514 | 134,220 |
| 水窝和残冰 [`ice-puddle`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-puddle.glb) | 20.923 × 2.834 × 12.739 | 2,840 | 120,112 |
| 托盘与温度牌 [`ice-tray`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-tray.glb) | 27.836 × 3.889 × 18.605 | 2,374 | 162,272 |
| 皇家小车 [`ice-carriage`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-carriage.glb) | 28.773 × 7.161 × 18.372 | 4,536 | 303,240 |
| 双轨与枕木 [`ice-rail`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-rail.glb) | 115 × 0.876 × 19.881 | 1,164 | 227,640 |
| 玻璃罩 [`ice-cloche`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-cloche.glb) | 27.175 × 28.444 × 17.281 | 2,828 | 89,508 |
| 绒罩和王徽 [`ice-veil`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-veil.glb) | 31.499 × 26.291 × 20.847 | 4,568 | 299,080 |
| 双用散热器 [`ice-station`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-station.glb) | 16.1 × 23.376 × 6.522 | 3,026 | 268,972 |
| 接触台 [`ice-platform`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-platform.glb) | 20.54 × 1.953 × 10.844 | 940 | 185,132 |
| 门禁倒计时 [`ice-signal`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-signal.glb) | 10.941 × 10.477 × 2.112 | 1,635 | 68,804 |
| 金属板 [`ice-liner-steel`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-liner-steel.glb) | 12.772 × 3.159 × 12.3 | 156 | 166,088 |
| 木板 [`ice-liner-wood`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-liner-wood.glb) | 12.772 × 3.159 × 12.3 | 156 | 183,780 |
| 塑料板 [`ice-liner-plastic`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-liner-plastic.glb) | 12.772 × 3.159 × 12.3 | 156 | 158,404 |
| 密封静止空气板 [`ice-liner-air`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-liner-air.glb) | 12.772 × 3.159 × 12.3 | 156 | 135,884 |
| 橡胶板 [`ice-liner-rubber`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-liner-rubber.glb) | 12.772 × 3.159 × 12.3 | 156 | 113,568 |
| 双样板调度台 [`ice-console`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-console.glb) | 24.77 × 7.563 × 8.079 | 1,584 | 188,056 |
| 停车拨杆 [`ice-brake`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-brake.glb) | 6.976 × 8.615 × 6.976 | 1,760 | 267,740 |
| 通行章 [`ice-stamp`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-stamp.glb) | 3.601 × 4.458 × 0.657 | 1,008 | 140,504 |
| 空车支座和箭头牌 [`ice-relay`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-relay.glb) | 19.742 × 22.09 × 16.167 | 1,592 | 207,424 |
| 托盘接扣 [`ice-latch`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-latch.glb) | 4.012 × 4.928 × 2.765 | 766 | 121,632 |
| 宫灯、侧幕和红毯 [`ice-palace`](https://github.com/gxcsoccer/one-more-take/blob/682fba9a64c91a900dcccb9ec744f277f54c8cab/public/assets/models/ice-palace.glb) | 144.681 × 42.41 × 41.574 | 4,608 | 252,624 |
| 合计 22 件 | | 45,277 | 4,308,544 |
