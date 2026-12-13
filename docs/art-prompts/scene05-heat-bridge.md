# 05 · 片场厨房和导热勺

![X 形桥在点火后 3.85 秒的画面。上路金属勺发亮，下路木勺在两个方向上挡热。](previews/scene05-heat-bridge/01-crossing.webp)

转动右下角的火焰旋钮，热量从两只炉圈出发。金属勺从银蓝变到橙红，边缘保留反光。木勺的纹理在受热处逐渐变深，红线标出热量停下的位置。固定管道只亮中间一条细线。上图左下的木勺也从右端受热，因为热量沿左上支路绕回了接头。

[材质、着色器和动作参数](scene05-heat-controls.md) · [八关首帧](previews/scene05-heat-bridge/07-layouts.webp) · [模型清单](../../public/assets/manifest.json)

这组图在独立试摆页里通过游戏的 `Stage`、`stockroom` 和 `Art.model` 渲染。布局和 24 格温度来自 `proto/heat-bridge` 的 `a6bd2c3`。画面上的标题和进度点用于检查遮挡，由页面单独绘制。18 个 GLB 共 **2,884,696 字节**，贴图内嵌。预览图仅供看样。本次交付不改变游戏入口或关卡逻辑。

## 相机和布光

单位为片场厘米，Y 向上，+X 向右，+Z 朝观众，桌面 Y = 0。每个 GLB 的根变换都是单位矩阵。直接取 `model` 返回的场景，在该实例内查找节点。不要再乘 0.01。镜头保持朝 −Z，用移轴把桌面送进画面。

```ts
stage.reframe(aspect => ({
  pos: { x: 0, y: 1485, z: 2250 }, centreY: 9.6,
  width: Math.max(122, 87.5 * aspect),
  height: Math.max(87.5, 122 / aspect),
}))
studioLight(stage, .44)
stage.backdrop.visible = false
stage.grade(0x98724e, .48, .95, { strength: .027, radius: .31, threshold: 1.57 })
```

4∶3 下纵向视角为 2.329707°，等价于 `camera.setViewOffset(122, 91.5, 0, 1475.4, 122, 91.5)`。试摆的近远裁面为 100 和 3300。沿用原型的半球光 `0xffefdc / 0x719bb0`、强度 0.82。主光 `0xffebc0`、1.78，在 (−50, 110, 63)。轮廓光 `0xbbe8ff`、1.24，在 (5, 33, −65)。主光投影范围 X ±66、Y ±65、近远 2 和 240，1024² PCF 阴影，`bias = −0.00035`、`normalBias = 0.035`。

`heat-set` 的 `Worktop` 包含整张桌面、前缘和后挡板。沿用引擎原桌时，试摆将全套布景抬到 Y = 0.011，避免两个桌面争深度。接触阴影放在 Y = 0.02 以上。`Crockery` 是右侧小搁架，试摆仅在第 1–4 关显示，给后四关上排的演员和徽章留白。`LensL / LensR` 是镜头光晕的挂点，`BeamL / BeamR` 已含锥光和浮尘。透明材质关掉深度写入和投影，锥光与浮尘用 `THREE.AdditiveBlending`、`renderOrder = 10`。布景只让 `Walnut` 接收阴影，其他布景网格不投影。灯具里没有额外的实时光源。

## 桥面坐标

把每个逻辑点 (x,z) 先换成 `(x * s(z), z)`，其中 `s(z) = 1 - z / 2250`。以下管长、偏航和中点都用换算后的端点。以 `layout(2)` 为例，三排 Z 为 −29.5、−8、13。上、下排勺心的逻辑 X 是 ±26.75，跨接处是 0。外接头 X 为 ±18，内接头为 ±8.75。

| 模型 | 原点和摆法 | 细节 |
| --- | --- | --- |
| `heat-spoon-steel`、`heat-spoon-wood` | 中心，17.5 × 2.3 × 7。勺碗在 −X，勺柄在 +X。桥面 Y = 4.88，全轴缩放 `s(z)`。 | 两种勺子同形，单个网格，单个材质。温度沿局部 X 采样。 |
| `heat-rail` | 勺座底面中心，Y = 0。只把 X 缩放到 `s(z)`。 | 换勺时座留在原位。 |
| `heat-pipe` | 中心 Y = 4.35，局部 +X 从 a 指向 b。`scale.x = hypot(dx,dz) / 17.5`，`rotation.y = -atan2(dz,dx)`。 | 带箍直径 3.9，热量只驱动 `Thermoline` 里的 `HeatLine`。 |
| `heat-joint` | 底面中心，半径 2.83，顶高 6.7。每个固定管端点只放一个。 | 铜帽 `Bolt` 偏在 +X，给 −X 侧的勺子留空间。`Foot` 是下托，`SignalRing` 是独立的细亮环。 |
| `heat-pedestal` | 底面中心，直径 21.82。`Deck` 在 Y = 4.86，`Landing` 是接勺侧。 | 只按演员比例缩放 X、Z，台面高度保持 4.86。 |
| `heat-tray` | 底面中心，27.6 × 2.6 × 15.4。单排 Z = 23.4，其余 36.6。单盘 X = 0，双盘 X = ±13.7 × `s(z)`。 | 单盘 X 缩放 `s(z)`，双盘再乘 0.99，避免相邻盘沿相叠。勺心在 `Spare`，Y = 3.39，勺子全轴缩放 `s(z)`。 |

### 给螺栓让位

只有右边接勺时，接头绕 Y 转 π。两边都接勺时把螺栓移到管口。接头和炉子或演员共用端点时，隐藏被支座包住的下托。这里的 `sign` 是另一端的 Z 减去当前端 Z 的符号。用原型里第一条与这个接头相连的固定管求它。

```ts
const turned = rightSpoon && !leftSpoon
joint.rotation.y = turned ? Math.PI : 0
if ((leftSpoon && rightSpoon) || atStoveOrStand) {
  const bolt = joint.getObjectByName('Bolt')!
  bolt.position.set(atStoveOrStand ? .615 : -.436, 0, (turned ? -1 : 1) * sign * 2.12)
  bolt.scale.set(.58, 1, .58)
  if (atStoveOrStand) joint.getObjectByName('Foot')!.visible = false
}
```

八关试摆按勺子与周围固定件的三角面检查了 190 组近邻组合，未发现穿插。两把勺子的顶点位置集合一致。检查覆盖摆好后的静态位置，拖拽过程由关卡控制。

## 炉子和旋钮

| 模型 | 摆法 |
| --- | --- |
| `heat-stove-double` | 底面中心，宽 21.64，深 61.97。X 关放在 (−45.85, 0, −8)。`Socket0 / Socket1` 的局部 Z 是 ±21.25。跨度 49.9 的关卡只把炉身 `scale.z` 调到 `69.37 / 61.97`。 |
| `heat-stove-single` | 底面中心，宽 21.64，深 19.47，`Socket0` 在中央。 |
| `heat-hob` | 炉圈半径 9.25。原点在炉圈正下方的桌面，底层网格从 Y = 4.052 起，装好顶高 5.2。和炉身是同级节点，取插座的世界 X、Z，Y 仍为 0，保持原比例。 |
| `heat-dial` | 转轴中心，正面 +Z，半径 6.5。所有布局固定在 (50.25, 6.34, 44.1)。`Rotor.rotation.z = 1.16 - 2.32 * twist`，`Emblem` 保持正立。开始转动后可以隐藏弧箭头 `TurnCue`。 |

炉身 X 用首个炉头的逻辑 X 减 10.35，Z 取炉头 Z 的均值。只克隆每只炉圈的 `Coil` 材质，开火时设 `emissive.setRGB(1.836, .336, .027).multiplyScalar(power)`，熄火归零。发光贴图保留了螺旋管的亮脊。三股热气挂在 `Wisp0 / Wisp1 / Wisp2` 上。照片状态收起旋钮和备用盘。

## 演员和徽章

设 `f` 为同台人数对应的比例，1、2、3 人分别取 0.95、0.77、0.65。`s = f * (1 - z / 2250)`。终点的世界 X 加 `10.35 * s` 得到台心 X。底座缩放 `(s,1,s)`，演员和冰块在该 X、Y = 4.86、同一 Z，全轴缩放 `s`。沿用原型的统一缩放父节点时，父节点 Y 为 `4.86 * (1 - s)`，底座的局部 `scale.y` 再除以 `s`，底座局部 Y 设为 `4.86 * (1 - 1/s)`，使台面和底脚同时对齐。

- `heat-queen` 已向炉子侧身，试摆另加 `rotation.y = −0.123`，保留双眼和红宝石。融化后皇冠和脸留在水面。[看她发现热量的瞬间](previews/scene05-heat-bridge/06-alarm.webp)。
- `heat-duckling` 和 `heat-ice-block` 共用脚底原点。`Glass` 外形 19.3 × 20.71 × 14.7，`IceMarks` 的星光和 `Knock` 的敲击短线在外侧。玻璃顶沿在小鸭眼睛上方。解冻时只缩短冰壳，鸭子抖翅、抬头，甩出 `Drops`。
- `heat-need-hot` 对应冰里的小鸭，`heat-need-cold` 对应女王。中心朝 +Z，全轴缩放 `0.795 * s`。中心 Y 是台面加 `17.42 * s`（小鸭）或 `18.72 * s`（女王）。一两人时 X 为台心减 `19.97 * s`。三人时放到右边，X 为台心加 `17.17 * s`，仅把 `Trail.scale.x` 改为 −1。别让徽章投影到桌面。

## 拍照

![小鸭解冻成功，女王松了一口气。两张照片各自盖章。](previews/scene05-heat-bridge/03-rescue.webp)

`heat-photo` 的原点在卡纸中心，正面朝 +Z。`Print` 是边长 16.621 的正方形，左上角 UV 为 (0,1)。取结算时的一帧，先分别裁出演员，再显示卡片，避免递归拍到相框。`Print` 下网格换成 `new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(frame), toneMapped: false })`，保留画布贴图默认翻转。每人单独设置 `Seal.rotation.y`，0 为绿勾，π 为红叉。标记有正反两面。

取景中心的 Y 和正方形半边长依次为台面加 `9.234 * s` 与 `16.21 * s`（小鸭），台面加 `11.7 * s` 与 `17.751 * s`（女王），台面加 `3.465 * s` 与 `11.31 * s`（融化）。试摆把卡片排在 Y = 10.79、Z = 46.31，X 间隔 21.6，绕 Z 交替转 ±0.064。若沿用页面上的拍立得控件，可直接沿用相同取景和逐人评分。

[只有女王安全](previews/scene05-heat-bridge/05-mixed.webp) · [把热量送错支路](previews/scene05-heat-bridge/04-melt.webp)
