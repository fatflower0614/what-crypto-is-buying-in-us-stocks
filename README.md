# 币圈美股在买啥

公开仓库，用来放「币圈美股在买啥」的需求、口径和映射表。页面还没有开始做。

## docs/

| 文件 | 内容 |
|---|---|
| [PRD.md](docs/PRD.md) | 产品需求文档，2026-12-24。也有 [PRD.docx](docs/PRD.docx) |
| [口径.md](docs/口径.md) | 从 PRD 第 6 节摘出的数据源与口径 |
| [数据核对表.md](docs/数据核对表.md) | 2026-12-24 的数据源核对记录 |
| [tradfi_ticker_map.csv](docs/tradfi_ticker_map.csv) | ticker 映射表，1728 行 |
| [tradfi_ticker_coverage.csv](docs/tradfi_ticker_coverage.csv) | 按 ticker 横比各家是否上线 |

映射表仍缺 Bitget rToken 和 Binance bStocks 的产品行。PRD 里标了【待确认】的事项仍然没有拍板。

计划中的目录：`design/` 放设计稿，`site/` 放页面，`data/` 放每天的数据文件。这三项目前都还没有。
