# 宿舍安全路线 · 备用安全通道

这是当前 Sites 前向球面版的静态网页项目。包含 12 个路线点位、11 张实拍底图、楼层图和环境音。

## Windows 本地运行

1. 解压后进入 Dorm_Safety_Route 文件夹，在地址栏输入 powershell 并按回车。
2. 在 PowerShell 运行 `py -m http.server 8000`。如果使用 python 命令启动 Python，则运行 `python -m http.server 8000`。
3. 浏览器打开 http://localhost:8000 。
4. 在 PowerShell 按 Ctrl+C 可停止服务。

入口文件为 index.html。项目可部署到任意静态网页服务器，无需安装前端依赖。请通过 HTTP 打开，以便浏览器加载 JavaScript 模块。

球面浏览范围取决于各点位实拍照片的覆盖角度。
