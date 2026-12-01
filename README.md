# 宿舍10347沉浸式消防安全体验

基于 Three.js 的360°全景、情境故事、设施学习、火情判断和3F疏散图导览。

## 本地运行

在本目录执行 `python -m http.server 8000 --bind 127.0.0.1`，浏览器打开 http://127.0.0.1:8000/ 。Three.js通过CDN加载，需要网络；不要直接使用file协议打开。

## 文件

- index.html / styles.css：页面与样式。
- config.js：全景资源、设施点位、两路线全景与地图锚点、共用RouteState。
- app.js：Three.js全景、路线绘制与照片交互。
- experience.js：情境开场及独立音频控制。
- flow.js：四阶段引导和火情判断。
- learning.js：设施模块、固定小地图与完整地图。
- assets / 3F_evacuation_plan_assets：现场照片、原创合成音频和楼层图。
- test-results / ROUND3-RESULTS.md：测试截图及验收限制。

原全景1774×887，未经AI生成或放大。地图与楼梯路线为待现场核实的候选，不代表消防验收或实时火情检测。地图标记随体验步骤移动，仅为模拟定位。

测试脚本使用Playwright；现有脚本的浏览器依赖路径针对原开发环境，其他电脑运行前需调整依赖路径。真实手机硬件及现场路线仍需核验。
