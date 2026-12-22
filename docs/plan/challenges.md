# 挑战题题库（第一版）

每个世界打完后的一组题。写法对标新加坡小四科学选择题：四个选项，只有一个对。**每题第一个选项是答案**，显示时打乱。选错后显示“说明”一句再重选；只记第一次的选择。括号里是对应的大纲条目。

实现：数据放进 `src/games/<engine>/challenge.ts`，沿用 `src/kit/quiz.ts` 的 `Question` 结构（`ask`、`options`、`why`、`objectives`），不要记者和拍照的演出，纯卡片。需要图的题在题干后写了【图】，由代码用该世界的引擎画一张静态图。

## 植物

**P1（P01）** 【图：一株植物，叶标 X，茎标 Y，根标 Z】哪个部位从土壤里吸收水分和矿物质？
Which part takes in water and mineral salts from the soil?
- Z / Z
- X / X
- Y / Y
- X 和 Y / X and Y
说明：根把植物固定在土里，并吸收水分和矿物质。 / Roots hold the plant in the soil and take in water and mineral salts.

**P2（P01）** 茎有哪两个作用？
What are two functions of the stem?
- 支撑植物，并把水分运到叶子 / It supports the plant and carries water to the leaves
- 制造养分，并吸收水分 / It makes food and takes in water
- 吸收阳光，并固定植物 / It traps sunlight and holds the plant in the soil
- 吸收水分，并制造养分 / It takes in water and makes food
说明：茎撑起叶和花，把根吸收的水分往上运，也把叶子制造的养分运到其他部位。 / The stem holds up the leaves and flowers, carries water up from the roots and carries food made by the leaves to other parts.

**P3（P01）** 一株植物被搬进黑暗的柜子里，照常浇水。几天后它长得很差。最可能的原因是什么？
A plant is moved into a dark cupboard and watered as usual. After some days it grows poorly. What is the most likely reason?
- 叶子得不到光，制造不出养分 / Its leaves get no light, so they cannot make food
- 根吸收不到水分 / Its roots cannot take in water
- 茎不能运送水分 / Its stem cannot carry water
- 柜子里没有空气 / There is no air in the cupboard
说明：叶子需要光才能制造养分。 / Leaves need light to make food.

**P4（I01）** 小明想知道“水的多少会不会影响植物长高”。他准备了两盆同样的植物。为了公平，他应该怎样做？
Ming wants to find out whether the amount of water affects how tall a plant grows. He has two identical pots of the same plant. What should he do to make the test fair?
- 两盆浇不同量的水，放在同一个地方 / Give the pots different amounts of water and put them in the same place
- 两盆浇不同量的水，一盆放窗边，一盆放柜子里 / Give different amounts of water; put one by the window and one in a cupboard
- 两盆浇同样多的水，放在同一个地方 / Give the same amount of water and put them in the same place
- 两盆浇同样多的水，一盆放窗边，一盆放柜子里 / Give the same amount of water; put one by the window and one in a cupboard
说明：只改变要研究的那一样（水量），其他都保持相同。 / Change only the one thing being tested (the amount of water) and keep everything else the same.

**P5（P01）** 把一枝白色的花插进红色的水里，过了一天花瓣变红了。这说明了什么？
A white flower is placed in red-coloured water. A day later its petals turn red. What does this show?
- 茎把水分往上运送 / The stem carries water upwards
- 花瓣能制造养分 / The petals make food
- 根能吸收阳光 / The roots take in sunlight
- 叶子能吸收水分 / The leaves take in water
说明：有颜色的水沿着茎里的管道被运到花瓣。 / The coloured water was carried up through tubes in the stem to the petals.

## 热

**T1（T01）** 下面哪一个不是热源？
Which of these is not a source of heat?
- 毯子 / A blanket
- 太阳 / The Sun
- 点着的蜡烛 / A lit candle
- 通电的电炉 / A switched-on electric stove
说明：毯子自己不发热，它只是让热不容易散走。 / A blanket does not give out heat; it only slows down heat loss.

**T2（T02）** 一杯 80°C 的热茶和一桶 40°C 的温水相比，哪一句是对的？
A cup of tea at 80°C is compared with a pail of water at 40°C. Which statement is correct?
- 茶的温度更高，但一桶水含有的热更多 / The tea has a higher temperature, but the pail of water has more heat
- 茶的温度更高，所以含有的热也更多 / The tea has a higher temperature, so it also has more heat
- 两者温度一样 / They have the same temperature
- 水的温度更高 / The water has a higher temperature
说明：温度表示冷热的程度；热是能量，量多的温水可以比一小杯热茶含有更多的热。 / Temperature tells how hot something is. Heat is energy, and a large amount of warm water can have more heat than a small cup of hot tea.

**T3（T03）** 把一个冷的金属勺放进热汤里。热怎样传递？到什么时候为止？
A cold metal spoon is put into hot soup. How does heat flow, and until when?
- 从汤传到勺，直到两者温度相同 / From the soup to the spoon, until both are at the same temperature
- 从勺传到汤，直到两者温度相同 / From the spoon to the soup, until both are at the same temperature
- 从汤传到勺，直到汤变冷 / From the soup to the spoon, until the soup is cold
- 冷从勺传到汤 / Coldness flows from the spoon to the soup
说明：热从较热的物体传到较冷的物体，直到温度相同。 / Heat flows from a hotter object to a colder one until both reach the same temperature.

**T4（T07）** 锅是金属做的，锅柄常用塑料或木头做。为什么？
A pot is made of metal, but its handle is often made of plastic or wood. Why?
- 金属传热快，塑料和木头传热慢 / Metal is a good conductor of heat; plastic and wood are poor conductors
- 金属传热慢，塑料和木头传热快 / Metal is a poor conductor of heat; plastic and wood are good conductors
- 塑料和木头比金属结实 / Plastic and wood are stronger than metal
- 塑料和木头会自己发热 / Plastic and wood give out heat
说明：金属是良导热体，让食物很快变热；塑料和木头是不良导热体，手握着不烫。 / Metal conducts heat well so food heats quickly; plastic and wood conduct heat poorly so the handle stays cool.

**T5（T05）** 金属瓶盖拧得太紧打不开。用热水冲瓶盖后就容易打开了，因为瓶盖……
A metal lid is stuck tight on a glass jar. After hot water is poured over the lid it opens easily, because the lid…
- 吸收热后膨胀了一点 / gained heat and expanded slightly
- 吸收热后收缩了一点 / gained heat and contracted slightly
- 放出热后膨胀了一点 / lost heat and expanded slightly
- 被热水融化了 / was melted by the hot water
说明：物体吸收热会膨胀，放出热会收缩。 / Things expand when they gain heat and contract when they lose heat.

**T6（T06，I03）** 【图：温度—时间折线，从 -10°C 上升到 0°C，在 0°C 保持一段，再上升】一块冰被加热，温度变化如图。平的那一段发生了什么？
A block of ice is heated and its temperature is shown in the graph. What is happening during the flat part?
- 冰正在融化成水 / The ice is melting into water
- 水正在沸腾 / The water is boiling
- 冰没有吸收热 / The ice is not gaining heat
- 水正在结冰 / The water is freezing
说明：冰在 0°C 融化，融化时仍在吸收热，但温度不变。 / Ice melts at 0°C. It keeps gaining heat while melting, but its temperature stays the same.

## 物质

**M1（M01）** 把一个空杯子口朝下直直地压进水里，杯底的纸巾没有湿。这说明了什么？
An empty glass with a paper towel stuck at its base is pushed straight down, mouth first, into water. The towel stays dry. What does this show?
- 空气占有空间 / Air occupies space
- 空气有质量 / Air has mass
- 水不能进入玻璃 / Water cannot pass through glass
- 纸巾不吸水 / The towel cannot absorb water
说明：杯里的空气占着空间，水进不去。 / The air in the glass takes up space, so water cannot enter.

**M2（M02）** 把 200 毫升的水从杯子倒进一个花瓶。水的什么变了，什么没变？
200 ml of water is poured from a cup into a vase. What changes and what stays the same?
- 形状变了，体积没变 / Its shape changes; its volume stays the same
- 形状和体积都变了 / Both its shape and its volume change
- 形状没变，体积变了 / Its shape stays the same; its volume changes
- 形状和体积都没变 / Neither its shape nor its volume changes
说明：液体没有固定的形状，但有固定的体积。 / A liquid has no definite shape but has a definite volume.

**M3（M02）** 下面哪一个既没有固定的形状，也没有固定的体积？
Which of these has no definite shape and no definite volume?
- 气球里的空气 / The air in a balloon
- 一块石头 / A stone
- 一杯牛奶 / A cup of milk
- 一枚硬币 / A coin
说明：气体会充满整个容器，还可以被压缩。 / A gas fills its whole container and can be compressed.

**M4（M02）** 两支针筒，一支装满空气，一支装满水，都堵住出口。用力推活塞，会怎样？
Two syringes, one filled with air and one filled with water, have their nozzles sealed. What happens when each plunger is pushed hard?
- 装空气的能推进去一些，装水的推不动 / The one with air can be pushed in a little; the one with water cannot
- 两支都能推进去 / Both can be pushed in
- 两支都推不动 / Neither can be pushed in
- 装水的能推进去一些，装空气的推不动 / The one with water can be pushed in a little; the one with air cannot
说明：气体可以被压缩，液体不能。 / A gas can be compressed; a liquid cannot.

**M5（M03）** 要量出一块小石头的体积，应该用什么？
Which should be used to find the volume of a small stone?
- 装了水的量筒 / A measuring cylinder with water
- 天平 / A balance
- 温度计 / A thermometer
- 尺子 / A ruler
说明：把石头放进量筒的水里，水面上升的部分就是石头的体积；天平量的是质量。 / Put the stone into water in a measuring cylinder; the rise in water level is its volume. A balance measures mass.

**M6（M01）** 一个球打足气之后，比没打气时重了一点。这说明了什么？
A ball is slightly heavier after it is pumped full of air than before. What does this show?
- 空气有质量 / Air has mass
- 空气占有空间 / Air occupies space
- 空气没有固定的形状 / Air has no definite shape
- 球变大了所以变重 / The ball is heavier because it is bigger
说明：物质都有质量，空气也是物质。 / All matter has mass, and air is matter.

## 光

**L1（L01）** 下面哪一个是光源？
Which of these is a source of light?
- 点亮的手电筒 / A lit torch
- 月亮 / The Moon
- 镜子 / A mirror
- 白纸 / A sheet of white paper
说明：光源自己发光；月亮、镜子和白纸只是反射别处来的光。 / A light source gives out its own light. The Moon, a mirror and white paper only reflect light.

**L2（L01）** 在有灯的房间里，我们为什么能看见桌上的书？
Why can we see a book on the table in a lit room?
- 灯光照到书上，再反射进我们的眼睛 / Light from the lamp hits the book and is reflected into our eyes
- 光从眼睛射到书上 / Light travels from our eyes to the book
- 书自己发光 / The book gives out its own light
- 灯光直接进入眼睛 / Light from the lamp goes straight into our eyes
说明：我们看见不发光的物体，是因为它反射的光进入了眼睛。 / We see an object that does not give out light when light reflected from it enters our eyes.

**L3（L02）** 影子是怎样形成的？
How is a shadow formed?
- 光沿直线传播，被物体挡住 / Light travels in straight lines and is blocked by an object
- 光绕过物体 / Light bends round an object
- 物体吸收了所有的光 / The object takes in all the light
- 物体发出黑色的光 / The object gives out dark light
说明：光沿直线传播，照不到物体后面，就形成影子。 / Light travels in straight lines, so it cannot reach the space behind an object. That is the shadow.

**L4（L04）** 灯和墙都不动，把物体从靠近墙的位置移向灯。墙上的影子会怎样？
A lamp and a wall stay still. An object is moved from near the wall towards the lamp. What happens to its shadow on the wall?
- 变大 / It becomes bigger
- 变小 / It becomes smaller
- 大小不变 / It stays the same size
- 消失 / It disappears
说明：物体离光源越近，挡住的光越多，影子越大。 / The nearer the object is to the light source, the more light it blocks and the bigger its shadow.

**L5（L02）** 用同一盏灯分别照一块木板、一块磨砂塑料和一块透明玻璃。哪一个的影子最淡？
The same lamp shines on a wooden board, a piece of frosted plastic and a piece of clear glass. Which casts the faintest shadow?
- 透明玻璃 / The clear glass
- 木板 / The wooden board
- 磨砂塑料 / The frosted plastic
- 三个一样 / All the same
说明：透明的物体让大部分光通过，影子最淡；不透明的物体挡住全部的光，影子最深。 / A transparent object lets most light through, so its shadow is faintest. An opaque object blocks all the light and gives the darkest shadow.

## 人体

**H1（H02）** 【图：消化系统，口 A、食道 B、胃 C、小肠 D、大肠 E】食物依次经过哪些部位？
In what order does food pass through these parts?
- A → B → C → D → E
- A → C → B → D → E
- A → B → C → E → D
- A → B → D → C → E
说明：口、食道、胃、小肠、大肠。 / Mouth, gullet, stomach, small intestine, large intestine.

**H2（H02）** 消化好的食物主要在哪里被吸收进血液？
Where is most digested food absorbed into the blood?
- 小肠 / The small intestine
- 胃 / The stomach
- 大肠 / The large intestine
- 食道 / The gullet
说明：小肠完成消化，并把消化好的食物吸收进血液。 / Digestion is completed in the small intestine, where digested food is absorbed into the blood.

**H3（H02）** 大肠的主要作用是什么？
What is the main function of the large intestine?
- 从没消化的食物里吸收水分 / To absorb water from undigested food
- 把食物磨碎 / To break food into small pieces
- 把食物和消化液搅拌在一起 / To mix food with digestive juices
- 把食物推到胃里 / To push food into the stomach
说明：大肠吸收水分，剩下的没消化的食物排出体外。 / The large intestine absorbs water; the undigested food left is passed out of the body.

**H4（H01）** 跑步时，氧气和消化好的食物是靠哪个系统送到腿部肌肉的？
During a run, which system carries oxygen and digested food to the leg muscles?
- 循环系统 / The circulatory system
- 呼吸系统 / The respiratory system
- 消化系统 / The digestive system
- 骨骼系统 / The skeletal system
说明：呼吸系统吸入氧气，消化系统消化食物，循环系统用血液把它们送到全身。 / The respiratory system takes in oxygen, the digestive system digests food, and the circulatory system carries both in the blood to all parts of the body.

**H5（H01）** 弯起手臂时，骨头和肌肉是怎样配合的？
How do bones and muscles work together when you bend your arm?
- 肌肉收缩，拉动骨头 / A muscle contracts and pulls on the bone
- 骨头收缩，拉动肌肉 / The bone contracts and pulls on the muscle
- 肌肉推动骨头 / A muscle pushes the bone
- 骨头自己弯曲 / The bone bends by itself
说明：肌肉只能拉不能推，所以成对工作；骨头支撑身体。 / Muscles can only pull, so they work in pairs. Bones support the body.

## 每个世界最后

一个可以不填的输入框：**你还想知道什么？** / What else do you want to find out?（H03、M04、P02、V01）孩子写的原话存进本子，不评分。
