# 本轮修复与验收

修改：config.js / app.js / flow.js / learning.js / styles.css。

消防栓消失根因：point:null，被热点创建filter排除。用户进一步确认“在报警器下面”，据原图柜体将内部点位设为[433,438]，不使用旧[431,441]，保留高清照片与缩放。此点对应报警器下方可见柜体；图片中无法另行识别另一侧第二个柜体，位置以本次用户澄清为依据。

统一接口：SCENE.routes中id/name/color/panoramaPoints/mapPoints(full/detail)/condition/status；SCENE.maps保存图尺寸及起点；RouteState保存selected/scenario/step，两个渲染器读取同一配置。

实际Edge headless桌面测试：完整学习流程、两种情景切换、主/备用体验、消防栓热点实际点击与原图打开、小地图打开完整图通过。map position随步骤移动（第一段x=1156，下一段x=1430）；备用情景状态backup/blocked，小地图两路线透明度0.2/1。未捕获页面脚本错误。截图目录test-results/round3-*。

手机390×844布局已截图检查；地图支持单指拖动及双指处理，但真实手机硬件与双指手势尚未实测。地图标记移动仅为模拟步骤定位，非真实位置追踪。两路线及楼梯候选仍待现场核实。
