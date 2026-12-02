# 03 电梯与消防设施

在本目录运行 `python -m http.server 8033 --bind 127.0.0.1`，浏览器访问 http://127.0.0.1:8033/ 。无需编译或安装前端依赖。部署到其他静态服务器时一起复制 index.html、style.css、config.js、scene.js、panorama.js 和 assets/。

## 目录

| 路径 | 用途 |
| --- | --- |
| index.html、style.css | 独立页面及界面样式 |
| scene.js、panorama.js | 场景交互、详情与全景渲染 |
| config.js | 热点坐标、设施文案及跳转配置 |
| assets/ | 页面加载的全景环带和八张设施详情图 |
| Scene03_Assets/ | 全景重建用的正面、背面扩展图及背面结构核验图 |
| tools/、tests/ | 全景构建脚本、构建依赖及 Chrome 回归测试 |

需要重建环带时，运行 `python -m pip install -r tools/requirements.txt`，再执行 `python tools/prepare_photos.py`。脚本会输出热点坐标，修改拼接参数后请将坐标同步到 config.js。各源图和运行图见 [素材清单](ASSETS.md)。

## 漫游

用户在同一个观察点拖动或用四个方向键环视。点击绿色标记查看设施，Esc 恢复原视角。疏散图支持滚轮、双指缩放和拖动。安全识别临时显示可见设施的名称，探索进度按唯一 ID 保存。

## 场景与覆盖范围

大厅使用一张 8192 × 1669 无损 WebP 环带，水平周期为 360°。正面沿用 panorama_03 的宽幅构图；电视、电梯门、3F 和墙面直接取自优化后的正面扩展图，墙上疏散图取自透视校正实拍。panorama_rear_extended.png 提供整个背面，包括右侧走廊，并延伸至宿舍门、消火栓、深色走廊和立柱。机位固定，转动只改变观察方向。

panorama.js 优先使用 WebGL2，以 Panini 投影保持墙体竖线直立。GPU 对环带周期采样，三线性 mipmap 和设备支持的各向异性过滤用于减少移动时的闪烁。无 WebGL2 时使用 Canvas 2D 同投影回退。常规桌面初始水平视野为 90°。垂直取景依据图像高度动态收限；窄屏同时限制水平视野，以保证天花板和地面的可见部分有图像覆盖。

测试设备以 DPR 1 原尺寸输出 1920 × 1080 和 2560 × 1440。高像素密度设备上，绘图缓冲采用最高 2 倍 DPR、约 875 万像素上限。窄屏持续运动发生慢帧时可临时降低渲染分辨率；视角稳定后恢复静态精度。最大纹理尺寸小于 8192 的 GPU 按硬件上限等比加载。图像来源、配准方法及细节上限见 [素材清单](ASSETS.md)。

## 配置与小组集成

config.js 的 panorama.points 使用最终环带（8192 × 1669）的像素坐标。facilities 管理八种独立物品详情。右侧走廊的 p2 箭头将视线拉回大厅并转向立柱后方。p1 朝电视机左侧的通道推进，接入 scene04。素材路径见 [图片清单](ASSETS.md)。

载入 style.css，在已有页面内提供容器，再以 ES 模块调用：

```js
import { initScene } from './scene.js';
const tour = initScene(document.querySelector('#tour'), {
  initialView: 0,
  onPrevious: () => groupRouter.back(),
  onNavigate: (id, target) => groupRouter.open(id, target),
  routes: { p1: null }
});
// 离开点位时
tour.destroy();
```

groupRouter 代表小组自己的路由对象。实例 id 为 scene03。routes.p1 是立柱后方的 scene04 接口。p2 只在 scene03 内返回电梯厅。兼容参数 initialView 只设置进入同一主场景时的观察方向。存在 onNavigate 时优先调用回调，否则打开配置地址。上一场景同理，可配置 previousUrl 或 onPrevious。

## 验收

tests/verify.mjs 通过 Chrome DevTools 协议测试本机站点，使用 Node 22 或更高版本。启动站点后，以独立用户目录和 --remote-debugging-port=9233 启动测试用 Chrome，再运行 `node tests/verify.mjs`。脚本会重置该测试浏览器的本点位探索记录。脚本会将本地验收截图写入 tests/，包括平视、上下极限视角、两处路线箭头、设施详情和手机斜向拖动。

## 待现场核验

- 核对通往点位 04 的实际方向、楼梯与出口位置、现场通行状态，再配置跳转。
- 小组提供上一场景和点位 04 的真实入口。
- 疏散图细字中的细小符号以现场实物为准。网页呈现实拍可辨认的内容。
