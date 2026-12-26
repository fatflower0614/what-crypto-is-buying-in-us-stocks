# site — 页面代码

纯静态 HTML/CSS/JS，无构建步骤。本地预览：在仓库根目录起一个静态服务器后打开 `site/`，例如 `python3 -m http.server 8000`，访问 `http://localhost:8000/site/`。直接双击打开文件时浏览器会拦 JSON 读取，页面会显示「数据缺失」，这是预期行为。

- `index.html` / `style.css` / `app.js`：首页。
- `sample-data/`：示例数据（2026-12-24 快照 + 示例值，文件内有 `sample_note` 说明哪部分是真的）。结构按 PRD 第 7 节，真实数据文件就绪后把 `app.js` 里的 `DATA_BASE` 改到 `../data/latest/`。
- 设计决定见 `../design/README.md`。

- `assets/logos/`：股票 logo（自托管），按代码找图、找不到显示字母块；补图方法和已知同名坑见该目录 `README.md`。

## news.json 结构（头条置顶 + 大佬栏目 + 今日大事）

- `lead`：今日头条，渲染在第一屏、是全页最大标题（站名留在刊头）。`kicker`（栏目眉题）、`headline`、`dek`（两行摘要）、`byline`、`time`、`tickers`（`{ticker, turnover_yi}`，渲染成带 logo 和成交额的标签）、`stat`（`{value, label}` 大数字callout）、`image`（`{src, caption, credit}` 头条配图，src 相对 site/ 根目录，图注含来源；可缺省，缺图或加载失败时整块隐藏）、`url`（外链，可为 null）。
- `items[]`：次条新闻。`kicker`（个股/交易所/资金面等）、`headline`、`dek`（一句话摘要）、`source`、`time`、`tickers`（代码数组，只显示 logo）、`url`。 每条可带 `image`（同 lead，渲染为标题上方缩略图+图注）。
- `events[]`：今日大事。`date`（`MM-DD`）、`weekday`、`time`、`title`、`detail`、`tickers`、`today`（true 时日期块反白并加朱红点）。
- `voices[]`：两个声音栏目（「币圈大佬都在想啥？」/「传统金融大佬都在说啥？」）的 X 帖子。每条带 `side`（`crypto` 或 `tradfi`，后端按账号分类）、`author`、`handle`、`time`、`excerpt`（一句短摘录）、`replies`/`reposts`/`likes`、`tickers`、`url`；某一边没有帖子时该栏显示「数据缺失」。
- `lead` 缺失时第一屏退回用 overview 的一句答案做大标题；整文件读不到或缺 `items/events` 时，次条、今日大事和两个大佬栏目分别显示「数据缺失」，不显示旧内容。示例文件里标题和帖子均为版式示例，接入真实来源后整文件替换。

## heat.json 成交量对照（01 区顶部对照带）

- `tradfi_total_volume`：美股全市场单日成交额，渲染成「币圈 24h 总量（overview.total_yi）vs 美股全市场」对照带与占比。`turnover_yi_usd`（亿美元）、`sample`（true 时页面标示例）、`source`、`note`。**真实版口径（后端，Muse）**：TradingView scanner 按成交额（股数×股价，不是股数）取全市场后过滤 OTC 与仙股再求和；注意时段口径不同——币圈是 24 小时滚动（含夜盘/周末），美股是单日成交额；USDT 与 USD 按 1:1 对照、未做汇率折算，页面脚注已写明。占比条按真实比例等比画，另有「放大 10 倍示意（非等比）」条并明确标注，不拉长真实比例。字段缺失时整带显示「数据缺失」。
- `volume_compare[]`：个股小对照（当前 SOXL/ANT/NVDA），每条 `ticker`、`crypto_yi`（币圈 24h 成交额，亿 USDT）、`tradfi_yi_usd`（该股美股单日成交额，亿美元）、`sample`。真实版 `tradfi_yi_usd` 同样走 TradingView scanner 按代码取成交额；ANT 这类币圈成交可能超过美股成交，页面会如实显示 >100%。详情页的成交量对照带复用这三只的值，其余代码读 `stocks.json` 每行的 `tradfi_turnover_yi_usd`（同口径，`tradfi_sample: true` 为示例，真实版由后端（Muse）按代码填，缺失时前端用确定性示例值并标示例）。
- 当前 `tradfi_total_volume`（4,850 亿美元）与 `volume_compare` 美股一侧均为示例值，币圈一侧为 12-24 快照；占比约 3.9% 是按示例美股总量算的，接入真值后自动重算。

## venues.json 结构（各家在买啥）

- `venues[]`：每家 `name`、`share_pct`、`turnover_yi`、`intro`，以及 `top_tickers[]`（每家最热三只，`{ticker, turnover_yi}`，示例值带 `sample: true`；缺失时该家显示「最热三只：数据缺失」）。
- `venues[].profile`：各所基本情况，渲染在每家最热三只上方。`products`（产品形态，如「永续合约 + bStocks 代币化股票」）、`listings`（上架美股标的数，数字）、`max_leverage`（最高杠杆，如 `"50×"`）、`tagline`（一句定位，缺失时退回 `intro`）；`sample: true` 时标的数与杠杆旁显示「示例」标记。整个 `profile` 缺失时只显示定位句，不留空位。
- `history_30d[]`：近 30 天每天各家成交额 + `total_yi`，画堆叠柱与合计线。
- 首页顺序：头条置顶 → 01 对照 → 02 大佬都在说啥 → 03 前 10（总量并入区块头）→ 04 各家在买啥，今天有啥事（交易所 + 今日大事 + 个股新闻合并）。

## 内页（2026-12-26 补齐）

- `common.js`：全站共享（数据读取、logo、行情条、详情链接）；`app.js` 只剩首页逻辑，各页先加载 `common.js`。
- `stocks.html` / `stocks.js`：全部股票，默认前 50，搜索覆盖全名单，点表头排序；排名口径有「按币圈成交额 / 按市值 / 按 TradingView 交易量」三档开关（`?basis=cap|tv` 直达对应模式），切换时名次、集中度条、表头和说明文案一起换，市值与 TradingView 两档多一列「币圈成交额名次」对照。TradingView 档按每行 `tradfi_turnover_yi_usd`（美股单日成交额，亿美元，当前示例）重排，集中度按样本美股成交额合计前端计算；真实版由后端（Muse）从 TradingView scanner 按成交额（股数×股价）取、过滤 OTC 与仙股。读 `sample-data/stocks.json`（60 行示例：前 10 为 12-24 快照，11 名以后版式示例；`concentration` / `cap_concentration` 为两种口径的前 10/20/30/50 占比）。每行 `market_cap_yi` 为市值（亿美元），ETF 无市值用基金规模并以 `cap_kind: "基金规模"` 标明（其余 `cap_kind: "市值"`）；**当前市值全是量级示意的示例值，真实版需后端接数据源（如 companiesmarketcap / StockAnalysis）按代码填，缺失时前端显示「—」**。详情页头部统计格也显示市值（示例）。
- `stock.html?t=代码` / `stock.js`：详情页。页眉是编辑部式大标题，按币圈成交占美股单日成交的比例自动生成（如「NVDA，币圈成交只占美股的 7.9%」「ANT，币圈炒得比美股还热」），眉题带全网名次，副行带公司名、名次变化和数据时间，`document.title` 同步大标题；美股一侧为示例值时页面保留示例徽章。大标题下有成交量对照带（币圈 24h vs 美股单日，TradingView 口径，占比 + 等比双条 + 口径脚注）。K 线按 PRD 由浏览器直连 Hyperliquid 小时线（`xyz:代码`，candleSnapshot），用 TradingView Lightweight Charts v4.2.3 画（自托管在 `assets/`，含 NOTICE，页面保留署名并链接 tradingview.com），标明 Hyperliquid 合约价、不是美股交易所成交价，读不到用示例线并标明；成交额趋势 7/30/365 天三档切换（365 档标题「自合约上线起」）、各家分布、多空、个股新闻为示例；财报只放外链（StockAnalysis/Finviz/SEC EDGAR，按代码生成），不放财报数字；资金费计算器为真实计算（本金×杠杆=名义价值，结算次数向下取整，按当前费率估算）。名单外代码显示字母块 logo + 示例值。
- `preipo.html` / `preipo.js`：pre-IPO 单独一块，读 `sample-data/preipo.json`，不进主排名。
- `data.html`：数据与口径（静态页，内容按 PRD 第 6 节），映射表下载指向仓库 `docs/tradfi_ticker_map.csv` 与 `tradfi_ticker_coverage.csv`。
- `reports.html` / `reports.js`：报告列表，读 `sample-data/reports.json`。
- 首页行情条股票项、对照表与前 10 代码、各家最热三只均可点进详情页；导航「建设中」已全部接通。
