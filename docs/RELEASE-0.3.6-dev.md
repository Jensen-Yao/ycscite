# 0.3.6-dev · 可拖动的图谱排版

已于 2026 年 12 月 1 日发布为开发预发布版，不替换 v0.3.5 稳定版。

[GitHub Release](https://github.com/Jensen-Yao/ycscite/releases/tag/v0.3.6-dev) · [Windows 完整 ZIP](https://github.com/Jensen-Yao/ycscite/releases/download/v0.3.6-dev/Ycscite-0.3.6-dev-windows-x64.zip) · [SHA-256](https://github.com/Jensen-Yao/ycscite/releases/download/v0.3.6-dev/Ycscite-0.3.6-dev-windows-x64.zip.sha256)

- 摘要、年份 / 聚类图例、Logo 分别修改字体、字号、位置和显隐。
- 主图拖拽平移、滚轮缩放；方向键微调、复位与 Ctrl+S 保存。
- 保存排版读取冻结的分析网络重绘，不重算分析，不覆盖历史。旧报告有明确的「启用拖动排版」入口。
- 新位置与缩放写入参数、图像和可编辑项目；PNG / SVG / PDF 继续支持独立 Logo 版本。
- 扩展视图也有真实绘图层；未出现图例的图型不伪造图例。
- 新版 README 与 GitHub Pages 使用公开合成文献、原始 Logo 和许可字体；网页可浏览九图、拖动 / 缩放公开 SVG 并下载。网页只是静态展示，真实分析在本机运行。

本地便携目录为 dist/Ycscite-0.3.6-dev-windows-x64；CI 构建产物从 GitHub Actions 下载。完整解压并保留 engine/、runtime/ 后启动 Ycscite.exe。

当前应用仍为 Rust 客户端 + Java 分析引擎。SVG 是网络总览，不能把它当作所有九图的逐图矢量复制。科学方法、简化 / 实验性功能的限制未因本轮排版改善而改变。
