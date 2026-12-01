<div align="center">
<img src="native/assets/logo-256.png" width="96" alt="Ycscite">
<h1>Ycscite · Bibliometric workbench</h1>
<p>Analyze literature locally. Keep the figures, parameters and verifiable tables together.</p>
<p><a href="https://jensen-yao.github.io/ycscite/"><strong>Visit the project site</strong></a> · <a href="https://github.com/Jensen-Yao/ycscite/releases/latest"><strong>Download for Windows</strong></a> · <a href="docs/USER-GUIDE.en.md">User guide</a> · <a href="README.md">中文</a></p>
</div>

![Ycscite with public synthetic records](docs/images/workbench-en.png)

> The stable download remains **v0.3.5**. Main-branch **0.3.6-dev** adds the default-nine shortcut and independent figure typography controls. These enhancements are available in the prerelease below or a main-branch build; the existing release archive has not been replaced.

**Download the new-feature prerelease:** [v0.3.6-dev Release](https://github.com/Jensen-Yao/ycscite/releases/tag/v0.3.6-dev) · [Windows ZIP](https://github.com/Jensen-Yao/ycscite/releases/download/v0.3.6-dev/Ycscite-0.3.6-dev-windows-x64.zip). This published development preview includes independent dragging / visibility, plot zoom / pan and saved layout editing; stable v0.3.5 remains available.

## One analysis engine, several ways to work

Windows desktop, the local Web UI, Rust CLI and NDJSON headless automation use the same engine and settings. Import CNKI, WoS, RIS, BibTeX, CSV or XML; inspect field/year coverage; choose one chart, all nine standard charts or a custom batch. Each run gets an independent folder with figures, settings, tables and a manifest.

| Task | Available workflow |
| --- | --- |
| Study themes and change | Annual publications, keyword co-occurrence, clusters, time zone, timeline, landscape and bursts |
| Study collaboration | Author and institution networks, tied to the original fields |
| Make figure text readable | Independent upper-left summary, lower-left legend and logo fonts/sizes; readable and paper-serif presets |
| Keep manual work | Saved node positions, filtering and per-view styles; restore in the advanced editor or re-export without a GUI |
| Repeat an analysis | Shared settings JSON, CLI, batch jobs and headless requests |

Nine standard views plus nine optional views are available. Simplified or experimental methods are explicitly described in [capabilities and limitations](docs/CAPABILITIES.md). Graph-community clustering is not LDA, and embedding distance does not establish semantic similarity.

## Figure text and legends

Open **Text and legends** beside the chart:

- Summary font: 6–28 px; original, sans-serif, serif or monospace family; optional visibility.
- Legend font: 6–24 px; independent family and 0.5–2 scale. Custom year ticks adapt to keep labels apart.
- Logo: 0.5–3 scale; separate text size/family and branded/unbranded export choices.
- Drag the summary, legend and logo independently; wheel to zoom and drag to pan the plot. Save the layout by redrawing the frozen network, without recomputing the analysis or overwriting earlier results. The advanced editor previews changes live and saves typography in editable projects.

Sizes refer to the original figure, not interface zoom. Export resolution scales proportionally. Old settings and saved projects retain their original default appearance. Typography does not change scientific nodes, edges or metrics. See the [parameter reference](docs/FIGURE-TYPOGRAPHY.md).

## Windows portable application

Download the Windows x64 ZIP from [Releases](https://github.com/Jensen-Yao/ycscite/releases/latest), extract the **entire archive**, then launch `Ycscite.exe`. Java 21 is bundled. The desktop shell uses Microsoft Edge WebView2 Runtime; the Web launcher uses a browser. CLI/headless needs neither.

```powershell
.\ycscite-cli.exe --json doctor
.\ycscite-cli.exe inspect "D:\literature" --json
.\ycscite-cli.exe report "D:\literature" --out "D:\figures" --json
.\ycscite-cli.exe serve
```

## Automation

```powershell
.\ycscite-cli.exe config --out settings.json
.\ycscite-cli.exe report "D:\literature" --config settings.json --out "D:\results" `
  --set annotation_font_size=14 --set legend_font_size=11 --json
.\ycscite-cli.exe headless --request examples/request.json
.\ycscite-cli.exe batch examples/batch.json
```

The new typography keys require a main-branch build. Headless reads/writes one JSON object per line; progress is stderr-only. `engine` exposes the full analysis CLI and `workbench` opens the advanced editable canvas. [Protocol and examples](docs/HEADLESS.md).

## Build from source

Use JDK 21+, Rust stable and, on Windows, C++ Build Tools.

```powershell
.\build.cmd
cargo test --release --manifest-path native/Cargo.toml --locked
cargo build --release --manifest-path native/Cargo.toml --locked
native\target\release\ycscite.exe serve
powershell -ExecutionPolicy Bypass -File tools/package-windows.ps1
```

Linux/macOS use `bash build.sh` plus Cargo for CLI/Web. Windows/Linux have CI coverage; macOS is a source-build path, not independently verified here. The application currently consists of a **Rust client and a Java analysis engine, not an all-Rust algorithm implementation**.

## Data, output and design

Analysis is local. CrossRef/OpenAlex search and explicitly configured remote models connect only when those advanced functions are called. PNG, SVG and PDF support branded/unbranded variants; transparent PNG preserves source alpha and PDF uses aspect-preserving figure pages. Journal basemaps are optional user-supplied resources.

The [GitHub Pages site](https://jensen-yao.github.io/ycscite/) is a static showcase using [72 fictional redistributable records](examples/demo-records.tsv). Its controls change presentation of the public keyword-network SVG only. It does not run the analysis engine or upload bibliographies. No private literature, reverse-engineering material or third-party product screenshots are published.

Uizze's local mirror informed the chart controls and technical hierarchy. The original Ycscite logo is retained; Noto Sans SC and Lora ship with OFL notices. [Design contract](docs/DESIGN.md).

[Methods and verification scope](docs/CAPABILITIES.md) · [Development](docs/DEVELOPMENT.md) · [MIT license](LICENSE)
