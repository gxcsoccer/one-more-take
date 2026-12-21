# 影子怪兽 · 第二位熟睡的邻居

![上排是第一位邻居，下排是新邻居。每排左侧为 70 × 80 原尺寸，右侧为 280 × 320 放大图。](previews/scene01-sleepers.png)

在同一扇窗里切换两张不透明的 448 × 512、8 位 sRGB WebP。银灰发髻和金耳钉在两个姿势里都保留。右上角的蓝色睡眠符号和黄色感叹号随纸片一起切换，不用再叠字。对照图里的第一位邻居仅供比较。

| 状态 | manifest.json → props | 文件 |
| --- | --- | --- |
| 侧卧熟睡 | `window-sleeper-asleep-2` | [熟睡](../../public/assets/props/window-sleeper-asleep-2.webp) |
| 坐起生气 | `window-sleeper-awake-2` | [惊醒](../../public/assets/props/window-sleeper-awake-2.webp) |

## 出图记录

使用内置 ImageGen。熟睡帧先参照第一位邻居的熟睡和惊醒两帧，惊醒帧先参照新邻居熟睡帧和第一位邻居惊醒帧。最后三张材质参考依次为[片场](../concept/tabletop-set.png)、[发条鸭](../concept/wind-up-duck.png)和[纸板立面](../concept/cardboard-facade.png)。

### 熟睡

Use case: precise-object-edit. Make a companion sprite to the first attached cut-paper night window, matching it extremely closely. Replace ONLY the sleeping resident with a clearly different adult neighbour, a warm medium-brown skinned grandma with a distinguished SILVER-GREY SCALLOPED SHORT CURLY HAIRSTYLE and a round silver bun at the back towards the upper LEFT. Pale silver blue-grey paper hair with four or five large simple scallops, no little strands. A single small round golden stud earring. The face and hair must be legible and friendly at 70 pixels wide. Keep the same relaxed, closed curved eyelid, tiny content mouth, rounded profile facing to the RIGHT, ear, cheek and chin. Head on a pillow in exactly the same position and at exactly the same scale as picture 1. Her nose is just over halfway across the image. Match the unbroken very dark navy paper wall, light blue pillow on the lower left, cobalt blue blanket sweeping up to the right with a narrow lighter blue curved trim, all filled to the edges. Keep the exact three little ascending light blue cutout sleep letters "zZZ" in the same top RIGHT area, largest Z last. Keep the whole picture completely flat, straight on, same tight crop and geometry, one opaque portrait texture, width : height = 7 : 8. Dry tactile dyed cardboard fibre, small thin occlusion at cut edges only. No other words or marks. No frame, decor, arms, curtains, furniture, glass, shadows or directional lighting added. Image 2 shows the previous person's awake face for style only. The remaining three pictures are this film set's material references only. Only one image of the sleeping woman, no panels.

### 惊醒

Use case: identity-preserve. The first attached image is our sleeping woman. Create the second frame of her game sprite. ONLY ONE full bleed 7:8 portrait image. Repose the silver-haired grandma in image 1 EXACTLY like the grumpy awake neighbour in image 2. Same woman as image 1, same layered cardboard, warm cinnamon brown complexion, scalloped silver grey cut-paper hair and rounded silver bun visible high on the left of her head, one tiny gold circle earring on each ear. Make her sit upright facing us frontally, centered, both ears visible, face and head about the SAME size as in picture 2, with big round cream cut-paper eyes with dark round pupils, matching strong sloping angry eyebrows and short downturned frown of the awake resident from image 2. She is cross about being woken up. No teeth. Avoid wrinkles, glasses or added lines. Keep the same deep navy-blue paper wall and blanket framing as image 2, the pillow low left, narrow pale trim on the cobalt quilt now across chest. Replace all sleep lettering with the SINGLE prominent tilted yellow cut-paper exclamation mark "!" in the TOP RIGHT exactly as in image 2. Nothing else visible. Keep a narrow gap between her silver hair and !. No letters, other symbols, margins, exterior frame, lamp, curtains, body below bedding, or props. No cast shadows or directional light, only the tiny paper depth at cut edges. All features bold and readable at 70 pixels, just like reference 2. Keep the navy blue background as in both images. Images 3–5 are material references only.
