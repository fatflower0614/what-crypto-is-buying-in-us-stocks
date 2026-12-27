# 币圈美股在买啥

公开仓库，用来放「币圈美股在买啥」的需求、口径和映射表。页面在 PR 分支 `muse/site-v1`，目前仍是示例数据。

## docs/

| 文件 | 内容 |
|---|---|
| [PRD.md](docs/PRD.md) | 产品需求文档，v1.3，2026-12-26。后端也由 Muse 写。`PRD.docx` 仍是旧的 v1.1，以 Markdown 为准 |
| [口径.md](docs/口径.md) | 从 PRD 第 6 节摘出的数据源与口径，与 v1.1 相同 |
| [数据核对表.md](docs/数据核对表.md) | 2026-12-24 的数据源核对记录 |
| [tradfi_ticker_map.csv](docs/tradfi_ticker_map.csv) | ticker 映射表，4933 行，已含 Bitget rToken 和 Binance bStocks |
| [tradfi_ticker_coverage.csv](docs/tradfi_ticker_coverage.csv) | 按 ticker 横比各家是否上线 |

## 给 Muse

- Muse Spark 做全部前端设计，写前端代码，也写后端。设计放 `design/`，页面放 `site/`，数据文件放 `data/`。后端交接要点在第 10.2 节，前端交接要点在第 10.3 节。
- X 大佬帖由数据与总指挥搜索和筛选，再写入 `news.json`。
- 已定事项见 PRD 第 12 节。

`site/` 已在 `muse/site-v1`。`data/` 还没有。GitHub Pages 还没打开。
