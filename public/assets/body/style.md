# Body · 看一粒养分穿过肠壁

[风格稿](../../../docs/art/body.webp) · [图集](../../../docs/art/body-sheet.webp) · [清单](kit.json)

1024 × 768 的逻辑画布，以左上角为原点。透明 WebP 按 2× 输出，文件名相对清单。用 `assets[id]` 的逻辑尺寸和锚点绘制，位置为 `drawImage(img, x-ax, y-ay, w, h)`。锚点可在图外，旋转与缩放都以锚点为中心。

分关取图。常驻 `torso`、`digestive-map`、`locator`、`count` 和本关要用的粒子即可。54 张 WebP 全部展开约 71 MiB，离开关卡时释放大图。背景自上而下用 `#143747 → #164856 → #102539`，标尺小点透明度 .11。亮色集中在正在移动的物质上。

## 小肠近景

1. 左图的躯干和消化图挂 (138,350)，缩放 .825。用 torso.regions 的局部坐标放定位圈。参考图选择 small。两条放大引线宽 1.25，色 `#e0eebb60`。
2. 依次绘制 `vessels`、血管内的红细胞与收集物、`small-intestine`，位置取各自的 place。`paths.upper / lower / lumen` 是参考画布里的三次贝塞尔点列。从首点开始，每三个点是一段的两个控制点和终点。预采样弧长，沿曲线匀速移动。红细胞每约 42 一个，转到切线方向。血管底色 `#d54951`，边光 `#f57465`，底边 `#6c2938`。
3. 食糜和未收集的养分画在独立小画布，最后以 `lumen-mask` 做 destination-in。`mash` 缩放 .5 至 1。肠腔半宽约 37。界面上的金色圆点用 `nutrient`，可见半径 8.3。手指把靠壁颗粒拖过肠壁时，单独移到遮罩外绘制，越过壁后附着到最近血流路径。是否收集成功、错过的颗粒去哪儿都由模型决定。
4. 过壁短迹宽 3.2，色 `#ffe777dd`，外晕宽 10，色 `#ffbe1e7a`。用 screen 叠 `#ffca38`，半径 32，峰值 .56。半径 23 的提示圈在 .32 秒内扩到 30 后淡出。数字仅写在 `count.digits`，23px/600，色 `#fff4ce`。入血才计数。

## 其余六关

| 关 | 图层与动作 |
|---|---|
| 口腔 | `oral-cavity` 在后，`teeth-upper` 放 (6,−66)，`jaw` 放 (9,73)，坐标相对口腔中心。下颌绕 hinge 转动。叠 `tongue` 和 `bite`，按模型碎裂程度换成三种 crumb 与 saliva。 |
| 食道 | `gullet` 的局部中线从 (0,0) 到 (0,526)，半宽 42。食团后方 `squeeze` 的位置跟随手指。整组可转到横向，推进沿食道轴。 |
| 胃 | 按 `stomach → juice / mash → stomach-lining` 叠放。中层用同原点的 `stomach-mask` 裁切。`sphincter` 挂在 outlet，开合由搅拌状态决定。 |
| 大肠 | `colon`、`colon-mask` 和 `paths.colon` 共用局部原点。沿轴送出 `residue`，用蓝色 `water` 表现被吸收的水。 |
| 呼吸与循环 | 肺的左右按画面命名，和 airway 共用基点。胸廓张开时向两侧扩张。心脏受击后 .11 秒缩至 .88，.21 秒回弹。沿 `paths.circuit` 移动氧气与养分，这条路径相对 `circuit` 锚点。双蓝点代表氧气，金点代表养分。跑者的四肢从 shoulder、hip 起，按 distal 逐段连接。肌肉受供给时画 `muscle-light`。 |
| 骨和肌肉 | `upper-bone / forearm` 和 `thigh-bone / lower-leg / kneecap` 用 distal 对接。`flexor / extensor` 从肌腱起点朝右，原长 271。按两附着点连线转动，横缩放取长度比 k，纵缩放取 1/√k。弯臂时屈肌变短、伸肌变长。参考前臂局部附着点为 (59,−18) 和 (−14,29)。`catch` 锚在杯底，开口位置用 mouth。 |

图示按交互需要放大肠壁、血管和粒子。时间来自模拟，触摸位置不插值。提示与色彩缓动统一为 E(u) = u²(3−2u)，u 取 0 至 1。

## 分批加载

`levels[String(n)]` 是第 n 关全部本地图层的 ID，关号从 1 开始。 轻量模式取 `compact[id] ?? assets[id].file`，路径相对清单。每个 ID 只解码一份。1× 版与原图共用逻辑尺寸和锚点。切关保留交集，释放旧关独用图。 共用提示图标如需贴图，可另从 `sharedUI.manifest` 按 ids 读取，常驻一份即可。 `decodedKiB` 按 RGBA 像素计算，不含画布、共享图标或浏览器额外开销。轻量模式从首关到末关依次约 10.1、5.1、13.0、23.2、13.0、9.8、5.0 MiB。

1–2 · 整块、开裂、咀嚼和湿食团依次用 `bite → bite-split → bite-chewed → bolus`。碎屑和唾液可独立移动。食团半径 34，保持在食道半宽 42 内。3 · 胃出口 `sphincter-open` 与闭合态同锚，中心透明。只在模型允许时放行。

6 · `gut-loop` 放在 runner.gut 附近，养分从 transfer 出发。`tread` 以 126 为周期横移，接地线在 y = 0。7 · `palm` 锚在腕关节，杯底贴 cup。`bone-solid / bone-ghost` 表示骨骼有无，腿部可把 `shoe` 锚在踝关节。
