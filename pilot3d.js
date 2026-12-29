'use strict';
// These controls and two optional branches live entirely in the 3D readers.
window.AtlasPilot=(()=>{
 const survey={"floor":{"name":"绞刑台下层","block":"ExtraYardBelow","z":0,"base":[[[-872.0,1665.0,-872.0,1240.0,-978.0,1240.0,-978.0,-560.0,-875.0,-560.0,-875.0,-1160.0,-633.0,-1160.0,-644.2,-1216.8,-637.9,-1248.7,-619.9,-1275.7,-575.0,-1305.7,-575.0,-1572.0,-679.9,-1572.0,-679.9,-1603.0,-575.0,-1603.0,-575.0,-1633.0,625.0,-1633.0,625.0,-1216.6,636.2,-1160.0,925.0,-1160.0,925.0,-560.0,1040.0,-560.0,1040.0,940.0,925.0,940.0,928.0,1665.0]]],"wall":[[[-529.3,-1293.8,-529.3,-1493.0,-532.3,-1493.0,-532.3,-1572.0,-679.9,-1572.0,-679.9,-1603.0,-532.3,-1603.0,-532.3,-1633.0,-501.3,-1633.0,-501.3,-1603.0,-284.3,-1603.0,-287.5,-1619.1,-284.7,-1633.0,-123.7,-1633.0,-120.9,-1619.1,-124.1,-1603.0,-79.9,-1603.0,99.8,-1603.0,96.6,-1619.1,99.4,-1633.0,260.4,-1633.0,263.2,-1619.1,260.0,-1603.0,509.5,-1603.0,509.5,-1633.0,539.0,-1633.0,539.7,-1266.4,548.0,-1268.1,579.9,-1261.7,606.9,-1243.7,625.0,-1216.7,631.3,-1184.8,625.0,-1152.9,606.9,-1125.9,595.9,-1118.5,750.4,-897.8,893.1,-648.5,890.5,-647.0,893.4,-647.8,953.4,-424.1,990.2,-433.8,1022.1,-427.5,1040.0,-415.5,1040.0,-285.5,1022.1,-273.6,1008.0,-270.8,1008.0,-55.3,1022.1,-52.5,1040.0,-40.5,1040.0,89.5,1022.1,101.4,1013.3,103.2,1013.3,128.9,998.0,128.9,998.0,269.9,1013.3,269.9,1013.3,315.8,1022.1,317.5,1040.0,329.5,1040.0,459.5,1022.1,471.4,1008.0,474.2,1008.0,726.1,1032.0,721.3,1040.0,722.9,1040.0,870.9,1032.0,872.5,1003.1,866.7,978.5,850.3,962.2,825.9,895.0,1011.8,657.6,1520.9,686.2,1539.2,704.2,1566.2,710.6,1598.1,704.2,1630.0,686.2,1657.0,674.2,1665.0,580.4,1665.0,568.4,1657.0,550.3,1630.0,544.0,1598.1,547.8,1579.0,530.1,1579.0,530.1,1563.9,389.1,1563.9,389.1,1579.0,353.0,1579.0,351.2,1588.0,333.2,1615.0,306.2,1633.0,274.3,1639.4,242.4,1633.0,215.4,1615.0,197.3,1588.0,195.5,1578.9,-34.2,1578.9,-29.4,1603.1,-35.8,1635.0,-58.3,1665.0,-167.1,1665.0,-189.7,1635.0,-196.0,1603.1,-193.4,1590.0,-216.9,1590.0,-216.9,1568.9,-357.9,1568.9,-357.9,1590.0,-388.2,1590.0,-406.8,1620.0,-433.8,1638.0,-465.7,1644.4,-497.6,1638.0,-524.6,1620.0,-542.7,1593.0,-549.0,1561.1,-542.7,1529.2,-524.6,1502.2,-513.6,1494.9,-662.4,1282.3,-810.8,1024.8,-808.2,1023.3,-811.1,1024.1,-853.2,866.9,-858.4,870.4,-890.2,876.7,-922.1,870.4,-949.1,852.3,-967.2,825.3,-973.5,793.4,-967.2,761.5,-949.1,734.5,-942.0,729.8,-942.0,702.1,-926.0,702.1,-926.0,561.1,-942.0,561.1,-942.0,549.0,-950.1,547.4,-978.0,528.0,-978.0,412.8,-950.1,393.5,-936.0,390.7,-936.0,146.9,-960.2,151.7,-978.0,148.2,-978.0,-11.3,-960.2,-14.9,-942.0,-11.2,-942.0,-29.9,-926.0,-29.9,-926.0,-170.9,-942.0,-170.9,-942.0,-206.0,-950.1,-207.6,-978.0,-227.0,-978.0,-342.2,-950.1,-361.5,-918.2,-367.9,-910.2,-366.3,-868.8,-480.1,-978.0,-480.1,-978.0,-490.1,-865.1,-490.1,-812.7,-635.5,-578.8,-1137.1,-592.8,-1139.9,-619.9,-1157.9,-637.9,-1184.9,-644.2,-1216.8,-637.9,-1248.7,-619.9,-1275.7,-592.8,-1293.7,-561.0,-1300.1],[-406.8,1502.2,-388.8,1529.2,-383.4,1556.0,-357.9,1556.0,-357.9,1558.9,-216.9,1558.9,-216.9,1556.0,-179.5,1556.0,-171.6,1544.2,-144.6,1526.2,-112.7,1519.8,-80.8,1526.2,-51.4,1547.9,192.6,1547.9,197.3,1524.2,215.4,1497.2,242.4,1479.2,274.3,1472.8,306.2,1479.2,333.2,1497.2,351.2,1524.2,355.4,1545.0,389.1,1545.0,389.1,1553.9,530.1,1553.9,530.1,1545.0,564.5,1545.0,568.4,1539.2,595.4,1521.2,626.1,1515.1,864.3,1004.2,966.9,722.5,977.0,726.2,977.0,475.1,958.4,471.4,931.4,453.4,913.3,426.3,907.0,394.5,913.3,362.6,931.4,335.6,958.4,317.5,979.3,313.4,979.3,269.9,988.0,269.9,988.0,128.9,979.3,128.9,979.3,105.6,958.4,101.4,931.4,83.4,913.3,56.3,907.0,24.5,913.3,-7.4,931.4,-34.4,958.4,-52.5,977.0,-56.2,977.0,-269.9,958.4,-273.6,931.4,-291.6,913.3,-318.7,907.0,-350.5,913.3,-382.4,927.0,-402.9,864.5,-636.1,716.9,-891.6,567.3,-1105.4,548.0,-1101.5,516.2,-1107.9,489.1,-1125.9,471.1,-1152.9,467.6,-1170.5,434.7,-1170.5,434.7,-1182.6,293.6,-1182.6,293.6,-1170.5,257.9,-1170.5,238.8,-1138.2,211.8,-1120.1,179.9,-1113.8,148.0,-1120.1,121.0,-1138.2,103.0,-1165.2,99.2,-1184.2,40.0,-1185.8,40.0,-1204.1,98.1,-1204.7,103.0,-1229.0,121.0,-1256.0,148.0,-1274.0,179.9,-1280.4,211.8,-1274.0,238.8,-1256.0,256.9,-1229.0,261.7,-1204.5,293.6,-1204.5,293.6,-1192.6,434.7,-1192.6,434.7,-1204.5,468.7,-1204.5,471.1,-1216.7,489.1,-1243.7,508.7,-1256.8,509.5,-1572.0,246.7,-1572.0,238.8,-1560.2,211.8,-1542.2,179.9,-1535.8,148.0,-1542.2,121.0,-1560.2,113.2,-1572.0,-137.4,-1572.0,-145.3,-1560.2,-172.3,-1542.2,-204.2,-1535.8,-236.1,-1542.2,-263.1,-1560.2,-271.0,-1572.0,-501.3,-1572.0,-501.3,-1493.0,-504.3,-1493.0,-504.3,-1277.2,-484.0,-1248.7,-477.7,-1216.8,-480.1,-1204.5,-466.3,-1204.5,-466.3,-1187.6,-325.2,-1187.6,-325.2,-1204.5,-302.0,-1204.5,-302.8,-1217.1,-292.3,-1247.8,-270.8,-1272.2,-241.6,-1286.5,-209.2,-1288.6,-178.5,-1278.0,-145.3,-1256.0,-127.3,-1229.0,-122.3,-1204.0,-80.0,-1204.0,-79.9,-1194.0,-79.9,-1204.1,-41.6,-1204.1,-41.6,-1185.8,-123.5,-1184.0,-127.3,-1165.2,-145.3,-1138.2,-172.3,-1120.1,-204.2,-1113.8,-236.1,-1120.1,-262.1,-1134.0,-286.5,-1155.5,-293.8,-1170.5,-325.2,-1170.5,-325.2,-1177.6,-466.3,-1177.6,-466.3,-1170.5,-493.7,-1170.5,-502.1,-1157.9,-529.1,-1139.9,-544.7,-1136.8,-782.0,-627.9,-880.4,-357.5,-859.4,-343.5,-841.3,-316.5,-835.0,-284.6,-841.3,-252.7,-859.4,-225.7,-886.4,-207.6,-908.0,-203.3,-908.0,-170.9,-916.0,-170.9,-916.0,-29.9,-908.0,-29.9,-908.0,5.1,-901.4,9.5,-883.3,36.5,-877.0,68.4,-883.3,100.3,-905.0,129.7,-905.0,389.8,-886.4,393.5,-859.4,411.5,-841.3,438.5,-835.0,470.4,-841.3,502.3,-859.4,529.3,-886.4,547.4,-908.0,551.7,-908.0,561.1,-916.0,561.1,-916.0,702.1,-908.0,702.1,-908.0,713.7,-890.2,710.1,-858.4,716.5,-831.4,734.5,-813.3,761.5,-807.0,793.4,-813.3,825.3,-826.9,845.6,-782.1,1012.4,-634.6,1268.0,-485.0,1481.7,-465.7,1477.8,-433.8,1484.2]],[[-978.0,984.9,-846.2,984.9,-846.2,1009.9,-978.0,1009.9]],[[-816.2,1665.0,-826.2,1665.0,-826.2,1328.2,-816.2,1328.2]],[[-515.3,-169.9,-515.3,-323.2,-373.3,-323.2,-373.3,-169.9]],[[-15.3,176.8,126.7,176.8,126.7,330.1,-15.3,330.1]],[[-515.3,676.8,-373.3,676.8,-373.3,830.1,-515.3,830.1]],[[484.7,-169.9,484.7,-323.2,626.7,-323.2,626.7,-169.9]],[[484.7,676.8,626.7,676.8,626.7,830.1,484.7,830.1]],[[898.8,1665.0,898.8,1519.9,923.8,1519.9,923.8,1665.0]]],"prop":[[[-93.5,-1566.7,-93.5,-1571.2,64.7,-1571.2,64.7,-1566.7]],[[-503.3,-1479.4,-498.7,-1479.4,-498.7,-1321.2,-503.3,-1321.2]],[[-337.0,-1288.1,-401.0,-1288.1,-401.0,-1291.9,-337.0,-1291.9]],[[87.2,-1204.7,87.2,-1203.8,60.6,-1204.1]],[[-49.4,-1183.9,-45.3,-1144.4,-90.2,-1141.1,-94.3,-1180.5]]],"doors":[[0.0,-1212.0,0,73,"缝"]],"steps":[[[-429.9,1324.1,-430.7,1239.6,-297.2,1239.6,-296.4,1324.1]],[[-296.3,1239.6,-162.8,1239.6,-162.6,1267.4,-162.6,1239.6,100.9,1239.6,101.7,1324.1,-161.7,1324.1,-162.1,1268.4,-162.0,1324.1,-295.5,1324.1]],[[-652.8,1239.6,-433.1,1239.6,-431.8,1324.1,-651.4,1324.1]],[[642.4,1239.6,775.9,1239.6,776.7,1324.1,643.3,1324.1]],[[102.4,1239.6,235.9,1239.6,236.7,1324.1,103.3,1324.1]],[[372.4,1239.6,505.9,1239.6,506.7,1324.1,373.3,1324.1]],[[507.4,1239.6,640.9,1239.6,641.7,1324.1,508.3,1324.1]]],"bridge":[],"bounds":[-978.0,-1633.0,1040.0,1665.0],"actors":[["0bb166610a8948b0b8a9",0,-386.0,1360.0,0,-90.0,"down","南侧偏西",-90.0,0,0,"nurseOwDown"],["1f1efa6fdc6c1a9363f8",0,656.0,-269.0,0,115.0,"down","中段偏东",115.0,0,0,"lfOwDown"],["2388a3a003cf32311eba",0,558.0,1360.0,0,-90.0,"down","南侧偏东",-90.0,0,0,"nurseOwDown"],["3b0f06431b0c5d78579e",0,734.69,-557.97,0,85.0,"down","北侧偏东",85.0,0,0,"dollDown"],["4c491c46dd14ab96a33b",0,-322.0,448.0,0,55.0,"down","中段偏西",55.0,0,0,"lfOwDown"],["6b7d4ccfc2a9778709ca",0,259.0,-700.0,0,90.0,"down","北侧",90.0,0,0,"nurseOw2Down"],["6d3712345e79038f1bb5",0,-571.0,-611.0,0,85.0,"down","北侧偏西",85.0,0,0,"lfOwDown"],["9457238f2b0cb431c775",0,-712.0,994.0,0,0,"down","南侧偏西",0,0,0,"lfOwDown"],["9f26971a2920c4ba1a2d",0,224.0,955.0,0,90.0,"down","南侧",90.0,0,0,"lfOwDown"],["af52507fb68b8e4d8edb",0,640.0,1194.0,0,100.0,"down","南侧偏东",100.0,0,0,"lfOwDown"],["b28cd91be39fcf498867",0,-205.31,1018.03,0,85.0,"down","南侧",85.0,0,0,"dollDown"],["c6836fb75984cdb802bf",0,-141.0,-708.0,0,90.0,"down","北侧",90.0,0,0,"nurseOw2Down"],["e5406086748709eb8a56",0,-70.31,-86.97,0,85.0,"down","中段",85.0,0,0,"dollDown"]],"pins":[[1446,117.0,1518.0,18,"南边台阶"],[1447,956.0,-145.0,44,"东墙"]],"labels":[[-791.0,613.0,"西侧落点"],[357.0,722.0,"东侧落点"],[-369.0,-1290.0,"返程梯"],[0.0,-1212.0,"中缝"]]},"variants":[{"key":"87-g1","branch":4,"yard":true,"mid":"ExtraYardBelow","name":"选错绳 · 西侧落点 → 爬梯返回","ch":"09","tip":"随机落在东侧或西侧。绕开中央障碍，从北墙中央的窄缝挤进后廊，向西爬梯返回。","risk":"随机抽取，13 处候选合计至多 8 个。点位为配置位置，起身后会移动。","path":[[-79.10000000000001,61.300000000000004,"-"],[-41.0,28.5,"-"],[-26.0,0.0,"-"],[0.0,-22.5,"-"],[0.0,-92.7,"-"],[0.0,-112.7,"-"],[0.0,-121.2,"~"],[0.0,-127.5,"~"],[0.0,-139.8,"-"],[-36.9,-139.8,"-"],[-36.9,-133.9,"-"]],"ix":[0,1,2,3,4,5,6,7,8,9,10],"nodes":[[-791.0,613.0,0],[-410.0,285.0,0],[-260.0,0.0,0],[0.0,-225.0,0],[0.0,-927.0,0],[0.0,-1127.0,0],[0.0,-1212.0,0],[0.0,-1275.0,0],[0.0,-1398.0,0],[-369.0,-1398.0,0],[-369.0,-1339.0,0]],"tags":[{"i":0,"label":"西侧落点","note":"拉错绳才会落下。先分清落在中央障碍的哪侧，别站在落点等怪物起身。"},{"i":1,"label":"从西边绕开障碍","note":"绕过中间的障碍，朝北侧两座柱子之间移动。"},{"i":3,"label":"向北穿过柱间","note":"北面三个拱口走中间，先避开倒地的怪物。"},{"i":6,"label":"侧身挤过中缝","note":"从正中的窄缝挤过去，左右两边的拱门均不通。"},{"i":9,"label":"向西找梯子","note":"进入窄廊后向左转，贴近南墙的梯子。"},{"i":10,"label":"爬梯回绞刑架","note":"沿梯爬上去，从门内侧返回庭院。重新读诗，换一根绳。"}],"clearance":[36,36,36,36,36,26,26,36,36,36],"link":"ladder","foes":[["0bb166610a8948b0b8a9",0,0.0,[]],["2388a3a003cf32311eba",0,0.07692,[]],["af52507fb68b8e4d8edb",0,0.15385,[]],["b28cd91be39fcf498867",0,0.23077,[]],["9457238f2b0cb431c775",0,0.30769,[]],["9f26971a2920c4ba1a2d",0,0.38462,[]],["4c491c46dd14ab96a33b",0,0.46154,[]],["e5406086748709eb8a56",0,0.53846,[]],["1f1efa6fdc6c1a9363f8",0,0.61538,[]],["3b0f06431b0c5d78579e",0,0.69231,[]],["6d3712345e79038f1bb5",0,0.76923,[]],["6b7d4ccfc2a9778709ca",0,0.84615,[]],["c6836fb75984cdb802bf",0,0.92308,[]]],"gates":[{"at":[0.0,-121.2],"distance":0.82,"action":"侧身挤过窄缝","kind":"squeeze"}]},{"key":"87-g2","branch":5,"yard":true,"mid":"ExtraYardBelow","name":"选错绳 · 东侧落点 → 爬梯返回","ch":"09","tip":"随机落在东侧或西侧。绕开中央障碍，从北墙中央的窄缝挤进后廊，向西爬梯返回。","risk":"随机抽取，13 处候选合计至多 8 个。点位为配置位置，起身后会移动。","path":[[35.7,72.2,"-"],[36.1,27.700000000000003,"-"],[30.700000000000003,-0.2,"-"],[0.0,-22.5,"-"],[0.0,-92.7,"-"],[0.0,-112.7,"-"],[0.0,-121.2,"~"],[0.0,-127.5,"~"],[0.0,-139.8,"-"],[-36.9,-139.8,"-"],[-36.9,-133.9,"-"]],"ix":[0,1,2,3,4,5,6,7,8,9,10],"nodes":[[357.0,722.0,0],[361.0,277.0,0],[307.0,-2.0,0],[0.0,-225.0,0],[0.0,-927.0,0],[0.0,-1127.0,0],[0.0,-1212.0,0],[0.0,-1275.0,0],[0.0,-1398.0,0],[-369.0,-1398.0,0],[-369.0,-1339.0,0]],"tags":[{"i":0,"label":"东侧落点","note":"拉错绳才会落下。先分清落在中央障碍的哪侧，别站在落点等怪物起身。"},{"i":1,"label":"从东边绕开障碍","note":"绕过中间的障碍，朝北侧两座柱子之间移动。"},{"i":3,"label":"向北穿过柱间","note":"北面三个拱口走中间，先避开倒地的怪物。"},{"i":6,"label":"侧身挤过中缝","note":"从正中的窄缝挤过去，左右两边的拱门均不通。"},{"i":9,"label":"向西找梯子","note":"进入窄廊后向左转，贴近南墙的梯子。"},{"i":10,"label":"爬梯回绞刑架","note":"沿梯爬上去，从门内侧返回庭院。重新读诗，换一根绳。"}],"clearance":[36,36,36,36,36,26,26,36,36,36],"link":"ladder","foes":[["0bb166610a8948b0b8a9",0,0.0,[]],["2388a3a003cf32311eba",0,0.07692,[]],["af52507fb68b8e4d8edb",0,0.15385,[]],["b28cd91be39fcf498867",0,0.23077,[]],["9457238f2b0cb431c775",0,0.30769,[]],["9f26971a2920c4ba1a2d",0,0.38462,[]],["4c491c46dd14ab96a33b",0,0.46154,[]],["e5406086748709eb8a56",0,0.53846,[]],["1f1efa6fdc6c1a9363f8",0,0.61538,[]],["3b0f06431b0c5d78579e",0,0.69231,[]],["6d3712345e79038f1bb5",0,0.76923,[]],["6b7d4ccfc2a9778709ca",0,0.84615,[]],["c6836fb75984cdb802bf",0,0.92308,[]]],"gates":[{"at":[0.0,-121.2],"distance":0.82,"action":"侧身挤过窄缝","kind":"squeeze"}]}],"entries":{"0bb166610a8948b0b8a9":{"id":20100,"uid":"0bb166610a8948b0b8a9","type":"nurse","name":"护士","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。","styles":["nurseOw","nurseOw2"],"example":"nurseOw"},"1f1efa6fdc6c1a9363f8":{"id":20101,"uid":"1f1efa6fdc6c1a9363f8","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"2388a3a003cf32311eba":{"id":20102,"uid":"2388a3a003cf32311eba","type":"nurse","name":"护士","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。","styles":["nurseOw","nurseOw2"],"example":"nurseOw"},"3b0f06431b0c5d78579e":{"id":20103,"uid":"3b0f06431b0c5d78579e","type":"mannequin","name":"人偶","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"4c491c46dd14ab96a33b":{"id":20104,"uid":"4c491c46dd14ab96a33b","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"6b7d4ccfc2a9778709ca":{"id":20105,"uid":"6b7d4ccfc2a9778709ca","type":"nurse","name":"护士","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。","styles":["nurseOw","nurseOw2"],"example":"nurseOw2"},"6d3712345e79038f1bb5":{"id":20106,"uid":"6d3712345e79038f1bb5","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"9457238f2b0cb431c775":{"id":20107,"uid":"9457238f2b0cb431c775","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"9f26971a2920c4ba1a2d":{"id":20108,"uid":"9f26971a2920c4ba1a2d","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"af52507fb68b8e4d8edb":{"id":20109,"uid":"af52507fb68b8e4d8edb","type":"lying","name":"卧躯","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"b28cd91be39fcf498867":{"id":20110,"uid":"b28cd91be39fcf498867","type":"mannequin","name":"人偶","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"c6836fb75984cdb802bf":{"id":20111,"uid":"c6836fb75984cdb802bf","type":"nurse","name":"护士","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。","styles":["nurseOw","nurseOw2"],"example":"nurseOw2"},"e5406086748709eb8a56":{"id":20112,"uid":"e5406086748709eb8a56","type":"mannequin","name":"人偶","manual":true,"rising":true,"random":true,"pts":[],"timing":"选错绳时才抽取。13 个候选点合计最多选 8 个。"},"beb52e605815a01d56d6":{"uid":"beb52e605815a01d56d6","id":20113,"type":"pyramid","name":"三角头","pts":[],"manual":true,"timing":"关卡在过场前调用持矛三角头。这里标出初始配置，追逐中会移动。外观借用持矛待机姿态。"}},"chaser":["beb52e605815a01d56d6",0,-1718.7,1764.9,0,0.0,"floor","长梯底侧",0.0,0,0,"spearA"],"detour":{"68":{"nodes":[[1929,1179,0],[2052,1179,0],[2052,1638,0],[2052,2014,0],[376,2014,0],[376,1550,0],[-904,1550,0],[-904,1707,0],[-904,1931,0],[-1058,2100,0],[-965,1981,0],[-735,1981,0],[-375,1981,0],[-208,1981,0],[-240,1797,0],[-208,1550,0],[376,1550,0],[376,2148,0],[376,2557,0],[376,2715,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,15,16,17,18,19],"clearance":[58,56,58,46,73,73,53,53,70,73,30,30,55,26,13,73,69,69,49],"note":"从北侧进办公室，走到桌子的东侧拿钥匙。退回北侧通道，从东门出去。","infoAt":9},"64":{"nodes":[[-815,297,0],[-815,154,0],[-1398,154,0],[-1398,-637,0],[-1234,-637,0],[-863,-637,0],[-863,-173,0],[-406,-173,0],[325,-173,0],[325,652,0],[173,652,0],[-121,652,0],[-121,996,0],[-121,1322,0],[-276,1322,0],[-276,1752,0],[-276,2008,0],[-234,2066,0],[-48,2066,0],[-19,2030,0],[-19,1788,0],[39,1724,0],[173,1724,0],[344,1752,0],[344,2370,0],[777,2370,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,22,23,24,25],"clearance":[49,48,48,73,73,30,29,11,73,18,18,73,73,73,73,73,73,73,73,73,73,56,52,56,56],"note":"进储藏室后先南下，绕过中间一排货架的南端。贴货架东侧向北，再从东门去锅炉房。只有一只匍匐卧躯。","infoAt":15},"61":{"nodes":[[132,-419,0],[340,-419,0],[343,-319,0],[289,-265,0],[289,-163,0],[343,-109,0],[340,134,0],[2065,134,0],[2065,1598,0],[689,1598,0],[689,1412,0],[689,1170,0],[702,1078,0],[748,1038,0],[892,1038,0],[956,1005,0],[956,576,0],[1205,576,0],[1205,355,0],[1205,530,0],[673,530,0],[649,455,0],[1205,401,0],[1205,134,0],[1556,134,0],[1628,-32,0],[1628,-281,0],[1493,-281,0],[1283,-282,0],[1224,-335,0],[1224,-569,0],[1288,-641,0],[1493,-640,0],[2214,-640,0],[2412,-668,0],[2412,-152,0],[2574,-152,0],[2574,170,0],[2223,180,0],[2065,180,0],[2065,1608,0],[376,1608,0],[376,1810,0],[373,2081,0],[475,2183,0],[475,2273,0],[439,2309,0],[367,2309,0],[355,2297,0]],"ix":[0,1,6,7,8,9,10,11,15,16,17,18,19,20,21,22,23,24,25,26,27,32,33,34,35,36,37,38,39,40,41,42,48],"clearance":[73,48,24,27,25,49,73,73,50,30,30,73,73,69,73,73,73,44,44,73,18,15,36,73,31,34,62,73,73,73,73,73,34,34,66,66,27,36,37,73,43,73,73,5,10,8,28,19],"note":"过淋浴房隔墙的北端，再向北去 L2。翻进 L3 后沿病床西侧空地绕行，过床头再向东，避开床和小桌。","infoAt":21},"74":{"nodes":[[-4783,694,0],[-3594,694,0],[-2682,694,0],[-2405,579,0],[-2161,579,0],[-2161,359,0],[-2161,579,0],[-2405,579,0],[-2682,653,0],[-2682,-66,0],[-2568,-66,0],[-2584,-344,0],[-2584,-818,0],[-3366,-818,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,13],"clearance":[56,14,62,62,73,73,62,62,73,73,73,70,50],"note":"走武器库门洞的北半边，避开南侧玻璃柜。取地图后向北存档。","infoAt":3},"78":{"nodes":[[-2682,1356,0],[-2682,653,0],[-2405,579,0],[-2112,579,0],[-2112,784,0],[-2112,579,0],[-2161,579,0],[-2161,359,0],[-2161,579,0],[-2405,579,0],[-2682,653,0],[-2682,32,0],[-2112,32,0],[812,32,0],[812,-1260,0],[2448,-1260,0],[2628,-1260,0],[2628,-1619,0],[2628,-1260,0],[3947,-1211,0],[2628,-1260,0],[2448,-1260,0],[812,-1260,0],[812,32,0],[-1643,32,0],[-1643,401,0],[-1643,604,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26],"clearance":[38,62,62,66,66,73,73,73,62,62,73,72,72,73,72,70,73,73,73,73,70,72,73,73,12,73],"note":"从门洞北半边进武器库，在玻璃柜北侧转弯，取步枪后回存档点。","infoAt":2},"77":{"nodes":[[-125,4722,0],[-313,4699,0],[-502,4722,0],[-714,4722,0],[-891,4722,0],[-891,4116,0],[-891,3557,0],[-1068,3557,0],[-1685,3557,0],[-1814,3557,0],[-1852,3118,0],[-1852,2675,0],[-2661,2675,0],[-2813,2675,0],[-2661,2675,0],[-2661,2521,0],[-2661,1998,0],[-2643,1356,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17],"clearance":[21,24,73,73,73,73,73,34,34,73,73,73,23,23,50,28,34],"note":"从 E10 北侧的缺口挤入，贴柜子西侧绕过去。","infoAt":10},"99":{"nodes":[[1770,1429,0],[2120,1413,0],[2120,-771,0],[1820,-771,0],[1737,-852,0],[1496,-852,0],[1415,-771,0],[690,-771,0],[561,-771,0],[561,-461,0],[655,-462,0],[561,-461,0],[561,-771,0],[690,-771,0],[1415,-771,0],[1496,-852,0],[1737,-852,0],[1820,-771,0],[2120,-771,0],[2120,1413,0],[1770,1429,0]],"ix":[0,1,2,7,8,9,10,11,12,13,18,19,20],"clearance":[48,52,73,69,69,69,51,37,66,16,16,66,37,51,69,69,69,73,52,48],"note":"长廊向西时从木桌北侧绕过。取钢丝钳后沿木桌的同一侧折返。","infoAt":3},"19":{"nodes":[[3610,2626,0],[3596,2902,0],[3370,2902,0],[3270,2890,0],[3236,2825,0],[3182,2825,0],[2902,2825,0],[2776,2803,0],[2734,2761,0],[2740,2719,0],[2463,2347,0],[2463,1750,0],[2463,1641,0],[2050,1641,0],[2050,1073,0],[2263,825,0]],"ix":[0,2,5,6,9,10,11,12,13,14,15],"clearance":[73,60,73,48,38,27,30,15,18,18,41,41,59,28,73],"note":"装上把手后靠南绕开桌椅，回到西墙柜子旁。","infoAt":0},"21":{"nodes":[[910,-2311,0],[910,-1411,0],[2244,-1415,0],[2244,-1549,0],[2244,-1913,0],[2929,-1913,0],[3405,-1913,0],[3405,-1581,0],[3405,-1422,0],[3405,-1329,0],[3318,-607,0],[2910,-607,0],[2910,-201,0],[2825,-288,0],[2274,-288,0],[2258,-364,0],[2132,-568,0],[1480,-864,0],[1353,-794,0],[1365,-728,0],[1184,-546,0],[1260,-918,0],[1260,-1329,0],[1260,-1415,0],[910,-1411,0],[910,-2311,0]],"ix":[0,1,2,3,4,5,6,7,8,9,10,11,12,14,16,17,19,20,21,22,23,24,25],"clearance":[43,37,30,21,21,36,37,34,30,28,34,37,51,51,48,37,14,9,16,16,23,37,37,39,43],"note":"沿阳台靠墙的一侧走，绕开花盆，从开口进入 312 室。","infoAt":12}}};
 const additions=survey.entries;
 const processed=new WeakMap();
 function decorate(original){
  if(processed.has(original))return processed.get(original);
  const sections=original.sections.map(s=>{
   const v=survey.detour[s.key];if(!v)return s;
   return {...s,nodes:v.nodes,ix:v.ix,clearance:v.clearance}
  });
  const input={...original,sections};
  if(input.floors.Scene_ChaseRun){
   const floor=input.floors.Scene_ChaseRun;
   const copy={...input,floors:{...input.floors,Scene_ChaseRun:{...floor,actors:[...floor.actors,survey.chaser]}}};
   processed.set(original,copy);return copy
  }
  if(!input.floors.Toluca_Prison_OW_1F_Main){processed.set(original,input);return input}
  const copy={...input,floors:{...input.floors,ExtraYardBelow:survey.floor},sections:input.sections.concat(survey.variants)};
  processed.set(original,copy);return copy
 }
 function page(key,p){
  const detour=survey.detour[key];
  if(detour)return {...p,tags:p.tags.map(t=>t.i===detour.infoAt?{...t,note:detour.note}:t)};
  if(key!=='67-3')return p;
  const u=survey.chaser[0],start=p.tags.find(q=>q.label==='触发追逐').i;
  return {...p,foes:[[u,0,.68,[]]],foeMode:'story',foeSections:[
   {start:0,title:'楼梯段',hint:'过场前还没有追逐。',ids:[]},
   {start,title:'开始追逐',hint:'起点在长梯底侧。沿途只有这一只三角头。',ids:[u]}],
   foeNotes:{[u]:survey.entries[u].timing}}
 }
 const paths={
  scene:'M3 7l9-5 9 5v10l-9 5-9-5V7zm0 0 9 5 9-5M12 12v10',
  plan:'M4 4h16v16H4zM4 11h7V4m9 11h-6v5',
  help:'M9 9a3.2 3.2 0 1 1 5 2.7c-1.6 1.1-2 1.3-2 3M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  copy:'M9 15a5 5 0 0 0 7.5.5l4-4a5 5 0 0 0-7-7L11 6m2 12-2 1.7a5 5 0 0 1-7-7l4-4A5 5 0 0 1 15 9',
  rotate:'M11 5C5 5 2 8 2 12s3 7 10 7c5 0 10-3 10-7 0-2-1-3-3-5m-4-2-4-3m4 3-4 4',
  pan:'M3 12h18M12 3v18M8.8 6.2 12 3l3.2 3.2m-6.4 11.6L12 21l3.2-3.2M6.2 8.8 3 12l3.2 3.2m11.6-6.4L21 12l-3.2 3.2',
  top:'M2 12 12 5l10 7-10 7-10-7Zm10-3v6M9 12h6',
  north:'M12 2l7 19-7-4-7 4zM12 3v14',
  here:'M12 1.5v4m0 13v4M1.5 12h4m13 0h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  follow:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4m4-4 10-4-4 10-1-5z',
  panels:'M3 4h18v16H3zM15 4v16m-5-11-3 3 3 3',
  floor:'m2 7 10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  arrow:'m5 5 7 6.5L5 18m7-13 7 6.5-7 6.5',
  share:'M9 10l6-4m-6 8 6 4M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0m12-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
 };
 const icon=k=>'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
 const $=id=>document.getElementById(id);
 const button=(cmd,title,hint,pic=cmd)=>'<button type="button" data-ctl="'+cmd+'" title="'+hint+'" aria-label="'+hint+'">'+(paths[pic]?icon(pic):'')+'<span>'+title+'</span></button>';
 const select=(k,label,options)=>'<label class="sceneChoice" data-kind="'+k+'"><span>'+label+'</span><select aria-label="'+label+'" data-set="'+k+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
 function mount(root,host){
  const city=root.id==='building',pre=city?'model':'walk',id=s=>$(pre+s);
  const grid=root.querySelector(city?'.modelGrid':'.walkGrid'),stage=city?$('buildingScene'):$('walkScene');
  const tool=root.querySelector(city?'.modelDock':'.walkTools'),head=root.querySelector(city?'.modelTopActions':'.walkActions');
  const row=document.createElement('div');row.className='pilotBar';row.setAttribute('role','group');row.setAttribute('aria-label','场景显示与辅助');
  const made=[],put=(where,at,s)=>{
   const element=document.createElement('template');element.innerHTML=s;
   const html=element.content;made.push(...html.children);where[at](html)
  };
  row.innerHTML='<div class="sceneTabs" role="group" aria-label="建筑样式">'+
    button('scene','立体场景','显示门窗、楼梯、家具和街景的立体布局')+button('plan','轮廓','隐藏细部，查看墙体和通路轮廓')+'</div>'+
    select('height','墙高',[[1,'自动'],[.42,'低墙'],[1.35,'原高'],[0,'贴地']])+
    select('light','光线',[[1,'标准'],[1.19,'明亮'],[.87,'柔暗']])+
    '<span class="pilotStatus" role="status"></span><div class="pilotLayers"></div>';
  grid.before(row);made.push(row);
  put(head.firstElementChild,'before','<div class="pilotLinks">'+button('guide','操作','查看 3D 操作说明','help')+button('share','分享','复制当前 3D 位置链接')+'</div>');
  const pan=id('Pan'),top=id('Top');
  put(pan,'before',button('rotate','旋转','拖动旋转视角'));
  pan.innerHTML=icon('pan')+'<span>平移</span>';pan.title='拖动移动视野';
  top.innerHTML=icon('top')+'<span>俯视</span>';top.title='切换正上方视角';
  put(top,'after',button('north','朝北','地图上方朝北，保留当前缩放')+
    button('here','定位','定位到当前行走位置')+button('follow','跟随','随播放和进度条移动镜头'));
  const zoom=root.querySelector(city?'.modelTools':'.walkZoom');
  put(zoom,'append',button('panels','收起','收起步骤栏，扩大地图'));
  if(!city)put(row.querySelector('.sceneTabs'),'before','<label class="pilotFloor">'+icon('floor')+'<b>楼层</b><select id="walkLevel" aria-label="切换楼层或区域"></select></label>');
  put(id('Next'),'after','<span class="playIndex" aria-label="当前行程"></span>');
  const moved=[!city&&$('walkNames'),id('Belt'),tool.querySelector('.motionToggle')].filter(Boolean);
  const layer=row.querySelector('.pilotLayers');
  for(const el of moved)layer.append(el);
  const floorGroup=city?$('buildingLevels'):null;
  if(city)row.insertBefore(floorGroup,layer);
  const key=cmd=>root.querySelector('[data-ctl="'+cmd+'"]');
  const status=row.querySelector('.pilotStatus');
  const scenePrefs=SceneAtlas.pref;
  let seen='',timer=0,popup=null,auto=false,surface='',props=0;
  const message=document.createElement('div');message.className='pilotNotice';message.setAttribute('role','status');message.hidden=true;
  stage.parentNode.append(message);made.push(message);
  function notice(text,ms=2100){
   clearTimeout(timer);message.hidden=false;message.textContent=text;
   timer=setTimeout(()=>{message.hidden=true},ms)
  }
  function pressed(el,on){
   if(el?.getAttribute('aria-pressed')!==String(on))el?.setAttribute('aria-pressed',String(on))
  }
  function statusChange(s,n,why){
   surface=s;props=n;row.dataset.scene=s;
   pressed(key('scene'),scenePrefs.mode==='scene');pressed(key('plan'),scenePrefs.mode==='plan');
   row.querySelectorAll('select[data-set]').forEach(e=>{e.value=String(scenePrefs[e.dataset.set]);e.disabled=s==='plan'||s==='failed'});
   const area=stage.dataset.finish==='area',diagram=stage.dataset.finish==='diagram';
   const site=stage.dataset.routeKind==='site';
   const text=s==='failed'?'暂用轮廓 · 重试':s==='loading'?(+stage.dataset.totalParts>1?'加载 '+stage.dataset.readyParts+'/'+stage.dataset.totalParts:'正在载入布局'):s==='plan'?'通路轮廓':area?'连接示意':diagram?'航向示意':stage.dataset.finish==='street'?'南谷全景':site||stage.dataset.finish==='room'?'局部剖面':'关卡剖面';
   key('scene').querySelector('span').textContent=s==='failed'?'重新载入':'立体场景';
   status.textContent=text;
   if(s==='failed'){
    status.replaceChildren();const retry=document.createElement('button');
    retry.type='button';retry.onclick=()=>host.retry();retry.textContent=text;status.append(retry);
    notice((why||'3D 资源不可用')+'，可点「重新载入」重试')
   }
   status.title=s==='scene'?(area?'本段按楼梯与进出口关系示意。':diagram?'按对岸灯光辨认航向。':n?'当前显示 '+n+' 个场景构件。部分形状已按导览比例简化。':'按关卡空间关系绘制的剖面。'):text
  }
  function follow(on,move=false){
   auto=!!on;pressed(key('follow'),auto);
   stage.dataset.follow=String(auto);
   if(move)host.track(auto)
  }
  function sync(isPan,isTop,yaw){
   pressed(key('rotate'),!isPan);pressed(pan,isPan);pressed(top,isTop);
   stage.dataset.dragMode=isPan?'pan':'rotate';
   const north=key('north');north.querySelector('svg').style.transform='rotate('+yaw+'rad)';
   pressed(north,Math.abs(Math.sin(yaw))<.003&&Math.cos(yaw)>.99)
  }
  function layout(options,selected){
   if(city)return;
   const list=$('walkLevel'),sig=options.map(t=>t.id).join('|');
   if(sig!==seen){
    list.replaceChildren(...options.map(t=>new Option(t.title,t.id)));
    list.parentElement.hidden=options.length<2;
    list.title='直接选择本章的楼层或分区';
    list.onchange=()=>host.floor(list.value);seen=sig
   }
   list.value=selected
  }
  function setIndex(k,n){
   const el=root.querySelector('.playIndex');const label=String(k+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
   if(el&&el.textContent!==label)el.textContent=label
  }
  function expand(){
   const full=root.classList.toggle('wideStage');
   key('panels').querySelector('span').textContent=full?'步骤':'收起';
   key('panels').setAttribute('aria-expanded',String(!full));key('panels').title=full?'展开步骤栏':'收起步骤栏，扩大地图';
   key('panels').setAttribute('aria-label',key('panels').title)
  }
  const caption=id('Hint'),captionHead=id('Current');
  const details=document.createElement('button');
  details.type='button';details.className='pilotDetails';details.textContent='展开';details.title='查看完整步骤说明';
  if(city){caption.after(details);made.push(details)}
  const resize=new ResizeObserver(overflow);
  const changes=new MutationObserver(overflow);
  function overflow(){
   details.hidden=!caption.clientHeight||caption.scrollHeight<=caption.clientHeight+2;
   if(!details.hidden)caption.setAttribute('data-long','');else caption.removeAttribute('data-long')
  }
  if(city){resize.observe(caption);changes.observe(caption,{childList:true,subtree:true,characterData:true})}
  details.onclick=()=>how(true);
  function finishNote(){
   const note=stage.dataset.finish==='diagram'?'湖面按登船点和对岸灯光示意。':stage.dataset.finish==='area'?'此处为连接示意，保留起点、转折和出口。':'米白色为墙顶，深色为家具与障碍。门洞以金色标明，部分翻窗或破口为橙色。';
   return note+'「立体场景」显示建筑、家具和街景。「轮廓」便于看通路。墙高选「原高」可查看实测高度，选「自动」让近处墙面让出路线。部分远景只画封顶外形。带斜线的地块只有轮廓，进门请看通行标记。'
  }
  function how(long=false){
   if(popup?.open)return;host.pause();
   const help=document.createElement('dialog');popup=help;help.className='pilotGuide';help.setAttribute('aria-label','3D 操作说明');
   const gestures=[['rotate','旋转','鼠标左键或单指拖动。左右转向，上下调俯仰。'],['pan','平移','选「平移」后直接拖动。也可以双指一起拖、按住 Shift 拖动或用鼠标右键。'],['here','缩放与定位','滚轮或双指缩放，双击空白处放大。点「定位」回到当前箭头，点「复位」查看整段。'],['follow','跟随','开启后，播放、拖动进度条或切换步骤会把箭头保持在视野中。手动平移暂停跟随。'],['floor',city?'楼层与整栋':'楼层与分步',city?'选择 1F、2F 等查看单层。选「整栋」对照上下楼的路线。':'「本段」看完整路线，「分步」放大操作。「本层」看楼面，「分层」看上下楼。点区域或楼层菜单直接切换。'],['scene','立体场景',finishNote()],['here','方位图','点方位图查看本段全貌。点击图上的步骤即可定位，在街区中点「附近」打开沿途地点。'],['arrow','敌情与物资','点敌人或物资图标查看详情。沿线按位置累计，当前阶段跟随进度。点敌人卡上的「动态原模」可放大查看。']];
   help.innerHTML='<div class="pilotGuideHead"><strong>3D 操作</strong><button type="button" aria-label="关闭操作说明">×</button></div><div class="pilotGuideBody">'+gestures.map(([s,t,d])=>'<section>'+icon(s)+'<div><b>'+t+'</b><p>'+d+'</p></div></section>').join('')+'<p class="pilotKeys">方向键旋转　W A S D 平移　＋ / − 缩放　空格播放<br>F 跟随　N 朝北　M 平移模式　Home 复位　Esc 返回</p></div>';
   if(long===true){
    help.setAttribute('aria-label','完整步骤说明');
    help.querySelector('strong').textContent=captionHead.textContent;
    const article=help.querySelector('.pilotGuideBody');article.replaceChildren();
    const t=document.createElement('p');t.className='stepReading';t.textContent=caption.innerText;article.append(t);
    const note=host.risk?.();
    if(note){const warning=document.createElement('p');warning.className='stepCaution';warning.textContent=note;article.append(warning)}
   }
   document.body.append(help);help.querySelector('button').onclick=()=>help.close();
   help.onclose=()=>{help.remove();popup=null};help.showModal()
  }
  async function share(){
   const href='https://xuanranran.github.io/silent-hill-2-route-atlas/?v=621'+(state.ng?'&ng=1':'')+host.anchor();
   try{
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(href);notice('已复制当前位置的 3D 链接');return}
   }catch{}
   const area=document.createElement('input');area.readOnly=true;area.value=href;area.className='pilotLink';area.setAttribute('aria-label','当前 3D 链接');
   row.after(area);area.focus();area.select();let ok=false;try{ok=document.execCommand('copy')}catch{}
   if(ok){area.remove();notice('已复制当前位置的 3D 链接')}
   else{area.onblur=()=>area.remove();notice('已选中链接，可以复制')}
  }
  const cmd={
   scene:()=>{SceneAtlas.set('mode','scene');host.retry()},
   plan:()=>{SceneAtlas.set('mode','plan');host.retry()},
   panels:expand,guide:()=>how(false),share,follow:()=>follow(!auto,true),north:()=>host.north(),
   here:()=>host.locate(),rotate:()=>host.pan(false)
  };
  for(const [k,fn]of Object.entries(cmd))key(k).onclick=fn;
  row.querySelectorAll('select[data-set]').forEach(el=>el.onchange=()=>{
   SceneAtlas.set(el.dataset.set,+el.value);
   host.refresh()
  });
  function keys(e){
   if(e.target.closest('input,select,textarea,[contenteditable]')||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
   let next=true;
   const k=e.key.toLowerCase();
   if(e.target.closest('.foeDetail3d,.pinDetail'))return;
   if(k==='f')cmd.follow();
   else if(k==='n')cmd.north();
   else if(k==='m')host.pan(pan.getAttribute('aria-pressed')!=='true');
   else if(k==='?')how();
   else if(k==='r')host.locate();
   else if(k==='w'||k==='a'||k==='s'||k==='d'){
    follow(false);host.nudge(k==='a'?1:k==='d'?-1:0,k==='w'?1:k==='s'?-1:0)
   }else next=false;
   if(next){e.preventDefault();e.stopPropagation()}
  }
  root.addEventListener('keydown',keys,true);
  const tray=city?null:root.querySelector('.walkFilter');
  function slideControls(e){
   if(e.ctrlKey||e.metaKey||row.scrollWidth<=row.clientWidth||e.target.closest('select'))return;
   if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
   row.scrollLeft+=e.deltaY;e.preventDefault()
  }
  function edges(){
   row.classList.toggle('moreLeft',row.scrollLeft>2);
   row.classList.toggle('moreRight',row.scrollLeft+row.clientWidth<row.scrollWidth-2)
  }
  function navControl(dir){
   const node=document.createElement('button');node.type='button';
   node.className='pilotNudge '+(dir<0?'pilotLeft':'pilotRight');
   node.title=dir<0?'向左查看地图选项':'向右查看更多地图选项';
   node.setAttribute('aria-label',node.title);node.textContent=dir<0?'‹':'›';
   node.onclick=()=>row.scrollBy({left:dir*Math.max(176,row.clientWidth*.73),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   made.push(node);return node
  }
  let edgeFrame=0;
  const edgeWatch=new ResizeObserver(()=>{if(!edgeFrame)edgeFrame=requestAnimationFrame(()=>{edgeFrame=0;edges()})});
  if(!city){
   row.setAttribute('aria-label','地图显示，可左右滑动查看更多工具');
   row.prepend(navControl(-1));row.append(tray,navControl(1));row.tabIndex=0;
   row.addEventListener('wheel',slideControls,{passive:false});row.addEventListener('scroll',edges,{passive:true});
   edgeWatch.observe(row);edgeWatch.observe(tray);edgeWatch.observe(layer);edges()
  }
  function close(){
   edgeWatch.disconnect();cancelAnimationFrame(edgeFrame);
   if(!city)root.querySelector('.walkStage').append(tray);
   clearTimeout(timer);popup?.close();resize.disconnect();changes.disconnect();caption.removeAttribute('data-long');root.classList.remove('wideStage');root.removeEventListener('keydown',keys,true);
   root.querySelectorAll('.pilotLink').forEach(b=>b.remove());
   for(const x of moved)tool.append(x);
   if(city)stage.after(floorGroup);
   for(const x of made)x.remove();
   delete stage.dataset.follow;delete stage.dataset.dragMode
  }
  follow(false);statusChange(scenePrefs.mode==='scene'?'loading':'plan',0);
  return {statusChange,layout,notice,follow,close,sync,setIndex,get following(){return auto},get mode(){return surface}}
 }
 return {mount,decorate,page,additions}
})();
