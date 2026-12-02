# 网页实际使用图片

运行时加载 assets/hall_ring.webp，一张 8192 × 1669 的无损 WebP 环带。构建读取以下显示素材。

| 文件 | 显示用途 |
| --- | --- |
| Scene03_Assets/generated_previews/panorama_03.jpg | 正面主显示，包括电梯、3F、电视、立柱、墙面和地面 |
| assets/evacuation_map.jpg | 按墙板四角透视匹配，保留实际疏散图内容 |
| Scene03_Assets/scenes/panorama_rear_clean.png | 仅供比对空间结构、设施及路线方向，未进入显示纹理 |
| Scene03_Assets/generated_previews/panorama_rear_extended.png | 背面整段的唯一显示来源，连续覆盖走廊、墙面、宿舍门、标识、消火栓、地面、天花与白柱 |

originals 仅供线下空间核验。构建不读取该目录，也不读取早期 panorama_rear.webp。两侧共享同一走廊投影，天花和地面通过渐变取景过渡，周期边界置于柱面。正面中性墙面的颜色用来轻度校正背面。背面扩展图为 2172 × 724，以原图参与配准；8192 是最终环带宽度，远处细字仍受原始采样限制。
## 独立设施前景

其中六种设施沿用处理版。手动报警按钮和绿色指示灯直接使用提供的透明 PNG。打开热点后镜头向设施靠近，独立物品在左侧显现，文字在右侧淡入；手机端上下排布。

| 运行文件 | 热点 ID | 用途 |
| --- | --- | --- |
| assets/elevator.jpg | elevator | 普通电梯与火灾禁乘提示 |
| assets/evacuation_map.jpg | map | 透视校正疏散图，支持放大、平移、双指缩放和复位 |
| assets/extinguishers.png | ext | 透明前景，两只灭火器共用一个探索记录 |
| assets/hydrant.png | hydrant | 校正过透视的完整消火栓柜 |
| assets/exit_indicator_hd.png | exit | 直接复制新增透明 PNG（664 × 234），保留左向箭头 |
| assets/no_smoking.png | smoke | 禁止吸烟标识 |
| assets/keep_quiet.png | quiet | 请勿喧哗标识 |
| assets/manual_alarm_hd.png | alarm | 直接复制新增透明 PNG（518 × 912），保留完整标牌和设备轮廓 |
