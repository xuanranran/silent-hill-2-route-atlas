'use strict';
/* Main story order is independent of the requested model groups. The two yard outcomes,
   insides and garage detours never become a compulsory step in continuous playback. */
window.AtlasJourney=(()=>{
 const [story,sides]=[[["1","01","观景台 → 森林水井","观景台与森林","road",""],["2","01","水井 → 墓园 → 牧场","墓园与牧场","road",""],["3","01","翻窗取钥匙 → 开围栏","汽车配件店","road",""],["4","01","围栏 → 威尔茨路","河畔小路","road",""],["5","01","花店 → 马丁街车库","花店与马丁街","road",""],["6","01","取得收音机 → 咖啡馆","花店与马丁街","road",""],["7","01","咖啡馆 → 尼利酒吧","尼利街与索尔街","road",""],["8","01","酒吧 → 妙乐唱片店","尼利街与索尔街","road",""],["9","01","唱片店 → 索尔街公寓","尼利街与索尔街","road",""],["10","01","公寓 → 返回点唱机","尼利街与索尔街","road",""],["11","01","酒吧后巷 → 林边公寓","尼利街与索尔街","road",""],["12","02","公寓大厅 → 主楼梯","1F","woodside",""],["13","02","202 室 → 手电筒","2F","woodside",""],["14","02","202 室 → 主楼梯","2F","woodside",""],["15","02","滑道庭院 → 112 室","1F","woodside",""],["16","02","前台 → 东廊 → 108 室","1F","woodside",""],["17","02","213 室 → 217 室取枪","2F","woodside",""],["18","02","取 212 钥匙 → 阳台 → 208","2F","woodside",""],["19","02","衣柜暗道 → 保险箱 → 小楼梯钥匙","2F","woodside",""],["20","02","205 室 → 北楼梯","2F","woodside",""],["21","02","三楼走廊 → 垃圾滑道","3F","woodside",""],["22","02","庭院取硬币 → 116 室 → 泳池","1F","woodside",""],["23","02","泳池 → 硬币柜","1F","woodside",""],["24","02","201 室 → 红门","2F","woodside",""],["25","03","破墙 → 212 室时钟","2F","bluecreek",""],["26","03","时钟 → 中庭上楼","2F","bluecreek",""],["27","03","303 室 → 收音机 → 305 室","3F","bluecreek",""],["28","03","拆阀门 → 返回 307","3F","bluecreek",""],["29","03","时钟房 → H 门 → 浴室","2F","bluecreek",""],["30","03","拼天鹅 → 跷跷板","2F","bluecreek",""],["31","03","110 室 → 安吉拉 → 楼梯","1F","bluecreek",""],["32","03","装分针 → 飞蛾房 → 装秒针","2F","bluecreek",""],["33","03","一楼 S 门 → 三角头","1F","bluecreek",""],["34","04","蓝溪公寓 → 瑰水公园","公园与地下通道","hill",""],["35","04","杰克旅馆 → 卡茨街","杰克旅馆附近","hill",""],["36","04","断路 → 后院 → 天堂夜总会","卡茨街与夜总会","hill",""],["37","04","月光树林 → 剧院 → 医院","树林与剧院","hill",""],["38","05","绕过接待台 → 开门取钥匙","1F","hospital",""],["39","05","出接待办公室 → 东楼梯","1F","hospital",""],["40","05","泵房 → 锅炉房 → 空油桶","B1","hospital",""],["41","05","推车装油 → 返回发电机","B1","hospital",""],["42","05","院长办公室 → 更衣室 → L1 钥匙","2F","hospital",""],["43","05","L1 → 杂物间 → 一楼","2F","hospital",""],["44","05","医疗档案室 → 回二楼","1F","hospital",""],["45","05","东楼梯 → 西北楼梯","2F","hospital",""],["46","05","5 号诊室 → X 光室","3F","hospital",""],["46-1","05","西北楼梯 → 二楼东楼梯","2F","hospital",""],["46-2","05","东楼梯 → 一楼大厅","1F","hospital",""],["47","05","内科病区 → 淋浴间 → 药房","1F","hospital",""],["48","05","维修口 → 排水 → 泳池手环","1F","hospital",""],["49","05","泳池 → 厨房 → 返回二楼","1F","hospital",""],["50","05","护士站 → 治疗室 → 西北楼梯","2F","hospital",""],["51","05","拼 X 光片 → D1 室","3F","hospital",""],["52","05","装手环 → 储藏室 → 保险箱","2F","hospital",""],["53","05","西北楼梯 → 屋顶入口","3F","hospital",""],["53-r","05","屋顶小屋 → 日记 → 坠落剧情","屋顶","hospital",""],["54","05","落回三楼 → 血肉之唇","3F","hospital",""],["55","06","里世界病房 → 电梯","1F","hospital-ow",""],["56","06","锁链箱 → 护士站 → 三楼","2F","hospital-ow",""],["57","06","手术椅 → D1 梯子","3F","hospital-ow",""],["58","06","厨房 → 极乐之钥 → 原梯","1F","hospital-ow",""],["59","06","手术椅 → 青金石眼钥匙","3F","hospital-ow",""],["60","06","卫生间 → M2 → 回锁链箱","2F","hospital-ow",""],["61","06","东走廊 → 观察室 → 院长室","2F","hospital-ow",""],["62","06","治疗担架 → 发电机 → 返回","3F","hospital-ow",""],["63","06","三道锁 → 地下电梯","2F","hospital-ow",""],["64","06","地下室 → 维修室 → 洗衣房","B1","hospital-ow",""],["65","06","锅炉房 → 泵房 → 铜戒指","B1","hospital-ow",""],["66","06","泳池 → 医生休息室 → 铅戒指","1F","hospital-ow",""],["67","06","女像门 → 安装两枚戒指","2F","hospital-ow",""],["67-1","06","女像门后 → 平台存档","女像门后上段","hospital-ow",""],["67-2","06","离开红方块 → 继续下楼","女像门后下段","hospital-ow",""],["67-3","06","长梯底 → 推门 → 追逐拐角","三角头追逐","hospital-ow",""],["67-4","06","西廊坍塌 → 绕西端 → 电梯","三角头追逐","hospital-ow",""],["68","06","接待处 → 离开医院","1F","hospital-ow",""],["69","07","医院后巷 → 湖畔餐厅 → 隧道","医院后巷与餐厅","fog",""],["70","07","房车 → 尼利酒吧 → 电话亭","酒吧与洗衣店","fog",""],["71","07","卡茨街 → 北侧隧道","酒吧与洗衣店","fog",""],["72","08","瑰水公园 → 历史资料馆","公园至资料馆","return",""],["73","08","资料馆 → 存档 → 展厅破口","展厅","history",""],["73-1","08","展厅破口 → 长楼梯 → 地下门厅","长楼梯","history",""],["73-2","08","楼梯底 → 地下回廊 → 跳井","地下回廊","history",""],["73-3","08","井底 → 破墙 → 虫房 → 地栅","井底与虫房","history",""],["74","09","食堂 → 武器库 → 小教堂","主楼 1F","prison",""],["75","09","庭院天平 → 无头蛇门","主楼 1F","prison",""],["76","09","无头蛇门 → 证人室","无头蛇区 1F","prison",""],["76-1","09","电闸 → 电椅 → E1","无头蛇区 1F","prison",""],["77","09","E1 → E19 → E10 → 武器库钥匙","无头蛇区 1F","prison",""],["78","09","开枪柜 → 天平 → 无角牛门","主楼 1F","prison",""],["79","09","C 区 → 警卫室 → D5","2F","prison",""],["80","09","D5 → 近路 → C4 → 厕所","2F","prison",""],["80-1","09","更衣室 → 淋浴房重砝码","2F","prison",""],["80-2","09","淋浴房 → C 区 → 北梯","2F","prison",""],["81","09","北梯 → 庭院天平 → 无眼野猪门","主楼 1F","prison",""],["82","09","探访室 → 翻窗 → 男厕","野猪区 1F","prison",""],["82-1","09","男厕 → 医务室后间","野猪区 1F","prison",""],["83","09","医务室 → 上层钥匙开楼梯门","野猪区 1F","prison",""],["83-1","09","二楼西侧 → 典狱长楼梯","2F","prison",""],["84","09","典狱长办公室 → 后间 → 打字机","3F","prison",""],["84-1","09","三楼下来 → C 区 → 北楼梯","2F","prison",""],["85","09","庭院天平 → 无翼鸽门","主楼 1F","prison",""],["86","09","无翼鸽门 → 控制室","B1","prison",""],["86-1","09","控制室 → F6 → F9 与 F10","B1","prison",""],["87","09","F10 爬梯 → 天平平衡 → 绞刑架","主楼 1F","prison",""],["87-1","09","选绳落下 → 停尸间 → 第一处方洞","停尸间","prison",""],["87-2","09","禁闭走廊 → 第二处方洞","禁闭走廊","prison",""],["87-3","09","第二次落地 → 进电梯 → 下行","电梯上层","prison",""],["88","10","电梯出口 → 报纸门 → 公寓","电梯与报纸门","labyrinth",""],["88-1","10","抽象爸爸 → 环形走廊 → 追安吉拉","追逐区","labyrinth",""],["88-2","10","追安吉拉 → 公寓 → 第一台电视","追逐区","labyrinth",""],["88-3","10","第一台电视 → 侧身穿缝 → 第二台电视","追逐区","labyrinth",""],["88-4","10","第二台电视 → 坍塌走廊 → 第三台电视","追逐区","labyrinth",""],["88-5","10","第三台电视 → 大风扇 → 决战","追逐区","labyrinth",""],["89","10","见玛丽亚 → 旋转魔方","中心区","labyrinth",""],["90","10","吊笼 → 南侧墙洞取灯芯","腐烂区域","labyrinth",""],["91","10","铁钥匙 → 冰箱 → 浴缸房","腐烂区域","labyrinth",""],["92","10","关热水阀 → 烧绳回魔方","腐烂区域","labyrinth",""],["92-1","10","腐烂区出口 → 魔方中门","中心区","labyrinth",""],["93","10","上层 · 存档点 → Ⅱ梯","荒芜上层","labyrinth",""],["94","10","下层 · Ⅱ梯 → Ⅰ梯","荒芜下层","labyrinth",""],["95","10","手铐门 → Ⅲ梯","荒芜上层","labyrinth",""],["96","10","取小钥匙 → 返回Ⅰ梯","荒芜下层","labyrinth",""],["97","10","开手铐 → 推餐车 → Ⅳ梯","荒芜上层","labyrinth",""],["98","10","Ⅳ梯 → 铁丝网 → 八角厅","荒芜下层","labyrinth",""],["99","10","电箱取钢丝钳 → 原梯下楼","荒芜上层","labyrinth",""],["100","10","绕八角厅 → 剪铁丝 → 离开","荒芜下层","labyrinth",""],["100-1","10","荒芜区出口 → 魔方右门","中心区","labyrinth",""],["101","10","毁灭区域 · 三间封锁房","毁灭区域","labyrinth",""],["102","10","中心 → 巨剑走廊 → 墓地","中心区","labyrinth",""],["103","10","墓穴落点 → 下长阶 → 血门","墓穴长阶","lake",""],["103-1","10","推血门 → 前室补给 → 进入冷库","前室与屠宰间","lake",""],["103-2","10","冷库 → 听声避枪 → 滑门出口","艾迪","lake",""],["103-3","10","冷库出口 → 港口存档 → 上船","港口码头","lake",""],["103-4","10","托卢卡湖 → 对岸灯光 → 酒店码头","划船方向","lake",""],["104","11","码头 → 庭院 → 酒店","庭院","hotel",""],["105","11","接待处 → 八音盒 → 湖岸餐厅","1F","hotel",""],["106","11","东翼杂物间 → 大厅上二楼","1F","hotel",""],["107","11","阅读室 → 书架 → 厅堂","2F","hotel",""],["108","11","202 镜子 → 201 白雪公主","2F","hotel",""],["109","11","折回厅堂 → 日落翼","2F","hotel",""],["110","11","会议室 → 剪链钳 → 应急楼梯","3F","hotel",""],["111","11","217 阳台 → 餐厅上方天窗","2F","hotel",""],["112","11","回餐厅 → 取开罐器 → 出门","1F","hotel",""],["113","11","剪链开门 → 鱼雕像取灯泡","庭院","hotel",""],["114","11","返回东翼 → 穿过 107","1F","hotel",""],["115","11","凉亭 → 取壁炉钥匙","庭院","hotel",""],["115-1","11","107 室 → 一楼大厅主梯","1F","hotel",""],["115-2","11","二楼大厅 → 西楼梯上三楼","2F","hotel",""],["116","11","开壁炉 → 317 → 油漆罐","3F","hotel",""],["117","11","梳妆镜 → 员工电梯","2F","hotel",""],["118","11","员工区三色宝石 → 先取蓝宝石","员工区 1F","hotel",""],["118-1","11","冷藏室 → 厨房绿宝石","员工区 1F","hotel",""],["118-2","11","厨房 → 餐厅 → 冷藏室","员工区 1F","hotel",""],["118-3","11","食品室 → 西窗回休息室","员工区 1F","hotel",""],["118-4","11","休息室 → 经理室红宝石","员工区 1F","hotel",""],["119","11","宝石盒 → 保险箱 → 地下室","员工区 1F","hotel",""],["120","11","楼梯间 → 维修室取泵阀","B1","hotel",""],["120-1","11","维修室 → 贮酒间","B1","hotel",""],["120-2","11","泵阀 → 锅炉房 → 酒吧厨房","B1","hotel",""],["121","11","小美人鱼 → 大厅楼梯","酒吧 B1","hotel",""],["122","11","回大厅 → 取回装备","1F","hotel",""],["123","11","员工电梯柜 → 主楼梯","2F","hotel",""],["124","11","八音盒 → 三楼走廊钥匙","1F","hotel",""],["124-1","11","二楼大厅 → 西楼梯上三楼","2F","hotel",""],["125","11","三楼走廊 → 312 室","3F","hotel",""],["126","12","312 室 → 304 门前破洞","3F","hotel-ow",""],["127","12","卫生间 → 阅读室 → 电梯","2F","hotel-ow",""],["128","12","积水地下室 → 楼梯间","B1","hotel-ow",""],["129","12","经理办公室 → 电视间 → 九格存档","员工区 1F","hotel-ow",""],["130","12","九格存档室 → 双三角头","九格存档室与双三角头","final",""],["130-1","12","取两枚蛋 → 安装 → 穿过蛋门","九格存档室与双三角头","final",""],["130-2","12","蛋门后双门 → 独白长廊","独白长廊","final",""],["130-3","12","出长廊 → 两侧栈道 → 楼梯口","金属栈道下层","final",""],["130-4","12","东侧楼梯 → 外侧长梯 → 北平台","金属楼梯上层","final",""],["130-5","12","北平台 → 折返梯 → 顶层直梯","金属楼梯上层","final",""],["130-6","12","爬梯上来 → 床边 → 最终战","顶层房间","final",""],["130-7","12","最终战 → 顶层拉开距离","顶层房间","final",""],["130-8","12","坠入下层 → 绕隔墙 → 躲避突袭","铁网下层","final",""],["130-9","12","地面追击 → 侧移反击","地面阶段","final",""],["130-10","12","靠近倒地位置 → 最后一击 → 结局","收尾","final",""]],[["5-sflower","01","花店","花店","road","5"],["5-smartin","01","马丁街车库与住宅","马丁街车库与住宅","road","5"],["5-sgate","01","瓦克斯路铁门","瓦克斯路铁门","road","5"],["6-smartin","01","马丁街车库与住宅","马丁街车库与住宅","road","6"],["6-scoffee","01","德克萨斯咖啡馆","德克萨斯咖啡馆","road","6"],["6-smartinSt","01","马丁街北段 · 血迹","马丁街北段 · 血迹","road","6"],["6-smartinSt2","01","马丁街北段 · 路边字条","马丁街北段 · 路边字条","road","6"],["7-scoffee","01","德克萨斯咖啡馆","德克萨斯咖啡馆","road","7"],["7-sbar","01","尼利酒吧 · 大厅","尼利酒吧 · 大厅","road","7"],["7-sbar2","01","尼利酒吧 · 后屋","尼利酒吧 · 后屋","road","7"],["8-sbar","01","尼利酒吧 · 大厅","尼利酒吧 · 大厅","road","8"],["8-sbar2","01","尼利酒吧 · 后屋","尼利酒吧 · 后屋","road","8"],["8-smusic","01","妙乐唱片店","妙乐唱片店","road","8"],["8-sbigjay","01","大杰咖啡馆","大杰咖啡馆","road","8"],["8-spet","01","宠物中心与珠宝店 · 宠物中心","宠物中心与珠宝店 · 宠物中心","road","8"],["8-spet2","01","宠物中心与珠宝店 · 珠宝店","宠物中心与珠宝店 · 珠宝店","road","8"],["8-smarket","01","大市场","大市场","road","8"],["8-skatz","01","林边公寓门前与卡茨街 · 门前","林边公寓门前与卡茨街 · 门前","road","8"],["8-skatz2","01","林边公寓门前与卡茨街 · 西端","林边公寓门前与卡茨街 · 西端","road","8"],["9-smusic","01","妙乐唱片店","妙乐唱片店","road","9"],["9-sburger","01","欢乐汉堡店","欢乐汉堡店","road","9"],["9-srv","01","索尔街房车","索尔街房车","road","9"],["9-ssanders","01","桑德斯街卡车与橱窗 · 橱窗","桑德斯街卡车与橱窗 · 橱窗","road","9"],["9-ssanders2","01","桑德斯街卡车与橱窗 · 卡车","桑德斯街卡车与橱窗 · 卡车","road","9"],["10-sbar","01","尼利酒吧 · 大厅","尼利酒吧 · 大厅","road","10"],["10-sbar2","01","尼利酒吧 · 后屋","尼利酒吧 · 后屋","road","10"],["10-smarket","01","大市场","大市场","road","10"],["10-ssanders","01","桑德斯街卡车与橱窗 · 橱窗","桑德斯街卡车与橱窗 · 橱窗","road","10"],["10-ssanders2","01","桑德斯街卡车与橱窗 · 卡车","桑德斯街卡车与橱窗 · 卡车","road","10"],["11-sbar","01","尼利酒吧 · 大厅","尼利酒吧 · 大厅","road","11"],["11-sbar2","01","尼利酒吧 · 后屋","尼利酒吧 · 后屋","road","11"],["11-skatz","01","林边公寓门前与卡茨街 · 门前","林边公寓门前与卡茨街 · 门前","road","11"],["11-skatz2","01","林边公寓门前与卡茨街 · 西端","林边公寓门前与卡茨街 · 西端","road","11"],["11-scar","01","酒吧后巷与绿色汽车","酒吧后巷与绿色汽车","road","11"],["34-garage","04","加油站取杆 → 千斤顶车库","加油站与千斤顶车库","hill","34"],["34-sbluestairs","04","蓝溪公寓出口停车场","蓝溪公寓出口停车场","hill","34"],["34-spark","04","瑰水公园 · 日间","瑰水公园 · 日间","hill","34"],["35-sbowl","04","皮特保龄球馆","皮特保龄球馆","hill","35"],["35-sgarage","04","千斤顶车库","千斤顶车库","hill","35"],["35-sbaldwin","04","鲍德温宅邸门廊","鲍德温宅邸门廊","hill","35"],["35-sjack","04","加油站后院","加油站后院","hill","35"],["35-sflight","04","卡罗尔街旧门","卡罗尔街旧门","hill","35"],["35-sroadend","04","内森大道西端","内森大道西端","hill","35"],["35-sdoghouse","04","卡茨街犬舍后院","卡茨街犬舍后院","hill","35"],["36-sheaven","04","天堂夜总会 · 后门与化妆间","天堂夜总会 · 后门与化妆间","hill","36"],["36-sheaven2","04","天堂夜总会 · 舞厅与前门","天堂夜总会 · 舞厅与前门","hill","36"],["36-sdoghouse","04","卡茨街犬舍后院","卡茨街犬舍后院","hill","36"],["37-sheaven","04","天堂夜总会 · 后门与化妆间","天堂夜总会 · 后门与化妆间","hill","37"],["37-sheaven2","04","天堂夜总会 · 舞厅与前门","天堂夜总会 · 舞厅与前门","hill","37"],["37-smoon","04","月光树林","月光树林","hill","37"],["69-ssaveOW","07","医院后巷车库与存档室","医院后巷车库与存档室","fog","69"],["69-slakeside","07","湖畔餐厅","湖畔餐厅","fog","69"],["70-srvOW","07","索尔街房车","索尔街房车","fog","70"],["70-sburgOW","07","欢乐汉堡店","欢乐汉堡店","fog","70"],["70-sbarOW","07","尼利酒吧","尼利酒吧","fog","70"],["70-slaundry","07","洗衣店与电话亭","洗衣店与电话亭","fog","70"],["71-slaundry","07","洗衣店与电话亭","洗衣店与电话亭","fog","71"],["71-slost","07","卡茨街路口车辆","卡茨街路口车辆","fog","71"],["71-stunnel","07","北侧隧道口","北侧隧道口","fog","71"],["72-garage","08","加油站取杆 → 千斤顶车库","加油站与千斤顶车库","return","72"],["72-smotelNight","08","杰克旅馆 · 夜访","杰克旅馆 · 夜访","return","72"],["72-sbowl","08","皮特保龄球馆","皮特保龄球馆","return","72"],["72-sparkNight","08","瑰水公园 · 夜访","瑰水公园 · 夜访","return","72"],["87-g1","09","选错绳 · 西侧落点 → 爬梯返回","绞刑台下层","prison","87"],["87-g2","09","选错绳 · 东侧落点 → 爬梯返回","绞刑台下层","prison","87"],["92-b1","10","魔方支路 · 桌上补给","桌上补给","labyrinth",""],["100-b2","10","魔方支路 · 柜边补给","柜边补给","labyrinth",""],["100-b3","10","魔方支路 · 步枪子弹","步枪子弹","labyrinth",""]]];
 const byKey=new Map(),ordered=[];
 for(const [rows,optional] of [[story,false],[sides,true]]){
  rows.forEach(([key,ch,title,level,group,back],no)=>{
   const [number,part]=key.split('-'),n=+number;
   const p={key,ch,n,part,title,level,group,back,optional,no,external:true};
   byKey.set(key,p);if(!optional)ordered.push(p)
  })
 }
 const descriptor=k=>byKey.get(k);
 const adjacent=(key,by)=>{const q=byKey.get(key);return q&&!q.optional?ordered[q.no+by]:null};
 function marks(length,edges){
  const a=new Array(length).fill(0);
  for(const s of edges)if(s.source>=1&&s.source<length)a[s.source]=s.start+s.len;
  for(let i=1;i<length;i++)a[i]=Math.max(a[i],a[i-1]);
  return a
 }
 function encode(a,progress){
  let i=1;while(i+1<a.length&&a[i]<progress-1e-5)i++;
  return [i,Math.max(0,Math.min(1,(progress-a[i-1])/Math.max(.000001,a[i]-a[i-1])))]
 }
 function decode(a,cursor){
  const [i,t]=cursor;return a[i-1]+(a[i]-a[i-1])*t
 }
 function mount(host){
  const id=s=>document.getElementById(s),button=id('walkDirectory'),dialog=document.createElement('dialog');
  dialog.id='journeyPanel';dialog.setAttribute('aria-labelledby','journeyTitle');
  dialog.innerHTML='<div class="tripTop"><h2 id="journeyTitle">全程路线</h2><span>12 章 · 130 张主图</span><button type="button" data-exit aria-label="关闭路线目录">×</button></div>'+
   '<div class="tripFind"><label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="tripFind" aria-label="搜索全程路线" placeholder="搜索地点、步骤或图号" autocomplete="off"></label><button id="tripHere" type="button">当前段</button></div>'+
   '<div class="tripGrid"><div class="tripChapters" aria-label="章节"></div><section><div class="tripTabs"><div role="group" aria-label="路线分类"><button type="button" data-list="story">主线</button><button type="button" data-list="optional">支路与室内</button></div><small role="status"></small></div><div id="tripRows"></div></section></div>';
  document.body.append(dialog);
  const chapters=dialog.querySelector('.tripChapters'),field=id('tripFind'),list=id('tripRows'),stats=dialog.querySelector('[role=status]');
  const chapterTitles=new Map(BOOK.chapters.map(c=>[c.id,c.name]));
  const safe=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const chapterBtns=BOOK.chapters.map(({id,name})=>'<button type="button" data-chapter="'+id+'"><span>'+id+'</span>'+safe(name)+'</button>').join('');
  chapters.innerHTML='<button type="button" data-chapter=""><span>全</span>全部章节</button>'+chapterBtns;
  const folded=s=>String(s).toLocaleLowerCase().replace(/[\s·‧，。→-]/g,'');
  let selected,category='story',chapter='';
  const cache=new Map();
  function match(q,needle){
   if(!needle)return true;
   if(/^\d{1,3}$/.test(needle)&&q.n===+needle)return true;
   if(!cache.has(q.key)){
    const page=q.optional||q.part==='r'?null:byStep(q.n-1,+q.part||0);
    cache.set(q.key,folded([q.title,q.level,chapterTitles.get(q.ch),...page?.tags?.map(v=>v.label)||[]].join(' ')))
   }
   return cache.get(q.key).includes(needle)
  }
  function showRows(scroll=false){
   const needle=folded(field.value);
   const valid=q=>(!chapter||q.ch===chapter)&&match(q,needle);
   const a=ordered.filter(valid),b=Array.from(byKey.values()).filter(q=>q.optional&&valid(q));
   if(needle&&category==='story'&&!a.length&&b.length)category='optional';
   if(!b.length&&category==='optional')category='story';
   const rows=category==='story'?a:b;
   for(const el of chapters.children)el.setAttribute('aria-pressed',String(el.dataset.chapter===chapter));
   for(const el of dialog.querySelectorAll('[data-list]')){
    el.setAttribute('aria-pressed',String(el.dataset.list===category));
    el.disabled=el.dataset.list==='optional'&&!b.length;
    el.textContent=el.dataset.list==='optional'?'支路与室内 '+b.length:'主线 '+a.length
   }
   stats.textContent=rows.length+' 段';
   let previous='';
   list.innerHTML=rows.map(q=>{
    const head=previous!==q.ch&&!chapter?'<h3>'+q.ch+'　'+safe(chapterTitles.get(q.ch))+'</h3>':'';
    previous=q.ch;
    const part=q.optional?'支路':q.part==='r'?'屋顶':q.part?'续 '+q.part:'';
    const title=q.title===q.level&&q.optional?'从第 '+q.n+' 图进入':q.level;
    return head+'<button type="button" data-visit="'+q.key+'"'+(q===selected?' aria-current="step"':'')+'><span>'+String(q.n).padStart(2,'0')+'</span><span><b>'+safe(q.title)+'</b><small>'+safe(title)+(part?'　·　'+safe(part):'')+'</small></span><i>'+(q===selected?'当前':'›')+'</i></button>'
   }).join('')||'<p class="tripEmpty">没有匹配的路线。换个地点或图号试试。</p>';
   list.scrollTop=0;
   if(scroll){
    chapters.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    list.querySelector('[aria-current]')?.scrollIntoView({block:'center',inline:'nearest'})
   }
  }
  function here(){
   if(!selected)return;
   chapter=selected.ch;category=selected.optional?'optional':'story';field.value='';showRows(true)
  }
  function open(){
   if(!selected||dialog.open)return;
   host.pause();dialog.showModal();here();dialog.querySelector('[data-exit]').focus({preventScroll:true})
  }
  function set(key){
   selected=byKey.get(key);if(!selected)return;
   id('journeyIndex').textContent=String(selected.n).padStart(2,'0')+' / 130';
   button.style.setProperty('--journey',selected.n/130*100+'%');
   button.title='全程目录 · 第 '+selected.ch+' 章 · '+selected.title
  }
  field.oninput=()=>{chapter='';category='story';showRows()};
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();list.querySelector('[data-visit]')?.click()}};
  dialog.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b){if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}return}
   const d=b.dataset;
   if(d.exit!==undefined)dialog.close();
   else if(b.id==='tripHere')here();
   else if(d.chapter!==undefined){chapter=d.chapter;field.value='';showRows()}
   else if(d.list){category=d.list;showRows()}
   else if(d.visit){dialog.close();if(d.visit!==selected.key)host.go(d.visit)}
  });
  button.onclick=open;
  return {set,open,close(){button.onclick=null;if(dialog.open)dialog.close();dialog.remove()}}
 }
 const chapter=(id,space=true)=>ordered.filter(t=>t.ch===id&&(space||t.key!=='53-r'));
 return {descriptor,adjacent,chapter,mount,marks,encode,decode}
})();

'use strict';
// A single open task in a one-column chapter index. No second list of the same steps.
window.RouteRail=(()=>{
 const $=id=>document.getElementById(id);
 const two=n=>String(n).padStart(2,'0');
 const el=(tag,cls,text,parent)=>{const node=document.createElement(tag);node.className=cls;if(text!=null)node.textContent=text;if(parent)parent.append(node);return node};
 const mobile=matchMedia('(max-width:760px),(max-width:960px) and (orientation:portrait)');
 function make(host){
  const space=host.space,root=space?$('walk'):document.body;
  const board=space?root.querySelector('.walkSide'):$('guideBoard');
  const rail=el('section','routeRail',null,board);
  rail.id=space?'walkRail':'paperRail';rail.setAttribute('aria-label','章节和任务步骤');
  const head=el('div','railHead',null,rail),label=el('label','railChapter',null,head);
  const num=el('span','chapterNo','',label),name=el('b','chapterName','',label);
  el('i','railCaret','',label);
  const selector=el('select','changeChapter',null,label);selector.setAttribute('aria-label','选择主线章节');
  selector.replaceChildren(...BOOK.chapters.map(q=>new Option('第 '+q.id+' 章　'+q.name,q.id)));
  const close=el('button','railClose','×',head);close.setAttribute('aria-label','收起章节路线');
  const line=el('div','progressLine',null,rail),progress=el('i','',null,line);
  const entries=el('div','railEntries',null,rail);
  const content=el('div','stepGroup',null,rail);
  const phase=el('div','railPhase',null,content),access=el('div','railShortcuts',null,content);
  const steps=space?$('walkSteps'):$('taskSteps');
  content.append(steps);
  const bottom=el('div','railTravel',null,rail);
  const prev=space?$('walkBefore'):el('button','railPrior','‹ 上一段',bottom);
  const next=space?$('walkAfter'):el('button','railLater','下一段 ›',bottom);
  if(space){prev.textContent='‹ 上一段';next.textContent='下一段 ›';bottom.append(prev,next);root.querySelector('.walkNav').hidden=true}
  const mobileButton=el('button','railTrigger','');
  mobileButton.setAttribute('aria-expanded','false');mobileButton.setAttribute('aria-controls',rail.id);
  const mobileStage=el('span','railTriggerTitle','',mobileButton);
  const mobileHint=el('b','railTriggerAction','章节路线',mobileButton);el('i','railMore','›',mobileHint);
  if(space)root.querySelector('.walkFooter').before(mobileButton);else $('control').before(mobileButton);
  const cover=el('button','railVeil','');cover.type='button';cover.hidden=true;cover.tabIndex=-1;cover.setAttribute('aria-label','关闭章节路线');
  if(space)$('walkBody').append(cover);else document.body.append(cover);
  let active=null,activeButton=null,focusKey='',task=null,roster=[],lastStep=-1;
  function focused(){return board.classList.contains('railOpen')}
  function setOpen(on){
   const was=focused();on=on&&mobile.matches;
   if(!mobile.matches&&root.classList.contains('wideStage'))root.querySelector('[data-ctl=panels]')?.click();
   board.classList.toggle('railOpen',on);cover.hidden=!on;
   mobileButton.setAttribute('aria-expanded',String(on));
   if(on){
    host.pause();activeButton?.setAttribute('aria-expanded','true');content.hidden=false;
    requestAnimationFrame(()=>{locate(true);activeButton?.focus({preventScroll:true})})
   }else if(was)mobileButton.focus({preventScroll:true})
  }
  function locate(header=false){
   if(!entries.isConnected||!entries.clientHeight||content.hidden||mobile.matches&&!focused())return;
   const a=entries.getBoundingClientRect();
   const b=(steps.querySelector('[aria-current]')||activeButton)?.getBoundingClientRect();
   const c=activeButton?.getBoundingClientRect();
   if(!b||!c)return;
   const top=c.top-a.top,bottom=b.bottom-a.top;
   if(header){
    const space=Math.max(0,Math.min(60,a.height*.09));
    entries.scrollTop+=Math.max(top-space,bottom-a.height+26)
   }else if(b.top<a.top+2||b.bottom>a.bottom-7){
    entries.scrollTop+=b.top-a.top-a.height*.36
   }
  }
  function go(key){
   if(key===focusKey)return;
   setOpen(false);host.go(key)
  }
  function setChapter(id){
   const row=AtlasJourney.chapter(id,space)[0];
   if(row)go(row.key)
  }
  function refresh(key){
   const data=AtlasJourney.descriptor(key);if(!data){rail.hidden=mobileButton.hidden=true;return}
   rail.hidden=false;mobileButton.hidden=false;
   const changed=focusKey!==key;focusKey=key;task=data;
   const chapter=BOOK.chapters.find(v=>v.id===task.ch);
   selector.value=data.ch;
   num.textContent='第 '+data.ch+' 章';name.textContent=chapter?.name||'路线';
   roster=AtlasJourney.chapter(data.ch,space);
   const list=new Map();
   for(const q of roster){
    if(!list.has(q.n))list.set(q.n,[]);
    list.get(q.n).push(q)
   }
   const ix=Array.from(list.keys()).indexOf(task.n);
   progress.style.width=((ix+1)/list.size*100)+'%';
   line.title='本章第 '+(ix+1)+' 段，共 '+list.size+' 段';
   const priorScroll=entries.scrollTop,oldOpen=!content.hidden;
   rail.append(content);entries.replaceChildren();phase.replaceChildren();access.replaceChildren();
   if(space){
    content.append($('walkEnd'));$('walkEnd').classList.toggle('optional',data.optional)
   }
   steps.hidden=false;
   if(changed)lastStep=-1;
   const items=document.createDocumentFragment();
   for(const [j,arr]of Array.from(list.values()).entries()){
    const q=arr[0],currentTask=task.n===q.n;
    const box=el('div','railItem'+(currentTask?' selected':''),null,items);
    const row=el('button','railTask',null,box);
    row.type='button';row.dataset.to=q.key;
    el('i','railNo',two(j+1),row);
    const title=q.n===130?'双三角头 → 长廊 → 最终战':q.title;
    el('span','railText',title,row);row.title=title;
    if(arr.length>1)el('small','railPieces',arr.length+' 段',row);
    el('i','railChevron','',row);
    row.onclick=()=>{
     if(!currentTask){go(q.key);return}
     if(data.optional){go(data.back||q.key);return}
     content.hidden=!content.hidden;row.setAttribute('aria-expanded',String(!content.hidden));
     if(!content.hidden)locate(true)
    };
    if(!currentTask)continue;
    activeButton=row;active=box;
    row.setAttribute('aria-current','step');
    content.hidden=changed?false:!oldOpen;box.append(content);row.setAttribute('aria-expanded',String(!content.hidden));
    if(data.optional){
     const back=el('button','railReturn','‹ 返回主线',phase);
     back.onclick=()=>go(task.back||q.key);
     el('span','railBranch',task.title,phase)
    }else if(arr.length>1){
     const picker=el('select','railPart',null,phase);
     picker.setAttribute('aria-label','分段路线');picker.replaceChildren(...arr.map((k,j)=>{
      const short=k.title===title?k.level:k.title;
      return new Option('第 '+(j+1)+' 段　'+short,k.key)
     }));
     picker.value=key;picker.onchange=()=>go(picker.value)
    }
    phase.hidden=!phase.childElementCount;
    if(!space&&isRoute()&&MapIcons.tasks(sheet()).length){
     const keys=el('button','railKeys','',access);
     const sync=()=>{const on=MapIcons.selectedTasks()&&!state.hiddenIcons.includes('quest');keys.textContent=on?'隐藏任务道具':'显示任务道具';keys.setAttribute('aria-pressed',String(on))};
     sync();
     keys.onclick=()=>{const on=keys.getAttribute('aria-pressed')!=='true';MapIcons.chooseRoute(on);
      if(on)state.hiddenIcons=state.hiddenIcons.filter(k=>k!=='quest');
      persist();draw();sync()}
    }
    access.hidden=!access.childElementCount;
   }
   entries.append(items);
   if(!space){
    prev.disabled=!!task.optional||!AtlasJourney.adjacent(key,-1);next.disabled=!!task.optional||!AtlasJourney.adjacent(key,1);
    if(task.optional){prev.disabled=false;prev.textContent='‹ 回到主线';prev.onclick=()=>go(task.back)}
    else{prev.textContent='‹ 上一段';prev.onclick=()=>move(-1)}
    next.onclick=()=>move(1)
   }
   if(!changed)entries.scrollTop=priorScroll;else requestAnimationFrame(()=>locate(true))
  }
  function at(ix,text,count){
   if(ix===lastStep&&mobileStage.dataset.name===text)return;
   mobileStage.dataset.name=text;lastStep=ix;
   mobileStage.textContent=two(ix+1)+' / '+two(count)+'　'+text;
   requestAnimationFrame(()=>locate(false))
  }
  function hidePanel(){
   setOpen(false);rail.hidden=true;mobileButton.hidden=true
  }
  selector.onchange=()=>setChapter(selector.value);
  mobileButton.onclick=()=>setOpen(!focused());close.onclick=cover.onclick=()=>setOpen(false);
  const exit=e=>{if(e.key==='Escape'&&focused()){e.preventDefault();e.stopPropagation();setOpen(false)}};
  window.addEventListener('keydown',exit,true);
  const resize=()=>setOpen(false);
  mobile.addEventListener('change',resize);
  const closeOnStep=e=>{
   if(e.target.closest('[data-task],[data-visit-room],[data-event],[data-rendezvous]')&&focused())setOpen(false)
  };
  steps.addEventListener('click',closeOnStep);
  if(space){
   prev.addEventListener('click',resize);next.addEventListener('click',resize)
  }
  function shutdown(){
   setOpen(false);mobile.removeEventListener('change',resize);window.removeEventListener('keydown',exit,true);
   steps.removeEventListener('click',closeOnStep);
   if(space){
    next.removeEventListener('click',resize);prev.removeEventListener('click',resize);
    board.append(steps,$('walkEnd'));
    root.querySelector('.walkNav').prepend(prev);root.querySelector('.walkNav').append(next)
   }
   rail.remove();mobileButton.remove();cover.remove()
  }
  return {refresh,show:()=>{if(mobile.matches)setOpen(true);else{if(space&&root.classList.contains('wideStage'))root.querySelector('[data-ctl=panels]')?.click();content.hidden=false;activeButton?.setAttribute('aria-expanded','true');locate(true)}},hidePanel,at,close:shutdown}
 }
 return {make}
})();

'use strict';
const D=window.BOOK,plates=window.PLATES.map(p=>p.newGamePlus?{...p}:p),$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const M=Object.fromEntries(D.maps.map(m=>[m.id,m])),chapters=Object.fromEntries(D.chapters.map(c=>[c.id,c]));
const modes={route:'路线',atlas:'地图总览',memo:'备忘录',photo:'奇怪照片',glimpse:'旧日回响',supply:'沿途物资'};
const extras={quest:'任务道具',weapon:'武器',save:'存档点',enemy:'敌人位置'};
const diffs={light:'简单',standard:'标准',hard:'困难'};
const state={i:0,part:0,mode:'route',difficulty:'standard',combat:'standard',ng:false,riskLayer:'near',style:'smooth',hints:'on',goals:false,speed:1,auto:true,dwell:'brief',extra:'quest',hiddenIcons:[],allCandidates:false,history:{},color:'mint'};
try{Object.assign(state,JSON.parse(localStorage.getItem('sh2-book-v4')))}catch{}
const persist=()=>{try{localStorage.setItem('sh2-book-v4',JSON.stringify(state))}catch{}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const el=SvgFrame.make;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// Keep the bookmark, playback order and both routes' data stable on a run switch.
const campaignPages=plates.flatMap(p=>{
 if(!p.newGamePlus)return [];
 const first=Object.fromEntries(Object.keys(p.newGamePlus).map(k=>[k,p[k]]));
 return [{p,first}]
});
function applyCampaign(enabled,updateLink=true){
 state.ng=!!enabled;
 for(const {p,first} of campaignPages)Object.assign(p,state.ng?p.newGamePlus:first);
 if(!updateLink)return;
 try{
  const url=new URL(location.href);
  if(state.ng)url.searchParams.set('ng','1');else url.searchParams.delete('ng');
  if(url.href!==location.href)history.replaceState(history.state,'',url)
 }catch{}
}
const requestedRun=new URLSearchParams(location.search).get('ng');
applyCampaign(requestedRun==='1'||(requestedRun!=='0'&&state.ng),false);
const allowed=p=>!(p.enc&&D.encounters[p.enc]?.inactive)&&p.difficulties.includes(state.difficulty)&&(!p.ngplus||state.ng)&&(!p.normalonly||!state.ng);
const answer=k=>D.puzzles.find(p=>p.id===k)?.answers[state.difficulty]||'';
const short=m=>m.title.replace('布鲁克黑文','').replace('托卢卡监狱 · ','监狱 · ').replace('湖景酒店','酒店');
// Keep existing route links and reading positions stable. The extra floor
// transitions have their own map and progress bar in the playback sequence.
const entries=plates.flatMap((p,i)=>[p,...(p.continuations||[])].map((page,part)=>({page,i,part})));
const itinerary=entries.map(r=>r.page);
const byStep=(i,k)=>k?plates[i]?.continuations?.[k-1]||plates[i]:plates[i];
let garageMode=null;
const isRoute=()=>state.mode==='route',sheet=()=>isRoute()&&garageMode?garageMode:byStep(state.i,state.part),kind=()=>state.mode==='supply'?state.extra:state.mode;
const icon=p=>p.category==='save'?D.markers.save:p.media?.image||p.icon||D.categoryImages[p.category]||D.markers.warning;
function thumb(p){return p.media?.atlas?'<span class="thumb" style="background-image:url('+esc(icon(p))+')"></span>':'<img loading="lazy" alt="" src="'+esc(icon(p))+'">'}
const measure=document.createElement('canvas').getContext('2d');
const units=2.56;
let guideLines=[];
let mi,zoom=1,scale=1,center,original=false,selected,items=[],scope='all',running=false,fraction=0,previous=null,raf=0,waiting=0,
    segments=[],walker=null,labels=[],points=[],obstacles=[],extent=[],uiKey='';
let printedKey='',blockades;
function syncBlockades(){
 const ref=String(state.i+1)+(state.part?'-'+state.part:'');
 blockades=Blockades.resolve(mi,isRoute()?sheet():null,ref,original,state.hints);
 const btn=$('roads'),{street,marks,count}=blockades;
 btn.hidden=!isRoute()||!marks.length;
 if(btn.hidden)return;
 const enabled=original||state.hints!=='off';
 const title=street?'封路':'封锁';
 SvgFrame.text(btn.lastChild,title+(!street&&enabled?' '+count:''));
 btn.title=enabled?'查看'+title+'标记与通行说明':'已隐藏通行标记，点击查看说明或恢复显示'
}
function drawBase(force=false){
 if(paperPending)return;
 Evidence.controls();
 ParkPaths.mount();South.mount();
 syncBlockades();
 const showInk=(isRoute()||MapIcons.full())&&(original||state.hints!=='off');
 const objectives=(isRoute()||MapIcons.full())&&state.goals===true;
 // Preserve the decoded paper, measured text and all native annotations
 // between neighbouring steps, unless a passage, visit or setting changes.
 const stagedLocks=!original&&isRoute()?sheet().releases:null;
 const pass=[...blockades.skip,...(stagedLocks||[]).map(q=>q.mark)].join(',');
 const key=[mi?.id,showInk,original,state.hints,objectives,MapIcons.visit(mi)?.title,pass].join('|');
 if(!force&&key===printedKey)return;
 printedKey=key;baseInk=null;MapIcons.resetPrint();
 const g=$('print'),ink=$('ink');g.replaceChildren();ink.replaceChildren();
 if(!mi)return;
 const printedHints=[];
 if(showInk||objectives)for(const q of mi.marks||[]){
  if(!MapIcons.showInk(mi,q)||stagedLocks?.some(a=>a.mark===q.name))continue;
  if(q.objective?!objectives:!showInk)continue;
  if(['Hint','Other'].includes(q.group)&&!objectives)continue;
  if(q.inactiveSave&&!original&&state.hints!=='full')continue;
  if(q.src.includes('ClosedPath')&&!q.objective&&state.hints!=='full'&&!original)continue;
  const alternative=blockades.skip.has(q.name);
  if(alternative&&!q.objective)continue;
  if(q.group==='Locked'&&!q.objective&&state.hints!=='full'&&!original)continue;
  // A game objective remains independent of door, road and route layers.
  let [x,y,w,h]=q.box;if(w<=0||h<=0)continue;
  if(q.overlay&&!original){x=q.overlay[0]-w/2;y=q.overlay[1]-h/2}
  // The authored brush size has already been applied for auto-size slots.
  const image=el('image',{x,y,width:w,height:h,href:q.src,opacity:q.opacity,transform:q.transform,preserveAspectRatio:'none','data-ink':q.group},ink);
  if(!original&&mi.id.startsWith('City')&&!q.objective&&['Save','Path','Ladder','OneWay','Opened'].includes(q.group)){
   image.dataset.townSymbol=[x,y,w,h,q.group==='Save'?23:30].join(',');
   if(q.name==='SaulAps_Ladder')image.dataset.saulLadder='1'
  }
  if(q.objective)image.dataset.objective=q.name;
  if(alternative){
   // A conditional clue can itself be a through-arrow (Wood Side 103).
   // Keep its slot for the objective layer, but give the wave precedence.
   image.dataset.alternate=blockades.alternates.get(q.name);
   image.setAttribute('display','none');continue
  }
  if(q.group==='Hint'&&!original){
   // A location question and its discovered item are alternate game states.
   // Keep their original anchors. On the combined layer print just one glyph.
   const m=image.transform.baseVal.consolidate()?.matrix||new DOMMatrix();
   const p=new DOMPoint(x+w/2,y+h/2).matrixTransform(m);
   const size=Math.min(w*Math.hypot(m.a,m.b),h*Math.hypot(m.c,m.d));
   const weight=q.src.includes('Puzzling')?2:1;
   const prior=printedHints.find(k=>Math.hypot(p.x-k.x,p.y-k.y)<.23*(k.size+size));
   if(prior&&prior.weight>=weight){image.setAttribute('display','none');image.dataset.alternate=prior.image.dataset.objective}
   else {
    if(prior){prior.image.setAttribute('display','none');prior.image.dataset.alternate=q.name;printedHints.splice(printedHints.indexOf(prior),1)}
    printedHints.push({x:p.x,y:p.y,size,image,weight})
   }
  }
  if(q.group==='Blocked'){
   image.dataset.blockade=q.name;
   if(q.roadIDs)image.dataset.roadblock=q.name;
   SvgFrame.text(el('title',{},image),blockades.combined?'封锁标记，随进度变化':q.roadIDs?'道路封闭，需绕行':'此处封锁，不能直接通过')
  }
 }
 for(const label of mi.labels){
  const l=ParkPaths.title(label);
  if(l.hand&&(!objectives||MapIcons.visit(mi)))continue;
  const [x,y,w,h]=l.box,ff=l.hand?'Hand':'Printed',sz=l.size*l.factor*96/72;
  measure.font=sz+'px '+ff+',Body,sans-serif';
  // In the map's composite HandWriting font, Gloria_Hallelujah7 provides
  // the line metrics even when ZhiMangXing supplies the Chinese glyphs.
  const mt=measure.measureText('田Ag'),asc=l.hand?Math.ceil(sz*1439/1024):mt.fontBoundingBoxAscent||sz*1.1;
  const lh=l.hand?asc+Math.ceil(sz*591/1024):asc+(mt.fontBoundingBoxDescent||sz*.3);
  const max=l.wrap||(l.auto?w:0);const lines=[];
  for(const row of l.text.split(/\r?\n/)){
   let s='';for(const c of row){if(max>0&&s&&measure.measureText(s+c).width>max+.25){lines.push(s);s=''}s+=c}lines.push(s)
  }
  let xx=x,yy=y,ww=w,hh=h;
  const width=Math.max(...lines.map(r=>measure.measureText(r).width)),height=lh*lines.length;
  if(l.autosize){
   const [minimumW,minimumH]=l.groupSize||[0,0];
   ww=Math.max(width,minimumW);hh=Math.max(height,minimumH);
   if(l.pivot){xx+=(w-ww)*l.pivot[0];yy+=(h-hh)*l.pivot[1]}
  }
  for(const [ha,va] of l.slots){
   if(ha!=='Fill'){xx+=(ww-width)*(ha==='Right'?1:ha==='Center'?.5:0);ww=width}
   if(va!=='Fill'){yy+=(hh-height)*(va==='Bottom'?1:va==='Center'?.5:0);hh=height}
  }
  // Paper objectives can coexist here even when they were separate in-game
  // states. Keep the ink adjacent to its anchor and leave printed rooms clear.
  if(l.hand&&mi.id==='Hospital_OW_1F'&&l.text==='装饰盒')xx-=24;
  const a=l.align==='Center'?.5:l.align==='Right'?1:0;
  const text=el('text',{fill:l.color,opacity:l.opacity,transform:l.transform,'font-family':ff+', Body, sans-serif','font-size':sz,'text-anchor':a===1?'end':a?'middle':'start','data-hand':+l.hand},l.hand?ink:g);
  lines.forEach((row,i)=>el('tspan',{x:xx+ww*a,y:yy+asc+i*lh},text).textContent=row);
  if(l.widget)text.dataset.slot=l.widget;
  const site=South.siteText(l);if(site)text.dataset.roomName=site;
  if(l.text==='∜')text.setAttribute('aria-label','正在等你…')
 }
}
// A direct 3D link has no visible paper underneath. Defer its request,
// label placement and resource icons until someone actually returns.
let paperPending=false,delayPaper=false;
function setBase(keepPark=false){
 if(!keepPark){ParkPaths.clear();South.reset()}
 RoomNav.cancel(false);resetGesture();manualCamera=keepPark&&!!ParkPaths.active();
 mi=M[MapIcons.full()?state.mapKey:isRoute()?sheet().mid:selected?.map]||null;
 $('portals').hidden=original||!isRoute()||!sheet().gates?.length;
 $('native').style.display=mi?'':'none';$('paper').classList.toggle('schema',!mi);
 paperPending=delayPaper;
 if(paperPending)return;
 const art=$('art');if(mi){$('clip').setAttribute('height',mi.height);art.setAttribute('height',mi.sourceHeight||mi.height);if(art.getAttribute('href')!==mi.image)art.setAttribute('href',mi.image)}
 $('original').hidden=!mi;$('original').textContent=original?'恢复标注':mi?.reconstruction?'看底图':'看原图';$('original').setAttribute('aria-pressed',String(original));
 drawBase()
}
// Read the viewport once per transaction. Reading it again after adding
// every SVG label forces the browser to lay out the entire drawing.
let frameSize=null,baseInk=null;
function dims(){return frameSize||[$('paper').clientWidth,$('paper').clientHeight]}
// Printed text and native marks are fixed on the sheet. Measure them at most
// once per base/font change, then project the same boxes for any camera.
function inkBounds(){
 if(baseInk)return baseInk;
 const box=$('paper').getBoundingClientRect();
 baseInk=Array.from(document.querySelectorAll('#print text,#ink text,#ink [data-blockade]'),node=>{
  if(node.dataset.blockade){
   const [x,y,r,b]=Blockades.footprint(node);
   return {x,y,w:r-x,h:b-y,block:true}
  }
  const rect=node.getBoundingClientRect();
  return {site:node.dataset.roomName||'',title:node.parentNode===$('print')?node.textContent.replace(/\s/g,''):'',
    x:(rect.x-box.left)*scale+extent[0],y:(rect.y-box.top)*scale+extent[1],w:rect.width*scale,h:rect.height*scale}
 });
 return baseInk
}
function onScreen(r){
 const rect=[(r.x-extent[0])/scale,(r.y-extent[1])/scale,r.w/scale,r.h/scale];
 if(r.block)rect.push(9);
 return rect
}
function fit(full=false){
 ParkPaths.clear();South.reset();
 // Opening the complete ink layer changes the legend height. Preserve a
 // requested full-sheet view when the viewport observer runs afterwards.
 resetGesture();manualCamera=full===true;
 const [w,h]=dims(),W=2048,H=mi?.height||1520;
 const base=Math.max(W/w,H/h);
 if(full||MapIcons.full()||isRoute()&&sheet().showPlate){center=[W/2,H/2];zoom=1}
 else{
  const coords=isRoute()?sheet().path.map(([x,y])=>[x*units,y*units]):[selected.xy];
  // The collectible moves with the cube and can sit outside the hub walkway.
  if(isRoute()&&mi?.id==='Labyrinth_MainArea'&&!original){
   for(const p of MapIcons.visible(mi))if(p.cubePhoto||p.cemetery)coords.push(p.xy)
  }
  // Triggered actors can be in the adjacent room before moving onto the path.
  // Include the active sheet's anchors without following off-route patrols.
  if(isRoute()&&(sheet().foeMode||[17,23,49,62,64,77].includes(state.i+1))&&!original&&state.riskLayer!=='off'){
   for(const [id,index]of sheet().foes){
    if(state.hiddenIcons.includes(MapIcons.enc(id)?.symbol))continue;
    const e=D.encounters[id];coords.push((index?e.pts[index-1]:e.at).slice(0,2).map(a=>a*units))
   }
  }

  const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  center=[(l+r)/2,(t+b)/2];
  const tile=mi?.id||'',width=tile==='RoadToCity'&&isRoute()&&sheet().name.includes('翻窗取钥匙')?125:tile.startsWith('City')||tile==='RoadToCity'?215:300;
  const want=Math.max((r-l)/(w*(w<550?.64:.69)),(b-t)/(h*.70),width/Math.min(w,h));
  zoom=Math.max(1,Math.min(16,base/want))
 }
 draw()
}
function screen([x,y]){return [(x-extent[0])/scale,(y-extent[1])/scale]}
// The SVG camera moves each frame. Relayout of the fixed-size map symbols
// is batched so dense city maps do not rebuild hundreds of nodes per touch.
let manualCamera=false,stepTips=[];
const captionWidths=new Map();
let layoutState=null,priorLayout=null,panFrom=null;
function updateCamera(){
 const [w,h]=dims(),W=2048,H=mi?.height||1520;
 if(!w||!h||!center)return false;
 zoom=Math.min(South.zoomMax(),Math.max(1,zoom));scale=Math.max(W/w,H/h)/zoom;
 const clamp=(x,s,l)=>s>=l?l/2:Math.min(l-s/2,Math.max(s/2,x));
 center=[clamp(center[0],w*scale,W),clamp(center[1],h*scale,H)];
 extent=[center[0]-w*scale/2,center[1]-h*scale/2,w*scale,h*scale];
 $('map').setAttribute('viewBox',extent.join(' '));
 $('out').disabled=zoom<1.001;$('in').disabled=zoom>South.zoomMax()-.01;
 $('fit').classList.toggle('active',zoom<1.001);$('locate').classList.toggle('active',zoom>=1.001);
 return true
}
// A single projection for gestures, playback and the final resting view.
// No second layout pass on release: the last pointer frame is the final one.
function gestureView(level,focus){
 ParkPaths.manual();South.manualCamera();manualCamera=true;zoom=level;center=focus;
 projectFrame(true)
}
function draw(){
 mainMotion.clear();projectFrame(false)
}
function projectFrame(live){
 if(paperPending)return;
 // The legend can wrap or shrink after changing sheets. Read the live
 // viewport once before writing to the SVG, even during a fast handoff.
 const previousSize=frameSize;
 frameSize=dims();
 try{SvgFrame.render(()=>drawFrame(live))}finally{frameSize=previousSize;priorLayout=panFrom=null}
}
function drawFrame(live){
 const before=scale;
 if(!updateCamera())return;
 // Match the paper's original font hinting on entry. During zoom use
 // scale-independent glyphs until the next explicit camera reset. Cache
 // collision boxes at the fitted camera, never re-fit at gesture end.
 priorLayout=live&&layoutState?.paper===mi&&layoutState?.page===sheet()&&layoutState.leg===leg&&
  layoutState.size.every((n,i)=>n===frameSize[i])?layoutState:null;
 panFrom=priorLayout?.scale===scale?priorLayout:null;
 layoutState={paper:mi,page:sheet(),scale,leg,size:frameSize,boxes:new Map(),glyphs:new Map()};
 if(live&&before!==scale)$('native').classList.add('zoomed');
 if(!live&&($('native').classList.contains('zoomed')||before!==scale)){
  $('native').classList.remove('zoomed');baseInk=null
 }
 const [w,h]=dims();
 const empty=node=>{if(!live)node.replaceChildren();SvgFrame.reset(node)};
 for(const k of ['zones','storyPlan','roomPlate'])empty($(k));
 for(const k of ['parkNotes','buildingNotes','roomAreas','threats','route','fieldPins','symbols','leaders','pins','player','intelMarks']){
  empty($(k));$(k).setAttribute('transform','translate('+extent[0]+' '+extent[1]+') scale('+scale+')')
 }
 if(!live){
  dropFlow();
  EncounterLayer.controls();RouteStops.controls();MapIcons.synchronize();
  RoomGuide.sync()
 }else MapIcons.beginFrame();
 ParkPaths.controls();South.controls();Building.controls();FloorTour.controls();
 if(RoomNav.picking()){RoomNav.drawAreas();return}
 if(original){
  $('subtitle').textContent=$('subtitle').dataset.mapTitle||$('subtitle').textContent;
  $('subtitle').classList.remove('turn');
  return
 }
 obstacles=RoomGuide.miniPlan()?[]:inkBounds().filter(n=>!n.site||!South.enabled()||scale>=1.38).map(onScreen).filter(r=>r[0]+r[2]>0&&r[0]<w&&r[1]<h&&r[1]+r[3]>0);
 labels=[];points=[];guideLines=[];stepTips=[];
 // Keep leader labels outside the zoom pad, especially on phones in landscape.
 if(h<305){
  const viewport=$('paper').getBoundingClientRect();
  for(const el of document.querySelectorAll('#paper .zoom,#paper #original')){
   const b=el.getBoundingClientRect();
   if(b.width&&b.height)obstacles.push([b.left-viewport.left-4,b.top-viewport.top-3,b.width+8,b.height+6,28])
  }
 }
 ParkPaths.reserveGround();
 if(isRoute())routeMap();else if(MapIcons.full())MapIcons.drawMain();else placeMap();
 South.notes();ParkPaths.annotate();RoomNav.drawAreas()
}
function lineDistance(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
 return dist(p,[a[0]+dx*t,a[1]+dy*t])
}
function overlap(a,b,p=0){
 if(a[0]+a[2]+p<=b[0]||b[0]+b[2]<=a[0]-p||a[1]+a[3]+p<=b[1]||b[1]+b[3]<=a[1]-p)return 0;
 return (Math.min(a[0]+a[2]+p,b[0]+b[2])-Math.max(a[0]-p,b[0]))*(Math.min(a[1]+a[3]+p,b[1]+b[3])-Math.max(a[1]-p,b[1]))
}
function crossesBox(a,b,r){
 let from=0,to=1;
 for(let k=0;k<2;k++){
  const v=b[k]-a[k],lo=r[k]-2,hi=r[k]+r[k+2]+2;
  if(Math.abs(v)<.00001){if(a[k]<lo||a[k]>hi)return false;continue}
  const f=(lo-a[k])/v,t=(hi-a[k])/v;
  from=Math.max(from,Math.min(f,t));to=Math.min(to,Math.max(f,t));
  if(from>to)return false
 }
 return true
}
function boxAt(pt,w,h,previousBox){
 const [W,H]=dims(),[x,y]=pt;let best=Infinity,chosen;
 const placed=[...labels,[W-61,0,61,101],[W-103,H-57,103,57]];
 const tool=ParkPaths.reserve(W,H);if(tool)placed.push(tool);
 if(leg!==null)placed.push([0,H-56,W,56]);
 // A pure pan preserves the relationship between a label, its leader
 // and the paper. Only a newly obstructed or clipped label needs a search.
 if(previousBox){
  const l=x+previousBox[0],t=y+previousBox[1],box=[l,t,w,h];
  if(l>=5&&t>=5&&l+w<=W-5&&t+h<=H-5&&!placed.some(o=>overlap(box,o,4))&&
    !obstacles.some(o=>o[4]&&overlap(box,o))&&
    (panFrom||!points.some(([a,b])=>a>l-5&&a<l+w+5&&b>t-5&&b<t+h+5))){
   const end=[Math.max(l,Math.min(l+w,x)),Math.max(t,Math.min(t+h,y))];
   if(!guideLines.some(([a,b])=>crossesBox(a,b,box))&&!labels.some(q=>crossesBox(pt,end,q))){
    labels.push(box);return [box,end]
   }
  }
 }
 const directions=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]];
 const close=[...directions,[0,-1,-.41],[0,-1,.41],[0,1,-.41],[0,1,.41],[1,.46],[1,-.46],[-1,.46],[-1,-.46]];
 // Small viewports have narrow gaps between waves, supplies and the route.
 // Try more positions close to the anchor before sending a label far away.
 const compact=W<545&&blockades.count&&state.hints!=='off';
 if(compact)close.push([0,-1,-.22],[0,-1,.22],[0,1,-.22],[0,1,.22],[1,.22],[1,-.22],[-1,.22],[-1,-.22]);
 const radii=compact?[20,12,32,44,58,73,90,112,135,165,200,263,345]:[20,39,63,94,135,190,263,345];
 for(const rad of radii)for(const [u,v,shift=0]of (rad<=94?close:directions)){
  const left=Math.max(5,Math.min(W-w-5,x+u*rad+(u<0?-w:u===0?w*(shift-.5):0)));
  const top=Math.max(5,Math.min(H-h-5,y+v*rad+(v<0?-h:v===0?-h/2:0)));
  const r=[left,top,w,h];
  const connectors=[Math.max(left,Math.min(left+w,x)),Math.max(top,Math.min(top+h,y))];
  const len=dist(pt,connectors),limit=W<545?69:99;
  let cost=len+Math.max(0,len-limit)*(compact?5:2.2)+rad*.1+(rad<20?15:0);
  // A small strip above a label cannot fit the next step. Prefer a flush
  // first row on very narrow phones and leave the space below it usable.
  if(compact&&W<340&&top>5&&top<h+10)cost+=h+10;
  if(previousBox)cost+=Math.min(90,Math.hypot(left-x-previousBox[0],top-y-previousBox[1]));
  if(cost>=best)continue;
  for(const other of placed)cost+=overlap(r,other,5)*40;
  if(cost>=best)continue;
  const vx=connectors[0]-x,vy=connectors[1]-y,sq=vx*vx+vy*vy||1;
  for(let j=0;j<points.length;j++){
   const p=points[j],dx=p[0]-x,dy=p[1]-y;
   if(Math.abs(dx)<len+6&&Math.abs(dy)<len+6&&dx*dx+dy*dy>196){
    const t=Math.max(0,Math.min(1,(dx*vx+dy*vy)/sq)),a=dx-vx*t,b=dy-vy*t;
    if(a*a+b*b<25)cost+=22
   }
   if(p[0]>=left-7&&p[0]<=left+w+7&&p[1]>=top-7&&p[1]<=top+h+7)cost+=200;
   if(cost>=best)break
  }
  if(cost>=best)continue;
  for(const other of labels)if(crossesBox(pt,connectors,other))cost+=260;
  for(const [a,b]of guideLines)if(crossesBox(a,b,r))cost+=260;
  if(cost>=best)continue;
  for(const o of obstacles){
   const pad=rad<20&&(o[4]===9||o[4]===12)?0:2;
   cost+=overlap(r,o,pad)*(o[4]||.19);
   if(cost>=best)break
  }
  if(cost<best){chosen=[r,connectors];best=cost}
 }
 labels.push(chosen[0]);return chosen
}
function callout(pt,title,i,tone='',handler=null,venue=null){
 const [W,H]=dims();if(pt[0]<-2||pt[0]>W+2||pt[1]<-2||pt[1]>H+2)return;
 const size=W<500?11:W<820?13:15,height=size+14;
 const compactTitle=ParkPaths.caption(i,title,W);
 const metric=size+'|'+compactTitle;
 if(!captionWidths.has(metric)){
  measure.font='bold '+size+'px Body,sans-serif';
  captionWidths.set(metric,Math.ceil(measure.measureText(compactTitle).width))
 }
 const w=captionWidths.get(metric)+height+14,whole=w+(venue?height:0);
 const key=i==='存'?i+':'+pt.map((n,k)=>Math.round((extent[k]+n*scale)*1000)).join(','):i;
 const [[x,y],end]=boxAt(pt,whole,height,priorLayout?.boxes.get(key));
 if(i==='存'&&labels.slice(0,-1).some(b=>overlap(b,labels.at(-1),2)>0)){labels.pop();return}
 layoutState.boxes.set(key,[x-pt[0],y-pt[1]]);
 guideLines.push([pt,end]);
 const col=tone==='save'?['#ffe9d0','#811d23']:tone==='scene'?['#ffeaad','#503211']:tone==='watch'?['#ffdf93','#523511']:tone==='risk'?['#ffb6a7','#652a21']:tone==='back'?['#bcdcff','#142f48']:['#89ffda','#0d3730'];
 const d='M'+pt.join(' ')+' L'+end.join(' ');
 for(const [stroke,width] of [[col[1],3],[col[0],1.35]])el('path',{d,fill:'none',stroke,'stroke-width':width},$('leaders'));
 const shared=stepTips.find(t=>Math.hypot(t.cx-pt[0],t.cy-pt[1])<2);
 if(!shared){
  stepTips.push({cx:pt[0],cy:pt[1],r:W<500?2.5:3.05,fill:col[1],stroke:col[0],'stroke-width':1.2,'pointer-events':'none','data-step-tip':i})
 }else{
  shared['data-step-tip']+=','+i;
  if(tone==='save'||tone==='watch'){shared.fill=col[1];shared.stroke=col[0]}
 }
 const g=el('g',{transform:'translate('+x+' '+y+')',class:'callout'+(handler?' click':''),'data-box':[x,y,w,height].join(',')},$('pins'));
 el('rect',{width:whole,height,rx:5,fill:col[1],stroke:col[0],'stroke-width':1.5},g);
 el('rect',{x:4,y:4,width:height-8,height:height-8,rx:3,fill:col[0]},g);
 if(tone==='save'&&i==='存')el('image',{href:D.markers.save,x:5,y:5,width:height-10,height:height-10},g);
 else SvgFrame.text(el('text',{x:height/2,y:height/2+1,fill:col[1],'font-size':size-1,'font-weight':700,'text-anchor':'middle','dominant-baseline':'middle'},g),i);
 SvgFrame.text(el('text',{x:height+3,y:height/2+1,fill:col[0],'font-size':size,'font-weight':700,'dominant-baseline':'middle'},g),compactTitle);
 if(handler)clickable(g,title,handler);
 if(venue)RoomNav.callout(venue,x,y,whole,height,col)
}
function clickable(g,name,fn){
 if(g.getAttribute('role')!=='button')g.setAttribute('role','button');
 if(g.getAttribute('tabindex')!=='0')g.setAttribute('tabindex',0);
 if(g.getAttribute('aria-label')!==name)g.setAttribute('aria-label',name);
 g.onclick=e=>{e.stopPropagation();fn()};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}}
}
// One animation clock per atlas, also while the position marker is waiting at the start.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let flowFrame=0,flowTime=0,travel=0,conveyor=null,flowPaused=false;
function dropFlow(){
 cancelAnimationFrame(flowFrame);flowFrame=0;flowTime=0;conveyor=null;walker=null;segments=[];
}
function resetFlow(){
 flowPaused=false;travel=0;flowTime=0;
}
const flowHidden=()=>document.hidden||FloorTour.opened()||Building.opened()||$('inside').open||$('dialog').open;
function resumeFlow(){
 if(!conveyor||flowFrame||flowPaused||reduced.matches||flowHidden())return;
 flowTime=0;flowFrame=requestAnimationFrame(flowTick)
}
function flowTick(now){
 flowFrame=0;
 if(!conveyor||flowPaused||reduced.matches||flowHidden())return;
 if(flowTime)travel+=Math.min(70,now-flowTime)*.029*Math.min(2,Math.sqrt(state.speed));
 flowTime=now;renderArrows();
 flowFrame=requestAnimationFrame(flowTick);
}
document.addEventListener('visibilitychange',resumeFlow);
for(const id of ['inside','dialog'])$(id).addEventListener('close',resumeFlow);
reduced.addEventListener('change',()=>{renderArrows();resumeFlow()});

function renderArrows(){
 if(!conveyor)return;
 const {track,arrows,total,pitch,small}=conveyor;
 const phase=reduced.matches?pitch/2:(travel+pitch*.5)%pitch;
 const [w,h]=conveyor.viewport,placed=[];
 let used=0;
 for(let s=phase;s<total;s+=pitch){
  const {point,edge,angle}=RouteFlow.pose(track,s);
  if(edge.concealed)continue;
  const [x,y]=point;
  if(x<0||y<0||x>w||y>h)continue;
  // Keep an open zone around the player, the labels and any crossing stream.
  let opacity=Math.min(1,s/7,(total-s)/7,(dist(point,conveyor.cursor)-12)/6);
  if(opacity<=0||labels.some(([u,v,b,c])=>x>u-5&&x<u+b+5&&y>v-5&&y<v+c+5))continue;
  for(const p of placed)opacity=Math.min(opacity,(dist(point,p)-12)/5);
  if(opacity<=0)continue;
  // Pool only arrows visible in the viewport, even at 18x zoom.
  let glyph=arrows[used++];
  if(!glyph){
   glyph=el('path',{class:'chevron',d:'M-3.6 -3.7 L1.4 0 L-3.6 3.7 L-.5 3.7 L4.4 0 L-.5 -3.7 Z',
    fill:conveyor.rim,stroke:conveyor.rim,'stroke-linejoin':'round','stroke-width':.8},conveyor.belt);
   arrows.push(glyph)
  }
  const size=(small?.91:1)*(edge.pair?Math.min(.77,Math.max(Number.isFinite(edge.margin) ? .42 : 0,edge.gap*.105)):1);
  glyph.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+angle.toFixed(1)+') scale('+size+')');
  glyph.setAttribute('opacity',opacity.toFixed(2));
  glyph.setAttribute('data-lane',edge.mode);
  placed.push(point);
 }
 for(;used<arrows.length;used++)if(arrows[used].getAttribute('opacity')!=='0')arrows[used].setAttribute('opacity',0);
}
function paintTrack(group,track,small){
 const mint=state.color==='mint',front=mint?'#79f5cf':'#8e141b',back=mint?'#95c7ff':'#155885',rim=mint?'#092e29':'#fcf0d7';
 const runs=[];let gap=false;
 for(const t of track){
  if(t.concealed){gap=true;continue}
  // Preserve a legible stroke at overview scale without widening the actual path.
  const width=(t.pair?Math.min(3.25,Math.max(Number.isFinite(t.margin) ? 1.85 : 0,t.gap*.41)):4.8)*(small?.89:1);
  let r=runs.at(-1);
  if(gap||!r||r.mode!==t.mode||r.width!==width){
   gap=false;
   r={d:'M'+t.a.join(' '),width,mode:t.mode,start:t.start,pair:t.pair};runs.push(r);
  }
  r.d+='L'+t.b.join(' ');
 }
 // Draw the casing first. Leave the base visible under every moving arrow.
 for(const layer of ['casing','base','stripes'])for(const r of runs){
  if(layer==='stripes'&&r.mode!=='~')continue;
  const color=r.mode==='^'?back:front;
  const attributes={d:r.d,fill:'none','stroke-linejoin':'round','stroke-linecap':'round',
   'data-leg':r.mode,'data-track':layer,'stroke-width':r.width+(layer==='casing'?(r.pair?Math.min(2.35,r.width*1.1):2.8):0),
   stroke:layer==='casing'?rim:color};
  if(r.mode==='~'&&layer==='base')attributes.stroke=mint?'#44736b':'#e0c498';
  if(layer==='stripes'){
   attributes['stroke-dasharray']='9 7';attributes['stroke-dashoffset']=-r.start;
  }
  el('path',attributes,group)
 }
 const total=track.at(-1).start+track.at(-1).len;
 const pitch=Math.min(small?32:39,Math.max(22,total/4));
 const belt=el('g',{class:'belt','aria-hidden':'true'},group);
 const arrows=belt._arrows??=[];
 return {track,arrows,total,pitch,small,belt,rim,cursor:[-100,-100],viewport:dims()}
}
const actions={'门':'开门','钻':'低身钻过','翻':'翻越','缝':'侧身穿缝','破':'砸墙',口:'穿过开口',女像:'装戒指',手铐:'开手铐',梯:'梯子'};
function plotGates(indoor){
 const button=$('portals'),gates=sheet().gates||[];
 button.hidden=!gates.length||original;
 if(button.hidden)return;
 const finish=segments.at(-1).start+segments.at(-1).len;
 const plotted=[];
 const previous=panFrom?.gates;
 layoutState.gates=[];
 const path=sheet().path,arc=[0];
 for(let j=1;j<path.length;j++)arc.push(arc[j-1]+dist(path[j],path[j-1]));
 conveyor.gates=gates.map((gate,i)=>{
  const xy=screen(gate.at.map(n=>n*units));
  const progress=gate.distance*arc.at(-1);
  let score=Infinity,target=previous?.[i]??0;
  // Select the correct visit to a doorway when both directions share it.
  if(!previous)for(const t of segments){
   const dx=t.b[0]-t.a[0],dy=t.b[1]-t.a[1];
   const f=Math.max(0,Math.min(1,((xy[0]-t.a[0])*dx+(xy[1]-t.a[1])*dy)/(t.len*t.len)));
   const run=t.start+t.len*f;
   const sidePenalty=(progress<arc[t.source-1]-.02||progress>arc[t.source]+.02)?10000:0;
   const cost=sidePenalty+dist(xy,[t.a[0]+dx*f,t.a[1]+dy*f])+Math.abs(gate.distance*finish-run)*.23;
   if(cost<score){target=run;score=cost}
  }
  layoutState.gates.push(target);
  const pose=RouteFlow.pose(segments,target);
  if(gate.source!=='开锁站位'&&(indoor||South.allowsVertex(pose.edge.source))&&(!indoor||progress>=arc[indoor.from]-.001&&progress<=arc[indoor.to]+.001)&&plotted.every(p=>dist(p,xy)>16)){
   plotted.push(xy);
   const yOff=pose.edge.pair?9:5;
   const g=el('g',{transform:'translate('+xy.join(' ')+') rotate('+pose.angle+')','data-crossing':gate.kind},$('symbols'));
   for(const [stroke,width]of [['#292015',4.2],['#ffdd95',2.1]]){
    el('path',{d:'M0 '+yOff+'v4 M0 -'+yOff+'v-4',stroke,'stroke-width':width,'stroke-linecap':'round'},g)
   }
  }
  return {...gate,f:target/finish,number:i+1}
 })
}
// Unlocking takes place next to a closed door. Keep the padlock at
// the threshold and the numbered step on the actual interaction side.
function drawReleases(s,project){
 if(!s.releases)return;
 const finish=segments.at(-1).start+segments.at(-1).len;
 conveyor.latches=s.releases.map(q=>{
  const [x,y]=project(q.at),edge=segments.find(t=>t.source>q.i);
  const group=el('g',{transform:'translate('+x+' '+y+')','data-latch':q.mark,'pointer-events':'none'},$('symbols'));
  el('title',{},group).textContent=q.action;
  el('path',{d:q.horizontal?'M-10 0h20':'M0 -10v20',stroke:'#432605','stroke-width':4,'stroke-linecap':'round'},group);
  const fill=el('rect',{x:-7,y:-7,width:14,height:15,rx:3,stroke:'#fff1cc','stroke-width':1.1},group);
  const shape=el('path',{fill:'none',stroke:'#fff0c9','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'},group);
  obstacles.push([x-8,y-10,16,20,6]);
  return {at:edge?edge.start/finish:1,group,fill,shape}
 })
}
function syncReleases(){
 for(const v of conveyor.latches||[]){
  const opened=fraction>=v.at-.000001;
  if(v.open===opened)continue;
  v.open=opened;v.group.dataset.unlocked=String(opened);
  v.fill.setAttribute('fill',opened?'#28654c':'#87421b');
  v.shape.setAttribute('d',opened?'M-4 0l3 3 5-6':'M-2.5 0v-2.5a2.5 2.5 0 0 1 5 0V0M-3 0h6v4h-6z')
 }
}
function gateNotice(){
 const btn=$('portals'),gates=conveyor?.gates;
 if(!gates?.length)return;
 const close=gates.filter(p=>p.f>=fraction-.006&&p.f<fraction+.045&&dist(conveyor.cursor,screen(p.at.map(v=>v*units)))<64)
  .sort((a,b)=>Math.abs(a.f-fraction)-Math.abs(b.f-fraction))[0];
 const msg=close?pad(close.number)+' '+(close.action||actions[close.kind]):'通行点 '+gates.length;
 if(btn.textContent!==msg){btn.textContent=msg;btn.classList.toggle('near',!!close);btn.title=close?msg+(close.key?' · '+close.key:''):'本段通行顺序'}
}
$('roads').onclick=()=>{
 stop();
 const {marks,street,exceptions,combined}=blockades;
 const off=!original&&state.hints==='off';
 const text=off?'当前已隐藏通行标记。':combined?'当前汇总各时段的 '+marks.length+' 处封锁，部分路口在本段可通过。':'本段标出 '+blockades.count+' 处封锁。';
 const restore=off||!street&&state.hints==='full';
 const notes=[...new Set(exceptions.map(r=>r.note))];
 openDialog((street?'道路封闭':'室内封锁')+' · '+(MapIcons.visit(mi)?.title||short(mi)),
  '<p>深红色波浪线表示这里不能直接通过。'+text+'</p>'+
  (notes.length?'<h3>本段通行说明</h3><ul>'+notes.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+
  '<p class="note">位置和朝向来自游戏地图。主线按整段走法显示，原图包含不同进度的标记，实际开闭以游戏内为准。</p>'+
  '<div class="options"><button id="showRoads">看全部原图标记（'+marks.length+' 处）</button><button id="guideRoads">'+(restore?'按本段显示':'定位主线')+'</button></div>');
 $('showRoads').onclick=()=>{$('dialog').close();resetLeg();EncounterLayer.reset();original=true;setBase();fit(true)};
 $('guideRoads').onclick=()=>{$('dialog').close();resetLeg();EncounterLayer.reset();original=false;if(restore){state.hints='on';persist()}setBase();fit()};
};
$('portals').onclick=()=>{
 const gates=conveyor.gates;
 const opts=gates.map((p,i)=>'<button class="crossing" data-gate="'+i+'"><b>'+pad(i+1)+'</b>'+esc(p.action||actions[p.kind])+(p.key?' · '+esc(p.key):'')+'<span>定位 '+Math.round(p.f*100)+'%</span></button>');
 openDialog('本段通行点','<p class="note">金色短线标出门槛和交互处。按经过顺序排列，原路返回会再次列出同一扇门。已经打开的门可直接通过。</p>'+opts.join('')+(sheet().approx?'<p class="note">部分地段缺少连续的地面数据，请结合房号与现场入口走。</p>':''));
 $('content').querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>{
  $('dialog').close();waiting=0;resetLeg();EncounterLayer.reset();fit();
  fraction=conveyor.gates[+b.dataset.gate].f;RouteStops.seek();syncLink();position();renderArrows();setPlay()
 })
};


// A step is a portion of the fixed route, never a new starting point.
let leg=null;
function syncLink(){
 if(FloorTour.opened()||Building.opened()||RoomGuide.opened()||!isRoute()||!plates[state.i])return;
 const desired='#route-'+(state.i+1)+(garageMode?'-garage':state.part?'-'+state.part:'')+(leg===null?ParkPaths.suffix():'-step-'+(leg+1));
 // replaceState keeps Back usable even when auto-play traverses many floors.
 if(location.hash!==desired)try{history.replaceState(history.state,'',desired)}catch{}
}
function resetLeg(){
 if(leg!==null){leg=null;syncLink();RoomGuide.sync()}
 $('legFocus').hidden=true
}
function zoomLeg(j){
 stop();RouteStops.release();EncounterLayer.reset();original=false;
 if($('dialog').open)$('dialog').close();
 const s=sheet(),n=s.tags.length;leg=Math.max(0,Math.min(n-1,j));
 const a=s.tags[Math.max(0,leg-1)],b=s.tags[leg],next=s.tags[Math.min(n-1,leg+1)];
 // Frame an automatic scene from its approach through the next interaction.
 const [w,h]=dims(),mx=2048,my=mi?.height||1520;
 const start=b.scene&&w<620?Math.max(a.i,b.i-1):(b.focusFrom??a.i);
 const part=s.path.slice(start,(leg===0||b.scene?next:b).i+1);
 const local=RoomGuide.miniPlan();
 // Include the upcoming encounter positions, even just beyond a doorway.
 // Room views already frame a surveyed floor.
 if(!local&&s.foeSections&&EncounterLayer.scope()==='zone'&&state.riskLayer!=='off'){
  for(const [id,index]of EncounterLayer.near()){
   if(state.hiddenIcons.includes(MapIcons.enc(id)?.symbol))continue;
   const e=D.encounters[id];
   part.push(index?e.pts[index-1]:e.at)
  }
 }
 const wing=state.i===34&&leg>=3&&leg<=5?window.ROOMS.find(t=>t.id==='motel').floors[1]:null;
 const outline=local?[local.f.paper,local.toNative([local.f.w,local.f.h])]:wing?[wing.paper,wing.paper.map((v,j)=>v+mi.scale[j]*(j?wing.h:wing.w))]:ParkPaths.stepBounds(leg);
 const xs=outline?outline.map(q=>q[0]):part.map(q=>q[0]*units),ys=outline?outline.map(q=>q[1]):part.map(q=>q[1]*units);
 const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),d=Math.max(...ys);
 const want=outline?Math.max((r-l)/(.78*w),(d-t)/(.69*h)):Math.max((r-l)/(.62*w),(d-t)/(.53*h),(mi?.id?.startsWith('City')?96:154)/Math.min(w,h));
 const base=Math.max(mx/w,my/h);
 zoom=Math.min(South.zoomMax(),Math.max(1,base/want));center=[(l+r)/2,(t+d)/2+18*(base/zoom)];
 $('legFocus').hidden=false;$('legPrev').disabled=leg===0;$('legNext').disabled=leg===n-1;
 $('legTitle').textContent=pad(leg+1)+' / '+n+'　'+b.label;
 RoomGuide.sync();
 syncLink();
 setBase();draw();
 const end=segments.at(-1);
 const arrival=segments.find(t=>t.source>b.i);
 fraction=b.i===0?0:arrival?arrival.start/(end.start+end.len):1;RouteStops.seek();waiting=0;
 position();renderArrows();setPlay()
}
function listLegs(){
 const s=sheet(),events=(s.stops||[]).map((v,j)=>({...v,j})),rows=s.tags.map((t,j)=>{
  const v=s.path[t.i][2],kind=t.kind||(v==='^'?'折返':v==='~'?'室内 / 互动':'前进');
  const nearby=events.filter(v=>v.i>=t.i&&v.i<(s.tags[j+1]?.i??Infinity));
  const stops=nearby.map(z=>'<button class="crossing stopRow" data-stop-id="'+z.j+'"><b>'+(z.type==='save'?'存 '+pad(z.order):'Ⅱ')+'</b>'+esc(z.place)+'<span>'+(z.type==='save'?'存档':'观察')+' ›</span></button>').join('');
  const venue=RoomNav.link(j),zoom='<button class="crossing" data-leg-id="'+j+'"><b>'+pad(j+1)+'</b>'+esc(t.label)+'<span>'+kind+' ›</span></button>';
  return (venue?'<div class="legRoom">'+zoom+'<button data-leg-room="'+j+'" title="'+esc(venue.b.name+' · '+venue.b.floors[venue.i].name)+'">'+(venue.b.local?'局部图':'室内图')+' ↗</button></div>':zoom)+stops
 }).join('');
 openDialog('分步放大 · '+s.name,'<p class="note">选择一步放大查看，地址栏会更新到这个位置。复制链接即可分享。</p>'+rows);
 $('content').querySelectorAll('[data-stop-id]').forEach(b=>b.onclick=()=>RouteStops.jump(state.i,state.part,+b.dataset.stopId));
 $('content').querySelectorAll('[data-leg-id]').forEach(el=>el.onclick=()=>zoomLeg(+el.dataset.legId));
 $('content').querySelectorAll('[data-leg-room]').forEach(el=>el.onclick=()=>RoomGuide.enter(RoomNav.link(+el.dataset.legRoom)))
}
$('legList').onclick=listLegs;
$('legPrev').onclick=()=>zoomLeg(leg-1);
$('legNext').onclick=()=>zoomLeg(leg+1);
$('legBack').onclick=()=>{resetLeg();fit()};
function drawStops(s,nodes,small,indoor){
 const [w,h]=dims(),shown=s.tags.map((t,j)=>({at:nodes[t.i],label:t.label,back:s.path[t.i][2]==='^',i:j+1}));
 if(!indoor&&leg===null&&!ParkPaths.active())South.landings(shown,nodes);
 const inside=shown.filter(({at:[x,y]})=>x>=0&&x<=w&&y>=0&&y<=h);
 const visible=inside.filter(p=>{
  if(!ParkPaths.keepStep(p.i)||!p.landing&&!indoor&&!South.allowsVertex(s.tags[p.i-1].i))return false;
  if(s.side&&leg===null&&!ParkPaths.active()&&scale>1.5){
   if(!(small?[2,4,6,9]:[1,2,4,6,9,10]).includes(p.i))return false
  }
  if(indoor){const i=s.tags[p.i-1].i;return indoor.from<=i&&i<=indoor.to&&Math.abs(p.i-leg-1)<=1}
  return leg===null||p.i===leg||p.i===leg+1||(leg===0||s.tags[leg]?.scene)&&p.i===leg+2
 });
 const capacity=leg!==null?3:small?Math.min(9,Math.max(s.scenePlan&&w>=316&&h>=303?7:6,Math.floor(w*h/17000))):Math.min(16,Math.max(8,Math.floor(w*h/34600)));
 const fitAll=visible.length<=capacity;
 const picked=[];
 if(!fitAll){
  // Maintain the real step indices. Endpoints and explicitly selected
  // threshold steps are preferred when the full map is too dense.
  const key=v=>/开门|砸|拔栓|钥匙|梯|穿缝|钻|翻|^进|阀|铁门|铁丝|存档|推车|转向|台阶/.test(v.label)?1.31:1;
  picked.push(visible[0]);
  // The room entrance and exit can share a pixel. Keep the outward
  // instructions visible before adding a second callout for the same point.
  if(dist(visible[0].at,visible.at(-1).at)>18)picked.push(visible.at(-1));
  const critical=/沿池东侧南下|绕过南端|隔墙前右转|上斜台阶|右转绕西端|过矮墙开口|黄桶取|进推车房|搜冰箱|踩车攀洞|翻右窗|从内拔栓出左门|钻缝|双门进红灯房|原墙缝返回|墙上拿地图|绕过洗衣房隔墙|正门进|绕北廊凸墙|北廊向西到底|从北侧触发剧情|推车翻围栏|从北侧开口绕出/;
  for(const v of visible){
   if(picked.length>=capacity)break;
   if(!picked.includes(v)&&(critical.test(v.label)||s.tags[v.i-1].scene||s.tags[v.i-1].interaction))picked.push(v)
  }
  while(picked.length<capacity){
   let best=null,score=-1;
   for(const item of visible){
    if(picked.includes(item))continue;
    const sep=Math.min(...picked.map(v=>{const d=dist(v.at,item.at);return d+Math.min(60,d*.65,Math.abs(item.i-v.i)*8)}));
    const rank=sep*key(item);
    if(rank>score){score=rank;best=item}
   }
   if(!best)break;
   picked.push(best);
  }
 }
 for(const v of visible){
  if(!fitAll&&!picked.includes(v))continue;
  const prior=labels.length;
  const tag=s.tags[v.i-1];
  const site=v.landing?null:RoomNav.link(v.i-1);
  callout(v.at,v.label,v.i,tag.scene||tag.kind==='单向'?'scene':RouteStops.tone(tag)||(v.back?'back':''),()=>zoomLeg(v.i-1),site);
  if(labels.length===prior)continue;
 }
 SvgFrame.text($('legList'),'分步 '+s.tags.length);
 $('legList').setAttribute('aria-label','分步放大，共 '+s.tags.length+' 步');
}


// Show the event zone only during the two night-time close-ups.
function sceneDetail(s,project){
 const plan=s.scenePlan,tag=s.tags[leg];
 if(!plan||!(tag?.scene||tag?.interaction))return;
 const g=el('g',{transform:'scale('+units+')'},$('storyPlan'));
 // The complete park now supplies the paving, bridge and monument.
 // Keep the two story-specific highlights above that registered layer.
 const [[l,t],[r,b]]=plan.trigger;
 el('rect',{x:l,y:t,width:r-l,height:b-t,fill:'#ffc440','fill-opacity':.38,rx:.22,
  stroke:'#80510f','stroke-width':.16,'stroke-dasharray':'.54 .32','data-trigger':s.tags.find(v=>v.scene).scene},g);
 const [x,y]=project(plan.statue),font=dims()[0]<500?11:13;
 const ly=y-Math.max(10,1.1*units/scale)-5;
 el('text',{x,y:ly,'font-weight':700,'font-size':font,fill:'#433223','text-anchor':'middle',
  stroke:'#f7eed7','stroke-width':3,'paint-order':'stroke','pointer-events':'none','data-monument':''},$('symbols')).textContent='雕像';
 obstacles.push([x-font-5,ly-font-3,font*2+10,y-ly+font+6,9]);
 const [cx,cy]=project(plan.trigger[0]),[dx,dy]=project(plan.trigger[1]);
 obstacles.push([cx-3,cy-3,dx-cx+6,dy-cy+6,9])
}
function plotMarkers(s,nodes,route,small,indoor){
 // Keep callouts off the entire envelope including the other lane.
 const [w,h]=dims();
 for(const {a,b,len,concealed}of route){
  if(concealed)continue;
  // The callout and its entire leader are in the viewport. At high
  // magnification most of a long route cannot intersect either of them.
  if(Math.min(a[0],b[0])>w+10||Math.max(a[0],b[0])< -10||Math.min(a[1],b[1])>h+10||Math.max(a[1],b[1])< -10)continue;
  const count=Math.ceil(len/8);
  for(let k=0;k<count;k++){
   const x=a[0]+(b[0]-a[0])*k/count,y=a[1]+(b[1]-a[1])*k/count;
   if(x>=-10&&x<=w+10&&y>=-10&&y<=h+10)points.push([x,y])
  }
 }
 if(!EncounterLayer.focused()){
  MapIcons.drawMain(indoor);
  drawStops(s,nodes,small,indoor);
  if(!ParkPaths.inspecting())RouteStops.tags(s);
  for(const tip of stepTips)el('circle',tip,$('leaders'))
 }
}
// Lane separation and doorway distances depend on scale, never on
// the pan offset. Translate the last measured path for a new viewport.
function currentPath(s,small,project){
 const prev=panFrom?.path;
 if(!prev){
  const sequence=garageMode?[s]:itinerary;
  const data=RouteFlow.track(sequence,sequence.indexOf(s),project,small?7.3:8.6,mi?.marks);
  layoutState.path={...data,origin:extent};
  return data
 }
 layoutState.path=prev;
 const dx=(prev.origin[0]-extent[0])/scale,dy=(prev.origin[1]-extent[1])/scale;
 const shift=p=>[p[0]+dx,p[1]+dy];
 const move=t=>({...t,a:shift(t.a),b:shift(t.b)});
 return {active:prev.active.map(move),route:prev.route.map(move)}
}
function routeMap(){
 const s=sheet(),project=([x,y])=>screen([x*units,y*units]),nodes=s.path.map(project);
 const small=dims()[0]<540;
 const fullPath=currentPath(s,small,project);
 const indoor=RoomGuide.miniPlan();
 const end=fullPath.active.at(-1);
 if(end)South.refresh(fraction<=.00001?0:RouteFlow.pose(fullPath.active,(end.start+end.len)*fraction).edge.source);
 const route=indoor?RoomGuide.inset(indoor,project,small):South.track(fullPath.route,indoor);
 segments=fullPath.active;conveyor=paintTrack($('route'),route,small);
 conveyor.indoor=indoor;
 conveyor.section=EncounterLayer.section();
 sceneDetail(s,project);plotGates(indoor);drawReleases(s,project);RouteStops.layout(s,project);
 plotMarkers(s,nodes,route,small,indoor);
 if(!indoor)EncounterLayer.route();
 const size=small?19:22;
 walker=el('g',{'aria-hidden':true},$('player'));
 el('image',{href:D.markers.player,x:-size/2,y:-size/2,width:size,height:size,style:'filter:drop-shadow(0 1px 1px #071f1f) drop-shadow(0 0 1px #000)'},walker);
 position(true);resumeFlow()
}
function position(redrawn=false){
 if(!walker||!segments.length)return;
 // Change the visible encounter set only at a section boundary.
 if(conveyor.section!==EncounterLayer.section()){RoomGuide.sync();draw();return}
 const end=segments.at(-1),pose=RouteFlow.pose(segments,(end.start+end.len)*fraction);
 const vertex=fraction<=.00001?0:pose.edge.source;
 if(!redrawn&&South.refresh(vertex)){layoutState=null;draw();return}
 const transition=sheet().transfer?.edge===pose.edge.source&&!conveyor.indoor;
 if(transition){
  const edge=pose.edge;
  const before=(end.start+end.len)*fraction<edge.start+edge.len*.5;
  pose.point=before?edge.a:edge.b;
  pose.angle=before?180:90
 }
 if(conveyor.indoor){
  const j=sheet().tags[leg].i;
  const node=sheet().path[j];pose.point=screen(node.slice(0,2).map(v=>v*units))
 }
 conveyor.cursor=pose.point;if(conveyor.latches)syncReleases();gateNotice();
 const heading=$('subtitle');
 const next=sheet().tags.findIndex(t=>t.i>=pose.edge.source);
 const j=leg??(next<0?sheet().tags.length-1:next);
 if(!ParkPaths.active()&&!South.get())RoomNav.positionAt(vertex);
 const progress=leg!==null||fraction>0&&fraction<1;
 const display=transition&&leg===null?sheet().transfer.caption:RouteStops.caption()||(progress?(conveyor.indoor?conveyor.indoor.f.name+' · ':'')+pad(j+1)+' / '+sheet().tags.length+'　'+sheet().tags[j].label+(sheet().tags[j].kind?' · '+sheet().tags[j].kind:''):heading.dataset.mapTitle);
 if(display&&heading.textContent!==display)heading.textContent=display;
 heading.classList.toggle('turn',progress||!!RouteStops.caption());
 walker.style.display=conveyor.indoor||South.allowsVertex(vertex)?'':'none';
 walker.setAttribute('transform','translate('+pose.point.join(' ')+') rotate('+(pose.angle+90)+')');
 $('seek').value=Math.round(fraction*1000);window.AtlasUI?.at(vertex);
 if(redrawn||!flowFrame||!running)renderArrows()
}
function placeMap(){
 if(kind()==='enemy'&&selected?.enc)return EncounterLayer.floor();
 const wanted=items.filter(p=>p.map===mi.id).sort((a,b)=>Number(b===selected)-Number(a===selected));
 const [W,H]=dims(),occupied=[],collections=state.mode!=='supply';
 for(const p of wanted){
  const pt=screen(p.xy),[x,y]=pt,chosen=p===selected;
  if(x<0||y<0||x>W||y>H)continue;
  const size=p.category==='save'?23:chosen?40:collections?31:22;
  let a=x,b=y,box,valid=false;
  for(let r=0;r<=8&&!valid;r++)for(let i=0;i<=r*8;i++){
   const q=i*2*Math.PI/Math.max(1,r*8);a=x+Math.cos(q)*r*(size+5);b=y+Math.sin(q)*r*(size+5);
   box=[a-size/2,b-size/2,size,size];
   if(a<size/2+2||b<size/2+2||a>W-size/2-2||b>H-size/2-2||a>W-76&&b<106||a>W-101&&b>H-56)continue;
   if(occupied.every(o=>!overlap(box,o,5))){valid=true;break}
  }
  if(!valid)continue;
  occupied.push(box);labels.push(box);
  if(dist(pt,[a,b])>1)el('path',{d:'M'+pt.join(' ')+' L'+a+' '+b,stroke:'#342920','stroke-width':1.7},$('leaders'));
  const group=el('g',{class:'click','data-kind':p.category,'data-id':p.id,transform:'translate('+a+' '+b+')'},$('symbols'));
  const name=(p.number?pad(p.number)+' · ':'')+p.name.trim();el('title',{},group).textContent=name;
  if(p.category!=='save')el('rect',{x:-size/2-2,y:-size/2-2,width:size+4,height:size+4,rx:4,fill:'#1c2523',stroke:chosen?'#95ffdf':'#fff9e7','stroke-width':chosen?3:1.4},group);
  const photo=mediaAtlas(p);
  if(photo){const crop=el('svg',{x:-size/2,y:-size/2,width:size,height:size,viewBox:'1 0 1 1',overflow:'hidden'},group);el('image',{href:icon(p),width:2,height:1},crop)}
  else el('image',{href:icon(p),x:-size/2,y:-size/2,width:size,height:size,preserveAspectRatio:p.category==='glimpse'?'xMidYMid slice':'xMidYMid meet'},group);
  clickable(group,name,()=>chooseItem(p,true));
 }
}
function mediaAtlas(p){return p.media?.atlas}
function inventory(){
 const seen=new Set();
 items=D.points.filter(p=>p.category===kind()&&allowed(p)&&p.xy[0]>=0&&p.xy[0]<2048&&p.xy[1]>=0&&p.xy[1]<M[p.map].height)
 .filter(p=>{const key=p.enc||p.number||[p.map,p.name,...p.xy.map(Math.round)].join('-');if(seen.has(key))return false;seen.add(key);return true})
 .sort((a,b)=>a.number-b.number||a.chapter.localeCompare(b.chapter)||M[a.map].n-M[b.map].n);
 selected=items.find(p=>p.id===state.history[kind()])||items.find(p=>p.chapter===sheet().ch)||items[0]
}
function chooseItem(p,keep=false){
 resetLeg();EncounterLayer.reset();selected=p;state.history[kind()]=p.id;persist();original=false;
 const stay=keep&&mi?.id===p.map;
 setBase();if(stay)draw();else fit(true);renderUI()
}
function browse(by){
 let a=items.filter(matches);
 if(!a.length)return;
 const k=a.indexOf(selected);chooseItem(a[(k+by+a.length)%a.length])
}
function matches(p){
 const q=$('search').value.trim().toLowerCase();
 return (scope==='all'||scope===p.map)&&(!q||(pad(p.number||0)+p.name+M[p.map].title).toLowerCase().includes(q))
}
function mode(k){
 if(k==='atlas'){MapIcons.openAtlas();return}
 stop();RouteStops.reset();state.mode=k;original=false;scope='all';$('search').value='';
 if(!isRoute()){MapIcons.chooseRoute(false);inventory();chooseItem(selected)}else go(state.i,state.part);
}
function go(i,part=0,explicit=false,side=false){
 state.mode='route';resetLeg();EncounterLayer.reset();EncounterLayer.clearPreview();resetFlow();RouteStops.reset();
 state.i=Math.max(0,Math.min(plates.length-1,i));
 garageMode=side&&plates[state.i].garageRoute||null;
 state.part=Number.isInteger(part)&&part>0&&part<=(plates[state.i].continuations?.length||0)?part:0;
 MapIcons.chooseRoute(explicit);
 original=false;fraction=0;waiting=0;previous=null;
 setBase();
 if(!paperPending){renderUI();fit()}
 persist();syncLink()
}
function advance(by){
 if(garageMode){stop();go(state.i===33&&by>0?34:state.i);return}
 const k=Math.min(entries.length-1,Math.max(0,itinerary.indexOf(sheet())+by));
 go(entries[k].i,entries[k].part)
}
function move(by){
 stop();if(MapIcons.full())MapIcons.turn(by);else if(isRoute())advance(by);else browse(by)
}
function setPlay(){ $('play').textContent=running?'Ⅱ　暂停':RouteStops.active()!==null?'▶　继续':fraction>=1?'▶　重播':fraction>0?'▶　继续':'▶　播放';$('play').setAttribute('aria-pressed',String(running)) }
function stop(){if(running){flowPaused=true;cancelAnimationFrame(flowFrame);flowFrame=0}running=false;cancelAnimationFrame(raf);previous=null;setPlay()}
function play(){
 South.follow();
 if(ParkPaths.active())ParkPaths.restore();
 if(leg!==null){resetLeg();fit()}
 if(running){stop();return}
 if(!isRoute())return;
 if(EncounterLayer.focused()){EncounterLayer.reset();fit()}
 if(original){original=false;setBase();draw()}
 const released=RouteStops.release();
 if(fraction>=1&&!released){fraction=0;waiting=0;RouteStops.seek();position()}
 running=true;flowPaused=false;resumeFlow();previous=null;setPlay();raf=requestAnimationFrame(tick)
}
function tick(time){
 if(!running)return;
 const dt=previous===null?0:Math.max(0,Math.min(100,time-previous)),ms=dt*state.speed;previous=time;
 const duration=Math.min(35000,Math.max(6700,sheet().path.slice(1).reduce((sum,q,i)=>sum+dist(q,sheet().path[i]),0)*25));
 // With high speed or a slow frame, don't jump over a short encounter.
 let target=Math.min(1,fraction+ms/duration);
 if(sheet().foeSections&&EncounterLayer.scope()==='zone'){
  const incoming=sheet().foeSections.filter(s=>s.at>fraction+.000001&&s.at<=target+.000001);
  if(incoming.length>1)target=incoming[0].at
 }
 if(RouteStops.tick(dt,target)){if(running)raf=requestAnimationFrame(tick);return}
 if(fraction<1){fraction=target;position()}
 else if(garageMode||!state.auto||sheet()===itinerary.at(-1)){stop();return}
 else if((waiting+=ms)>=1800){advance(1)}
 raf=requestAnimationFrame(tick)
}
function row(n,part=0,branch=false){
 if(branch){
  const b=document.createElement('button');b.type='button';
  b.className='entry garageEntry'+(garageMode?' active':'');b.dataset.optional='garage';
  if(garageMode)b.setAttribute('aria-current','step');
  b.innerHTML='<i>↳</i><div><b>加油站取杆 → 千斤顶车库</b><small>可选支线　·　照片 08</small></div>';
  b.onclick=()=>{stop();go(n,0,true,true)};return b
 }
 const b=document.createElement('button');b.className='entry';const main=isRoute(),p=main?byStep(n,part):n,active=main?!garageMode&&n===state.i&&part===state.part:p===selected;
 const span=main?(plates[n].continuations?.length||0)+1:1;
 if(main)b.dataset.route=(n+1)+(part?'-'+part:'');
 if(part)b.classList.add('continuation');
 if(span>1)b.classList.add(part?'sectionPart':'sectionFirst');
 if(part===span-1&&part)b.classList.add('sectionLast');
 if(active){b.classList.add('active');b.setAttribute('aria-current','step')}
 const num=main?(part?'↳':pad(plates.slice(0,n+1).filter(s=>s.ch===p.ch).length)):p.number?pad(p.number):'';
 const location=main?(p.visit?.title||(M[p.mid]?short(M[p.mid]):'流程示意')):'';
 const descr=main?(span>1?location.replace(/^.*? · /,'')+' · '+p.tags.length+' 步':location+'　·　'+p.tags.length+' 处指示'):short(M[p.map]);
 b.innerHTML=(num?'<i>'+num+'</i>':'')+(main?'':thumb(p))+'<div><b>'+esc(p.name)+'</b><small>'+(span>1?'<span class="phaseNo">'+(part+1)+' / '+span+'</span>':'')+esc(descr)+'</small></div>';
 if(main&&MapIcons.tasks(p).length){
  const on=active&&MapIcons.selectedTasks()&&!state.hiddenIcons.includes('quest');
  b.title=on?'再点一次隐藏本段道具':'点击显示本段任务道具';
  if(on)b.querySelector('small').insertAdjacentHTML('beforeend',' <span class="hasKeys"> · 道具</span>')
 }
 b.onclick=()=>{
  stop();if(!main)return chooseItem(p);
  if(active&&!original&&!EncounterLayer.focused()&&leg===null&&MapIcons.tasks(p).length){
   const visible=MapIcons.selectedTasks()&&!state.hiddenIcons.includes('quest');
   MapIcons.chooseRoute(!visible);
   if(!visible)state.hiddenIcons=state.hiddenIcons.filter(k=>k!=='quest');
   fillList(false);draw();persist()
  }else go(n,part,true)
 };
 return b
}
function fillList(reset=true){
 if(isRoute()&&window.AtlasUI){$('list').replaceChildren();return}
 const main=isRoute(),s=sheet(),host=$('list'),rows=main?entries.filter(q=>q.page.ch===s.ch):items.filter(matches);
 $('count').textContent=main?pad(rows.findIndex(q=>q.page===(garageMode?plates[state.i]:s))+1)+' / '+pad(rows.length):rows.length+' / '+items.length;
 const prior=host.scrollTop;host.replaceChildren(...rows.flatMap(q=>main?(q.page.garageRoute?[row(q.i,q.part),row(q.i,0,true)]:[row(q.i,q.part)]):[row(q)]));
 if(!rows.length)host.textContent='没有匹配的地点';
 const cur=host.querySelector('.active');if(cur&&reset)host.scrollTop=cur.offsetTop-host.firstElementChild.offsetTop-host.clientHeight*.29;else host.scrollTop=prior
}
// The game asset order A/B/C differs from the traversal order B/C/A.
const cubeFaces=[
 {file:'B',name:'腐烂',shape:'正三角，下方十字',door:'上楼 · 左门',start:89,last:91},
 {file:'C',name:'荒芜',shape:'双横，下方双环',door:'上楼 · 中门',start:92,last:99},
 {file:'A',name:'毁灭',shape:'倒三角，下方十字',door:'下楼 · 右门',start:100,last:101}
];
const cubeArt=c=>'<img alt="'+c.shape+'" src="assets/markers/DecalLabPathsSigns_01_'+c.file+'_TBA.webp">';
function cubeAt(){
 return isRoute()&&cubeFaces.find(c=>state.i+1>=c.start&&state.i+1<=c.last)
}
function cubeCard(){
 const target=cubeAt();
 return '<div class="cubeFaces">'+cubeFaces.map((c,j)=>'<section'+(c===target?' class="here"':'')+'>'+
   '<b>0'+(j+1)+' · '+c.name+(c===target?(!state.part&&(state.i===91||state.i===99)?'　接下来':'　当前'):'')+'</b>'+cubeArt(c)+'<strong>'+c.door+'</strong><small>'+c.shape+'</small></section>').join('')+'</div>'+
   '<p>把对应图案转正，确认大方块左下方的入口与脚下通道连通。进入后按图示方向上下楼、选门。</p>'+
   '<p class="note">首次操作且未动过魔方时，先向右两次，再向下。已经转过就按图案和门洞定位。完成一片区域并回到中央后再转下一面。</p>'+
  '<div class="branchMenu"><b>可选补给房</b><a href="#room-cube-1">腐烂区后 · 桌上补给</a><a href="#room-cube-2">荒芜区后 · 柜边补给</a><a href="#room-cube-3">荒芜区后 · 步枪子弹</a></div>'
}
function showCubeHint(){
 const cube=cubeAt(),b=$('cubeHint');
 b.hidden=!cube;
 if(!cube){b.replaceChildren();return}
 const lead=!state.part&&(state.i===91||state.i===99)?'跳洞后':'当前';
 b.innerHTML=cubeArt(cube)+'<b>'+(lead==='跳洞后'?'下一面':cube.name)+' · '+cube.door+'</b>';
 b.setAttribute('aria-label','查看魔方三面。'+lead+cube.name+'，'+cube.shape+'，'+cube.door);
 b.onclick=()=>openDialog('迷宫魔方 · 对准入口',cubeCard())
}
function chapterNumber(n){
 const chapter=plates[n-1]?.ch;
 return pad(plates.slice(0,n).filter(p=>p.ch===chapter).length)
}
function chapterCaption(id,place){
 const raw=chapters[id]?.name||'',basic=v=>String(v||'').replace(/布鲁克黑文|托卢卡监狱(?=监狱)/g,'').replace(/托卢卡监狱/g,'监狱').replace(/湖景酒店/g,'酒店').replace(/[\s·•→／/]/g,'');
 const c=basic(raw),used=new Set();
 const extra=String(place||'').replace(/([一-龥])(\d+F|[BR]\d*F?)(?=$|[ ·])/g,'$1 · $2').split(/\s*[·•]\s*/).flatMap(t=>t.split(/\s+(?=(?:[1234]F|RF|B1|BF|GF|EF)$)/)).filter(t=>{
  const k=basic(t);if(!k||c.includes(k)||used.has(k))return false;used.add(k);return true
 });
 return '第 '+id+' 章　/　'+[raw,...extra].filter(Boolean).join(' · ')
}
function renderUI(){
 const main=isRoute(),s=sheet(),ch=chapters[s.ch];
 RoomGuide.sync();
 document.body.dataset.pen=state.color;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));
 $('extra').classList.toggle('active',state.mode==='supply');$('control').hidden=!main;$('legend').hidden=!main;$('searchBox').hidden=main;
  const atlas=MapIcons.full();
 $('guideBoard').hidden=atlas;$('pinBoard').hidden=!atlas;
 $('filterJump').hidden=!atlas;$('mapReturn').hidden=!atlas;
 $('expand').hidden=atlas;$('locate').hidden=atlas;
 document.body.classList.toggle('atlasView',atlas);
 document.querySelector('.routeMessages').hidden=atlas;
   if(atlas){MapIcons.renderPanel();window.AtlasUI?.refresh();return}
 $('area').innerHTML=main?D.chapters.map(c=>'<option value="'+c.id+'">'+c.id+'　'+esc(c.name)+'</option>').join(''):'<option value="all">全部地点</option>'+D.maps.filter(m=>items.some(p=>p.map===m.id)).map(m=>'<option value="'+m.id+'">'+esc(m.title)+'</option>').join('');
 $('area').value=main?s.ch:scope;
 $('indexTitle').textContent=main?'章节路线':state.mode==='supply'?extras[state.extra]:modes[state.mode];
 $('difficulty').textContent='战斗 '+diffs[state.combat]+' · 谜题 '+diffs[state.difficulty]+(state.ng?' · 新游戏＋':'');
 $('back').textContent=main?'上一章':'上一处';$('forward').textContent=main?'下一章':'下一处';
 $('back').disabled=main&&s.ch==='01';$('forward').disabled=main&&s.ch==='12';
 $('auto').setAttribute('aria-pressed',String(state.auto));$('speed').value=String(state.speed);
 $('number').textContent=main?chapterNumber(state.i+1):selected.number?pad(selected.number):'图';
 $('title').textContent=main?s.name:selected.name;
 if(main&&garageMode)$('number').textContent='支';
 $('garageTrip').hidden=!main||![33,34,71].includes(state.i);
 $('garageTrip').textContent=garageMode?'回主线':'车库支线';
 $('subtitle').textContent=main?chapterCaption(s.ch,s.visit?.title||(mi?short(mi):ch.name)):modes[state.mode]+'　/　'+mi.title;
 $('subtitle').dataset.mapTitle=$('subtitle').textContent;
 $('subtitle').classList.remove('turn');
 if(main&&plates[state.i].continuations?.length){
  $('subtitle').textContent+='　·　第 '+(state.part+1)+' / '+(plates[state.i].continuations.length+1)+' 段';
  $('subtitle').dataset.mapTitle=$('subtitle').textContent
 }
 showCubeHint();
 const brief=$('brief');
 if(main){
  $('mapName').textContent=mi?(mi.reconstruction?(s.sceneKind==='行走'?'场景复原':s.sceneKind)+' · ':'分图 ')+pad(state.i+1)+' / '+plates.length:'流程示意 · 非比例图';
  $('prev').disabled=s===itinerary[0];$('next').disabled=s===itinerary.at(-1);
  brief.innerHTML='<div class="blurb"><b>走法</b><span>'+esc(s.tip).replace(/\{(\w+)\}/g,(_,k)=>'<mark>'+esc(answer(k))+'</mark>')+'</span></div><div class="blurb risk"><b>沿途</b><span>'+esc(s.risk)+'</span></div>';
  if(s.foeSections)EncounterLayer.sectionControl();
  if(s.sceneBreak){const info=$('brief').querySelector('.blurb span');info.textContent=s.sceneBreak+info.textContent}
  setPlay()
 }else{
  const p=selected;
  brief.innerHTML='<div class="browse"><button class="picButton" aria-label="查看大图">'+thumb(p)+'</button><div><b>'+esc(mi.title)+'</b><p>'+esc(p.note||p.media?.caption||extras[kind()])+'</p></div><button id="picture">查看大图</button></div>';
  if(p.enc){
   brief.innerHTML='<div class="browse"><div><b>'+esc(mi.title)+' · '+esc(p.name)+'</b><p>'+esc(p.note)+'</p></div><button id="areaDetails">查看范围</button></div>';
   $('areaDetails').onclick=()=>EncounterLayer.focus(p.enc);
  }else brief.querySelectorAll('button').forEach(b=>b.onclick=bigPicture)
 }
 fillList();window.AtlasUI?.refresh()
}
function openDialog(title,html,large=false){
 resetGesture();stop();window.WalkView?.pause();$('dialog').dataset.panel='';$('dialogTitle').textContent=title;$('content').innerHTML=html;$('dialog').classList.toggle('preview',large);
 if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0
}
function bigPicture(){
 const p=selected;openDialog(p.name,'<img src="'+esc(icon(p))+'" alt="'+esc(p.name)+'"><p class="note">'+esc(mi.title)+'　'+esc(p.media?.caption||extras[p.category]||'')+(p.media?.source?'　<a target="_blank" rel="noopener" href="'+esc(p.media.source)+'">图片来源 ↗</a>':'')+'</p>',true)
}
const prisonScales=[
 [75,'无头蛇','初始','最重','小教堂祭坛'],
 [78,'无角牛','初始、最重','中重','死刑室电椅'],
 [81,'无眼野猪','初始','中重、重、最重','淋浴房墙洞'],
 [85,'无翼鸽','初始、轻、重、最重','中重','典狱长打字机'],
 [87,'平衡','最轻、轻、重','初始、中重、最重','F6 地板']
];
function yardGuide(){
 return '<section class="yard"><h3>庭院天平 · 五次回访</h3><p class="note">每次进庭院先看入口左手边的红方块。选一行定位天平，再按下一步看出口。</p>'+
 '<div class="scaleHeaders"><b>目标</b><b>左盘</b><b>右盘</b></div>'+
 prisonScales.map(([n,goal,left,right,from],j)=>{
  const current=sheet().ch==='09'&&n===prisonScales.find(r=>state.i+1<=r[0])?.[0];
  return '<button data-scale="'+n+'" class="'+(current?'current':'')+'"><span>'+pad(j+1)+' '+goal+'</span><b>'+left+'</b><b>'+right+'</b><small>新砝码取自'+from+'　›</small></button>'
 }).join('')+'</section>'
}
function help(id=sheet().ch){
 const buttons='<div class="options"><select id="helpCh" aria-label="章节">'+D.chapters.map(c=>'<option value="'+c.id+'" '+(id===c.id?'selected':'')+'>'+c.id+' '+esc(c.name)+'</option>').join('')+'</select><button id="ending">结局</button></div>';
 const rows=D.puzzles.filter(p=>p.chapter===id&&(!p.name.includes('NG')||state.ng)).map(p=>'<article><h3>'+esc(p.name)+'</h3>'+(p.id==='cube'?cubeCard():'<p>'+esc(answer(p.id))+'</p><small>'+esc(p.note)+'</small>')+'</article>').join('');
 openDialog('解谜 · '+diffs[state.difficulty],buttons+(id==='09'?yardGuide():'')+(rows||'<p>本章没有额外的密码条目。</p>'));
 $('helpCh').onchange=e=>help(e.target.value);
 $('content').querySelectorAll('[data-scale]').forEach(b=>b.onclick=()=>{
  $('dialog').close();if(!isRoute())mode('route');
  go(+b.dataset.scale-1);zoomLeg(sheet().tags.findIndex(t=>t.label.includes('天平')))
 });
 $('ending').onclick=()=>openDialog('结局条件',D.endings.map(e=>'<article><h3>'+esc(e.name)+(e.ng?' · 新游戏＋':'')+'</h3>'+esc(e.notes)+'</article>').join(''))
}
$('area').onchange=e=>{stop();if(isRoute())go(plates.findIndex(p=>p.ch===e.target.value));else{scope=e.target.value;$('search').value='';chooseItem(items.find(matches))}};
$('search').oninput=()=>fillList(false);$('close').onclick=()=>$('dialog').close();$('more').onclick=()=>help();$('options').onclick=()=>AtlasUI.settings();
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>mode(b.dataset.mode));
for(const [k,dx]of [['back',-1],['forward',1]])$(k).onclick=()=>{stop();if(isRoute())go(plates.findIndex(s=>s.ch===pad(+sheet().ch+dx)));else browse(dx)};
$('play').onclick=play;$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('auto').onclick=()=>{state.auto=!state.auto;$('auto').setAttribute('aria-pressed',String(state.auto));persist()};
$('speed').onchange=e=>{state.speed=+e.target.value;persist()};$('seek').oninput=e=>{stop();South.follow();if(ParkPaths.active())ParkPaths.restore();if(leg!==null||EncounterLayer.focused()){resetLeg();EncounterLayer.reset();fit()}if(original){original=false;setBase();draw()}fraction=+e.target.value/1000;waiting=0;RouteStops.seek();syncLink();position();setPlay()};
$('garageTrip').onclick=()=>{stop();if(garageMode)go(state.i);else go(state.i===71?71:33,0,true,true)};
function paperExpand(on){
 resetGesture();
 const body=document.body,toggle=$('expand');
 const old=manualCamera;
 body.classList.toggle('open',on);
 toggle.title=on?'收起地图':'展开地图';
 toggle.setAttribute('aria-label',toggle.title);
 toggle.setAttribute('aria-pressed',String(on));
 if(old)draw();
 else if(leg!==null)zoomLeg(leg);
 else if(!ParkPaths.active()&&!South.get()&&!EncounterLayer.focused()&&!RouteStops.spotlight())fit(!isRoute())
}
$('expand').onclick=()=>paperExpand(!document.body.classList.contains('open'));
new MutationObserver(()=>{
 const on=document.body.classList.contains('open'),button=$('expand');
 button.title=on?'收起地图':'展开地图';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(on))
}).observe(document.body,{attributes:true,attributeFilter:['class']});
$('original').onclick=()=>{stop();resetLeg();EncounterLayer.reset();original=!original;setBase(true);draw()};
$('locate').onclick=()=>{resetLeg();original=false;EncounterLayer.reset();setBase();fit()};$('fit').onclick=()=>{resetLeg();EncounterLayer.reset();fit(true)};
function zoomTo(k,x=0,y=0){resetGesture();ParkPaths.manual();South.manualCamera();manualCamera=true;const z=Math.min(South.zoomMax(),Math.max(1,zoom*k)),r=scale*(1-zoom/z);center[0]+=x*r;center[1]+=y*r;zoom=z;draw()}
$('in').onclick=()=>zoomTo(1.28);$('out').onclick=()=>zoomTo(1/1.28);
const map=$('map');
const mainMotion=ViewMotion.bind(map,()=>({center,zoom,scale,maxZoom:South.zoomMax()}),gestureView,d=>d>0?.87:1.15);
const resetGesture=mainMotion.reset;
// Large maps keep their normal 2D reader. Fetch the cutaway and the active
// chapter only on demand. Use scripts rather than fetch so file:// works.
const FloorTour=(()=>{
 const catalog=[
  [1,11,'road'],[12,24,'woodside'],[25,33,'bluecreek'],[34,37,'hill'],[38,54,'hospital'],[55,68,'hospital-ow'],
  [69,71,'fog'],[72,72,'return'],
  [73,73,'history'],[74,87,'prison'],[88,102,'labyrinth'],[103,103,'lake'],
  [104,125,'hotel'],[126,129,'hotel-ow'],[130,130,'final']
 ];
 const chapters=new Map(),levels=new Map(),cache=new Map();
 const streetNumbers={"sites":{"flower":{"floors":1,"visits":[5]},"martin":{"floors":1,"visits":[5,6]},"coffee":{"floors":1,"visits":[6,7]},"bar":{"floors":2,"visits":[7,8,10,11]},"music":{"floors":1,"visits":[8,9]},"burger":{"floors":1,"visits":[9]},"bigjay":{"floors":1,"visits":[8]},"pet":{"floors":2,"visits":[8]},"market":{"floors":1,"visits":[8,10]},"rv":{"floors":1,"visits":[9]},"rvOW":{"floors":1,"visits":[70]},"burgOW":{"floors":1,"visits":[70]},"barOW":{"floors":1,"visits":[70]},"laundry":{"floors":1,"visits":[70,71]},"saveOW":{"floors":1,"visits":[69]},"lakeside":{"floors":1,"visits":[69]},"motelNight":{"floors":1,"visits":[72]},"bowl":{"floors":1,"visits":[35,72]},"garage":{"floors":1,"visits":[35]},"baldwin":{"floors":1,"visits":[35]},"heaven":{"floors":2,"visits":[36,37]},"gate":{"floors":1,"visits":[5]},"martinSt":{"floors":2,"visits":[6]},"katz":{"floors":2,"visits":[8,11]},"sanders":{"floors":2,"visits":[9,10]},"car":{"floors":1,"visits":[11]},"lost":{"floors":1,"visits":[71]},"tunnel":{"floors":1,"visits":[71]},"bluestairs":{"floors":1,"visits":[34]},"park":{"floors":1,"visits":[34]},"parkNight":{"floors":1,"visits":[72]},"jack":{"floors":1,"visits":[35]},"flight":{"floors":1,"visits":[35]},"roadend":{"floors":1,"visits":[35]},"doghouse":{"floors":1,"visits":[35,36]},"moon":{"floors":1,"visits":[37]}},"byKey":{"flower":["flower",0],"martin":["martin",0],"coffee":["coffee",0],"bar":["bar",0],"bar2":["bar",1],"music":["music",0],"burger":["burger",0],"bigjay":["bigjay",0],"pet":["pet",0],"pet2":["pet",1],"market":["market",0],"rv":["rv",0],"rvOW":["rvOW",0],"burgOW":["burgOW",0],"barOW":["barOW",0],"laundry":["laundry",0],"saveOW":["saveOW",0],"lakeside":["lakeside",0],"motelNight":["motelNight",0],"bowl":["bowl",0],"garage":["garage",0],"baldwin":["baldwin",0],"heaven":["heaven",0],"heaven2":["heaven",1],"gate":["gate",0],"martinSt":["martinSt",0],"martinSt2":["martinSt",1],"katz":["katz",0],"katz2":["katz",1],"sanders":["sanders",0],"sanders2":["sanders",1],"car":["car",0],"lost":["lost",0],"tunnel":["tunnel",0],"bluestairs":["bluestairs",0],"park":["park",0],"parkNight":["parkNight",0],"jack":["jack",0],"flight":["flight",0],"roadend":["roadend",0],"doghouse":["doghouse",0],"moon":["moon",0]},"items":{"46":["1","2"],"345":["2"],"859":["2"],"346":["3"],"347":["4"],"348":["4"],"15":["5","6","5-sflower"],"35":["5","6","5-sgate"],"37":["5","6","6-smartinSt"],"38":["5","6","6-smartinSt"],"39":["5","6","7","8","9","10","11","6-smartinSt2"],"40":["5","6","7","8","9","10","11","6-smartinSt2"],"41":["5","6","7","8","9","10","11","6-smartinSt2"],"654":["5","6","5-smartin","6-smartin"],"655":["5","6","5-smartin","6-smartin"],"656":["5","6","5-smartin","6-smartin"],"865":["5","6","7","8","9","10","11","6-scoffee","7-scoffee"],"1047":["5","6","7","8","9","10","11"],"1048":["5","6","5-smartin","6-smartin"],"1051":["5","6","7","8","9","10","11","6-scoffee","7-scoffee"],"1052":["5","6","5-sflower"],"1063":["5","6","7","8","9","10","11"],"1065":["5","6","7","8","9","10","11"],"1066":["5","6","7","8","9","10","11","11-scar"],"1067":["5","6","7","8","9","10","11","11-scar"],"1068":["5","6","7","8","9","10","11"],"1069":["5","6","7","8","9","10","11"],"1070":["5","6","7","8","9","10","11"],"886":["6","6-scoffee","7-scoffee"],"18":["7","8","9","10","11","9-ssanders","10-ssanders"],"19":["7","8","9","10","11","9-srv"],"20":["7","8","9","10","11","9-srv"],"21":["7","8","9","10","11","9-srv"],"22":["7","8","9","10","11","9-srv"],"23":["7","8","9","10","11","9-srv"],"24":["7","8","9","10","11","9-srv"],"25":["7","8","9","10","11","8-smarket","10-smarket"],"26":["7","8","9","10","11","8-smarket","10-smarket"],"27":["7","8","9","10","11","8-smarket","10-smarket"],"28":["7","8","9","10","11","8-smarket","10-smarket"],"29":["7","8","9","10","11","8-smarket","10-smarket"],"30":["7","8","9","10","11","8-smarket","10-smarket"],"31":["7","8","9","10","11","8-skatz","11-skatz"],"33":["7","8","9","10","11","8-skatz","11-skatz"],"42":["7","8","9","10","11"],"43":["7","8","9","10","11","9-sburger"],"44":["7","8","9","10","11","8-sbigjay"],"45":["7","8","9","10","11"],"355":["7","8","9","10","11"],"356":["7","8","9","10","11"],"357":["7","8","9","10","11"],"653":["7","8","9","10","11","9-sburger"],"657":["7","8","9","10","11","8-smusic","9-smusic"],"660":["7","8","9","10","11","8-smusic","9-smusic"],"661":["7","8","9","10","11","7-sbar","8-sbar","10-sbar","11-sbar"],"662":["7","8","9","10","11","7-sbar2","8-sbar2","10-sbar2","11-sbar2"],"663":["7","8","9","10","11","7-sbar2","8-sbar2","10-sbar2","11-sbar2"],"664":["7","8","9","10","11","7-sbar","8-sbar","10-sbar","11-sbar"],"844":["7","8","9","10","11","8-skatz","11-skatz"],"846":["7","8","9","10","11","8-spet2"],"847":["7","8","9","10","11"],"861":["7","8","9","10","11","8-skatz","11-skatz"],"864":["7","8","9","10","11","8-sbigjay"],"1043":["7","8","9","10","11","8-sbigjay"],"1044":["7","8","9","10","11","8-sbigjay"],"1045":["7","8","9","10","11","9-sburger"],"1046":["7","8","9","10","11","9-sburger"],"1049":["7","8","9","10","11","8-smusic","9-smusic"],"1050":["7","8","9","10","11","8-smusic","9-smusic"],"1054":["7","8","9","10","11"],"1055":["7","8","9","10","11","9-ssanders","10-ssanders"],"1056":["7","8","9","10","11"],"1057":["7","8","9","10","11"],"1058":["7","8","9","10","11"],"1060":["7","8","9","10","11"],"1061":["7","8","9","10","11"],"1062":["7","8","9","10","11","8-skatz2","11-skatz2"],"1064":["7","8","9","10","11"],"1071":["7","8","9","10","11"],"1072":["7","8","9","10","11"],"1073":["7","8","9","10","11"],"1074":["7","8","9","10","11"],"1077":["7","8","9","10","11"],"1078":["7","8","9","10","11"],"1079":["7","8","9","10","11"],"1080":["7","8","9","10","11"],"1081":["7","8","9","10","11"],"1082":["7","8","9","10","11"],"1083":["7","8","9","10","11"],"1369":["7","8","9","10","11"],"1370":["7","8","9","10","11"],"36":["8","8-spet"],"658":["8","8-smusic","9-smusic"],"659":["8","8-smusic","9-smusic"],"845":["8","8-spet2"],"358":["9"],"872":["10"],"894":["10","7-sbar","8-sbar","10-sbar","11-sbar"],"873":["11","11-scar"],"32":["8-skatz2","11-skatz2"],"34":["8-skatz2","11-skatz2"],"16":["9-ssanders2","10-ssanders2"],"17":["9-ssanders2","10-ssanders2"],"1053":["9-ssanders2","10-ssanders2"],"341":["34","34-sbluestairs"],"342":["34","34-sbluestairs"],"343":["34","34-sbluestairs"],"344":["34","34-sbluestairs"],"349":["34","34-garage","72","72-sparkNight"],"350":["34"],"351":["34","34-spark"],"352":["34","72"],"353":["34","34-spark","72","72-sparkNight"],"362":["34","34-garage","35-sgarage","72-garage"],"363":["34","34-garage","35-sgarage","72-garage"],"364":["34","34-garage","72-garage"],"365":["34","34-garage","35-sgarage","72-garage"],"366":["34","34-garage","35-sgarage","72-garage"],"367":["34","34-garage","35-sgarage","72-garage"],"368":["34","34-garage","35-sgarage","72-garage"],"369":["34","35","34-garage"],"371":["34","35","34-garage","72"],"373":["34","35","34-garage"],"374":["34","35","34-garage"],"375":["34","35","34-garage"],"376":["34","35","34-garage"],"377":["34","35","34-garage"],"379":["34","35","34-garage"],"380":["34","35","34-garage"],"381":["34","35","34-garage"],"382":["34","35","34-garage"],"383":["34","35","34-garage","72","72-smotelNight"],"860":["34","35","34-garage"],"1371":["34","35","34-garage"],"1372":["34","35","34-garage"],"370":["35","35-sbaldwin"],"372":["35","35-sbaldwin"],"378":["35","34-garage","72"],"385":["35","35-sdoghouse","36-sdoghouse"],"896":["35"],"47":["36","37","36-sheaven","37-sheaven"],"48":["36","37","36-sheaven","37-sheaven"],"49":["36","37","36-sheaven","37-sheaven"],"50":["36","37","36-sheaven","37-sheaven"],"51":["36","37","36-sheaven","37-sheaven"],"52":["36","37","36-sheaven2","37-sheaven2"],"384":["36"],"386":["36"],"387":["36"],"388":["36"],"389":["36"],"391":["36"],"1373":["36"],"1374":["36"],"1375":["36"],"1376":["36"],"1377":["36"],"1378":["36"],"1379":["36"],"1380":["36"],"1381":["36"],"1384":["36"],"1386":["36"],"1388":["36"],"1390":["36"],"1392":["36"],"244":["37"],"245":["37"],"246":["37"],"247":["37"],"394":["37"],"395":["37","37-smoon"],"396":["37","37-smoon"],"400":["37","34-garage","35-sjack","72","72-garage"],"401":["37","34-garage","35-sjack","72","72-garage"],"402":["37","34-garage","35-sjack","72-garage"],"403":["37","34-garage","35-sjack","72-garage"],"404":["37","34-garage","35-sjack","72-garage"],"678":["37"],"679":["37"],"1397":["37","34-garage","35-sjack"],"1401":["37","34-garage","35-sjack"],"1402":["37","34-garage","35-sjack"],"1403":["37","34-garage","35-sjack"],"1405":["37","34-garage","35-sjack"],"1410":["37","34-garage","35-sjack"],"399":["34-garage","35-sjack","72-garage"],"406":["34-garage","35-sbowl","72","72-sbowl"],"407":["34-garage","35-sbowl","72","72-sbowl"],"408":["34-garage","35-sbowl","72","72-sbowl"],"412":["34-garage","35-sbowl","72","72-sbowl"],"413":["34-garage","35-sbowl","72","72-sbowl"],"414":["34-garage","35-sbowl","72","72-sbowl"],"415":["34-garage","35-sbowl","72-sbowl"],"1395":["34-garage"],"1399":["34-garage"],"1400":["34-garage"],"1404":["34-garage","35-sjack"],"1406":["34-garage"],"1407":["34-garage"],"1408":["34-garage"],"1409":["34-garage"],"1411":["34-garage"],"405":["35-sflight"],"416":["35-sroadend"],"417":["35-sroadend"],"418":["35-sroadend"],"66":["69"],"631":["69"],"632":["69","69-ssaveOW"],"633":["69","69-ssaveOW"],"634":["69","69-ssaveOW"],"635":["69","69-ssaveOW"],"636":["69"],"637":["69"],"638":["69"],"639":["69","69-ssaveOW"],"640":["69"],"641":["69"],"642":["69"],"643":["69"],"644":["69","69-slakeside"],"645":["69","69-slakeside"],"646":["69","69-slakeside"],"647":["69"],"648":["69"],"649":["69"],"650":["69"],"651":["69"],"652":["69"],"1003":["69"],"1004":["69"],"1005":["69"],"1006":["69"],"1007":["69"],"1008":["69"],"1009":["69"],"1010":["69","69-ssaveOW"],"1011":["69"],"1012":["69"],"1013":["69"],"1014":["69"],"1015":["69","69-ssaveOW"],"1016":["69"],"1017":["69","69-ssaveOW"],"1026":["69"],"1027":["69"],"1028":["69","69-slakeside"],"1030":["69","69-slakeside"],"1032":["69"],"1033":["69"],"1034":["69","69-slakeside"],"1035":["69"],"1036":["69"],"1038":["69","69-slakeside"],"1039":["69"],"1040":["69"],"1133":["69"],"1135":["69"],"1137":["69"],"1144":["69"],"590":["70","71"],"591":["70","71","70-sburgOW"],"592":["70","71"],"593":["70","71","70-sburgOW"],"594":["70","71"],"595":["70","71"],"596":["70","71"],"597":["70","71","70-sburgOW"],"598":["70","71"],"600":["70","71"],"601":["70","71"],"602":["70","71"],"603":["70","71","70-sbarOW"],"604":["70","71","70-sbarOW"],"605":["70","71","70-sbarOW"],"606":["70","71"],"607":["70","71","70-sbarOW"],"608":["70","71","70-sbarOW"],"609":["70","71"],"610":["70","71"],"611":["70","71","71-slost"],"612":["70","71","70-slaundry","71-slaundry"],"613":["70","71"],"614":["70","71","70-slaundry","71-slaundry"],"615":["70","71"],"616":["70","71","70-slaundry","71-slaundry"],"617":["70","70-slaundry","71-slaundry"],"618":["70","71"],"619":["70","71"],"620":["70","71"],"621":["70","71"],"622":["70","71"],"623":["70","71","71-stunnel"],"624":["70","71"],"625":["70","71"],"626":["70","71"],"627":["70","71","70-srvOW"],"628":["70","71"],"629":["70","71","70-srvOW"],"630":["70","71","70-srvOW"],"869":["70","71","70-slaundry","71-slaundry"],"946":["70","71"],"948":["70","71"],"949":["70","71"],"952":["70","71","70-sburgOW"],"953":["70","71","70-sburgOW"],"954":["70","71"],"955":["70","71"],"956":["70","71"],"957":["70","71"],"958":["70","71"],"959":["70","71"],"960":["70","71"],"961":["70","71"],"962":["70","71","70-sburgOW"],"963":["70","71","70-sburgOW"],"964":["70","71"],"965":["70","71","70-sburgOW"],"967":["70","71"],"968":["70","71"],"969":["70","71"],"970":["70","71"],"971":["70","71"],"973":["70","71"],"974":["70","71"],"978":["70","71","70-slaundry","71-slaundry"],"981":["70","71"],"984":["70","71","70-slaundry","71-slaundry"],"986":["70","71","70-slaundry","71-slaundry"],"987":["70","71"],"991":["70","71","70-slaundry","71-slaundry"],"992":["70","71"],"993":["70","71"],"994":["70","71"],"997":["70","71"],"998":["70","71"],"999":["70","71"],"1000":["70","71"],"1001":["70","71"],"1002":["70","71"],"354":["72","72-sparkNight"],"410":["72"]}};
 const roomCode=(id,i=0)=>id+(i?String(i+1):'');
 function siteKey(id,i=0,n=state.i+1){
  const spec=streetNumbers.sites[id];
  if(!spec||i<0||i>=spec.floors)return null;
  return (spec.visits.includes(n)?n:spec.visits[0])+'-s'+roomCode(id,i)
 }
 function site(id,i=0,j=0){
  const key=siteKey(id,i);
  if(key)open(key,{step:j})
 }
 for(const [a,b,group] of catalog)for(let n=a;n<=b;n++)chapters.set(n,group);
 const frame=$('walk'),button=$('walkOpen'),load=$('walkLoad');
 const code=(i,j)=>String(i+1)+(j?'-'+j:'');
 for(const {page,i,part} of entries)if(chapters.has(i+1)&&!levels.has(page.mid))levels.set(page.mid,code(i,part));
 levels.set('Hospital_FW_RF','53-r');
 const sources=[null,'92-b1','100-b2','100-b3'];
 let source='',opener=null,serial=0,bookmarkTimer=0,written=-Infinity;
 const opened=()=>frame.open;
 function storyMarks(n,edges){
  const m=new Array(n).fill(0);
  for(const e of edges)if(e.source>=1&&e.source<n)m[e.source]=e.start+e.len;
  for(let i=1;i<n;i++)m[i]=Math.max(m[i],m[i-1]);
  return m
 }
 let lastCamera=null;
 function useCamera(key,shot){
  if(!shot||shot.id!==mi?.id||shot.key!==key)return;
  const [w,h]=dims();if(!w||!h)return;
  manualCamera=true;center=shot.xy.slice();
  zoom=Math.min(South.zoomMax(),Math.max(1,Math.max(2048/w,mi.height/h)/shot.scale));
  draw();lastCamera={...shot,xy:center.slice(),scale}
 }
 function toPaper(spot){
  if(spot?.stop>=0){RouteStops.jump(state.i,state.part,spot.stop);return}
  if(spot?.cursor&&segments.length){
   const m=storyMarks(sheet().path.length,segments),[i,t]=spot.cursor;
   if(i<m.length&&i>0&&m.at(-1)>0){
    fraction=(m[i-1]+t*(m[i]-m[i-1]))/m.at(-1);
    waiting=0;RouteStops.seek();position();setPlay();syncLink();return
   }
  }
  if(spot?.step>=0)zoomLeg(spot.step)
 }
 async function chapter(key,where){
  const warm=asset('scene3d.js').then(()=>opened()&&SceneAtlas.early(key,where));
  asset('figure-stage.js').then(()=>opened()&&window.SceneAtlas?.early(key,where)).catch(()=>{});
  const group=chapters.get(Number(key.split('-')[0]));
  if(!group)throw Error('缺少这段的章节');
  const area=({road:'day',hill:'day',return:'day',fog:'night'})[group];
  await Promise.all([warm,asset('assets/3d/'+group+'.js'),area&&asset('assets/world/'+area+'.js')]);
  if(area&&opened())SceneAtlas.warmTerrain(area,SceneAtlas.prediction(key,where));
  return window.WALK_FLOORS[group]
 }
 // One building route for the street entrance, floor picker and room cards.
 const towerNodes={
  saul:[[['9',12],['9',15],['9',21],['9',23],['10',2],['10',6]],['10',7,10,12,18,22,27,29,30],['10',31,33,39,40,44,48,55],['10',56,59]],
  motel:[['35',2,5,6,9],['35',10,12,16,19,26],['35',29,31,35,40],['35',2,2]],
  theater:[['37',30,35,43,45,47,50,56,57],['37',58,66,71,73,75,81],['37',82,90]]
 };
 function towerTarget(id,where,stack=true){
  const part=where?.i||0,slot=Math.max(0,where?.j||0);
  const group=towerNodes[id]?.[part];if(!group)return null;
  const [key,node]=Array.isArray(group[0])?group[Math.min(slot,group.length-1)]:[group[0],group[Math.min(slot+1,group.length-1)]];
  return {key,where:{node,stack}}
 }
 function tower(id,where){
  const target=towerTarget(id,where);
  if(!target)return;
  if(opened()&&window.WalkView?.key)WalkView.visit(target.key,target.where);
  else open(target.key,target.where)
 }
 function target(){
  if(!mi||original||RoomNav.picking())return null;
  const group=chapters.get(state.i+1);
  if(isRoute()){
   if(!group)return null;
   const chosen=South.get();
   if(chosen&&Building.supports(chosen.id))return towerTarget(chosen.id,chosen,false);
   if(chosen&&streetNumbers.sites[chosen.id])return {key:siteKey(chosen.id,chosen.i)};
   if(sheet().side==='garage')return {key:String(state.i+1)+'-garage',where:leg!=null?{step:leg}:null};
   if(EncounterLayer.focused()){
    const pin=MapIcons.enc(EncounterLayer.focusID());
    if(pin)return {key:code(state.i,state.part),where:{foe:D.points.indexOf(pin)}}
   }
   const at=RouteStops.active();
   const where=at!=null?{stop:at}:leg!=null?{step:leg}:fraction>0?{fraction}:null;
   if(where?.fraction&&segments.length){
    const m=storyMarks(sheet().path.length,segments);
    const d=m.at(-1)*fraction;
    let i=1;while(i+1<m.length&&m[i]<d-1e-5)i++;
    where.cursor=[i,Math.min(1,Math.max(0,(d-m[i-1])/Math.max(1e-7,m[i]-m[i-1])))]
   }
   return {key:code(state.i,state.part),where}
  }
  let key=group&&mi.id===sheet().mid?code(state.i,state.part):levels.get(mi.id);
  if(!key)return null;
  if(!MapIcons.full()&&selected&&selected.map===mi.id){
   const home=streetNumbers.items[D.points.indexOf(selected)];
   if(home?.length&&!home.includes(key))key=home.find(v=>v.startsWith(String(state.i+1)+'-s'))||home.find(v=>!v.includes('-s'))||home[0];
   if(selected.cubeBranch)key=sources[selected.cubeBranch];
   if(selected.cubePhoto)key='100-1';
   if(selected.cemetery)key='102';
   if(selected.item==='LhOW_CleanUpNote')key='121';
   return {key,where:{[selected.enc?'foe':'pin']:D.points.indexOf(selected)}}
  }
  return {key}
 }
 function controls(){
  const visible=opened()||!!target();
  $('paperMode').setAttribute('aria-pressed',String(!opened()));
  button.setAttribute('aria-pressed',String(opened()));
  if(button.hidden===visible)button.hidden=!visible;
  $('mapViews').hidden=!visible;$('leg3D').hidden=!visible;
  $('wardShortcut').hidden=!(visible&&isRoute()&&state.i===53&&sheet().mid==='Hospital_FW_3F')
 }
 function asset(name){
  if(cache.has(name))return cache.get(name);
  const early=window.AtlasBoot?.[name];
  if(early){
   delete window.AtlasBoot[name];
   const job=early.then(ok=>{
    if(ok)return true;
    cache.delete(name);return asset(name)
   });
   cache.set(name,job);return job
  }
  const task=new Promise((resolve,reject)=>{
   const style=name.endsWith('.css'),node=document.createElement(style?'link':'script');
   const versions=Object.fromEntries(['scene3d.js','pilot3d.js','studio3d.js','walk.js','enemy3d.js','pilot3d.css','pins3d.js','wayfinder.js','wayfinder.css'].map(k=>[k,'610']));
   const updated=['scene3d.js','pilot3d.js','studio3d.js','walk.js','building.js','pins3d.js','pilot3d.css'].includes(name)||name.startsWith('assets/world/');
   const version=updated||['enemy3d.js','nurse3d.js','figure-stage.js','behaviour.js','study-index.js','study.js','study.css','patrol.js'].includes(name)||name.startsWith('assets/3d/')?'624':versions[name]||'600';
   const redraw=name==='scene3d.js'||name==='walk.js';
   const fast=['figure-stage.js','enemy3d.js','pieces3d.js','pilot3d.js','studio3d.js'].includes(name);
   const url=name+'?v='+(redraw?'625b':fast?'625':version);
   if(style){node.rel='stylesheet';node.href=url}else{node.src=url;node.async=true}
   node.onload=()=>resolve(true);
   node.onerror=()=>{cache.delete(name);node.remove();reject(Error('无法载入 '+name))};
   document.head.append(node)
  });
  cache.set(name,task);return task
 }
 const chained=['study-index.js','behaviour.js','study.js','nurse3d.js','patrol.js'];
 function modules(){
  // Dependency-free drawing modules can execute as soon as they arrive.
  // Only the motion definitions need ordered evaluation.
  if(!window.AtlasBoot&&location.protocol!=='file:'){
   for(const name of chained.slice(2)){
    if(cache.has(name))continue;
    const hint=document.createElement('link');hint.rel='preload';hint.as='script';
    hint.href=name+'?v=624';document.head.append(hint)
   }
  }
  const motion=Promise.all(chained.slice(0,2).map(asset))
   .then(()=>Promise.all(['study.js','nurse3d.js'].map(asset))).then(()=>asset('patrol.js'));
  return Promise.all([motion,...['scene3d.js','figure-stage.js','study.css','pins3d.js','walk.css','pieces3d.js','figures3d.js','pilot3d.js','pilot3d.css','wayfinder.js','wayfinder.css','studio3d.js','enemy3d.js','belt3d.js'].map(asset)])
 }
 function bookmark(key,spot){
  const extra=spot?.foe>=0?'-foe-'+(spot.foe+1)+(spot.slot!=null?'-at-'+spot.slot:''):spot?.pin>=0?'-pin-'+(spot.pin+1):spot?.stop>=0?'-stop-'+(spot.stop+1):spot?.node>=0?'-node-'+(spot.node+1):spot?.step>0?'-step-'+(spot.step+1):'';
  const detail=key==='54'&&spot?.ward?'-ward-'+spot.ward:'';
  const hash='#walk-'+key+detail+extra+(spot?.world?'-world':spot?.stack?'-stack':'');
  // Keep rapid scrubbing and the fastest continuous playback within
  // mobile browsers' history update limits. Always retain the last stop.
  clearTimeout(bookmarkTimer);
  frame.dataset.anchor=hash;
  if(hash===location.hash)return;
  const before=location.hash,ticket=serial;
  function commit(){
   // Resizing the floor also re-centres its selection. Only the front
   // dialog owns the address, even if this write came from a timer.
   if(!opened()||ticket!==serial||location.hash!==before||document.querySelector('.figureStudio[open]'))return;
   try{history.replaceState(history.state,'',hash);written=performance.now()}catch{}
  }
  const wait=440-(performance.now()-written);
  if(wait<=0)commit();else bookmarkTimer=setTimeout(commit,wait)
 }
 function leave(restore=true){
  if(!opened())return;
  document.querySelector('body>main').before($('atlasBar'));
  serial++;clearTimeout(bookmarkTimer);window.WalkView?.close();frame.close();delete frame.dataset.anchor;
  window.SceneAtlas?.cancelOpening();
  if(paperPending){
   // flat() may immediately select a different sheet. Let it win first.
   queueMicrotask(()=>{if(paperPending&&!opened()){setBase();renderUI();fit();syncLink()}})
  }
  if(restore)try{history.replaceState(history.state,'',source||location.pathname+location.search)}catch{}
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;source='';window.AtlasUI?.refresh();resumeFlow()
 }
 function flat(k,spot,pin,camera){
  const item=pin?.p;
  if(RoomGuide.opened()&&Object.keys(towerNodes).some(id=>towerNodes[id].some(line=>line[0]===k||Array.isArray(line[0])&&line.some(t=>t[0]===k)))){leave();return}
  leave(false);
  if(k.includes('-s')){
   const [n,suffix]=k.split('-s'),local=streetNumbers.byKey[suffix];
   if(local){
    const [siteID,part]=local;
    if(!RoomGuide.opened()){
     go(+n-1);const b=window.ROOMS.find(q=>q.id===siteID);
     if(b)RoomGuide.enter({b,i:part,j:Math.max(0,spot?.step||0),point:item?.id});
    }
    return
   }
  }
  if(k.endsWith('-garage')){go(+k.split('-')[0]-1,0,false,true);toPaper(spot);return}
  if(k==='87-g1'||k==='87-g2'){go(86,0);return}
  if(item?.only3d){go(66,3);zoomLeg(6);return}
  if(item?.enc){
   const [number,suffix]=k.split('-');
   if(k==='53-r')MapIcons.setMap('Hospital_FW_RF');else go(+number-1,+suffix||0);
   EncounterLayer.focus(item.enc);return
  }
  if(item&&!item.cubeBranch){
   const isCollection=['photo','glimpse','memo'].includes(item.category);
   const n=Number(k.split('-')[0]);
   state.i=n-1;state.part=Number(k.split('-')[1])||0;
   if(!isCollection)state.extra=item.category;
   state.history[item.category]=item.id;
   const url=location.pathname+location.search;
   try{history.replaceState(history.state,'',url)}catch{}
   mode(isCollection?item.category:'supply');
   if(selected!==item)chooseItem(item);
   return
  }
  if(k==='53-r'){MapIcons.setMap('Hospital_FW_RF');return}
  if(sources.includes(k)){
   const j=sources.indexOf(k)-1;
   go(j?99:91,1);
   RoomGuide.enter({b:D.cubeRooms,i:j,j:0,point:item?.id});return
  }
  const [n,part=0]=k.split('-').map(Number);
  go(n-1,part);
  toPaper(spot);useCamera(k,camera)
 }
 async function open(key,where){
  const [n]=key.split('-').map(Number),name=chapters.get(n);if(!name)return;
  const ticket=++serial;
  stop();resetGesture();RoomNav.cancel(false);
  if(!opened()){
   source=location.hash;opener=document.activeElement;
   if($('dialog').open)$('dialog').close();
   frame.prepend($('atlasBar'));frame.showModal();window.AtlasUI?.navigation()
  }else window.WalkView?.close();
  written=-Infinity;
  load.hidden=false;load.textContent='正在载入立体走线…';
  $('walkBody').hidden=true;bookmark(key,where);
  window.WALK_FLOORS??=Object.create(null);
  try{
   await Promise.all([modules(),asset('walk.js'),chapter(key,where)]);
   if(ticket!==serial||!opened())return;
   load.hidden=true;$('walkBody').hidden=false;
   window.WalkView.open(window.WALK_FLOORS[name],key,where)
  }catch(e){
   if(ticket!==serial||!opened())return;
   console.error(e);$('walkBody').hidden=true;load.hidden=false;
   load.textContent='立体图未能载入。';
   for(const [title,fn]of [['重试',()=>open(key,where)],['返回平面',()=>leave()]]){
    const b=document.createElement('button');b.textContent=title;b.onclick=fn;load.append(b)
   }
  }
 }
 function follow(){
  if(opened())leave(false);
  const ward=/^#walk-54-ward-([123])(?=-|$)/.exec(location.hash);
  const studio=/-model(?:-(nurse(?:Ow)?[23]?))?$/.exec(location.hash);
  const raw=ward?location.hash.replace(ward[0],'#walk-54'):location.hash;
  const wide=raw.endsWith('-world'),stack=raw.endsWith('-stack');
  const path=studio?raw.slice(0,-studio[0].length):(wide||stack)?raw.slice(0,-6):raw;
  const m=/^#walk-(\d+)(?:-(\d+|r|b[123]|g[12]|garage|s[A-Za-z0-9]+))?(?:-(step|stop|pin|foe|node)-(\d+)(?:-at-(\d+))?)?$/.exec(path);
  if(!m||!chapters.has(+m[1]))return false;
  const garage=m[2]==='garage',place=m[2]?.startsWith('s');
  if(garage&&!plates[+m[1]-1]?.garageRoute)return false;
  if(place){
   const local=streetNumbers.byKey[m[2].slice(1)];
   if(!local||siteKey(...local,+m[1])!==m[1]+'-'+m[2])return false
  }
  if(/^g[12]$/.test(m[2])&&+m[1]!==87)return false;
  const i=+m[1]-1,yard=i===86&&/^g[12]$/.test(m[2]),branch=sources.includes(m[1]+'-'+m[2]),roof=i===52&&m[2]==='r';
  const part=branch?1:Math.max(0,+m[2]||0);
  if(Building.opened())Building.leave(false);
  if(RoomGuide.opened())RoomGuide.leave(false);
  delayPaper=true;
  try{go(i,part,false,garage)}finally{delayPaper=false}
  const key=branch||roof||yard||garage||place?m[1]+'-'+m[2]:code(i,state.part);
  const where=m[3]&&+m[4]>0?{[m[3]]:+m[4]-1,slot:m[5]==null?null:+m[5]}:null;
  if(studio&&where?.foe>=0){where.studio=true;where.look=studio[1]}
  open(key,ward?{...where,ward:+ward[1]}:wide?{...where,world:true}:stack?{...where,stack:true}:where);
  return true
 }
 const arm=()=>{
  if(opened()||location.protocol==='file:'||navigator.connection?.saveData)return;
  const entry=target();if(!entry)return;
  asset('scene3d.js').then(()=>window.SceneAtlas?.early(entry.key,entry.where)).catch(()=>{})
 };
 button.addEventListener('pointerdown',arm,{passive:true});
 $('wardShortcut').onclick=()=>open('54',{ward:2});
 button.onclick=()=>{
  if(opened())return;
  const d=target();if(!d)return;
  if(isRoute()&&manualCamera&&center&&mi&&!South.get()&&!ParkPaths.active()){
   const previous=lastCamera?.key===d.key&&lastCamera.id===mi.id?lastCamera:null;
   d.where={...d.where,camera:{...previous,key:d.key,xy:center.slice(),id:mi.id,scale}}
  }
  open(d.key,d.where)
 };
 $('paperMode').onclick=()=>{
  if(!opened())return;
  if(window.WalkView?.key&&!$('walkBody').hidden)WalkView.paper();else leave()
 };
 $('leg3D').onclick=()=>{if(leg!==null)open(code(state.i,state.part)+(garageMode?'-garage':''),{step:leg})};
 // The single switch lives in the same header in either mode.
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.key.toLowerCase()!=='v'||
     e.target.closest('input,select,textarea,[contenteditable="true"]')||Building.opened()||RoomGuide.opened()||document.querySelector('dialog[open]:not(#walk)'))return;
  if(opened())$('paperMode').click();else if(target())button.click();else return;
  e.preventDefault()
 });
 frame.addEventListener('cancel',e=>{e.preventDefault();if(!window.WalkView?.dismiss())leave()});
 return {opened,controls,follow,modules,leave,flat,bookmark,open,site,siteKey,chapter,tower}
})();

window.onkeydown=e=>{if(FloorTour.opened()||Building.opened()||$('dialog').open||RoomGuide.opened())return;if(e.key==='Escape'&&document.body.classList.contains('open')){paperExpand(false);e.preventDefault();return}if(e.key==='Escape'&&South.get()&&!RoomNav.picking()&&!original){South.follow();return}if(e.key==='Escape'&&ParkPaths.active()&&!RoomNav.picking()&&!original){ParkPaths.restore();return}if(e.key==='Escape'&&leg!==null){resetLeg();fit();return}if(e.target.closest('input,select'))return;if(e.target.closest('button')&&!e.target.closest('#legFocus'))return;if(e.key==='ArrowRight')leg===null?move(1):zoomLeg(leg+1);if(e.key==='ArrowLeft')leg===null?move(-1):zoomLeg(leg-1);if(e.key===' '&&!e.target.closest('button')){e.preventDefault();play()}};
document.body.classList.toggle('song',state.style==='song');
// V4.1 inserted the return trip immediately after sheet 38.
if(!state.edition&&state.i>=38)state.i++;
state.edition='5.0';
function openSheetLink(){
 if(FloorTour.follow()||Building.follow())return true;
 if(RoomGuide.returning())return true;
 if(RoomGuide.opened())RoomGuide.leave(false);
 if(RoomGuide.follow(location.hash))return true;
 const area=/^#(?:route-\d+(?:-garage)?|atlas-CityWest(?:-72)?)~(park|moon|katz|garage|jack)$/.exec(location.hash);
 const hash=area?location.hash.replace(/~(park|moon|katz|garage|jack)$/,''):location.hash;
 const locationMap=/^#atlas-([A-Za-z_0-9-]+)$/.exec(hash);
 if(locationMap&&MapIcons.hasMap(locationMap[1])){
  MapIcons.setMap(locationMap[1]);if(area)ParkPaths.show(area[1]);return true
 }
 const detour=/^#route-(34|72)-garage(?:-step-(\d+))?$/.exec(hash);
 if(detour){
  if($('dialog').open)$('dialog').close();
  stop();go(+detour[1]-1,0,true,true);
  if(area)ParkPaths.show(area[1]);else if(detour[2])zoomLeg(+detour[2]-1);
  return true
 }
 const proof=location.hash.endsWith('-proof');
 const target=/^#route-(\d+)(?:-(\d+))?(?:-(step|stop)-(\d+))?$/.exec(hash.replace(/-proof$/,''));
 const number=Number(target?.[1]);
 if(!Number.isInteger(number)||number<1||number>plates.length)return false;
 if($('dialog').open)$('dialog').close();
 state.i=number-1;state.part=Number(target[2]||0);mode('route');
 if(area)ParkPaths.show(area[1]);
 if(proof)Evidence.open();
 const step=Number(target[4]);
 if(target[3]==='stop'&&step>0&&step<=sheet().stops?.length)RouteStops.jump(state.i,state.part,step-1);
 if(target[3]==='step'&&step>0&&step<=sheet().tags.length)zoomLeg(step-1);
 return true
}
window.addEventListener('hashchange',openSheetLink);
Building.bind();South.bind();ParkPaths.bind();RoomGuide.bind();MapIcons.bind();EncounterLayer.bind();RouteStops.bind();Evidence.bind();
if(!openSheetLink())mode(state.mode);
let mapResizeFrame=0;
function measureMap(){
 mapResizeFrame=0;
 if(!$('paper').clientWidth||!$('paper').clientHeight)return;
 resetGesture();
 if(South.resize()||ParkPaths.resize())return;
 if(manualCamera)draw();
 else if(leg!==null)zoomLeg(leg);
 else if(EncounterLayer.focused())EncounterLayer.reframe();
 else if(RouteStops.spotlight())RouteStops.reframe();
 else fit(!isRoute())
}
new ResizeObserver(()=>{if(!mapResizeFrame)mapResizeFrame=requestAnimationFrame(measureMap)}).observe($('paper'));
// Measure again only when fonts actually used by this view become ready.
// Handwriting and the optional serif UI can stay off the initial network path.
let fontsFrame=0;
function refreshType(){
 if(fontsFrame)return;
 fontsFrame=requestAnimationFrame(()=>{
  fontsFrame=0;captionWidths.clear();layoutState=null;drawBase(true);projectFrame(true)
 })
}
document.fonts.addEventListener('loadingdone',refreshType);
document.fonts.ready.then(refreshType);


'use strict';
/* Shared shell. Both readers keep the same navigation, game configuration and profile. */
window.AtlasUI=(()=>{
 const nav=$('atlasBar'),panel=$('guideBoard');
 const here=()=>FloorTour.opened()&&window.WalkView?.key;
 const flatKey=()=>String(state.i+1)+(garageMode?'-garage':state.part?'-'+state.part:'');
 const locationKey=()=>here()||flatKey();
 const selectedChapter=()=>AtlasJourney.descriptor(locationKey())?.ch||sheet().ch;
 let lastPage=null,frameStep=-1;
 function routeTo(k){
  if($('dialog').open)$('dialog').close();
  if(here()){WalkView.visit(k);return}
  if(!/^\d+(-\d+|-garage)?$/.test(k)){FloorTour.open(k);return}
  const [base,marker]=k.split('-');stop();
  go(+base-1,+marker||0,true,marker==='garage');
  if(innerWidth<881)$('paper').scrollIntoView({block:'nearest'})
 }
 const journey=AtlasJourney.mount({pause:()=>{stop();window.WalkView?.pause()},go:routeTo});
 function navigation(){
  const plan=FloorTour.opened()||isRoute();
  $('trailHome').classList.toggle('active',plan);$('extra').classList.toggle('active',!plan);
  for(const el of [$('trailHome'),$('extra')]){
   if(el.classList.contains('active'))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
  }
  nav.dataset.context=FloorTour.opened()?'space':isRoute()?'flat':'catalog';
  journey.set(locationKey());FloorTour.controls();
  $('options').title=(state.ng?'新游戏＋':'首轮')+' · 战斗'+diffs[state.combat]+' · 谜题'+diffs[state.difficulty]+' · 设置'
 }
 const rail=RouteRail.make({space:false,go:routeTo,pause:stop});
 function at(vertex,force=false){
  if(!isRoute()||lastPage!==sheet())return;
  const s=sheet(),ix=leg??s.tags.reduce((j,t,x)=>t.i<vertex||vertex===0&&t.i===0?x:j,0);
  if(!force&&frameStep===ix)return;
  frameStep=ix;
  const t=s.tags[ix]||s.tags[0];if(!t)return;
  const b=$('taskSteps').querySelector('[data-task="'+ix+'"]');
  for(const el of $('taskSteps').querySelectorAll('[aria-current]'))el.removeAttribute('aria-current');
  b?.setAttribute('aria-current','step');
  rail.at(ix,t.label,s.tags.length)
 }
 function taskList(s){
  const rows=[];let lastRoom='';
  for(const [j,t]of s.tags.entries()){
   const venue=RoomNav.link(j),incoming=s.path[t.i]?.[2],local=t.kind|| (incoming==='^'?'折返':'');
   const stop=s.stops?.find(p=>p.i===t.i);
   const message=stop?.type==='save'?'存档':(local.length<6?local:'');
   const roomId=venue?venue.b.id+'-'+venue.i:'';
   const room=venue&&roomId!==lastRoom?'<button type="button" class="taskVisit" data-visit-room="'+j+'" title="进入'+esc(venue.b.name)+'的室内图" aria-label="查看'+esc(venue.b.name)+'室内图">室内图 ↗</button>':'';
   lastRoom=roomId;
   rows.push('<div class="taskLine"><button type="button" data-task="'+j+'" data-tone="'+(stop?.type||incoming||'-')+'" title="在平面图查看这一步"><i>'+pad(j+1)+'</i><span>'+esc(t.label)+'</span>'+(message?'<small>'+esc(message)+'</small>':'')+'</button>'+room+'</div>');
   for(const [index,v]of (s.stops||[]).entries()){
    if(v.i>t.i&&v.i<(s.tags[j+1]?.i??Infinity))rows.push('<div class="taskLine"><button type="button" data-rendezvous="'+index+'" data-tone="'+v.type+'"><i>'+(v.type==='save'?'存':'Ⅱ')+'</i><span>'+esc(v.place)+'</span></button></div>')
   }
  }
  $('taskSteps').innerHTML=rows.join('');
 }
 const watching=new Map();
 function notes(id,key){
  const content=$(id),wrap=content.closest('.readArea'),button=wrap.querySelector('.moreNotes');
  if(!watching.has(id)){
   const adjust=()=>{
    const body=content.querySelectorAll('.blurb>:nth-child(2)');
    const full=wrap.classList.contains('showAllNotes');
    if(!content.clientWidth||!content.clientHeight)return;
    const hide=!(full||content.scrollHeight>content.clientHeight+2||Array.from(body).some(s=>s.scrollHeight>s.clientHeight+2));
    if(button.hidden!==hide)button.hidden=hide
   };
   let frame=0;
   const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;adjust()})};
   // Revealing the read-more button changes the measured width. Defer that
   // write to the next paint instead of resizing an observer's own target.
   const observer=new ResizeObserver(schedule);observer.observe(content);watching.set(id,schedule);
   button.onclick=()=>{
    const expanded=wrap.classList.toggle('showAllNotes');
    button.textContent=expanded?'收起':'展开';button.setAttribute('aria-expanded',String(expanded));
    if(!expanded)content.scrollTop=0;adjust()
   }
  }
  if(wrap.dataset.noteKey!==key){
   wrap.dataset.noteKey=key;
   wrap.classList.remove('showAllNotes');content.scrollTop=0;
   button.textContent='展开';button.setAttribute('aria-expanded','false')
  }
  watching.get(id)()
 }
 function refresh(){
  navigation();
  const main=isRoute(),s=sheet();
  if(main){
   if(lastPage!==s)frameStep=-1;
   lastPage=s;taskList(s);rail.refresh(flatKey());
   const where=segments.length?RouteFlow.pose(segments,(segments.at(-1).start+segments.at(-1).len)*fraction):null;
   at(!fraction?0:where?.edge?.source||0,true);
   $('indexTitle').textContent='第 '+s.ch+' 章';
   $('indexTitle').parentElement.title='当前进度';
   $('back').title='上一章';$('forward').title='下一章'
  }else{
   lastPage=null;rail.hidePanel();
   $('back').title='上一处';$('forward').title='下一处'
  }
  $('back').setAttribute('aria-label',$('back').title);
  $('forward').setAttribute('aria-label',$('forward').title);
  $('back').textContent='‹';$('forward').textContent='›';
  document.body.dataset.context=main?'route':state.mode;
  panel.dataset.read=main?'route':'index';
  $('list').hidden=main;notes('brief',main?flatKey():state.mode)
 }
 function library(){
  const counts={};
  for(const p of D.points)if(allowed(p))counts[p.category]=(counts[p.category]||0)+1;
  const categories=[['memo','备忘录','memo'],['photo','奇怪照片','photo'],['glimpse','旧日回响','glimpse'],['quest','任务道具','quest'],['weapon','武器','chainsaw'],['save','存档点','save'],['enemy','敌人','lying']];
  const cards=categories.map(([cat,name,symbol])=>{
   const ico=D.field.icons?.[symbol]?.src||D.categoryImages[cat]||D.markers.save;
   const total=['memo','photo','glimpse'].includes(cat)?new Set(D.points.filter(p=>p.category===cat&&allowed(p)).map(p=>p.number||p.id)).size:null;
   return '<button type="button" data-catalog="'+cat+'"><span class="libSymbol"><img src="'+esc(ico)+'" alt=""></span><b>'+name+'</b><span>'+(total||'›')+'</span></button>'
  }).join('');
  openDialog('图鉴','<button type="button" data-catalog="atlas" id="openAtlas"><span><b>地图总览</b><small>按地点和楼层查看物资、敌人和收藏</small></span><em>↗</em></button><div class="libGrid">'+cards+'</div>');
  $('dialog').dataset.panel='library';
  $('content').querySelectorAll('[data-catalog]').forEach(b=>b.onclick=()=>{
   const key=b.dataset.catalog;const point=here();
   $('dialog').close();
   if(point){
    const [n,part]=point.split('-');FloorTour.leave(false);
    go(+n-1,+part||0)
   }
   if(key==='atlas'){MapIcons.openAtlas();return}
   if(Object.hasOwn(extras,key)){state.extra=key;mode('supply')}else mode(key)
  })
 }
 function field(key,title,choices,desc=''){
  return '<label class="prefRow"><span><b>'+title+'</b>'+(desc?'<small>'+desc+'</small>':'')+'</span><select data-pref="'+key+'" aria-label="'+title+'">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'" '+(String(state[key])===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 }
 function settings(){
  const game=field('ng','周目',{false:'普通首轮',true:'新游戏＋'},'新游戏＋增加电锯并切换对应的收集内容。')+
   field('combat','战斗难度',diffs,'调整已确认与难度相关的首领战补给。')+
   field('difficulty','谜题难度',diffs,'同步更新解谜答案与道具变体。');
  const view=field('style','界面字体',{smooth:'清晰黑体',song:'游戏宋体'})+
   field('color','纸图路线',{mint:'薄荷绿 / 蓝',red:'深红 / 蓝'})+
   field('hints','纸图标记',{on:'当前路段',full:'全部封锁与门锁',off:'关闭'},'显示门洞、存档和封锁。');
  const play=field('dwell','存档与巡逻提醒',{brief:'短暂停留',manual:'等我继续',notify:'仅提示'});
  const help='';
  openDialog('设置','<div class="prefGrid"><section><h3>游戏进度</h3>'+game+'</section><section><h3>地图与播放</h3>'+view+play+'</section></div>'+help+'<p class="prefFoot">设置会保存在这台设备上。<a href="REPORT.md" target="_blank">数据说明 ↗</a></p>');
  $('dialog').dataset.panel='prefs';
  for(const b of $('content').querySelectorAll('[data-pref]'))b.onchange=()=>{
   const k=b.dataset.pref,stored=state[k],value=['ng','goals'].includes(k)?b.value==='true':b.value;
   if(value===stored)return;
   state[k]=value;if(k==='ng')applyCampaign(value);persist();
   document.body.classList.toggle('song',state.style==='song');
   document.body.dataset.pen=state.color;
   const old=fraction,step=leg,where=here();
   if(where){window.WalkView.refreshSettings();navigation();return}
   if(isRoute()){
    const page=state.i,j=state.part,garage=!!garageMode;
    go(page,j,false,garage);
    if(step!=null)zoomLeg(step);else{fraction=old;RouteStops.seek();position();setPlay()}
   }else mode(state.mode)
  }
 }
 function answers(ch=selectedChapter(),end=false){
  if(end){
   openDialog('结局条件','<div class="answerBar"><button id="puzzleBack">‹ 回到解谜</button></div>'+D.endings.map(e=>'<article><h3>'+esc(e.name)+(e.ng?' · 新游戏＋':'')+'</h3><p>'+esc(e.notes)+'</p></article>').join(''));
   $('puzzleBack').onclick=()=>answers(ch)
  }else help(ch);
  $('dialog').dataset.panel='answers';
  if(!end){
   $('helpCh').onchange=e=>answers(e.target.value);
   $('ending').onclick=()=>answers(ch,true);
   if(here())for(const button of $('content').querySelectorAll('[data-scale]'))button.onclick=()=>{$('dialog').close();WalkView.visit(button.dataset.scale)}
  }
 }
 $('trailHome').onclick=()=>{
  if(here()){WalkView.showRail();return}
  if(isRoute()){rail.show();return}
  mode('route')
 };
 $('extra').onclick=library;$('more').onclick=()=>answers();
 $('taskSteps').onclick=e=>{
  const target=e.target.closest('button');if(!target)return;
  const d=target.dataset;
  if(d.visitRoom!==undefined){const venue=RoomNav.link(+d.visitRoom);if(venue)RoomGuide.enter(venue);return}
  if(d.rendezvous!==undefined){RouteStops.jump(state.i,state.part,+d.rendezvous);return}
  if(d.task!==undefined){zoomLeg(+d.task);at(sheet().tags[+d.task].i,true)}
 };
 $('dialog').addEventListener('click',e=>{
  if(e.target!==$('dialog'))return;const a=e.target.getBoundingClientRect();
  if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)e.target.close()
 });
 const smallScreen=matchMedia('(max-width:540px), (max-height:545px) and (orientation:landscape)');
 function adjust(){
  const zoom=document.querySelector('#paper .zoom');
  if(smallScreen.matches){
   zoom.append($('locate'),$('fit'))
  }else $('expand').before($('locate'),$('fit'))
 }
 smallScreen.addEventListener('change',adjust);adjust();
 refresh();
 return {at,refresh,settings,journey,navigation,library,answers,notes}
})();
