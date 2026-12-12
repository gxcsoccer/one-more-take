# 影子剧场、胀与化 · 关键画面出图记录

使用内置 ImageGen，导出为 1448 × 1086 的 8 位 sRGB JPEG。每次最后三张材质参考依次是[微缩片场](../concept/tabletop-set.png)、[发条鸭](../concept/wind-up-duck.png)和[纸板立面](../concept/cardboard-facade.png)。两场沿用[第 02、04 场](https://github.com/gxcsoccer/one-more-take/pull/23)的灯轨、仪表和场记板。仅收录四张定稿图。以下按场次记录调校过程，投影、温度和滑钮位置均需由游戏运行时计算。

## 03 · 用同一张桌子搭影子剧场

参照第 02 场《关灯找光》的操作画面。以下调校稿仅记录迭代过程。

<details>
<summary>展开提示词</summary>

> Use case: stylized-concept. Restage the FIRST miniature iPad game image as SHADOW THEATRE. Keep the deep peacock velvet blackout curtains, 4:3 landscape, small closed clapper bottom left, tactile polished wood, red enamel and brass style and amber hand-lettered HUD. Four dots with two filled left, centered "Turn the star", 2/5 and tiny pause icon at top right. Remove duck, exit door, partition and all signs. A magical but physically correct and very clear three-prop demonstration on one continuous worktable. Macro photograph of an exquisitely buildable stop-motion movie set.
> Looking across and slightly down a single straight brass miniature railway running diagonally away from the viewer to the RIGHT: on the near LEFT end is the same squat RED spotlight with a small bright round aperture on its RIGHT, brass rim seen nearly edge-on, facing the mounted star, line of sight directed slightly AWAY from camera to the right. At the MIDPOINT is one opaque small warm orange-gold thick paper FIVE-POINT STAR with one vertical top point on a transparent, invisible acrylic support, on a small turntable with a brass knob on the side. At the far RIGHT END a large wheeled upright ivory projection screen with thin wooden frame, a brass grip and a broad creamy light patch. The frame is turned towards the lamp; we can see its front clearly. ONE dark five-pointed star shadow on the ivory screen, a larger version with identical proportions and orientation to the golden star. No eyes or drawings. All three objects stand on wheels or a base on the SAME STRAIGHT RAIL. No other screen shadow. IMPORTANT OPTICS: aperture center on the left, small star center in middle and its big shadow center on the right MUST lie along ONE perfectly straight line, receding to the right. Aim for lens center around (24% width,54% height), star center around (49% width,48% height), shadow center around (74% width,42% height). The little golden star and screen are parallel. Match the projected shadow height to twice the star's height, fitting within the screen. NO drawn light beams or rays in the air, no dashed geometry.
> Near the front edge of the table a low little wooden rack holding three interchangeable simple palm-sized cutout props upright, easy to swap by hand: colourless perfectly CLEAR acrylic five-point star, milky translucent tracing-paper five-point star, and solid deep coral-red crescent moon. All are below the optical path, off the track, well separated and completely visible. The only projected silhouette is the matching star from the active prop. Generous dark air around everything. No arrows, diagrams, other text or hands. Last three images guide the material finish only.

</details>

## 03 · 缩小光孔和转台上的纸星

参照上一稿，保留幕上的影子。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. First image is a beautiful game prototype which needs TWO surgical physics corrections. Keep the exact 4:3 layout, same rail positions, light patch, tabletop, carousel, spare props, HUD, exposure, and especially the big DARK STAR SHADOW and screen on the right. Lock that dark star's shape, position and size.
> 1) Shrink ONLY the small GOLDEN STAR in the middle of the picture to 70 percent of its present width and height. Its center stays locked just where it is now above the clear stem. Extend its thin clear stem upwards to reach it. For correct projection, the small SOLID mounted orange five-point star should be 43 percent as tall as its shadow, precisely the same shape and angular orientation as the existing dark star. Its top tip should be approximately at x=49% and y=45.5% of image height, and both its lower tips at y=53.5% from the top. Keep it opaque. No other alteration to screen, shadow, mounted star trolley or track. The big shadow is more than DOUBLE the height of the upright mounted orange star.
> 2) Convert ONLY the large glowing lens at the right-hand end of the red lamp to a mostly closed brass aperture plate with a single small bright glowing round pinhole right in its CENTER to explain the sharp-edged projection, keep the barrel red. Seen from this angle, just a tiny strong yellow-white point of light at the right rim of the lamp. Keep the lamp in place, aim of the little hole is in the direction of the mounted star and the screen. Maintain the same warm illumination. No drawn ray, beam, pointer, measuring mark, writing or other alteration. Keep "Turn the star" lettering and spare two stars and crescent in position. Final three images are materials context only.

</details>

## 03 · 试调支架高度

参照小孔版，观察纸星偏低时的五个尖角。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. A scientific calibration on image 1, measured in pixels. Edit ONLY the small orange cut-out star on the transparent post. Shorten the transparent support post a little by about one fifth, to LOWER the small yellow-orange star while keeping the base where it is. Make the star about 8 percent wider and 15 percent taller, with the very top tip moving DOWN slightly by 8 pixels and the two lowest tips moving DOWN approximately 21 pixels. Image is 1448x1086. The required 5 outer vertices of the small star in image 1 are (708,495), (751,527), (736,584), (682,582), (667,528), in clockwise order from the top. It must sit a little lower on its clear stalk for the rays to line up with the existing shadow on the screen. Keep it a beautiful upright flat opaque golden star with the same 5 point silhouette. Do not change the existing dark projected star or its height, the pale screen, tiny white aperture in the red lamp, camera, shadow, exposure, HUD "Turn the star", controls, track, angle, props, or anything else. No ray lines or guide marks in the art. All other references are material context only.

</details>

## 03 · 对照两种高度

同时参照小孔版和调低支架版，把支架调到二者之间。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Interpolate exactly halfway between images 1 and 2. They depict the SAME miniature set photograph with only a minor difference in the middle gold star. Deliver ONE corrected still. The small upright opaque GOLDEN STAR in the middle is a little too small and too high in image 1, a little too big and too low in image 2. Give that star a position EXACTLY MIDWAY BETWEEN the reference ones. Give that star a size EXACTLY MIDWAY BETWEEN their sizes. Extend the clear rod down to the same unaltered base. Its lower two points should be just about level with the tiny bright dot in the lamp, a hair ABOVE that dot. Its upper point should be at the same height as the top edge of the broad brass ring on the lamp. Top point 45.6% from the top, two lower points 53.6% from the top, center x = 49% of frame width. All else in images 1 and 2 is fixed: do not change the exact 4:3 camera, lamp, little pinhole, established shadow, its screen, rail, trolley, text or foreground pieces. Do not draw any lines between the three. Crisp, single masterpiece, same materials as the reference. Images 3, 4, 5 are only material context.

</details>

## 03 · 复核下方两个尖角

参照上一稿微调纸星的下端。[操作定稿](../concept/shadow-theatre/01-play.jpg)。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Retain the first photograph EXACTLY, at 1448 by 1086 landscape, except for the two BOTTOM TIPS on a LITTLE yellow star on its transparent stick in the center. Gently elongate the lower half of this central yellow star a small amount so that the two bottom tips are level with the white glowing pinprick light in the red lamp. Bring both bottom tips down by just ten pixels. It must be a perfect symmetrical five-point paper star, top tip in exactly the same place as before. The bottom two tips nearly touch the lower edge of that dot of light in terms of HEIGHT. Keep the shadow, lamp, pinhole, clear stick, screen, mechanics and stage identical. Leave all die-cuts on the rack and the heads-up display and curtains exactly as is. It is a tiny precise correction. No added lines, aids, highlights, effects or markings. Images 2 to 4 for material continuity only.

</details>

## 03 · 灭灯，换半透明纸星

参照操作定稿和第 02 场《关灯找光》的预测画面。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Take the FIRST image as a locked-camera shot. Show its PREDICTION moment, still 4:3. It is the same handmade optical bench a few seconds later. Only the following changes.
> A. Turn the red projector completely OFF. Its tiny center aperture is black. NO projected light, NO bright spill or hot spot on the wood between the trolley wheels, no shape whatsoever on the screen. Screen is now a perfectly blank slightly dim, ivory fabric, evenly lit by a soft studio work light. Keep screen, rails, curtains, lamp body, shelf and wheels fixed. All the tactile props are still clearly lit, with gentle warm studio lights.
> B. Physically swap the two star cutouts. Replace ONLY the small mounted orange star at the very center with a pale milky-white slightly translucent tracing-paper star at EXACTLY the original mounted size and height. Its upper tip still 45.5% down the frame, lower tips 53.5% down, upright on the same clear post. Put the solid golden orange star back in the center of the interchangeable-props rack where the white one USED TO BE, enlarged on that foreground rack just like the old white star. Front row left to right is now clear transparent acrylic star, opaque orange star, red crescent moon. No other star.
> C. In the EMPTY tabletop space to the LOWER RIGHT, directly to the right of this rack, a single simple green enamel and brass horizontal SLIDER to set the darkness of a shadow in advance. Give it a long swatch strip of five adjacent tones progressing clearly from warm off-white to pale grey to medium grey to dark grey to charcoal black, a narrow horizontal groove with a small round brass handle under it. No words. Keep the entire compact slider visible inside the frame near the lower right. No overlap with rack, train tracks or screen.
> D. Change ONLY the top center HUD to read exactly "Set the shadow shade". Four amber filled dots left and "4/5" and tiny pause icon right. Lower left the opened black and cream clapper of picture 2 with the word "ACTION!" in warm cream. No other text, arrows, beams, hands, guide lines, drawings or added effects. No images or shadows on the projection screen yet. Reference 2 for HUD and clapper only, last three for materials only.

</details>

## 03 · 黄铜钮离开色阶滑槽

参照上一稿和第 06 场预测定稿的滑钮停放方式。[预测定稿](../concept/shadow-theatre/02-prediction.jpg)。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Keep the first photograph as is except for ONLY the lower-right physical shade control and three English words at the top. A usability correction: in the first photo a draggable golden puck underneath the middle grey swatch looks like an answer that has already been chosen. Move the small brass thumb-piece OFF the horizontal slot, into a round docking cup on the far LEFT of the slot OUTSIDE the five swatches, in the lower-left corner of that same green panel. Use the little parked brass puck in the lower-left corner of the right-hand prediction box in photo 2 as a reference. In photo 1 the lower-right control should be a compact green enamel panel, with its five neatly adjacent color samples in one line above an EMPTY dark track, shades in order from cream-white at left through progressively deeper greys to charcoal black at right. A single uncommitted little brass puck is to the LEFT of that track, beneath none of the tones. No other switch or knob or mark. Make the short HUD at the top center of photo 1 simply read "Set the shade". Preserve the four amber dots, 4/5, pause, ACTION!, dark aperture, clear stem, off-white paper star, blank ivory screen, rack shape and contents of photo 1. Preserve exact positions, lighting and framing. No other marks, words, codes, shadows on the screen or added elements. Photo 2 only illustrates the slider's parking spot. Images 3-5 are material references only.

</details>

## 06 · 把三种道具放到同一张暖台上

参照第 04 场《片场开工》的操作画面。

<details>
<summary>展开提示词</summary>

> Use case: stylized-concept. Precisely re-dress image ONE in the same handcrafted movie studio as one 4:3 landscape iPad game frame for a new scene on THERMAL EXPANSION. Maintain entire warm wooden tabletop, dark teal velvet curtains, brass overhead rod, soft-focus reels, sea-green pegboard, warm practical lighting, little closed clapperboard left, the first two amber and two unfilled dots, counter 2/5 and pause at upper right. Top center HUD now reads exactly "Warm the props" in warm cream handwriting. Replace all existing cups and logger with THREE touchable scientific props side by side on one elegant vintage low, wide red enamel warming bench with a brass rotary temperature knob and an amber pilot light. Make them readable at a glance. No quiz, no labels.
> LEFT: a miniature straight section of STEEL RAILWAY TRACK facing side-on horizontally across the table. Two short straight steel rails meet END-TO-END with a small visible vertical expansion GAP between their squared-off ends, straight alignment on regular dark wood or brass sleepers. One large round brass magnifying glass on a thin upright stand is centered over this gap, its lens magnifies the tiny break between the left and right ends. You can see a single thin vertical slit of daylight across the steel in the magnifier. The rails stay straight.
> MIDDLE: a simple liquid expansion apparatus. A classic upright oversized glass spirit thermometer with a round filled red bulb at the bottom and one thin continuous red liquid column rising from that bulb inside a very slender vertical transparent glass capillary on a cream backplate. A few regular black scale ticks and NO NUMBERS. Red column stops two thirds up, one little brass marker on the side a little below current liquid level. Its bulb is gently warmed in a small clear water bath. No separated droplets.
> RIGHT: same temperature water bath, transparent rigid round glass bottle containing only AIR, with an orange rubber balloon fitted tightly over the neck. A small softly rounded, partially inflated orange balloon arches directly from the bottle rim. The dry bottle's lower half sits INSIDE a separate broad clear glass container of warm water. Show the rim of the water container passing around the middle of the bottle, no water in the bottle. Warm water is clear and calm, no steam, no boiling, no fire. Faint satin highlights on the balloon, high quality glass, chipped enamel. All three stations fully visible, balanced and distinct on this shared retro warming bench. The controller is low down and easy to reach. One coherent tabletop shot. No extra equipment, hands, charts, writing or UI overlays. The last three images are only style reference.

</details>

## 06 · 调整气球和放大镜的大小

参照上一稿。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Correct two small mechanical details in image ONE while keeping the whole 4:3 scene and its layout exactly. The brass magnifier center is currently too high over the miniature rail. Lower the entire circular magnifier and shorten its thin vertical support so that the CENTER of its glass is directly in front of the actual steel track. Magnified steel must line up with actual steel on both sides: put the middle of the magnified expansion gap at the SAME HEIGHT as the track, about 64% down the image. Make the circular magnifier about 85 percent of its current diameter so that its foot still rests on the red bench. The lens shows the two aligned squared steel ends with a very narrow VERTICAL SLIT of daylight BETWEEN THEM. It is not a second rail, the lens magnifies just a few actual millimeters.
> Secondly, reduce the orange balloon's entire round body to just over HALF the current diameter while keeping its short rubber neck stretched over the exact glass bottle at the right. It is only slightly inflated with gently warmed air. Keep the lightly rounded orange balloon's bottom attached over the neck, about half the width of the bottle, not filling the space above it. No new elements. The clear rigid bottle inside the water bath contains dry air. Preserve the single spirit thermometer, red bulb and red column above the marker exactly as in input 1. Preserve all controls, rail feet, glassware, table composition, 4:3 crop, lettering, wood, work lights and materials. No new words or arrows. Final three images are materials context only.

</details>

## 06 · 把放大镜落到轨缝前

参照缩小气球后的画面。[操作定稿](../concept/expansion-and-melting/01-play.jpg)。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Keep this beautiful 4:3 tabletop still exactly the same except for ONE adjustment to the round brass magnifying glass in front of the track on the left. The lens is up in the air and magnifies empty space. To fix it, remove the magnifier's vertical stalk completely, reduce its diameter very slightly and REST the circle of the magnifying lens DIRECTLY ON its low round brass tabletop base. The bottom rim of the round magnifier must touch its brass foot. This will put its center at the vertical height of the actual model railway track. Within the lowered lens show the joint in the steel rail just behind it, enlarged: a hairline dark vertical gap separating the left and right silver steel rail ends, with the rail top surfaces precisely level. The magnified silver rail lines up HORIZONTALLY with the steel rail on either side of the brass circle; keep the actual rail in place. Do not change the rest, in particular keep all steel rail feet, absolutely unchanged thermometer and red column, small orange balloon on its bottle, two baths, bench, curtains and English HUD as in the original. Last three photos for material continuity only.

</details>

## 06 · 只露出此刻的冰水温度

参照缩小气球后的暖台和第 04 场《片场开工》的预测画面。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Make the PREDICTION beat for this 4:3 single-player tabletop science game, with the same camera and same red enamel warming bench as in the first picture. Keep the warm-lit wooden tabletop, brass trim, deep teal curtains, reel shelves, central control knob and gently glowing amber pilot light of picture 1. Change to a close, visually unambiguous MELTING ICE experiment on this bench. Remove rail, magnifier, balloon, bottles and old thermometer entirely. Three strong clear elements left to right.
> At LEFT: the retro sea-green and brass temperature logger from image 2. One large cream LCD showing only the CURRENT measured temperature exactly "0°C" in crisp black digits. This is the known initial value. No chart. One braided black cable from this logger goes in an arch to the metal immersion probe in the beaker.
> CENTER: one big clear heatproof glass beaker, flat on the low warm surface. Slightly over half full of clear cool liquid WATER. It contains several chunky clear irregular WATER ICE cubes visibly FLOATING close together AT the water surface. Ice must be mostly underwater with just their shallow frosty upper edges peeking above the smooth horizontal water line, no ice sunk on the bottom. The slim metal probe is supported by a brass rim clip. Its sensing tip ends IN THE WATER under the surface near the ice, clear of the ice cubes, sides and bottom. No steam, flames, boiling bubbles or frost outside. Gentle warming; clearly both liquid AND solid ice remain.
> RIGHT: One chunky vintage teal future reading instrument with an opaque little hinged charcoal shutter and a single cream "?" covering the future temperature readout. Below that, a horizontal brass sliding control with three large ivory markings "↓", "=", "↑" left to right, one brass thumb in the middle below the symbols, to predict the direction of the next reading. This is only a prediction control, no extra probe, cable or number. No answer shown. Make the instruments easy to touch, keep them complete in frame. Front of bench clear.
> Top HUD: four amber dots, cream hand lettering "While ice melts", "4/5" and pause icon. At bottom left a black and cream open clapper reading "ACTION!" as in image 2. No extra text, time graph, arrows outside of the slider, hands, people or labels. Full-bleed 4:3 game capture. Image 2 is instrument and clapper style only. Final three images are only film-set material references.

</details>

## 06 · 让浮冰大部分浸在水里

参照上一稿，保留测温探头的位置。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. Correct ONLY the buoyancy of the three ice cubes in the first attached 4:3 still. Keep the current waterline and change the position of ALL THREE pieces of floating solid clear ice. Move all cubes DOWN about one quarter of a cube height, so that the liquid water nearly covers them. NATURAL WATER ICE is about NINE TENTHS SUBMERGED. Make the ice look like three clean large ice blocks with flat tops gently floating on water, showing only a very THIN SLIVER of ice above the water surface, practically level with the surface, all the rest below. Very important: looking through the side of the beaker, most of the ice is visibly underwater, at least ninety percent, NO half-floating or sinking ice. Keep their frosted blue-white texture, bubbles contained INSIDE the ice only, below the surface. Leave visible liquid below them with the probe tip suspended there several centimeters above the bottom. No steam, ripples or flames. Preserve all other elements unchanged including metal probe, "0°C", cords and positions, current heat and question mark monitor with down / equals / up icons, readings, HUD "While ice melts", 4/5 score and ACTION! clapper, table, lighting and same camera. Last three references are context materials only.

</details>

## 06 · 把黄铜钮停在滑槽外

参照调整浮冰后的画面。[预测定稿](../concept/expansion-and-melting/02-prediction.jpg)。

<details>
<summary>展开提示词</summary>

> Use case: precise-object-edit. A tiny usability correction on the first photo. Change ONLY the small brass slider knob on the right-hand green device beneath its black hinged cover. Currently the knob at the center indicates an answer, which we want to avoid. Keep the three crisp ivory symbols "↓"   "="   "↑" untouched and visually unselected. Keep the uninterrupted horizontal straight empty slot below these three symbols. Move the round brass thumb-piece OFF that slot, into a separate little docking cup that is to the far LEFT of the symbols, on the bottom-left corner of the teal box, LEFT even of the down arrow, unattached. It is a little golden circle that one will be able to drag onto the slot, but presently it is parked outside the range. It must NOT sit underneath the equal sign or underneath any icon. Do not change anything else about the instruments or their positions. Preserve ALL other features of the image exactly, the floating ice mostly submerged just as pictured, the same probe and reading "0°C", the single "?”, glowing amber lamp, "While ice melts", "4/5", "ACTION!" and the rail holding curtains. Same framing, lighting and dimensions. Last three pictures are material references only.

</details>
