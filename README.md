<div align="center">
<img src="native/assets/logo-256.png" width="96" alt="Ycscite 标志">
<h1>Ycscite · 文献计量工作台</h1>
<p>在本机读文献数据，制作可核查、可编辑、可复用的研究图谱。</p>
<p><a href="https://jensen-yao.github.io/ycscite/"><strong>查看在线主页</strong></a> · <a href="https://github.com/Jensen-Yao/ycscite/releases/latest"><strong>下载 Windows 便携版</strong></a> · <a href="docs/USER-GUIDE.zh.md">使用指南</a> · <a href="README.en.md">English</a></p>
<p><a href="https://github.com/Jensen-Yao/ycscite/releases"><img alt="稳定版本" src="https://img.shields.io/github/v/release/Jensen-Yao/ycscite?style=flat-square&label=stable&color=a74d31"></a> <a href="https://github.com/Jensen-Yao/ycscite/actions/workflows/build.yml"><img alt="Windows 与 Linux 构建" src="https://github.com/Jensen-Yao/ycscite/actions/workflows/build.yml/badge.svg"></a> <a href="LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-6c7b5d?style=flat-square"></a></p>
</div>

![使用公开合成文献的 Ycscite 工作台](docs/images/workbench-zh.png)

> **版本说明**：稳定下载仍为 **v0.3.5**。主分支 **0.3.6-dev** 新增「一键默认九图」与「文字与图例」直达入口；新的独立字体调节功能可使用下方 0.3.6-dev 预发布包或主分支构建，不把已有稳定包当作新版本。

**新功能预发布已提供下载：** [v0.3.6-dev Release](https://github.com/Jensen-Yao/ycscite/releases/tag/v0.3.6-dev) · [Windows 完整 ZIP](https://github.com/Jensen-Yao/ycscite/releases/download/v0.3.6-dev/Ycscite-0.3.6-dev-windows-x64.zip)。这是开发预览版，包含拖动排版、独立显隐、主图缩放 / 平移和保存排版，不替换 0.3.5 稳定版。

## 从导入文献，到留下研究材料

**Windows 桌面、Web 工作台、Rust CLI 与 NDJSON headless 接口共用分析引擎和参数。** 文献数据在本机处理；每次运行建立独立结果目录，图谱、数据表、参数 JSON 和结果清单一起保存。

| 需要完成的事 | Ycscite 的入口 |
| --- | --- |
| 从多种文献格式开始 | CNKI / WoS / RIS / BibTeX / CSV / XML；导入预检核对年份与关键字段覆盖 |
| 看清主题与演化 | 发文趋势、关键词共现、聚类、时区、时间线、演化山峰、突现 |
| 看合作关系 | 作者合作、机构合作；原始姓名与机构字段可核查 |
| 让图中文字可读 | **独立调整左上摘要、左下图例与 Logo 的字号、字体、位置及显隐**；清晰阅读 / 论文衬线预设 |
| 保留手工排版 | 保存节点位置、各视图样式与筛选；高级窗口恢复，CLI 无界面重导出 |
| 换数据继续做 | 工作区在本机恢复；配置 JSON 可交给 CLI、批量任务和 headless 服务 |

### 九种常用图谱，自选或一次生成

<table>
<tr><td width="50%"><strong>关键词共现</strong><br><img src="docs/site/assets/02-keywords.png" alt="公开合成文献的关键词共现网络"></td><td width="50%"><strong>关键词时间线</strong><br><img src="docs/site/assets/05-timeline.png" alt="公开合成文献的关键词时间线"></td></tr>
<tr><td width="50%"><strong>关键词聚类</strong><br><img src="docs/site/assets/03-clusters.png" alt="公开合成文献的关键词聚类"></td><td width="50%"><strong>关键词突现</strong><br><img src="docs/site/assets/07-bursts.png" alt="公开合成文献的关键词突现区间"></td></tr>
</table>

展示图谱来自 [72 条公开合成记录](examples/demo-records.tsv)，不是实际论文结论。[在线主页](https://jensen-yao.github.io/ycscite/)可切换完整九图，也可调节并下载公开关键词网络 SVG。GitHub Pages 只是静态展示和排版体验；真实分析在本机工作台运行，不向网页上传文献。

除默认九图，另有网络总览、环形、聚类年度活动热力图、t-SNE、UMAP 近似结构嵌入、圆形打包、主题战略图、活动等值线与期刊引文流，共 18 种图型。实验性和简化方法的含义见[方法与限制](docs/CAPABILITIES.md)。

## 摘要、图例与标志，各自调节

在图谱工具栏打开 **「文字与图例」**：

- **左上摘要**：6–28 px；原图 / 无衬线 / 衬线 / 等宽字体，可单独隐藏。
- **左下图例**：6–24 px，大小倍率 0.5–2；字体与摘要独立，年份标签会减少刻度以避免重叠。
- **Logo**：大小倍率 0.5–3，文字字号与字体独立；可继续选择带 Logo / 无 Logo 版本。
- **直接拖动、保存排版**：拖动摘要 / 图例 / Logo；滚轮缩放与拖拽平移主图。保存排版从冻结的分析网络重绘，不重算分析、不覆盖历史。高级窗口可实时预览，并把样式保存在可编辑项目中。

字号以原图像素为基准，高分辨率倍率负责成比例放大。图中文字设置不改变节点、边、聚类或网络指标。旧配置与旧项目使用原始默认样式。

## Windows：完整解压后启动

1. 在 [Releases](https://github.com/Jensen-Yao/ycscite/releases/latest) 下载 Windows x64 ZIP，**完整解压**后双击 `Ycscite.exe`。
2. 选择文献目录，或点击「使用示例」。选图，核对参数，再运行。
3. 单图、默认九图、自选批量各有入口；结果与历史在本机保留。

便携包含 Java 21 分析运行时。桌面窗口使用系统 Microsoft Edge WebView2 Runtime；也可通过包内 `打开Web工作台.cmd` 使用浏览器。CLI/headless 不需要 WebView2 或浏览器。

```powershell
.\ycscite-cli.exe --json doctor
.\ycscite-cli.exe inspect "D:\文献目录" --json
.\ycscite-cli.exe report "D:\文献目录" --out "D:\研究图谱" --json
.\ycscite-cli.exe serve
```

## 同一套参数，重复使用

主分支构建中，图中文字设置也能从 CLI 传入：

```powershell
.\ycscite-cli.exe config --out settings.json
.\ycscite-cli.exe report "D:\文献" --config settings.json --out "D:\结果" `
  --set annotation_font_size=14 --set legend_font_size=11 `
  --set logo_scale=1.5 --json
.\ycscite-cli.exe headless --request examples/request.json
.\ycscite-cli.exe batch examples/batch.json
```

`headless` 不带 `--request` 时按行读取 JSON、按行返回 JSON，进度仅写到标准错误。`report --json` 的标准输出也是结构化结果。`engine` 保留完整分析 CLI；`workbench` 打开可编辑节点的高级窗口。

[CLI / headless 协议](docs/HEADLESS.md) · [图中文字参数](docs/FIGURE-TYPOGRAPHY.md) · [使用指南](docs/USER-GUIDE.zh.md)

## 从源码构建

需要 **JDK 21+、Rust stable**；Windows 还需 C++ Build Tools。

```powershell
.\build.cmd
cargo test --release --manifest-path native/Cargo.toml --locked
cargo build --release --manifest-path native/Cargo.toml --locked
native\target\release\ycscite.exe serve
powershell -ExecutionPolicy Bypass -File tools/package-windows.ps1
```

Linux/macOS 用 `bash build.sh` 构建 Java 引擎，再用 Cargo 构建 CLI/Web。Windows/Linux 由 CI 检查；macOS 仅提供源码入口，未声称独立验证。当前产品是 **Rust 客户端 + Java 分析引擎，尚非全 Rust 算法实现**。

## 方法、数据与许可

图形与表格由导入数据和配置生成，报告保留数据身份、分析参数和可核查的表格。社区聚类不等同于 LDA 主题模型；实验性嵌入距离不代表语义相似度。默认分析在本机完成；CrossRef / OpenAlex 搜索或显式配置的远程模型只在调用相应高级功能时联网。

PNG / SVG / PDF 可选择 Logo 版本。透明 PNG 保留透明度，PDF 按比例放置图形并保留中文可读性。可选期刊底图需要用户自行配置，见 [JCR 配置说明](resources/jcr/README.md)。

**设计资源**：使用 Uizze 本地镜像中的真实界面参考，保留本项目原始 Logo；Noto Sans SC 与 Lora 字体附 OFL 许可。公开展示只使用本项目合成文献与自身输出，不发布用户原始文献、第三方产品截图或逆向资料。

[方法与验证范围](docs/CAPABILITIES.md) · [能力对照](docs/EXTENSIONS.md) · [构建与发布](docs/DEVELOPMENT.md) · [MIT 许可证](LICENSE)
