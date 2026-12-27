# 南谷行路图册 6.0.1 核对记录

[打开图册](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601)　·　游戏构建 17080069　·　首轮与新游戏＋

从 4.5 到 4.6 的基础路线校准中，共有 44 组分图调整了走线。保留原有 130 个图号，另有 49 张接续图，用原编号加后缀表示。当前共 179 段、1264 个分步提示和 738 次交互。图中的重复开门或回程会分别计数。

| 章 | 原图号 | 含续图 | 场景复原段 | 通行提示 |
| --- | --- | ---: | ---: | ---: |
| 01 | [1–11](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-1) | 11 | 0 | 46 |
| 02 | [12–24](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-12) | 13 | 0 | 53 |
| 03 | [25–33](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-25) | 9 | 0 | 57 |
| 04 | [34–37](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-34) | 4 | 0 | 28 |
| 05 | [38–54](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-38) | 19 | 0 | 83 |
| 06 | [55–68](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-55) | 18 | 4 | 64 |
| 07 | [69–71](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-69) | 3 | 0 | 19 |
| 08 | [72–73](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72) | 5 | 4 | 25 |
| 09 | [74–87](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-74) | 24 | 3 | 86 |
| 10 | [88–103](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-88) | 27 | 11 | 110 |
| 11 | [104–125](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-104) | 31 | 0 | 131 |
| 12 | [126–130](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-126) | 15 | 11 | 36 |

## 6.0.1 立体场景与位置

平面底图、原始路线表、室内图与 3D 的优先顺序保持独立。此次更新限于 3D 阅读器。关卡和谜题沿用游戏构建 17080069，未连接游戏进程或存档。

- 73 个楼层和场景中，63 个读取关卡材质及表面记录。另有 9 个楼梯、长廊或魔方剖面用同一区域的材质作参照。湖面只标航向。网页为地图比例缩小贴图，保留关卡覆盖材质、网格分区、可配对的顶点颜色、基础色和部分法线及表面参数。显示距离、光照、混合权重、特殊效果和墙顶剖切为导览简化，不能与游戏引擎逐像素对应。
- 复核 403 份关卡的顶点着色，按每个组件的数据区间匹配 86,293 条记录。对照参与建图的 42,774 个构件，纠正 42 处同名构件导致的材质选择偏差。14 个相关剖面的坐标和贴图坐标保持不变。
- 每个可视楼层独立加载。原生材质不可用时继续显示简图，可重试。电脑离线版需整体解压后打开 index.html。
- 11 组立体场景，包括 166 个可选路段和 1,187 处步骤或停留。另有 3 栋南谷建筑。复核 620 条关卡配置，在既有 404 处 3D 位置之外补录 14 处。415 处属于分图，3 处属于南谷建筑。位置包含有关联的活动点，不能直接等同于怪物数量。
- 第 67 图追逐的初始配置与之后的追逐属于同一位三角头。第 87 图绞刑架下由关卡随机选择落点，准备敌人时从 6 个卧躯、3 个人偶和 4 个护士候选位置中抽取，单次上限为 8。两条支线共用同一组配置。第 98 图的八角厅和隔栏演出共用同一位首领。终局双三角头依然各有独立模型。
- 第 19、21、61、64、68、74、77、78、99 图的 3D 线段按摆设与门洞调整。交互开口、挤缝、翻越和机关以关卡条件为准。实体位置和导航区按本机静态数据核对，未逐段实机通关。

## 5.9.0 全图动态与高清查看

- 所有可见立体敌情跟随当前路线、阶段或楼层筛选。31 种姿态包含站立、倒地、攀墙、悬挂以及多阶段首领。地图使用简化的动作投影，单独查看自动加载高精度几何、颜色和烘焙动作。地图中的位置仍是静态配置参考，动作不模拟巡逻、仇恨与实际出场。
- 采用独立的动态绘制层，支持每个可见敌人不同的动作时刻。WebGL 2 不可用时启用软件预览。个人版与公开站点无需手动导入。此前的画集入口已经移除。
- 原模型动作按地图展示需要重采样。倒地护士只使用起身前的局部片段，倒地人偶的轻微抽动为辅助示意。模型省略部分特效与材质层，光照按图册重设。

## 5.8.3 生成条件与护士外观

- 复核 620 条场景配置。旧索引的 562 条记录保留原编号，常规视图保留 496 条。自动生成关闭时，单独的追击、目标点、清场和状态查询均不能证明会刷出。另将 8 条初始禁用的虫群位置留作待查。遇敌数量仍会随实际流程变化。
- 里世界医院地下室的维修室外、洗衣房、储藏室分开提示。第七步一个卧躯有多个活动位置，经过储藏室可能触发追击。
- 钢管和刀以道具握持点定位。护士按关卡绑定提供三款钢管造型和两款短刀造型，明确指定一款时不替换。

## 5.8.2 立体地图的游戏造型

- 地图、列表、详情和整栋建筑使用同一组姿态与锚点。图册为 11 类敌人准备了 27 种姿态和装备变化。游戏造型使用多方向的彩色深度图，放大时按需读取细节图。显示高度、光照、贴墙姿态和装备仅供辨认。
- 原本的手绘造型已移除。位置登记和路线未改变。
- 该版本的原模资源限于本机。5.9.0 起使用公开的网页渲染分片。

## 5.8.1 三楼 I7 隔间

- 分开记录首领进入第二阶段与实际撞破隔墙两件事。第一处破口在靠走廊的北段。木隔墙有两块可破坏的构件，开口按碰撞位置绘制。固定墙柱保留。
- I7 主病房有五个第一阶段分配位置和一个独立放置点。东侧隔间有六个第二阶段候选点，三处霰弹枪弹药、两处手枪弹药和一处健康饮料。点击物资清单标有「I7 撞墙后」的条目可以预览取物路线。
- 金色支路只在破墙后显示。路线表示通行方向。切换后的首领沿用原始位置示意姿态，不追踪实机位置或战斗时机。

## 5.8.0 立体敌情与动态方向箭头

- 将关卡中敌人位置与姿态的登记信息转换到已有剖面的同一组坐标轴。164 段主线及补充立体路线覆盖 364 个敌人配置、68 个沿线活动或伏击位置，南谷整栋图另有 3 个配置。保留既有纸图、物资、门锁和路线数据。
- 21 段具有阶段划分，共 50 个阶段。用原始路径顶点关联对应事件，回程与去程可以分别显示。活动点与初始点共用同一记录编号，点击「刷出点」或「沿线位置」会记录相应链接。跨阶段出现的同一首领可能有多个出场位置。
- 检查门廊、墙面、楼梯、池底和庭院边沿。缺少支撑的几处剖面补入碰撞轮廓或场景边缘。落点按原始水平坐标登记。墙体高度、模型缩放、剖面高度、部分家具和地面补接均有示意成分。每个姿态按可辨识性选择，游戏中的实际朝向与位置会变化。
- 只有文字提示且没有可靠位置的剧情事件不放置模型。显示的配置数量不能用来推算当次同时出现的敌人数。地图不读取游戏画面、进程或存档。
- 新增独立的方向箭头画布，复用走线的投影路径，避让物资、人物和注释。沿楼梯、门槛和折返路段验证移动方向，滚动时无需重绘整栋建筑。npm test 包含敌情数据覆盖、分阶段关联和模型类型检查。

## 5.7.0 分层走线、房间物品和单向门

- 新增 11 组按需加载的场景数据，含 65 个楼层或区域。沿用 160 段主线的平面索引和 1,118 个步骤，增加医院屋顶与三条魔方补给支路。立体图共有 164 段，含存档及观察停留在内共 1,175 个可选位置。索尔街公寓、杰克旅馆、白日梦剧院沿用原有整栋查看方式。
- 从导航面、碰撞轮廓和场景测量图复原楼面、隔墙、可辨识的家具和门口。立体图保留平面坐标的方向与楼层关系。缩放、投影、墙高和楼板距离为显示调整。米色接板表示阳台、平台或过渡区域。魔方入口以黄色虚线区分，换场点分别显示。
- 物资与收藏包含 563 条配置记录，计入谜题难度的不同版本。沿用原有三栋楼的 16 条室内记录，其余 547 条绑定到新增场景。标记在本层投影，清单按本局周目与难度过滤。角落方位和邻近房间名用于检索。劳拉的信为剧情交付，魔方照片和五件可选物资按相应形态标注。
- [表世界医院二楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-42)的南廊双门和东楼梯门初始上锁。按西侧的交互位置先拔楼梯门栓，经北侧、中央走廊到 C1，再从西侧解锁 C1 与 C2 间的双门。[东梯回程](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-45)才使用这条近路。同步更新了中廊护士的沿线关联。[蓝溪 209](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-30)先走北侧内门，从里面拔南侧门栓。[一楼药房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-47)先从房内拔栓，拿到医用管后从已开南门返回。
- 61 处首次遇到且具有可解析站位的门锁，已按门框方向、锁附件和开锁站位核对接近侧。对 164 段经分线、转弯处理后的 21,958 条短线段检查了楼面覆盖及其与模型中墙体、家具的平面交叉。测试只涵盖复原几何与可读取的门锁配置。未在主机游戏中逐门实测或通关。
- 网站保留平面阅读和进度。通过项目根目录的 npm test 复查段落覆盖、物品索引、各次停留、连桥支路与换层关系。离线版通过本地脚本按需加载，解压时需保留 assets 子目录。

## 5.6.0 南谷室内、立体路线和后巷

- 南谷东部、西部及各自的里世界底图叠加对应室内图。保留游戏已有的独立室内地图。24 个地点记录下有 35 个室内与楼层分区，杰克旅馆回接待处的分区复用一楼。房间比例取自楼层构件和游戏地图锚点。里世界西部的车库、存档室、湖畔餐厅使用与街道相同的定位校正。原图保留游戏自带的笔迹，放大后的标注图限制存档红方块和通行箭头大小。
- 单层建筑按墙体、楼板和台阶的实际投影范围高亮。多层建筑只使用当前层，入口文字框不参与命中。索尔街公寓、杰克旅馆和白日梦剧院的整栋路线支持拖动、缩放、播放、单层查看。立体图是根据测绘平面建成的剖切示意，楼层间距为可读性展开，楼梯、家具及墙体高度经过简化。
- 杰克旅馆经东门进入曼森街，沿卡茨街往西。断路过场前后各标一个位置。经过棚屋后从木桌旁操作围栏，穿出后在护栏南端上台阶。街图的封锁波浪在第 36 段按剧情通行处理，仍可从原图查看。
- 车库支线可从公园西侧出发。关卡中的千斤顶、卷帘门下方入口、两扇带锁小门和照片属于不同位置。日间和医院后的夜间重访共用进出路径，各自应用补给和敌情筛选。[GamesRadar 的千斤顶攻略](https://www.gamesradar.com/games/survival-horror/silent-hill-2-remake-garage-jack-lever/)也记录了两次可取操纵杆的机会。[Silent Hill Memories 的南谷西部流程](https://www.silenthillmemories.net/sh2_remake/walkthrough_04_western_south_vale_en.htm)标出加油站后院与照片位置。
- 用关卡记录、图层几何和网页逐段核对。浏览器内的触控测试采用模拟设备，未进行完整实机跑图。叠图和路线的几何误差不代表人物碰撞体的通行余量。

## 5.5.0 南谷西部园区步道

- [瑰水公园](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-34~park)的浅色路面显示东西步道和连接路。木栈道沿湖延伸到栈桥与凉亭，中间的小桥接通上下两侧步道。白天从东门上栈道，见玛丽亚后再从西侧园门出来。照片 07 在长椅上。
- [月光树林](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-37~moon)的大喷泉与南面小喷泉分别绘制。主线由南门进，沿弯道至雕像广场，绕大喷泉东侧穿西北拱门，再从西门经矮墙北侧去剧院。取照片 10 和饮料可从广场东侧的小路绕去南边。
- [夜间重访](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72~park)从侧门向西找雕像。保留安吉拉剧情的触发区和取钥匙的调查点，只显示当段资源。夜访不提供通往月光树林的快捷入口。
- 新增步道是根据关卡中的铺装、围栏、树篱、台阶、喷泉、可行走区域和出入口复原的地图图层。沿用南谷西部大图的比例与偏移。支路提供方位参考，是否开放取决于剧情。动态门扇和过场按关卡逻辑处理，图层未经过逐点实机复跑。
- 5.5.0 调整了第 34、37 段公园及剧院入口附近的走线。沿用原有分图、步骤编号和收藏坐标。第 72 段保留原公园走线，5.6.0 细化了球馆柜台旁的走法。点击「看原图」可隐藏新增地形并恢复游戏原有地名位置。

## 5.4.0 室内封锁与通行

- 按原始地图控件的锚点、对齐、画笔尺寸、旋转、缩放和位移核对了 41 张地图的 455 条记录。两对室外标记同位置去重，最终有 453 处，室内 357 处，室外 96 处。
- 36 张室内底图涵盖林边公寓 40 处、蓝溪公寓 44 处、布鲁克黑文医院 100 处、托卢卡监狱 24 处、迷宫 22 处、湖景酒店 127 处。其余 28 张场景与补充图没有同类原始控件，保留既有场景标注。
- [蓝溪公寓二楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-25)共 24 处，首段显示 22 处。[三楼收音机](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-28)、[卫生间破口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-30)、[里世界医院锁链箱](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-60)、[无头蛇区横闸](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-76)以及[会议室双门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-116)均按分图处理。13 组共用位置的通行与封锁符号在默认图上互斥。
- 主线根据当前分图、游戏关卡触发记录和既有走法确定取舍。部分开闭发生在同一段内，图中为整段保留需要通过的路口。图册不读取本局进度，实机状态以现场为准。图例地图和原图可查看不同阶段的全部封锁标记。
- 采用两种路线线距和 603 个缩放比例，逐段检查实际绘制的去回程线与已显示的封锁截线。共核对 176,076 组轨迹、1,983,870 次路线与封锁标记组合，未发现穿越封锁截线。此项核对针对纸图轨迹，不替代实机碰撞测试。

## 5.3.0 加载与缩放

- 从章节、图例或历史位置进入时，网页会优先请求当前底图。常用字形先加载。启用手写标注或宋体时，浏览器再请求相应字体。
- 街图保留建筑范围、地点入口和访问顺序。网页版按需载入室内墙体、家具和解包对照图。加载中切换楼层或退出时，先前的请求不会把页面带回旧地点。加载失败可点「重试」。离线版请先解压完整文件夹，再打开 `index.html`。
- 拖动时复用路线和标记的相对位置。缩放时逐帧投影地图坐标、更新通行点、处理遮挡。指向物品、敌人和步骤的实心点始终对应地图坐标。松手后沿用当前排版。
- 在 Chromium 和 WebKit 中模拟滚轮、拖动和双指手势，并核对楼层切换、访问顺序、断网重试和浏览器返回。保留 5.2.0 的路线、底图、坐标和图标源文件。设备刷新率、浏览器与网络会影响实际体验。

## 5.2.0 从街区进入室内图

- 南谷 15 张分图包含 44 次地点或楼层切换，99 个主线步骤可以直接打开详图。地点按本次到访顺序排列。8 处相邻分图共用同一地点，可以从图内接续。没有把可选房间排进必经的楼层步骤。
- [从酒吧去唱片店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-8)和[离开唱片店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-9)按离店方向看图。[返回点唱机](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-10)从索尔街办公室接上二楼、三楼、后院和酒吧。[夜访南谷](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72)只使用公园、旅馆和保龄球馆的夜间地点。
- 选择地图入口后可回到原来的主线、分步及图例地图。切换室内步骤不会重置街道相机。房间链接保留适用的分图号，旧版链接继续打开完整楼层。
- 浏览器检查覆盖地点顺序、原有地图缩放、进度定位、门形按钮、楼层切换、同地点返程、夜访过滤、物品定位和浏览器返回。主线走线、关卡数据与实测房间轮廓沿用 5.1.0。

## 5.1.0 去程、回程和条件遭遇

梳理了 69 层地图、179 张分图和接续图。读取关卡内 620 个待核对对象，将初始状态、控制脚本、触发器和行动目标分开检查。60 张图的敌人组合或沿路顺序有变化。26 张图提供 82 个可选择的阶段。所有阶段共用原来的路标、存档顺序和行走坐标。

- [蓝溪公寓三楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-28)的原 18 条沿线记录中，6 条是控制器指名的初始假尸，另有 3 条为前段旧对象或东北角弹药相关记录。移出这 9 条，补入 305 的两只卧躯、306 内的起身事件和 304 侧门回程的一处人偶配置。去程、回程共 13 个不同对象。
- 去程在第一处阀门后唤醒一只倒地卧躯，同时开启另一只的自动生成。柱后会换入人偶。进入 306 和 304 各有独立起身触发区。回程中，第二处阀门清除一批先前对象，启用三个卧躯刷新点，另有两个经过指定位置才触发的人偶。第三只卧躯为爬行配置，有自己的行动条件。[实走攻略](https://www.silenthillmemories.net/sh2_remake/walkthrough_03_blue_creek_apts_en.htm)记录回程遇到两只卧躯和两个人偶。图上保留条件点，无法保证每次都看到五只。
- [林边公寓泳池](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-22)的五个倒地对象在另一关卡文件中由艾迪事件引用。[医院地下室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-41)区分装油折返时的人偶起身检查与通电后才启用的卧躯。[里世界医院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-60)把调钟后的四处埋伏放入返程。三道锁完成时分别清除相应区域的配置。
- [监狱天平](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-75)按首次进入、蛇门后、牛、野猪、鸽子等阶段处理。取走最轻砝码会停用主监区和地下层的一组敌人。错选绞索的惩罚敌群有随机选择逻辑。在[淋浴间](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-80-1)，拿取重砝码会引起装死组起身，同时开启后续触发器。可对照[监狱实走记录](https://www.silenthillmemories.net/sh2_remake/walkthrough_09_toluca_prison_en.htm)。
- [迷宫八角厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-98)的两个三角头首发点使用互斥判断。取走钢丝钳后移除原来的巡逻对象，启用返程组。隔栏演出与追击首领分别说明。[毁灭区域](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-101)三间房分别统计。湖景酒店离开 201 时的追逐组与客房探索分开，同一只曼达林更换巡逻路线不会增加计数。
- 再次经过同一配置点、由剧情唤醒倒地对象、启用另一个生成点、允许条件再生，含义各不相同。攻略按给定流程和可验证的关卡条件筛选，无法读取当前游玩中哪些敌人已被击败。

## 迷宫魔方与补给

复核了全图册 600 条补给记录与 596 个取物对象的关联。迷宫五张主图的 50 条补给中，45 条按对应关卡高度检查邻近导航面，另外五条属于独立支路。按三个魔方阶段各枚举 16 种朝向，检查入口和目标连桥。三间局部图分别使用对应地板、墙体和家具的碰撞投影。物品取游戏场景坐标，指引线为绕开构件的参考走法。

[桌上两件](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-cube-1)在腐烂区后。[柜边两件](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-cube-2)和[步枪子弹](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-cube-3)在荒芜区后。照片 21 按第三阶段划痕面转正后的物品挂点定位，前两阶段禁用。地下墓地两件补给只在主线到达墓地时显示。转法及物品可对照[迷宫流程](https://www.silenthillmemories.net/sh2_remake/walkthrough_10_labyrinth_en.htm)。

## 里世界南谷与室内敌情

[第 7 章的三段主线](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-69)按玩家路线分为 26 个提示区。默认选中「整段沿线」。切换到「跟随进度」后，图标会随提示区切换。里世界南谷、其他有阶段按钮的分图、普通路线分别记住筛选偏好。直接点击阶段只预览当前分图。

| 分图 | 原沿线记录 | 核对后的整段提示 | 跟随进度时的点数范围 |
| --- | ---: | ---: | ---: |
| [69　医院后巷至隧道](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-69) | 42 | 21 | 0 至 4 |
| [70　房车至电话亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-70) | 32 | 22 | 0 至 4 |
| [71　卡茨街至北侧隧道](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-71) | 11 | 2 | 0 至 2 |

- 西部全图保留 52 个配置点，东部全图保留 57 个。旧版会将附近刷新点、伏击候选位置和支路地点一起纳入整段。第 69 段移出 14 条未确认启用的关闭自动刷新记录和 7 条补给支路或外围记录。走到存档室南侧的清场触发区会停用前面的部分敌人。进入隧道时前一区域另有重置追击的指令。
- [湖畔餐厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-lakeside-1)内有护士、人偶、卧躯、爬虫各一处。店外搜车、停车场油桶旁的伏击记录留在全图。餐厅内的卧躯可在剧情中起身。[车库](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-saveOW-1)和存档室分开提示。可对照 [Silent Hill Memories 的里世界南谷路线](https://www.silenthillmemories.net/sh2_remake/walkthrough_07_otherworld_south_vale_en.htm)。
- 东部按穿过欢乐汉堡店的路线筛查。洗衣店前室的玻璃柜事件可开启一名护士的自动刷新，保留条件说明。排除跨两段重复计入的人偶。第 71 段只留北侧隧道下方的两处曼达林记录，仍须注意绕路取补给时的额外触发。
- 使用关卡触发器、刷怪对象的继承值与实例设置、事件脚本、沿线路径和楼层边界进行静态核对。没有按难度估算数量。筛选基于攻略中的位置和进度，无法读取当前游戏状态。未确认开启的配置或偏离路线的敌人也可能在特定条件下接近玩家。
- 南谷 53 张室内及局部图中，17 张有可核对的位置，共标 38 处。用关卡中记录的刷新点、起身位置或指定的伏击和活动目标计算图标中心。图标固定在本层，不画引线，也不再同时标出同一只怪的其他活动位置。主线中的室内放大图同样按房间位置摆放。室内开关独立控制，初次打开时尊重地图的隐藏选择。

## 5.0 南谷室内与街区细节

南谷的 39 个地点共有 53 张楼层或局部图，含 193 个步骤。可进入的建筑、门廊及随剧情切换的室内视图共 24 个，其余是街边、庭院或公园的局部。地点按表世界、里世界和夜间重访分别绑定。

- 依游戏关卡坐标、构件碰撞和楼层高度绘制。南谷地图下的任务道具、备忘录、照片、旧日回响、存档点均有对应视图。139 条关联还包含沿途补给、不同谜题难度和周目的变体。计数按当前条件去重。墙上物品或桌面物品的坐标和玩家站位分别保留。图标与步骤重叠时以引线末端的实心点为准。
- [索尔街二楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-saul-2)的 7 室有独立低洞。第一道墙缝在 GC026 过场开始前暂时关闭，过场结束后重新启用。没有查到二楼这两处穿缝完成后永久禁用的关卡指令。原生角色碰撞、朝向和剧情条件仍可能影响反向操作。
- [三楼 9 室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-saul-3-step-2)的翻窗事件会记录外梯坍塌，切换楼梯碰撞并停用该窗口。重新载入时按记录恢复。拿按钮的交互位于室内浴室墙上。公寓路线可对照 [Silent Hill Memories 东部流程](https://www.silenthillmemories.net/sh2_remake/walkthrough_01_eastern_south_vale_en.htm)。
- [里世界酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-barOW-1)从西南斜角进店，经吧台侧门和后屋出去。[杰克旅馆](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-motel-2)区分 108 室进窗、破墙进 107 室和内开房门。[白日梦剧院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#room-theater-1)的高窗、移柜、两间影厅、放映层与大厅按顺序串联。可对照 [西部流程](https://www.silenthillmemories.net/sh2_remake/walkthrough_04_western_south_vale_en.htm)及 [里世界流程](https://www.gamepressure.com/silent-hill-2-remake/otherworld-south-vale/z311638)。
- 对 467 段建议连线按楼层检查，未发现与选入的静态墙体和家具轮廓相交。门扇、临时障碍、可移动物和破墙按对应步骤处理。楼梯只表示换层方向，街道纸图和室内构件的局部比例可能有差异。剧院大厅出口处的街区线按纸图封路笔迹避开，室内图按实际门位显示。
- 通过浏览器检查楼层切换、图标、物品定位、触控与返回。未实机逐段复走，也没有从个人存档推断道具是否已拿。室内图用于指路，实际游戏内仍需完成开锁、破墙、拾取和存档。

## 4.9.1 瑰水公园的安吉拉剧情

- [第 72 段第 3 步](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72-step-3)的金色虚线框对应自动过场的触发范围。出隧道左转上台阶，穿过园内铁门，向西靠近雕像。也可以在[夜访图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#atlas-CityWest-72)点「定位安吉拉剧情」回到这一步。
- [第 4 步](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72-step-4)标出过场后的站位。面向雕像调查地面，挖出盒子，取历史资料馆钥匙。再从西侧台阶离开。点选当前路线可显示钥匙的实际位置。
- 关卡记录把自动触发的安吉拉过场（C046）和主动调查地面找到盒子（GC015）分开处理。第 3、4 步放大时，按照关卡中的步道、长椅、围栏和雕像补画局部示意。两步间的线表示剧情衔接。出园后继续经过杰克旅馆和保龄球馆两处存档点。
- 校对依据包括关卡触发区、过场结束位置、交互对象和导航数据。用浏览器模拟桌面、平板和手机尺寸，复查定位、分步切换、播放顺序和存档。游戏内的触发时机还取决于剧情进度，未逐步实机复走。可对照 [Silent Hill Memories 的公园流程](https://www.silenthillmemories.net/sh2_remake/walkthrough_08_western_south_vale_revisited_en.htm)。

## 4.9 夜间重访南谷西部

- [瑰水公园到历史资料馆正门](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-72)不再显示遇敌提示。原来的 11 个标记中，加油站分区占 8 个，保龄球馆分区占 3 个。两个分区的夜间逻辑都会撤销这些敌人并禁用触发器。第 4 章的日间记录仍保留。进入公园前的隧道和下完资料馆长楼梯后的地下回廊分开处理。
- [夜访图例](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#atlas-CityWest-72)只标注本段道路和存档支路，包含 6 处手枪弹药、3 处健康饮料和 3 处注射器。这些是固定路线选取的配置点，无法从网页判断玩家是否已经拾取。保龄球馆披萨回响和新游戏＋限定的保险箱信件按周目保留。资料馆钥匙沿用点选路线显示的规则。其他街区的资源仍可在独立分类或「全部时期」中查找。
- 杰克旅馆和保龄球馆各有日间、夜间两条存档记录。本段只保留对应夜间的两个存档地点。地名与封路符号照常显示。
- 流程边界可对照 [Gamepressure 的公园与资料馆路线](https://www.gamepressure.com/silent-hill-2-remake/otherworld-south-vale/z311638)及 [Silent Hill Memories 的西部重访记录](https://www.silenthillmemories.net/sh2_remake/walkthrough_08_western_south_vale_revisited_en.htm)。

## 4.8 触摸操作

在主线、图例、收藏和物资地图上，用两指之间的距离控制比例。两指中点对应的地图位置随手势移动，到达边界时按图幅限制位置。手动缩放后旋转屏幕会保留当前缩放级别，并尽量保留视野中心。点按步骤、收藏和存档点仍会打开对应详情。

用 Chromium 的多点触摸输入和 WebKit 的指针事件分别验证手机、平板尺寸下的缩放、平移、松指接续与触摸取消。保留地图外的浏览器滚动和缩放。测试使用浏览器模拟，未使用实体 iPad 或手机。

## 4.7 新游戏＋与地图收藏

- [第 1 章第 2 段第 6 步](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601&ng=1#route-2-step-6)在牧场原木堆取电锯。物品挂在仅新游戏＋启用的控制器上，单独显示武器图标，无需先点选任务。路线从小路靠近木堆再折回，普通首轮保留原线。原木堆和电锯位置来自关卡坐标，取锯站位是按静态构件留出空间的建议位置。可对照[牧场物品说明](https://www.silenthillmemories.net/sh2_remake/walkthrough_01_eastern_south_vale_en.htm)。
- 首轮共 1264 个分步，新游戏＋有 1265 个。新增路段单独进行 1,138 组缩放与线段衔接检查。原有章节和存档编号不变。
- [地图筛选](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#atlas-CityEast)新增「只看收藏」。普通首轮、新游戏＋和三种谜题难度的六种组合均显示 68 份备忘录、26 张奇怪照片和 26 处旧日回响。第 59 份备忘录在首轮位于酒店，新游戏＋改为保龄球馆的信。详见[收藏流程资料](https://www.powerpyx.com/silent-hill-2-remake-collectible-guide-100-walkthrough/)。
- 蓝溪公寓的旧柜和楼梯间尸体按交互物的高度分别对应一楼和二楼。第 61 份备忘录由剧情交付，标在湖岸餐厅。图标错开时实心点指向实际标注位置。地图层保留点击穿透，悬停可查看名称和图册编号。

## 地图文字校对

- [南谷东部](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#atlas-CityEast)的「绿蓝色车」和划线共用一组控件。游戏给划线的尺寸为 500 × 90.03，手写字锚点由整个控件计算，落在 2048 宽底图的横坐标 1422。图层默认不显示已完成的划线。
- 75 处自适应手写容器同时核对文字、同组图形和内边距。23 处还需要按对齐系数重新计算锚点。「公文包」和「梳妆镜」使用各自的控件位置。监狱二楼标题同样按居中锚点校正。
- 字体按游戏的组合字体记录分配。手写中文保留原字库，数字、罗马字母和酒店 312 室的专用「正在等你…」字形使用对应字库。打开目标图层后，这笔斜写会穿过 312 的印刷房号。关闭即可只看房号。
- 对原始目标图形中同一位置的叹号与问号，叠加视图只画其中一个，避免双重笔迹。选择「看原图」时保留原始槽位。是否完成和门锁状态以实际游戏为准。

## 解包能确认什么

- [维修室与锅炉房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-120-2-proof)分别核对北墙缝、工作台、泵房金属格栅和红管。在 4.5 版触发偏差的是取钥匙折返段。45 个采样位置都能落到泵房底板。加入另外三个地下室静态分区后，发现旧线单程与锅炉突出部分相交 46 厘米。新版走线绕过突出部分，中心线到锅炉的最短距离约 72 厘米。玩家蓝图的默认胶囊半径为 40 厘米。挤缝等动作另有自己的通行逻辑。
- 地下室管理器收到酒吧钥匙的拾取事件后，第一处阀门进入损坏状态，尚未拿取的第二只阀柄会启用。厨房需要这只阀柄。游戏里应在拿到钥匙后回到原阀位互动。
- [庭院上层](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-104-proof)从中央台阶上去再找烂苹果。[217 室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-111-proof)从床北侧接东面阳台。[红门后](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-129-proof)补画纸图缺失的长廊轮廓，点「看原图」可隐藏。
- 对 4.5 版全部 163 个原筛查区间复查。共有 12,217 个采样位置。101 段全程能找到与估计层高相近的支撑面，14 段室外投影连续但坡面高度待核，48 段覆盖不完整。高度匹配容差约 42 厘米。支撑面可能同时位于障碍物下方，地面覆盖和能否穿行必须分别判断。
- 局部对照图覆盖 20 个分图入口，包含返程共用的示意。动态门、已倒下的家具、敌人当前所在位置及角色动作结果仍由游戏运行状态决定。没有在游戏内逐段复跑。

## 重点复核

| 地点 | 操作与依据 |
| --- | --- |
| [尼利酒吧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-10-step-5) | 表世界去程、出门、取完按钮回来和里世界回访都沿街角双门经过。拿钥匙后去后巷走吧台旁的内门。 |
| [里医院三楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-62-step-5) | 核对 46 个电缆样条节点与 824 个场景碰撞轮廓。旧线横穿 I3 东墙处涉及 5 个轮廓，改为由左侧开口向北进入，再向西翻出 I1。穿缝、通电、钻低洞和从里面开门分别提示。 |
| [监狱主楼](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-74) | 武器库两次进出走同一扇门。教堂走东侧台阶，A6 前转北过缺口。庭院回访五次，经过入口左侧的存档点。 |
| [无头蛇](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-76) | 先过隔墙南端，再向东进警卫室，从里面拔栓后进 E 区。通电前过横闸，绕到岗亭南门，去证人室存档。过载后不要再穿横闸，绕过电椅从南门去 E1。 |
| [无角牛](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-79) | 警卫室拿 D 区钥匙，从北门进 D 区。D5 拿小刀钥匙，拔栓从西侧回 C4。淋浴房取重砝码前后使用同一隔挡，出口的堆物由关卡事件切换。 |
| [无眼野猪](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-82) | 第一处桌子后转西，过两道开口，翻最南隔间。绕开休息室和病床，拿上层钥匙。上楼到[二楼西侧](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-83-1)，换楼梯去典狱长办公室。[回程](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-84-1)拔栓进 C 区。 |
| [无翼鸽](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-86) | 挤过变形栅栏，下一个低洞在北廊。先按 F6，再开控制室侧门，走圆柱西侧。取最轻砝码后等门再开，从 F9 破墙去 F10。 |
| [西侧花园](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-113) | 剪开锁链，沿弯道向西再向南。对照 65 处静态轮廓，4.4 版曾擦过一根围栏立柱。新路线的场景中线、图上中线在这组轮廓上的交点均为零。4.6 版把停点从交互物原点退到铭牌西侧 90 厘米的角色站位。 |
| [三色宝石](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-118) | 从东窗进休息室，西窗出去进食品室。拿绿宝石后从水槽北面穿缝，走[餐厅窗和冷藏室低洞](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-118-2)，经食品室返回西窗。厨房柜台后还有围墙。两只曼达林的活动点按两套触发配置合并，无法据此确定此刻的位置。 |
| [维修室](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-120) | 绕过中间隔墙南侧，挤过维修室北墙缝拿泵阀，等曼达林走开再原缝返回。沿东廊去贮酒间，过北墙缝，装泵阀。取酒吧钥匙后回到第一处阀位拾回阀柄，去[酒吧厨房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-120-2)再装。 |
| [汽配店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-3) | 右窗、左门的插销和围栏分开定位，只翻一次窗。先拿钥匙，再从屋内拔栓，最后去开围栏。 |
| [卡茨街](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-5) | 从林德赛街向北进后院，走木门、车库卷帘和墙缝。第 6 图打完后翻窗出去。 |
| [滑道庭院](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-15) | 主楼梯脚向南进大厅，绕到接待处东侧，向北开双门。推箱翻窗进 112，东廊侧门回庭院。 |
| [蓝溪公寓](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-25) | 从 208 北门出，沿 207 北侧折廊绕到 206 破墙处。经 204 和南廊转入 212。三楼两次走同一段北侧折廊。 |
| [表世界接待处](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-38) | 先向北绕柜台，再开西侧单门进办公室。回程走同一扇门。[检查室 5](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-46) 从西梯北面绕到西走廊。 |
| [里世界医院出口](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-68) | 东侧电梯出来，过东廊门到大厅。从办公室北门进去，取钥匙，开东侧单门，绕接待台北侧开内门和正门。 |
| [医院后巷](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-69) | 用铁门、车库破墙、存档室、围栏、湖畔餐厅两扇门和隧道口校对夜间底图。从餐厅绕过路面塌陷。 |
| [推车房](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-91-step-8) | 斜纹隔墙下方有横向通路。去推车房先向南，绕墙脚向东，再转北。对照关卡原分支地面，修正后这段中心线和纸图投影都落在通路内。 |
| [八角厅](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-98-step-7) | 以游戏图上双门、墙缝及Ⅴ梯中心校准穿越位置。[第 100 图](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-100-step-2) 按相反顺序原路出房，再绕东半圈回铁丝网。 |
| [三场战斗](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-101) | 出房存档后走廊尽头右转，遇到三角头再转身穿过蠕动墙。[第 102 图](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-102)走最北侧长廊到剧情门。离开房间后先到迷宫中心存档，再回去拿巨剑。 |
| [湖景酒店](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-107) | 阅读室四本书、书架暗门、205 梳妆镜和 202 钥匙分开标出。第二次回 205 仍走暗门。 |
| [凉亭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-115-step-4) | 从 107 向西，在露台西端穿开口，先右转绕西端，再经池塘北岸到东岸。由西北侧斜台阶进亭。比对花园相关围墙、立柱与亭体的 190 个静态碰撞框，原路线中线与 2 个相交，新线与 0 个相交。蓝线返回 107，接主梯北侧，向南上楼。 |

### 迷宫分支与梯子

魔方墙面图案来自游戏的 DecalLabPathsSigns 贴图。按实际图案匹配，顺序为 B、C、A。已转过时看符号、方向和左下方通道，避免按初始转法重复转。

| 分支 | 图案 | 方块内 |
| --- | --- | --- |
| [腐烂](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-89) | 正三角，下方十字 | 上楼走左门 |
| [荒芜](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-92-1) | 双横十字，底部双环 | 上楼走中门 |
| [毁灭](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-100-1) | 倒三角，下方十字 | 下楼走右门 |

[衣柜缝](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-93-step-5)后下Ⅱ梯，上Ⅰ梯，从南门绕西侧下Ⅲ梯。拿小钥匙开近路，再上Ⅰ梯。开手铐、转阀门，推车爬洞下Ⅳ梯。到八角厅从南门进入，上Ⅴ梯拿钢丝钳，再下Ⅴ梯。Ⅵ梯通往照片支路。剪开铁丝后下Ⅶ梯，跳洞回中心。编号按上下层交互端点配对，纸图落笔采用相应楼层的符号坐标。

## 数据范围与限制

- 从 112,525 条安装资源路径中核对 112,525 条，索引 1,196 个关卡包、377,268 条带位置的对象、3,443 个相关逻辑资源。包含旧版、分支和测试场景。1,041 条带端点记录不能直接作为可开的门数。
- 41 张原始底图含 738 条中文标注，其中 89 条手写文字，另有 70 个箭头图层。按游戏控件的锚点、旋转、平移与字体尺寸复原。手绘纸图有局部变形，实际门洞与图标可能错位，网页分别保留场景路径和纸图位置。浏览器排字也可能与游戏略有差异。
- 19 段室外路线校对了 35 组路面及弯道测量数据。室内以成对墙线筛选直走廊，在 42 张图上做了 82 处局部校准。门槛、柜台、墙缝和楼梯单独处理。
- 五张室外地图上有 98 个封路控件，同位置去重后为 96 处。公路 5，南谷东部 17、西部 24，里世界东部 24、西部 26。按图分开统计。路线与波浪线横截线有 8 处剧情相关交点，主线在相应时段按实际通路显示。查看原图仍可见原标记。室内全笔记汇集各时段，开放后也可能看到先前的锁门笔迹。
- 在原 130 图中，对 126 张有地面数据的场景轨迹每隔至多约 8 厘米取样，共 197,201 点。距参考面超过 16 厘米、连续长度至少 1.5 米且最大差值达到 45 厘米的区间，从 4.5 的 163 处变为 108 处，涉及 51 张原分图。这里包括缺失地面、不同高度、互动过渡、跨房间脚本和靠近物件等情况，保留为局部示意。这是按原场景轨迹计算的筛查值。另加的存档支路、接续与场景复原图按标记、交互点和显示效果单独检查。
- 女像门后、资料馆、停尸间、抽象爸爸、冷库与港口、双三角头与最终战等共用 25 张复原底图，拆成 33 段。从关卡构件、导航数据、门槛和事件坐标生成。原本没有楼层纸图的地方可看场景俯视图。长廊和湖面用轴线表示方向，战斗线为走位示例。抽象爸爸在两处墙体替换之后从新通路接续，床边对话之后从战斗起点接续。未逐段实机复走。
- 目标层使用地图控件里的 89 条手写文字，按字体测量、同组笔画、内边距和锚点对齐。310 个目标与线索图形包含条件显隐的控件。叠加显示不同进度下的线索不会自动解锁门，也不会标记达成。

- 监狱六个分区提取 21,849 个方盒与凸包轮廓，酒店员工区和地下室提取 4,086 个。按楼层和高度筛查，再核对翻越点、洞口和剧情切换。记录中仍保留门、台阶、铁栅栏与可破墙面等有意接触。平面投影无法代替游戏里的角色碰撞和状态切换。

## 存档与观察

游戏内有 46 条手动存档对象记录。合并两组重复位置后，路线安排在 44 个地点停留 76 次。楼层切换时同一次到达只提示一次，重访则再次提醒。方块画在墙上，指针停在可互动的一侧。缺少原始纸图的位置使用对应的场景复原图。图册不会连接游戏或改动存档。电梯出口的存档点也能在物资页查到，走线位置见[第 88 图](https://xuanranran.github.io/silent-hill-2-route-atlas/?v=601#route-88-stop-1)。

酒店员工区和地下室共有 9 处观察提醒。默认短暂停留，建议跟玩时在设置中选择「停下等我继续」。敌人会移动，需在游戏里听脚步、看路口，自行把握时机。

## 补给、敌人和活动范围

69 张底图共标出 600 条药品和弹药记录，关联 596 个物品对象。有两处物品对象同时配置三类弹药。三类收藏均可在地图上查看，也能在独立页签查看图像。任务道具单列，选中当前段才在主线上显示，重叠的组合钥匙与雕像变体按实际拾取位置合并。

首领战的 63 条物资记录与难度配置有关。抽象爸爸的霰弹枪补给目标在简单、标准和困难下依次是 16、10 和 0。困难下默认收起明确关联的五处霰弹候选点，可以切换「查看全部配置点」对照。全场数量目标无法推断每个箱子的必出结果。没有逐点难度证据时保留原始配置位置。

物资页纳入 562 条敌人记录，含铁网阶段的 8 条爬虫配置。主线按楼层、章节、活动位置、与路线的距离和附近墙体筛选，其中 377 条关联到 124 段走线。刷出对象与活动位置分别统计。同一只首领在追逐或换场时可能有多个记录，数量不能当作本局同时在场的怪物数。

街道图上的敌人图标避让时，引线末端的实心圆点指回原位。室内图敌人直接贴在地面坐标。完整伏击、巡逻点可在单个敌人详情中展开。单独选择敌人可查 2,241 条关联活动点记录，其中 990 条为伏击点关联。配置包含 104 条触发区关联、369 条刷新区记录和 554 条追击区域记录。部分区域由多个对象共享。明确给出形状时按方向和尺寸画实线，只有组件尺寸时画虚线外框，继承值会提示。触发区、刷新和追击外框都不能当作实际攻击距离。谜题难度和周目调整答案及收藏变体，敌情没有按战斗难度推算。

## 既有平面图的网页测试记录

- 在 1470、1280、390、360 像素宽度下逐图检查缩放、标注、图层与播放。连续通过 179 段到最终战，点击 734 个通行点复核顺序。桌面和手机各打开 1257 个分步位置，核对进度、指针和标签。检查 68 份备忘录、26 张照片、26 处旧日回响在首轮和新游戏＋三种谜题难度下的分类。实测各组开关、切换沿线与全层、鼠标悬停与拖动、道具按段切换、旧版缓存迁移和每种图标的坐标登记。
- 在两种线距、569 个缩放比例下累计进行 203,702 次轨迹检查，包含 21,622 次室外检查。检查接缝、折返压线、动画线段与封路横截线。另对 41 段分图的重点阻挡做 46,658 次检测。未发现被测路径穿过这些阻挡。此结果只覆盖测试几何。
- 桌面和手机各验证 85 次停留、继续和直接定位，覆盖全程自动播放、手动继续和回拖重播。
- 在项目目录运行 npm test，可重复检查资源、图号、交互顺序、615 个路径控制点、关键隔墙、敌情关联、楼层接续和代表性缩放比例。

## 交叉核对

还可对照 Silent Hill Memories 的[迷宫上下层图例](https://www.silenthillmemories.net/sh2_remake/walkthrough_10_labyrinth_en.htm#desolate_flooded_area)。本站采用独立绘制的矢量图标，物资位置和敌人记录取自游戏配置。

游戏地图和场景文件用于定位。另参照[资料馆](https://www.silenthillmemories.net/sh2_remake/walkthrough_08_western_south_vale_revisited_en.htm)、[停尸间](https://www.silenthillmemories.net/sh2_remake/walkthrough_09_toluca_prison_en.htm)、[抽象爸爸与冷库](https://www.silenthillmemories.net/sh2_remake/walkthrough_10_labyrinth_en.htm)、[最终战](https://www.silenthillmemories.net/sh2_remake/walkthrough_12_ruined_hotel_en.htm)、[医院与发电机](https://www.silenthillmemories.net/sh2_remake/walkthrough_06_otherworld_hospital_en.htm)、[监狱各区出口](https://www.gamepressure.com/silent-hill-2-remake/toluca-prison/z11163f)、[酒店道具顺序](https://www.silenthillmemories.net/sh2_remake/walkthrough_11_lakeview_hotel_en.htm)与[员工区潜行](https://www.gamepressure.com/silent-hill-2-remake/lakeview-hotel/ze11642)。操作顺序另参考 [南谷东部](https://www.silenthillmemories.net/sh2_remake/walkthrough_01_eastern_south_vale_en.htm)、[林边公寓](https://www.silenthillmemories.net/sh2_remake/walkthrough_02_wood_side_apts_en.htm)、[蓝溪公寓](https://www.silenthillmemories.net/sh2_remake/walkthrough_03_blue_creek_apts_en.htm)、[南谷西部](https://www.silenthillmemories.net/sh2_remake/walkthrough_04_western_south_vale_en.htm)、[医院表世界](https://gamefaqs.gamespot.com/ps5/383909-silent-hill-2/faqs/81517/brookhaven-hospital)、[里世界医院](https://gamefaqs.gamespot.com/ps5/383909-silent-hill-2/faqs/81517/brookhaven-hospital-otherworld)、[里世界南谷](https://www.silenthillmemories.net/sh2_remake/walkthrough_07_otherworld_south_vale_en.htm)、[托卢卡监狱](https://www.silenthillmemories.net/sh2_remake/walkthrough_09_toluca_prison_en.htm)、[迷宫](https://www.silenthillmemories.net/sh2_remake/walkthrough_10_labyrinth_en.htm)、[湖景酒店](https://gamefaqs.gamespot.com/ps5/383909-silent-hill-2/faqs/81517/lakeview-hotel)及[酒店里世界](https://www.silenthillmemories.net/sh2_remake/walkthrough_12_ruined_hotel_en.htm)。部分旧日回响现场参考图来自 [Silent Hill Memories](https://www.silenthillmemories.net/sh2_remake/glimpses_of_the_past_en.htm)。
