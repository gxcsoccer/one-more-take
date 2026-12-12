# 03 给影子换装 · 月牙、纸偶和试片架

![同一块月牙搭在熊的脸上，上一位鸭子挂着胡子长到额头上的照片。](previews/scene03-wardrobe-props/01-play.webp)

[玩法定稿](../concept/shadow-wardrobe/README.md) · [清单](../../public/assets/manifest.json) · [课程 L02、L03、L04、I03](../curriculum/P4-objectives.csv)

**让影子去找演员。** 推红底座改变大小，拧铜钮改变方向。纸熊退场后，牛要屈膝、低头才能把额头送到光斑中央。两幅图只用一片月牙。角尖超出头顶的部分投到它身后的幕上。演员走出光斑，影子留在幕上。

![同一片翻过来，在低头的大牛额头变成一对向上的角。](previews/scene03-wardrobe-props/03-horns.webp)

## 先挂运动件

![上排为灯孔、滑车、拍歪的鸭子，下排为胡子、牛角、试片架。](previews/scene03-wardrobe-props/04-parts.webp)

1. **灯**　把现有套件的灯车放到箱子 `LampDeck` 的局部 (0, −0.672, −7.20192)，灯车缩放 1.92，四轮落在离桌 7.642 cm 的箱面。灯车局部 −Z 向前。把灯罩放到灯车局部 (0, 1.939, −0.157)，绕 Y 转 π。光源取 `PointSource` 的世界坐标，离桌 14.65 cm。罩上是真孔，照明和光束由场景提供。
2. **滑车**　轨道与灯车同向。`RailMiddle` 是轨顶中心。滑车根沿它的 Z 轴走，中心范围 ±5.382 cm。四个 `Roller*` 在轨顶滚动，半径 0.44 cm。将 `PostYaw` 绕 Y 转到与幕面平行。铜钮 `Dial` 绕 X，带动 `CutoutPivot` 绕 Z 转同样角度。0 是胡子，π 是牛角。
3. **插片**　把片的 `OpticalCentre` 对到 `CutoutPivot`。片根的局部位置取负的 `opticalCentre`，有缩放时乘上倍率。根节点的 `extras` 存了相对光心的 `outlineXY` 和纸厚 `depthCm`。换片时保持转轴不动。
4. **纸偶**　幕面 `ScreenFace` 在局部 Z = 0，中心高 13.04 cm，可用 36.8 × 23 cm。`ActorLane` 标出脚线。左右按观众视角分。肩、髋、鞋、耳、眉毛、嘴和领结各有活动节点，瞳孔横移。试摆把纸偶厚度缩至原来的 0.313 倍，脚下原点放在幕前 0.035 cm。熊的 `Whiskers`、`Eyes` 随头移动。牛的 `Horns` 在头顶外，先把它转到幕的局部坐标，再取同一 X、Y 和 Z = 0 作落点，避免侧光下错位。
5. **重拍**　`Lanyard` 接挂绳，`Print` 换上这一拍的纹理，UV 上边为 v = 1。拍对了隐藏 `Miss`。鸭子照片是试摆时填的示例，模型保留空相纸。

## 只换材料

![纱片在光束里。孩子可以从透明片、纱片与厚纸中选一片，再拍板。](previews/scene03-wardrobe-props/02-prediction.webp)

锁住灯、滑车、角度、演员和幕。三片的几何数据逐字节相同。展示件按 2.28 倍对准架上的 `SeatPin1`、`SeatPin2`、`SeatPin3`，光路中使用原尺寸。夹口宽 0.194 cm，展示件厚约 0.146 cm。

![同一双眼睛依次遇到透明片、薄纱、厚纸。](previews/scene03-wardrobe-props/05-materials.webp)

| 片 | `lightPass` | 左眼、右眼附近平均亮度 |
| --- | ---: | ---: |
| 空光路、透明片 | 1 | 131.91、118.14 |
| 薄纱 | 0.5 | 98.81、86.26 |
| 厚纸 | 0 | 0.00、0.01 |

透明支架 `ClearPost`、透明片、样品架和纸偶都不向这束光投影。幕和演员接影。仅让光路上的一片投影时，可设主灯 `shadow.intensity = 1 - lightPass`。只改材质透明度会让纱和纸投下同样黑的影子。把照亮台面的补光限制在幕外，厚纸才能藏住眼睛。表里是 1448 × 1086 近景瞳孔周围的显示亮度（0 到 255），供比图用。透光取值是这场的教学档位。

## 只挪一个东西

![左上为原位，右上只推近灯，左下只拉远幕，右下回到原位翻半圈。](previews/scene03-wardrobe-props/06-light.webp)

按同一取景高度 12.75 cm，沿光轴量距离。月牙中心固定。算轮廓时把前后表面的顶点从灯孔连到幕面，包含 0.064 cm 厚度。每次都补拍一张空幕，取亮度比空幕低 100 以上的区域量宽度。

| 操作 | 灯到片 / 片到幕（cm） | 投影计算（px） | 实拍（px） |
| --- | --- | ---: | ---: |
| 原位 | 8.176 / 15.318 | 620.3 | 614 |
| 灯向前 2.7 cm | 5.476 / 15.318 | 822.7 | 818 |
| 幕向后 4.55 cm | 8.176 / 19.868 | 737.4 | 730 |
| 原位翻半圈 | 8.176 / 15.318 | 620.3 | 615 |

## 交付清单

| 道具与清单键 | 宽 × 高 × 深（cm） | 三角面 | 文件（字节） |
| --- | --- | ---: | ---: |
| 带脚的投影幕 [`wardrobe-screen`](../../public/assets/models/wardrobe-screen.glb) | 39.25 × 25.804 × 4.925 | 3,702 | 780,936 |
| 黄铜轨道 [`wardrobe-rail`](../../public/assets/models/wardrobe-rail.glb) | 4.728 × 0.809 × 15 | 912 | 261,416 |
| 带铜钮的滑车 [`wardrobe-trolley`](../../public/assets/models/wardrobe-trolley.glb) | 6.236 × 14.496 × 4.474 | 2,604 | 439,624 |
| 单孔灯罩 [`wardrobe-aperture`](../../public/assets/models/wardrobe-aperture.glb) | 4.122 × 4.122 × 0.256 | 1,312 | 190,560 |
| 灯车底箱 [`wardrobe-case`](../../public/assets/models/wardrobe-case.glb) | 13.198 × 7.642 × 17.473 | 1,984 | 273,376 |
| 关节纸熊 [`wardrobe-bear`](../../public/assets/models/wardrobe-bear.glb) | 9.613 × 17.06 × 1.208 | 3,051 | 625,984 |
| 关节纸牛 [`wardrobe-bull`](../../public/assets/models/wardrobe-bull.glb) | 11.372 × 17.106 × 1.279 | 3,295 | 643,708 |
| 双向月牙 [`wardrobe-crescent`](../../public/assets/models/wardrobe-crescent.glb) | 2.378 × 0.895 × 0.064 | 428 | 114,064 |
| 透明眼罩 [`wardrobe-mask-clear`](../../public/assets/models/wardrobe-mask-clear.glb) | 2.498 × 1.147 × 0.064 | 572 | 131,728 |
| 纱布眼罩 [`wardrobe-mask-gauze`](../../public/assets/models/wardrobe-mask-gauze.glb) | 2.498 × 1.147 × 0.064 | 572 | 185,028 |
| 厚纸眼罩 [`wardrobe-mask-card`](../../public/assets/models/wardrobe-mask-card.glb) | 2.498 × 1.147 × 0.064 | 572 | 272,048 |
| 三槽试片架 [`wardrobe-samples`](../../public/assets/models/wardrobe-samples.glb) | 22.397 × 1.809 × 3.789 | 1,428 | 290,644 |
| 带吊夹的相纸 [`wardrobe-snapshot`](../../public/assets/models/wardrobe-snapshot.glb) | 6.639 × 7.988 × 0.406 | 446 | 381,716 |
| 合计 13 件 | | 20,878 | 4,590,832 |

单位为桌面厘米，+Y 向上，+Z 朝观众，原点在底部。贴图内嵌，最长边 512 px。全部用本地几何和材质制作。上面是套件读取模型后的独立试摆，沿用现有桌面、灯、鸭子、02 的 `blackout-stage`（隐藏 `ExitAlcove`）和场记板。动作、字、光束、画面判断和照片内容留给场景。三种分辨率复核了投影和遮眼效果，尚未接入 03 的玩法或在 iPad 实测。
