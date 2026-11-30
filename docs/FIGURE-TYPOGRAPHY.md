# 图中文字与图例 / Figure typography

这些参数属于显示设置，不参与文献筛选、选点、聚类或网络指标计算。主分支构建支持；既有稳定包 v0.3.5 不包含新入口。

## 使用入口

- **Web / Windows 主工作台**：图谱工具栏 →「文字与图例」。拖动滑块、直接填写字号或选择字体；「清晰阅读」「论文衬线」「原始比例」只修改显示参数。可直接在画布拖动摘要、图例与 Logo，滚轮缩放、拖拽平移主图；显隐按钮独立控制。点击「保存排版」读取已保存的分析网络，仅重新绘图，不重算分析，并保留历史目录。未保存草稿在本次会话切换视图后仍保留。
- **高级交互窗口**：显示设置 →「文字、图例与标志…」。修改实时反映到画布，取消可恢复原样；确认后保存可编辑项目。样式可通过 `project export` 无界面重导出。
- **CLI / headless**：使用相同 JSON 设置；新字段也写入报告 settings.json 和 manifest.parameters。

## 参数

| Key | 默认 | 范围 / choices | 含义 |
| --- | --- | --- | --- |
| `annotation_font_size` | 9 | 整数 6–28 | 左上参数摘要正文的基准字号；标题按比例放大 |
| `annotation_font_family` | auto | auto / sans / serif / mono | 原图 / 无衬线 / 衬线 / 等宽字体 |
| `show_annotations` | true | boolean | 是否显示参数摘要；不隐藏网络数据 |
| `legend_font_size` | 8 | 整数 6–24 | 图例字号；默认刻度保留旧样式，非默认设置按空间调整刻度 |
| `legend_font_family` | auto | auto / sans / serif / mono | 图例字体，与摘要独立 |
| `legend_scale` | 1 | 0.5–2 | 图例尺寸倍率 |
| `show_legend` | true | boolean | 是否显示年份 / 聚类图例 |
| `logo_scale` | 1 | 0.5–3 | 独立 Logo 页脚的大小倍率 |
| `logo_font_size` | 0 | 整数 0–28 | 0 采用原始自动字号；非零按原图比例设置 Logo 文字 |
| `logo_font_family` | auto | auto / sans / serif / mono | Logo 文字字体 |

字号以原图为基准，`image_scale` 成比例放大。GUI 不同画布与图例有自己的标题/行距比例。过大的高级窗口图例会在可用画布内按比例约束；字体采用平台逻辑字体与中文回退，并非捆绑所有操作系统字体。

```powershell
.\ycscite-cli.exe report "D:\文献" --out "D:\研究图谱" `
  --set annotation_font_size=14 --set annotation_font_family='"serif"' `
  --set legend_font_size=11 --set legend_scale=1.4 `
  --set logo_scale=1.5 --set logo_font_size=14 --json
```

设置文件也可直接包含：

```json
{
  "annotation_font_size": 14,
  "annotation_font_family": "serif",
  "legend_font_size": 11,
  "legend_font_family": "sans",
  "legend_scale": 1.4,
  "logo_scale": 1.5,
  "logo_font_size": 14,
  "show_annotations": true,
  "show_legend": true
}
```

## 位置、缩放与显隐

- `annotation_offset_x/y`、`legend_offset_x/y`、`logo_offset_x/y`：相对于原始锚点的水平 / 垂直位移，原图像素坐标，默认 0，有限范围 −4000–4000。
- `graph_offset_x/y`：主图平移；`graph_scale`：0.2–5，默认 1。主图缩放与注释位置互不牵连。
- 主工作台支持鼠标拖动、滚轮缩放、方向键微调、Shift 加速微调、Ctrl+S 保存排版以及一键复位。
- 大多数报告图都有独立摘要 / 图例层；没有图例的图型不伪造图例。扩展视图的现有图例也可拖动，长图例自动限制到可用画幅。
- 新版旧报告可以通过「文字与图例」保存一次排版来生成编辑层，不需要重算分析。
- `restyle_report` headless 方法接受 source/output/chart/style，输出独立的新报告目录，返回 `analysis_recomputed:false`。仅允许显示参数，禁止 g-index 等科学分析选项。

## 兼容与导出

旧配置缺少这些键时使用默认值；旧保存视图缺少 figure_style 时恢复旧样式。新保存视图中该字段独立、受验证、仅为数据，不执行外部代码。无效字号、NaN / Infinity、未知字体或布尔类型错误在绘图/恢复前拒绝，不修改现有画布。

PNG / PDF 报告使用同一张绘制图像；默认页脚位置的带 / 无 Logo 版本保留原图正文像素和透明度，页脚单独扩展；若主动把 Logo 拖入图内，带 Logo 版本会在指定位置叠加标志。SVG 导出是网络总览，不是默认九图的逐图矢量复制；摘要、年份图例和 Logo 使用所保存的文字设置。

公开网页的 SVG 体验只操作合成文献的展示图，不运行分析引擎，也不更改本机工作区。真实设置保存、单图更新与项目恢复使用本机应用。
