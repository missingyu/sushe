# 自由探索与弧形全景优化验收

备份：../before-free-exploration-20261202.zip，不含.git。保留原场景与成员资源，未提交未推送。

修改：flow.js改为自由探索与开始逃生判断；continuation.js改为弧形查看器和统一前进/返回语义、另一情景与结束体验；arc-viewer.js新增有边界的柱面投影；app.js隔离外部详情与设施课程；learning.js仅保留可选学习内容；index.html以ES module载入查看器；styles.css禁止选择、原生拖图并适配全屏；team/main-route/integrated-scenes.json增加原图标牌及前进热点；assets/door-notice.png、no-smoking.png为原生像素裁片，无放大重绘。

素材核对：前9张主通道6368～10464像素宽，非2:1；室外8704×2480。无精确镜头/投影标定，采用近似180度有界柱面，UV绑定热点，避免无限环绕。水平取景限制在素材边界，FOV依有效高度与屏幕比例收限。不会制造原图没有的建筑或空间，也没有真实平移视差。室外现为100vw×100dvh柱面查看，不拉伸；移动端初始取景窄，可左右环顾。

实际测试：Windows Edge headless 1440×1000；手机390×844触摸事件模拟。
- 开场后直接进入自由探索，无学习完成门槛，开始逃生可立即进入主/备用判断。
- 桌面拖动后getSelection为空；触摸从前进热点拖动停留1/10，轻触正常进入2/10。
- 新增墙面标牌转向后点击成功，详情标题为通行提示标牌，关闭留在当前节点。
- 主路线前进至室外，桌面和手机截图全屏，无适应整图留白；可左右转向。
- 模拟另一种情况进入备用电梯厅，返回后开始逃生按钮正常。
- 原10347报警器、消防栓、疏散标识分别点击打开正确原照片，地图打开和放大正常。
- 完整回归未捕获pageerror。

截图：arc-main-after.png对应旧integrated-main-0.png；arc-outdoor-desktop.png、arc-outdoor-turned.png、arc-outdoor-mobile.png；arc-notice-detail.png；arc-mobile-touch.png；free-exploration.png。

限制：不是实机手机测试；缺精确投影参数，近似柱面仍需人工视觉核验，不能声称完成摄影测量标定；墙面图示目前接入明确识别的通行标牌与禁烟标识，如另指其他图示需指出具体节点；后续scene04、集合点及地图节点定位依然待补充/核实。
