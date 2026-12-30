# 寂静岭 2 · 南谷行路图册

**[打开图册](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625)　[历史场景对照](https://xuanranran.github.io/silent-hill-2-route-atlas/compare.html?v=625)　[3D 选图页](https://xuanranran.github.io/silent-hill-2-route-atlas/guide3d.html?v=625)　[室内图与收藏](https://xuanranran.github.io/silent-hill-2-route-atlas/rooms.html?v=625)**

[从观景台出发](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-1)　[资料馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-73)　[监狱](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-74)　[抽象爸爸](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88)　[迷宫入口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-89)　[冷库与港口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-103-2)　[湖景酒店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-104)　[终局](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-130)　[查看核对记录](REPORT.md)

**[新游戏＋取电锯](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625&ng=1#route-2-step-6)**　[南谷东部收藏地图](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-CityEast)

从墓园西门出去，沿湖边小路走到寂静岭牧场。电锯插在牧场招牌对面的原木堆上。普通首轮没有这把武器，可在「地图筛选」或「设置」切换周目。

### 6.2.5 快速打开 3D 地图

- 从 3D 链接直接打开时，会先请求目标楼层。平面底图留到切回平面时再读。单独查看平面图不会下载三维场景。
- 分层图优先显示当前层，再补齐其余楼层。连续换层会取消已经用不到的请求。最近看过的楼层可以复用浏览器内存和显卡缓存。
- 带宽允许时，空闲期间会提前读取一处可能要去的楼层。浏览器报告省流量或慢速网络时关闭预取。缓存有容量上限。
- 这一版沿用全部模型和材质。下载后仍可从 index.html 离线打开。维护者可用 `npm run test:stream` 比对所有场景包经两条路径解码后的数据。

### 6.2.4 分层路线和潜伏人偶

[分层路线与建筑定位](https://xuanranran.github.io/silent-hill-2-route-atlas/changes.html#floors)　[查看人偶起点](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625&visit=25#walk-25-foe-925)　[204 室夹缝](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625&visit=25&hide=1#walk-25-foe-925)　[行动与藏点](https://xuanranran.github.io/silent-hill-2-route-atlas/activity.html?v=625)

- 在 3D 里点「分层」或「整栋路线」。点楼层编号放大，点金色箭头查看上下楼的走法。用「上一处换层」和「下一处换层」按顺序预览，点「看全楼」返回。点「接着走」才切到目标任务。
- 等待触发的人偶以模型和橙色虚线圈标出。点「查看藏点」可预览同一只人偶的不同藏身姿态。候选藏点不会计作额外的敌人。回放只演示移动，不推进任务进度。
- 13 组跨层场景、74 处楼层衔接和 24 个建筑特写可从目录直接进入。楼板间距按可读性调整，金色箭头表示通行方向。
- 读图时按需加载对应区域的 3D 场景和动作分片。平面攻略可以单独使用。

### 6.2.1 立体场景

[尼利街与咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-7)　[大杰咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-8-sbigjay)　[索尔街公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-9-step-3-stack)　[观景台与森林水井](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-1)　[医院接待处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-38)　[历史资料馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-73)

- 选「平面图」只读取平面攻略。切换到 3D 后可查看场景加载进度，点「全图」能看到整个地区。
- 街区和房间使用同一套材质。放大能看到窗台、屋面高差、遮阳篷、桌椅与货架。点「附近」进入沿线店面。
- 墙高和树冠默认自动避开路线。用「原高」查建筑或植被的高度，用「轮廓」查门洞和通路。平面图、进度与原有路线同步。
- 带斜线的地块缺少楼高依据。部分背景建筑只表示外形。门能不能开，请看路线进度和通行标记。桌上的餐具、纸张等装饰不表示可拾取物品。
- 立体图按视野载入已测量的场景，缩放时保留同一套几何细节。浏览器需支持 WebGL 2 和解压流才能显示完整立体图。

### 街区与室内路线

- 顶栏切换「平面图」和「3D」，也可按 V。右侧按章节列出任务，展开当前任务即可点选步骤。手机点地图下方的「章节路线」。走法和提醒都在地图下面。
- 3D 街区把观景台、墓园、牧场和南谷东西两侧接在一起。里世界单独成图。点「全图」看整体，点「本段」回到走线。可左右滑动窄屏工具栏。
- 有多层的建筑在街上显示屋顶，走到入口后按进度切换楼层。点建筑名称旁的 › 也能进入。花店和咖啡馆等单层室内直接放在街区上。斜线地块只有地图轮廓，没有核实的楼高。
- 点「通行」可查看这段的门、门锁和车底爬行点。门况按攻略进度推演。配置里未记录最终角度的门在通行时会让出门洞。图册不读取存档。
- 默认只看整段沿线敌情。切到「本层全部」可以看支路和其他阶段。大杰咖啡馆的后厨和东侧过道只能触发其中一处。在敌人面板切换从店内或街侧靠近，计数保持为一处。只在前厅读字条不会经过这两个触发区。

[索尔街公寓全程](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-9-step-3-stack)　[林边正门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-11-step-9)　[大杰咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-8-sbigjay)　[典狱长楼梯门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-83-step-5)　[南谷全景](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-1-world)　[里世界全景](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-69-world)

### 操作与镜头

点顶栏的「3D」，或直接查看 [医院储藏室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-64-step-7)、[蓝溪公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-28)、[索尔街公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-9-step-3-stack) 和 [迷宫八角厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-98)。

- 「立体场景」按关卡尺寸绘制墙、门、楼梯与景物，用颜色区分材质。选「轮廓」可以专心看通路。分层视图会拉开楼板间距，方便看清上下关系。
- 墙高可选「自动」「低墙」「原高」和「贴地」。原高优先用测得的构件高度，资料不足的墙段沿用同一区域的参考值。光线可以单独调节。
- 「旋转」下单指或鼠标左键拖动。双指或鼠标右键拖动可平移。双指或滚轮缩放。「朝北」回正方向，「定位」寻找当前箭头，「复位」返回整段视角。
- 保持「跟随」开启时，播放和拖动进度条都会移动镜头。手动平移可暂停跟随。点「收起」扩大地图，点「步骤」恢复。顶部「操作」列出各项手势和快捷键。
- 在「敌情」旁点击「去程」「回程」或地点，切换显示范围。位置数随步骤变化。同一位首领多次登场时，菱形表示其他出场位置。
- 监狱拉错绳子后，可选[西侧落点](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-87-g1)或[东侧落点](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-87-g2)。下层有 13 个随机候选位置，单次抽取上限为 8。按主线播放会直接去停尸间。

### 3D 敌人动态

[直接查看钢管护士](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-42-foe-1190-model-nurse2)　[双三角头](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-130)　[铁网下的曼达林](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-100-foe-1216-model)

- 地图上默认同时播放所有可见敌人的原地动作。点「敌人」可选「全部动态」「仅选中」「静止」。动作不改变地图锚点。系统偏好减少动态效果时，初始为静止。
- 点任意敌人会自动读取对应的高清模型。点「动态原模」可以自由旋转、环视、平移、缩放，拖动时间轴或慢放。用「复制链接」可分享这个位置和选中的造型。
- 高清资源由网页按需载入。支持 WebGL 2 的设备会用图形处理器完成骨骼变形和绘制。若浏览器禁用 WebGL 或资源不可用，图册可用彩色深度图做动态预览。

### 地下室与护士

- [里世界医院地下室第七步](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-64-step-7)显示储藏室的一只匍匐卧躯。在「敌人」选择「当前阶段」可以只看这段。全层仍会显示其他房间和可能在其他时间启用的敌人。
- [护士的游戏造型](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-42-foe-1190)按各点的候选范围展示。允许切换时可预览其他款式，不能预测当局选择。站立护士可以原地待机，保持原来的位置。地图和待机动作均为指引示意。

### I7 东侧隔间

在「落回三楼 → 血肉之唇」点「I7 破墙取物」，或打开[撞墙前](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-54-ward-1)和[北段已破](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-54-ward-2)对照。等首领落地冲撞木隔墙，看到靠近走廊的一端破开后，从缺口进入。击败首领会直接转场。图中保留六处补给候选点，实际补给随本局变化。

### 立体敌情和动态传送带

[蓝溪阀门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-28)　[护士](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-42-foe-1190)　[倒挂人偶](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-43-foe-1178)　[监狱墙面](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-79-foe-1306)　[铁网下方](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-100-foe-1216)　[员工区巡逻](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-118-foe-1289-at-5)　[双三角头](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-130)

- 打开「3D」，点右上角「敌人」。默认看整段沿线。分阶段的路段可选「当前阶段」跟随步骤变化。例如蓝溪公寓拆阀门之前和之后，显示的配置分别为 8 处和 5 处。
- 「本层全部」包含可选房间、未确认会启用的事件和初始倒地的配置。一个配置只选一个位置。地图上的处数表示位置记录，同一场首领战可能分阶段记录多次。
- 悬停查看提示。点模型或清单定位，再点「动态原模」可单独旋转和缩放。部分活动位置能切换到对应的「刷出点」。返回平面图可查看已收录的行动区域与触发条件。
- 「传送带」让箭头沿去程、折返和跨层方向移动，独立于播放进度。开启系统减少动态效果时默认静止。点击按钮可以切换，关闭后仍保留方向箭头。

### 楼层与场景 3D

[林边公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-12)　[蓝溪公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-28)　[医院表世界](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-42)　[里世界医院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-62)　[历史资料馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-73)　[托卢卡监狱](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-74)　[抽象爸爸](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-88-1)　[迷宫](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-98)　[冷库与港口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-103-2)　[湖景酒店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-104)　[里世界酒店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-126)　[最终战](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-130)

点「本段」看整段走法，点「分步」放大当前操作。「本层」显示整个楼面，「分层」或「整栋路线」展示楼层关系。薄荷绿是去程，蓝色是折返，金黄色连接线表示换层。

拖动旋转，按住 Shift 拖动或点「平移」移动视野。触摸屏双指平移或缩放。「俯视」改变视角，「朝北」校正方向，「复位」回到当前段的初始视角。选择步骤、播放、拖进度条都能定位。

点「物资与收藏」可筛选手枪、霰弹枪、步枪弹药、健康饮料、注射器、备忘录、奇怪照片和旧日回响。点清单会定位，图标可悬停或点开。总览时小圆点表示物品，靠得近的图标可合并计数。切换至「本层」或放大后查看详情。游戏周目和难度沿用主图设置。

**[医院二楼 C1 与 C2 间的门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-42-step-6)** 初始上锁。出电梯先从走廊侧拔东楼梯门栓，去 C3 存档。沿东廊向北到 C5，左转至护士站前，穿中廊向南。再向东，从 C1 一侧开双门，折回院长办公室。之后从东梯上来就能走南廊。另见 [蓝溪 209 内门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-30-step-5)、[药房南门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-47-step-5) 和 [医院屋顶](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-53-r)。

迷宫换区时先确认魔方朝向。三间可选补给房各有独立走线，分别是[桌旁](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-92-b1)、[柜旁](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-100-b2)和[步枪子弹](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-100-b3)。取完物品按原桥返回。魔方的变化、坠落和战斗换场以相应段的提示为准。

楼层剖面优先采用关卡构件、楼层底图和门窗的通行记录。升降、破墙和部分剧情场景采用示意。物品按配置点或交付位置标记，敌人会随剧情和玩家操作移动。

### 南谷室内与立体路线

[索尔街公寓 3D](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-9-step-3-stack)　[杰克旅馆 3D](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-35-step-2-stack)　[白日梦剧院 3D](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#walk-37-step-4-stack)

花店、咖啡馆、酒吧和唱片店等地点的室内图直接贴在南谷街图上。在地图下方切换「室内 · 自动」或指定楼层。跟随主线时，逐步查看、播放或拖动进度条都会更新楼层。鼠标悬停时，高亮沿当前层的建筑外缘显示。

点「整栋 3D」打开楼层路线。索尔街公寓从正门到后院出口共 23 步。取到 5 室钥匙后，从办公室内侧开门上楼，去 7 室取字条，开 5 室穿两道缝。二楼翻北窗后沿外廊向西，转身向东上消防梯，到三楼再往西翻入 9 室。取「2」号按钮，检查隔壁房门后穿到屋顶，从东侧长梯下楼，开后院栅门回到索尔街。

### 南谷西部新增走法

- [旅馆东门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-35~katz)　离开停车场后右转，沿曼森街向南，到卡茨街右转。沿街向西触发剧情。
- [后巷追逐](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-36~katz)　剧情结束后从警车旁继续。向南跑到路口靠右，穿小车库。由篮球架旁进棚屋，推开南门穿后院，绕到木桌北侧挪开木板。穿围栏后绕过护栏、上台阶，等玛丽亚开门。
- [千斤顶车库 · 白天](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-34-garage)　[夜间补拿](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72-garage)　从公园西口沿内森大道往西，在奥坦提斯加油站西侧绕到后院，从绿色汽车下取操纵杆。往东原路返回，进公园南侧停车场。到[车库北面](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72~garage)顶起卷帘门，从门下钻进去拿红柜上的照片 08。卷帘门落下后，从里面打开小门离开。白天要留意汽车落下后的敌人。主线连播会跳过这条支线。
- 如果已经取得操纵杆，可从[停车场入口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72-garage-step-6)开始。已经拿过的物资不保证重访时还在。

**[瑰水公园 · 日间](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-34~park)　[月光树林](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-37~moon)　[瑰水公园 · 夜访](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72~park)**

园内的浅色路面、台阶、桥和喷泉直接印在南谷西部大图上。点左下角地名可放大园区，再点一次回到刚才的视野。点「看原图」可以对照游戏底图。要看不带主线的步道，可打开[公园图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-CityWest~park)或[树林图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-CityWest~moon)。

**手机和平板**　在地图上用两根手指张开放大、捏合缩小。移动两指可同时平移，松开一指后可继续拖动。点「全图」恢复整张地图，在地图外滑动可滚动页面。

图标和步骤会跟着地图移动，靠近边缘或互相遮挡时会自动让开。松手后保留最后一帧的布局。点击步骤文字可以放大查看，旁边的小门可打开室内图。

普通流程按游玩顺序排好。点「播放」跟随箭头，点编号或「分步」放大一段。空格暂停，左右方向键切换分图。点「整段」返回全段路线。选中某一步时，复制地址栏即可分享这个位置。

| 想看什么 | 在哪看 |
| --- | --- |
| 红方块存档 | 点击红方块或「存档顺序」可放大到达位置。全程经过 44 处，计入回访共 76 次，需要在游戏内手动保存 |
| 观察巡逻 | 酒店有 9 处观察提醒。「设置」里可改成「停下等我继续」，等敌人走开再按继续 |
| 监狱天平 | 「解谜与结局」选第 09 章，查五次配重和对应出口，点击某一行定位 |
| 开门、翻窗、穿缝、梯子 | 「通行点」按经过顺序列出操作和钥匙，点一下定位 |
| 沿线或全图敌人 | 「地图筛选」默认只看当前段。切换「全图显示」可看本层其他配置位置。夜间重访西部时，地图只显示本段可用的图层。点「敌情」中的单条记录再看其活动点 |
| 小图标与引线 | 备忘录用金色纸页，旧日回响用紫色眼睛，奇怪照片用品红相框，电锯用橙色图标。物资深蓝，敌人暗红。图标移位避让时，实心小圆点是原始落点。鼠标悬停查看信息，直接拖动可平移底图 |
| 任务道具 | 点章节列表里的路线，显示这一段的钥匙图标。再点当前段可隐藏。普通播放和「图例地图」不铺满任务道具 |
| 目标文字与指示 | 默认隐藏。在「地图筛选」勾选「显示全部目标文字与指示」，也可在「设置」里开关 |
| [分层图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-Labyrinth_FearPathUp) | 可整组选中物资、敌人和收藏品，也可逐个切换。右侧数字统计配置点 |
| 迷宫魔方 | 在迷宫图下方点符号，比较三面图案、楼梯方向和出口 |
| 备忘录、奇怪照片、旧日回响 | 主线地图与图例地图默认显示，可按「只看收藏」或单独选择。从「图鉴」也能查看地点和大图 |
| 武器、任务道具、存档点和敌人 | 在右上角「物资」单独查看。药品和弹药已移到地图筛选 |
| 首轮、新游戏＋、战斗和谜题难度 | 「设置」里分别切换。难度补给只按可核实的首领战配置调整 |

去程默认薄荷绿，回程蓝色。金色短线提示交互位置。虚线用于室内行动和特殊通路。

**深红色波浪线**表示封锁。主线默认按本段走法显示，点击地图下方的「封锁」或「封路」查看通行说明。图例地图与「看原图」汇总各时段的笔迹。若曾关闭通行标记，可在「设置」中恢复「门洞、存档与本段封锁」。

[蓝溪公寓首段](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-25)默认显示 22 处。212 室北门和卫生间破口会随进度改变。[破墙取分针](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-29)后，下一段会标出封住的破口。

### 按流程看敌人

[蓝溪公寓三楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-28)默认选中「整段沿线」。点「去程」看穿过 306 到 304 的 8 处提示，点「回程」看拆下阀门后的 5 处候选，再点「整段沿线」恢复。回程可能有一只爬行的卧躯从别处接近。点「沿线敌情」或悬停图标可以查看触发时机。看到「与分图…为同一配置点」时，要留意仍在活动的旧敌人。

[116 室到泳池](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-22)　[医院装油折返](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-41)　[淋浴房拿砝码前](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-80-1)　[拿到砝码后](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-80-2)　[迷宫八角厅去程](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-98)　[取钳后返回](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-100)

### 迷宫的五件补给

[初次见玛丽亚](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-89)时，魔方支路尚未连通。回中心后，点标题旁的「补给房」查看房间。下列转法都从对应阶段刚重置时算起。如果已经转动过，先看图案和实际连桥是否对上。

| 何时 | 入口与物品 |
| --- | --- |
| 腐烂区后 | [桌上补给](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-cube-1)　向下两次。桌上有手枪弹和健康饮料 |
| 荒芜区后 | [柜边补给](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-cube-2)　向右两次，划痕面倒置。两侧各有一件补给 |
| 荒芜区后 | [步枪子弹](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-cube-3)　向右两次再向上。双横在上，双环在下，走下层侧廊到床头柜 |
| 荒芜区后 | [奇怪照片 21](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-100-1)　向下两次，划痕面转正，进入魔方下楼拾取 |

### 里世界南谷的敌人

[医院后巷](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-69)　[湖畔餐厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-lakeside-1)　[欢乐汉堡店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burgOW-1)　[洗衣店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-laundry-1)　[北侧隧道](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-71-step-5)

第 7 章默认选择「整段沿线」，显示当前分图沿途可能遇到的敌人。想只看眼前的路段，可在「地图筛选」里选「跟随进度」，再拖动进度条或用地图下方的「沿途」切换地点。选「全图配置」可核对支路及未确认启用的配置点。点位数量按记录计算，实际遭遇随剧情、行动和巡逻变化。

室内图直接在楼层坐标上放置敌人图标。悬停查看位置类型，用「敌人」开关单独控制显示。多个点靠近时，放大地图即可看清。

### 南谷室内图与局部图

**[搜索房间、道具或收藏](https://xuanranran.github.io/silent-hill-2-route-atlas/rooms.html?v=625)**　可以输入「9 室」「2 号按钮」或「旧日回响」，再按地区筛选。

- **从大地图进入**　点建筑轮廓或步骤标签右边的小门。点地图下方的地点名称可以直接查平面图。点步骤文字仍是放大走线。「分步」列表中也可以直接进入对应房间。
- **找沿途地点**　地图下方的按钮按经过顺序排列。播放或拖动进度条时，高亮会跟到对应地点。在「图上选点」中查看本张街图的所有入口，深绿色表示在当前主线经过，米白色表示其他地点。
- **接着走**　室内图上方可以切换上一处和下一处。相邻分图在同一地点接续时，还可点「下一段」。下方箭头按本次经过的步骤前进或后退。只走一部分楼层时，可点「整层步骤」查看全貌。
- **返回地图**　点「×」或浏览器返回，保留进入前的位置。想在大地图上查室内步骤对应的位置，点「定位到主线」。在备忘录、照片、旧日回响和物资分类里，也能从标题旁进入对应房间。

| 分图 | 本段地点与楼层 |
| --- | --- |
| [05](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-5) | [花店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-flower-1-step-1~r5) → [车库与住宅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martin-1-step-1~r5) |
| [06](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-6) | [马丁街住宅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martin-1-step-3~r6) → [街口血迹](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martinSt-1-step-1~r6) → [字条与存档](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martinSt-2-step-1~r6) → [咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-coffee-1-step-1~r6) |
| [07](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-7) | [咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-coffee-1-step-2~r7) → [尼利酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1-step-1~r7) |
| [08](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-8) | [酒吧出门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1-step-4~r8) → [妙乐唱片店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-music-1-step-1~r8) |
| [09](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-9) | [离开唱片店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-music-1-step-4~r9) → [索尔街公寓 1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-1-step-1~r9) |
| [10](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-10) | [公寓 1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-1-step-4~r10) → [2F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-2-step-1~r10) → [3F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-3-step-1~r10) → [后院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-4-step-1~r10) → [尼利酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1-step-1~r10) |
| [11](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-11) | [酒吧大厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1-step-4~r11) → [后屋](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-2-step-1~r11) → [后巷取钥匙](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-car-1-step-1~r11) → [林边公寓门前](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-katz-1-step-1~r11) |
| [34](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-34) | [蓝溪停车场](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bluestairs-1-step-1~r34) → [瑰水公园](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-park-1-step-1~r34) |
| [35](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-35) | [旅馆接待处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-1-step-1~r35) → [108 与 107](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-2-step-1~r35) → [回接待处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-3-step-1~r35) |
| [36](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-36) | [夜总会后门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-1-step-1~r36) → [舞厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-2-step-1~r36) |
| [37](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-37) | [夜总会](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-2-step-3~r37) → [月光树林](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-moon-1-step-1~r37) → [影厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-1-step-1~r37) → [放映层](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-2-step-1~r37) → [大厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-3-step-1~r37) |
| [69](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-69) | [车库与存档室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saveOW-1-step-1~r69) → [湖畔餐厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-lakeside-1-step-1~r69) |
| [70](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-70) | [房车](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-rvOW-1-step-1~r70) → [欢乐汉堡店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burgOW-1-step-1~r70) → [尼利酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-barOW-1-step-1~r70) → [洗衣店与电话亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-laundry-1-step-1~r70) |
| [71](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-71) | [电话亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-laundry-1-step-6~r71) → [北侧隧道](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-tunnel-1-step-1~r71) |
| [72](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72) | [瑰水公园](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-parkNight~night-1-step-1~r72) → [旅馆停车场](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motelNight~night-1-step-1~r72) → [保龄球馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bowl~night-1-step-1~r72) |

**索尔街公寓**　[一楼办公室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-1) → [二楼 7 室字条](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-2-step-3) → [5 室和两道墙缝](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-2-step-4) → [三楼 9 室单向窗](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-3-step-2) → [浴室取「2」号按钮](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-3-step-4) → [后院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-4)。

翻窗进入 9 室会触发外梯坍塌。先取 7 室的字条，再走 5 室。取按钮后经屋顶东侧长梯下楼。点「任务」可以查看当前楼层的道具。

| 地点 | 直达 |
| --- | --- |
| 南谷东部 | [花店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-flower-1) · [马丁街住宅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martin-1) · [德克萨斯咖啡馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-coffee-1) · [妙乐唱片店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-music-1) · [大市场](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-market-1) |
| 欢乐汉堡店 | [表世界补给](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burger-1) · [里世界厨房与北窗](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burgOW-1) |
| 尼利酒吧 | [点唱机](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1) · [后屋的信](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-2) · [里世界吧台旧地图](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-barOW-1-step-2) |
| 南谷西部 | [杰克旅馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-1) · [107 室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-2-step-4) · [皮特保龄球馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bowl-1) · [天堂夜总会](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-1) · [白日梦剧院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-1) |
| 里世界 | [医院后巷存档室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saveOW-1) · [湖畔餐厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-lakeside-1) · [房车](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-rvOW-1) · [洗衣店和电话亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-laundry-1) |

<details>
<summary>展开南谷所有室内图与局部图</summary>

#### 南谷东部 · 表世界

| 地点 | 楼层与区域 |
| --- | --- |
| 花店 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-flower-1) |
| 马丁街车库与住宅 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martin-1) |
| 瓦克斯路铁门 | [路口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-gate-1) |
| 德克萨斯咖啡馆 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-coffee-1) |
| 马丁街北段 | [血迹](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martinSt-1)　[路边字条](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-martinSt-2) |
| 尼利酒吧 | [大厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-1)　[后屋](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bar-2) |
| 妙乐唱片店 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-music-1) |
| 大杰咖啡馆 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bigjay-1) |
| 宠物中心与珠宝店 | [宠物中心](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-pet-1)　[珠宝店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-pet-2) |
| 大市场 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-market-1) |
| 林边公寓门前与卡茨街 | [门前](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-katz-1)　[西端](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-katz-2) |
| 索尔街公寓 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-1)　[2F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-2)　[3F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-3)　[后院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saul-4) |
| 欢乐汉堡店 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burger-1) |
| 索尔街房车 | [车内与街口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-rv-1) |
| 桑德斯街卡车与橱窗 | [橱窗](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-sanders-1)　[卡车](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-sanders-2) |
| 酒吧后巷与绿色汽车 | [后院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-car-1) |

#### 南谷西部 · 表世界

| 地点 | 楼层与区域 |
| --- | --- |
| 蓝溪公寓出口停车场 | [停车场](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bluestairs-1) |
| 瑰水公园 · 日间 | [湖边](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-park-1) |
| 杰克旅馆 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-1)　[2F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-2)　[回接待处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-3)　[106 室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motel-4) |
| 皮特保龄球馆 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bowl-1) |
| 千斤顶车库 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-garage-1) |
| 鲍德温宅邸门廊 | [门廊](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-baldwin-1) |
| 加油站后院 | [汽车后方](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-jack-1) |
| 卡罗尔街旧门 | [长台阶](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-flight-1) |
| 内森大道西端 | [断路处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-roadend-1) |
| 卡茨街犬舍后院 | [后院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-doghouse-1) |
| 天堂夜总会 | [后门与化妆间](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-1)　[舞厅与前门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-heaven-2) |
| 白日梦剧院 | [影厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-1)　[放映层](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-2)　[1F 大厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-theater-3) |
| 月光树林 | [南侧喷泉](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-moon-1) |

#### 南谷西部 · 里世界

| 地点 | 楼层与区域 |
| --- | --- |
| 医院后巷车库与存档室 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-saveOW-1) |
| 湖畔餐厅 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-lakeside-1) |

#### 南谷东部 · 里世界

| 地点 | 楼层与区域 |
| --- | --- |
| 索尔街房车 | [车内](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-rvOW-1) |
| 欢乐汉堡店 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-burgOW-1) |
| 尼利酒吧 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-barOW-1) |
| 洗衣店与电话亭 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-laundry-1) |
| 卡茨街路口车辆 | [街角](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-lost-1) |
| 北侧隧道口 | [隧道口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-tunnel-1) |

#### 第 8 章 · 南谷西部夜间重访

| 地点 | 楼层与区域 |
| --- | --- |
| 皮特保龄球馆 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-bowl~night-1) |
| 杰克旅馆 · 夜访 | [1F](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-motelNight~night-1) |
| 瑰水公园 · 夜访 | [雕像前](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#room-parkNight~night-1) |

</details>

### 瑰水公园到历史资料馆

[第 72 段夜间路线](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72)从隧道出口到历史资料馆正门，途中没有敌人。上台阶穿过铁门，向西靠近雕像，自动触发[安吉拉剧情](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72-step-3)。过场后[调查雕像前的地面](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-72-step-4)，挖出盒子取历史资料馆钥匙。

从西侧台阶出园，沿内森大道西行，去杰克旅馆停车场、保龄球馆员工间存档后原路返回。[本段图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-CityWest-72)只保留沿途及这两条存档支路的资源。日间已拾取的物品不保证仍在原处。要查看其他街区，可单独选择[南谷西部全部时期](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#atlas-CityWest)。

### 在哪里换图

- [里医院女像门后](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-67-1)顺着楼梯分层下行，在中间平台存档，再去追逐走廊。
- [历史资料馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-73)穿展厅下长梯，过地下回廊跳井。在[井底与虫房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-73-3)区分敲墙、穿缝、开门和地栅。
- [停尸间](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-87-1)连续两次跳洞，搭电梯。随后沿[公寓走廊](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88)进入抽象爸爸战。[第一台电视](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88-2)、[第二台电视](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88-3)、[第三台电视](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88-4)和[大风扇](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-88-5)按顺序分段。
- 从[墓穴](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-103)经血门到[艾迪冷库](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-103-2)，再到[港口木线轴存档](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-103-3-stop-1)，划向酒店灯光。
- [双三角头](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-130)战后拿两枚蛋，装入两扇门。经过[独白长廊](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-130-2)和两层栈道，进入[最终战](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-130-6)。剧情切换时会更换角色起点。

### 对照关卡看走线

地图下方出现「解包对照」时，可以查看从关卡几何生成的局部俯视图。深色标出墙面，棕色斜纹突出需要辨认的构件，绿线表示这一段的走法。点「显示旧线」可对比改动。对照图使用关卡坐标，主地图仍按游戏纸图的开口和手写标记落笔。

[维修室北墙缝](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-proof)　[贮酒间入口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-1-proof)　[锅炉底座与红管钥匙](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-2-proof)　[217 室阳台](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-111-proof)　[九格存档前的长廊](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-129-proof)

### 容易迷路的地方

- [尼利酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-7-step-3)从尼利街和桑德斯街交界的斜门进出。修好点唱机后，从吧台旁的内门去后巷。
- [汽配店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-3)走右边的破窗拿钥匙，从里面拔开左门的插销，再去开围栏。
- [里医院发电机](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-62-step-5)从左侧开口进 I3，向西穿过 I2 和 I1，再往南挤进发电机房。通电后[钻进卫生间](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-62-step-9)，从里面开东门。
- [监狱警卫室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-76)从里面拔栓出西门。先过横闸再绕到岗亭南面，进证人室存档。取中重砝码后，经 [E1、E19 和 E10](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-77) 回主楼。
- [酒店西侧花园](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-113)在第一处岔路向西剪链，绕到鱼雕像西侧取灯泡，原路返回。
- [员工区](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-118)出电梯翻东窗。在食品室和冷藏室取道，拿到绿宝石后[返回冷藏室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-118-2)，再[翻西窗](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-118-3)。
- [维修室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-step-5)从北墙缝进，拿到泵阀退到[墙缝内侧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-stop-2)，等巡逻过去后[原缝出去](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-1)。拿酒吧钥匙后[取回泵阀](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-120-2-step-5)。
- [里世界医院出口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-68)从办公室东门到接待台内侧，向北绕回大厅。
- [迷宫推车房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-91-step-8)向南绕过斜纹墙，再向北折回。[手铐门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-95)第一次到达时走南廊。
- [去Ⅴ梯](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-98-step-7)从南侧双门进八角厅内室，穿西墙缺口。[拿钳后返回](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-100-step-2)走同一处墙缝。
- [107 到凉亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-115)出露台开口右转，绕过长花坛西端，沿池塘北岸向东，再从[斜台阶](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-115-step-7)进凉亭。拿完钥匙会接上[一楼回程](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-115-1)和[二楼西梯](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=625#route-115-2)。

下载后保留完整目录，直接打开 index.html。网站只在本机浏览器保存阅读位置和偏好。电脑装有 Node.js 18 或更高版本时，可以在仓库根目录运行 npm test。

非官方攻略。游戏地图、图像与名称归相应权利人所有。字体声明在 assets/fonts 下。没有纸图的场景按关卡结构绘制，战斗线只给出建议走位。地图无法反映本局敌人移动与门锁状态。
