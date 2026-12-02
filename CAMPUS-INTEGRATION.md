# 第五场景室外模块整合

本地实际包名campus_site.zip，已安全解压到team/campus/campus_site/，原始html与说明保留但不嵌入执行。备份../before-campus-integration.zip。

## 连接
主通道正门出口（第9节点）→室外庭院campus-1→中央花坛campus-2→左/右分支→共同道路→宿舍外侧道路campus-3→体育馆campus-4。
左分支：left-01→left-02→right-04；右分支：right-01→right-02→right-03→right-04。遵循成员最终README补丁，保留但不默认使用left-03。前进图热点和底部前进共用同一场景关系。
主通道第9节点与campus-0同属双门禁出口区域不同视角，默认跳过重复campus-0。出口说明保留原详情照片入口。旧夜景文件和原manifest节点仍保留，不在默认室外衔接中重复播放。
备用电梯厅不连接室外；SCENE.outdoor.backupEntry为null，待第四场景真实完成后接入。

## 技术
team/campus/scenes.json为从原index提取转换的场景与热点数据；extract-campus.cjs可重现。复用continuation.js及arc-viewer.js，不新增iframe。室外原项目为平面宽幅照片拖动，非已标定的球形素材；采用保留矩形比例的透视取景和有限左右转向，不误当360球形图。图片全部保持原文件，清单见CAMPUS-ASSETS.md。场景、音乐、路线及地图状态保留；新场景地图位置未核实，不显示虚构地图点。

## 测试
campus-test.cjs实际Edge浏览器从主通道进入室外，默认入口为庭院，无重复门禁；两侧分支分别完整前进并汇入共同道路到体育馆；左支路返回花坛后可选右支路；报告台待接入提示正常，返回后RouteState仍为main；备用路径仍停电梯厅；无pageerror和HTTP>=400。桌面1440×1000、手机390×844截图在test-results/campus-*。真实手机硬件未测试。

## 未完成
备用场景04、报告台实景与人员流程、学校指定集合位置证明、各室外节点地图坐标仍缺。SCENE.reportStation包含id/name/entryNode/endState/assetPaths/status，未制作虚假报告台。体育馆称为室外安全开阔区域（集合位置待核实），并非学校正式指定集合点。

## 修改
config.js、continuation.js、arc-viewer.js、styles.css；新增team/campus/、extract-campus.cjs、campus-test.cjs、CAMPUS-ASSETS.md及本报告。现有index未覆盖，成员图片未删改。未提交未推送。
