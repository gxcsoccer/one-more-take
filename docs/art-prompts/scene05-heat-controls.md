# 05 · 材质和动作

[布景、坐标与挂点](scene05-heat-bridge.md) · [模型清单](../../public/assets/manifest.json)

![金属勺的冷态、传热和全热，木勺的冷态、开始受热和挡热。下排是女王的四个状态。](previews/scene05-heat-bridge/02-materials.webp)

## 勺子

每个勺子实例只绑定一次材质。输入是该勺自己的 `surface`，从碗底端到柄端共 24 格。取样坐标在模型局部空间中计算，勺子在拖动、缩放或交换后仍按原来的方向传热。金属的热色在场景线性空间中叠到主光照上，保留边缘高光。木勺用温度控制炭化程度，只有窄窄一段温度范围呈红色。热量从两端同时进入时，两条分界线会自然出现。

```ts
import * as THREE from 'three'

function thermalMaterial(src: THREE.MeshStandardMaterial, wood: boolean, cells = 24) {
  const bytes = new Uint8Array(cells * 4)
  const texture = new THREE.DataTexture(bytes, cells, 1)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  const material = src.clone()
  material.customProgramCacheKey = () => wood ? 'heat-maple' : 'heat-steel'
  material.onBeforeCompile = shader => {
    shader.uniforms.temperatures = { value: texture }
    shader.uniforms.wooden = { value: wood }
    shader.vertexShader = 'varying float along;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n along = clamp(.5 + transformed.x / 17.5, 0., 1.);'
    )
    shader.fragmentShader =
      'uniform sampler2D temperatures; uniform bool wooden; varying float along;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        float q = texture2D(temperatures, vec2(along, .5)).r;
        if (wooden) {
          float front = smoothstep(.077, .089, q) * (1. - smoothstep(.094, .103, q));
          float soak = smoothstep(.095, .27, q);
          outgoingLight = mix(outgoingLight,
            outgoingLight * vec3(.178, .074, .062) + vec3(.016, .004, .003), soak);
          outgoingLight *= 1. - .55 * smoothstep(.31, .64, q);
          outgoingLight = mix(outgoingLight, vec3(.44, .006, .001), front);
        } else {
          float ember = smoothstep(.045, .235, q);
          float bright = smoothstep(.24, .72, q);
          vec3 fire = mix(vec3(.49, .007, .001), vec3(1.18, .096, .0041), bright);
          float edging = smoothstep(.48, 1.39, dot(outgoingLight, vec3(.24, .66, .1)));
          #ifdef USE_COLOR
            edging = max(edging, .87 * smoothstep(.76, .96, vColor.r));
          #endif
          vec3 burn = fire * (.45 + .45 * smoothstep(.08, .52, outgoingLight.g))
            + outgoingLight * vec3(.43, .055, .0015) + edging * vec3(1.01, .432, .122);
          outgoingLight = mix(outgoingLight, burn, ember);
        }
        #include <opaque_fragment>`)
  }
  return {
    material,
    update(surface: ArrayLike<number>) {
      for (let i = 0; i < cells; i++) {
        bytes[4*i] = Math.round(255 * THREE.MathUtils.clamp(surface[i], 0, 1))
        bytes[4*i + 3] = 255
      }
      texture.needsUpdate = true
    },
    dispose() { texture.dispose(); material.dispose() },
  }
}
```

设 `mesh.material = binding.material`，进场和每次更新后调用 `binding.update(piece.surface)`。复位时也传入清零后的数组。释放实例时调用 `binding.dispose()`，保留共享的原始模型和贴图。温度贴图保存线性数值，不设 sRGB。试摆仅给金属加四个柔光精灵，局部位置 `((i - 1.5) * 4.42, 1, 3)`，尺寸 10.8 × 10，色值 `0xff6908`，加法混合，关闭深度写入。第 i 个精灵的不透明度取 `.15 * max(0, surface[3 + 6*i] - .1)`。

## 固定管道

只替换 `HeatLine` 材质。用 `run.pipes[index].a`、`b` 和传导图的 `link.length` 更新两侧进度。管壁、铜箍、螺栓一直是冷色或黄铜色。

```ts
function pipeMaterial(src: THREE.MeshStandardMaterial) {
  const material = src.clone()
  const ab = new THREE.Vector2()
  material.customProgramCacheKey = () => 'heat-pipe'
  material.onBeforeCompile = shader => {
    shader.uniforms.heatAB = { value: ab }
    shader.vertexShader = 'varying float along;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n along = .5 + transformed.x / 17.5;'
    )
    shader.fragmentShader = 'uniform vec2 heatAB; varying float along;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        float openGate = max(heatAB.x - along, heatAB.y - 1.0 + along);
        outgoingLight = mix(outgoingLight, vec3(1.64, .255, .009),
          smoothstep(-.007, .005, openGate));
        #include <opaque_fragment>`)
  }
  return {
    material,
    update(a: number, b: number, length: number) {
      ab.set(a / length, b / length)
    },
  }
}
```

每个接头还要单独克隆 `SignalRing`。`run.contacts[index]` 为真时，将其 `emissive` 设为线性 RGB (1.33, 0.165, 0.014)，否则归零。用材质名查找，加载后同名节点可能是含多个子网格的组。管道材质用完同样需要释放。

## 冰和水

透明网格关闭 `depthWrite`、`castShadow` 和 `receiveShadow`，保留深度测试。不透明的眼睛、嘴、皇冠、脸颊和敲击符号照常渲染。女王通过内外两层切面、气泡和脚边薄雾表现冰的厚度。试摆用下面的 `renderOrder`，无需实时折射。

| 对象 | 材质名和顺序 |
| --- | --- |
| 女王 | `Meltwater` 1，`BlueCore` 2，`SnowMilk` 3，`TinyAir` 4，`IceShell` 5，`Frost` 6，`ColdMist` 9。其他透明材质为 4。 |
| 冰块 | `IceDepth` 1，`IceWindow` 2，`IceWall` 3，`CutEdge` 4，`FacetVeil` 5，`Fracture` 6。 |

## 女王

下面两段函数给出**从原始副本出发的单帧姿态**。角度是弧度，偏移量以 GLB 内的局部坐标为准。先从干净副本生成各目标姿态，再在姿态间插值。不要在上一帧上重复累加。`root` 为单个 `heat-queen` 实例，朝向放在实例的外层。融化时 `Face` 会换父节点，重玩时用干净副本，或恢复原来的父节点和局部变换。

```ts
function queenPose(root: THREE.Object3D, pose: 'watch' | 'alarm' | 'relief' | 'melt') {
  const part = (name: string) => root.getObjectByName(name)!
  const head = part('Head'), hat = part('Crown')
  const alarm = pose === 'alarm', relief = pose === 'relief', melt = pose === 'melt'
  if (melt) {
    const face = part('Face')
    part('IceDuck').visible = false
    root.add(face)
    face.position.set(1.612, .717, -.31)
    face.rotation.set(.193, .037, -.073)
    face.scale.setScalar(.928)
    part('Bill').position.y += .49
    hat.position.set(2.22, .444, -1.74)
    hat.rotation.set(-.11, .245, -.384)
    part('Puddle').scale.set(1.976, 2.224, 2.16)
    part('ColdMist').visible = false
  } else if (alarm) {
    head.rotation.set(.128, .06, -.244)
    head.position.x += .73
    head.position.y += .514
    hat.rotation.z = -.375
    hat.position.set(.98, 16.71, -.766)
    part('Jaw').rotation.x = .241
    part('Jaw').scale.y = 1.59
    part('Bill').scale.set(.706, 1.47, 1.015)
    part('Bill').position.y += .1
  } else if (relief) {
    head.rotation.set(-.076, -.11, .123)
    head.position.x -= .18
    head.position.y += .38
    hat.rotation.z = .271
    hat.position.set(-1.836, 16.227, -.165)
    part('Jaw').rotation.x = .088
  } else {
    head.rotation.set(-.007, 0, 0)
    hat.rotation.z = .021
    hat.position.set(-1.07, 15.91, -.165)
  }
  for (const i of [-1, 1]) {
    const side = i < 0 ? 'L' : 'R'
    const eye = part('Eye' + side), lid = part('Lid' + side)
    const brow = part('Brow' + side), wing = part('Wing' + side)
    if (alarm) {
      eye.scale.set(1.171, 1.188, 1)
      lid.scale.set(1.19, 1.23, 1.13)
    }
    if (relief) {
      eye.visible = false
      lid.position.add(new THREE.Vector3(-.128, -.863, .666))
      lid.rotation.z = -i * .137
      lid.scale.set(1.06, 1.14, 1.11)
    }
    brow.rotation.z = i * (alarm ? -.49 : relief ? .227 : melt ? .464 : 0)
    brow.position.y += alarm ? .453 : melt ? -.279 : 0
    wing.rotation.z = i * (alarm ? (i === 1 ? 1.612 : .869) : relief ? .353 : -.126)
    wing.rotation.x = alarm ? -.31 : 0
  }
}
```

## 小鸭

`duck` 和 `ice` 分别为 `heat-duckling`、`heat-ice-block`。敲击峰值显示 `Knock`，退回时收起。解冻过渡可逐渐压低 `Glass` 与 `IceMarks`，不要缩放鸭子。切到 `shake` 时甩出水珠，落稳后收起 `Drops`。

```ts
function duckPose(duck: THREE.Object3D, ice: THREE.Object3D,
                  pose: 'frozen' | 'tap' | 'shake' | 'free') {
  const part = (name: string) => duck.getObjectByName(name)!
  const tap = pose === 'tap' ? 1 : 0
  const free = pose === 'free' || pose === 'shake'
  const drops = part('Drops')
  drops.visible = free
  part('MeltPool').scale.setScalar(free ? 1.775 : .963)
  ice.visible = !free
  ice.getObjectByName('Knock')!.visible = Boolean(tap)
  if (!free) {
    part('WingL').rotation.z = -.212 * tap
    part('WingL').position.x -= .421 * tap
    part('Head').rotation.z = .055 * tap
    part('Head').position.x -= .111 * tap
    part('Jaw').rotation.x = .137 * tap
    part('Bill').scale.set(.887, 1.125, 1)
    part('BrowL').rotation.z = .51
    part('BrowR').rotation.z = -.521
  } else {
    const wave = pose === 'shake' ? 1 : .19
    part('Duck').position.y = 1.074 * wave + .182
    part('Duck').rotation.z = .059 * wave
    part('Head').rotation.set(-.084, .186 * wave, .176 * wave)
    part('WingL').rotation.z = .561 * wave
    part('WingR').rotation.z = -.12 * wave
    part('Jaw').rotation.x = .207 + .158 * wave
    drops.position.y = 7.31 + 1.33 * wave
    drops.scale.setScalar(1.18)
    drops.rotation.z = .081 * wave
  }
}
```
