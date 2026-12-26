# 币圈美股在买啥

公开仓库，用来放「币圈美股在买啥」的需求、口径和映射表。页面还没有开始做。

## docs/

| 文件 | 内容 |
|---|---|
| [PRD.md](docs/PRD.md) | 产品需求文档，v1.1，2026-12-26。也有 [PRD.docx](docs/PRD.docx) |
| [口径.md](docs/口径.md) | 从 PRD 第 6 节摘出的数据源与口径，与 v1.1 相同 |
| [数据核对表.md](docs/数据核对表.md) | 2026-12-24 的数据源核对记录 |
| [tradfi_ticker_map.csv](docs/tradfi_ticker_map.csv) | ticker 映射表，4933 行，已含 Bitget rToken 和 Binance bStocks |
| [tradfi_ticker_coverage.csv](docs/tradfi_ticker_coverage.csv) | 按 ticker 横比各家是否上线 |

## 给 DSH 和 Muse

- DeepSeek 在 DSH 里做后端：按 `docs/PRD.md` 第 6 节和第 10.2 节生成 `data/`。
- Muse Spark 做全部前端设计，并写前端代码：设计放 `design/`，页面放 `site/`。交接要点在第 10.3 节。
- 已定事项见 PRD 第 12 节。

计划中的目录：`design/` 放设计稿，`site/` 放页面，`data/` 放数据文件。这三项目前都还没有。GitHub Pages 还没打开。
