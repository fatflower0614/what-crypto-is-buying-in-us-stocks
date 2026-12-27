# backend — 数据流水线

Muse 接手后端（原 DSH）。按 PRD v1.2 第 6/7 节口径与 `site/README.md` 的
数据结构写；Grokbot 正在改 PRD，本实现与 PRD 有出入时以新 PRD 为准再同步。

## 运行

```bash
pip install requests
python3 backend/update_data.py            # 写 data/latest/ 等
python3 backend/validate.py               # 对照 site/sample-data 结构校验
python3 backend/update_data.py --skip-long-short   # 冒烟测试，跳过逐只多空请求
```

每 3 小时由 `.github/workflows/update-data.yml` 自动跑并提交 `data/`。
注意：workflow 文件首次推送可能需要仓库管理员权限（GitHub 对 workflow
文件的写入有额外限制）；本地已建好，推送时若被拒需波奇塔确认。

## 口径（PRD §6，写死在代码里）

- Binance 永续：原始字段 `underlyingType` 优先于映射表。`EQUITY`=美股上市
  进主排名；`PREMARKET`=未上市（OPENAI/MOONSHOT/OURA）进 pre-IPO，只按
  PRD §6 筛 EQUITY 会把它们全丢掉；`HK/KR/CN/TW_EQUITY`、商品/外汇/指数
  排除。USDT+USDC（1:1），USD1 不计；双 host 兜底（`fapi.binance.com`
  451 时切 `www.binance.com/fapi`）。ANT 只算 `ANTUSDT`，
  `ANTHROPICUSDT` 已结算不计。
- Binance bStocks / OKX X 前缀 / Gate xStocks+Ondo / Bitget rToken：代币化现货
  计入主排名并单独拆分。rToken 只用 v3 `platformTurnover24h`。
- OKX 永续成交额 = `vol24h * ctVal * last`：`vol24h` 是张数、`volCcy24h`
  是币数、`ctVal` 是每张币数（2026-12-26 实测 261 只映射股票永续
  ctVal 全为 1，如 NVDA 289,673 张 = 289,673 币 × $140.82 ≈ 4,079 万美元）。
  现货相反：`volCcy24h` 是计价币（USDT）金额，直接用。
- Bitget 永续筛选 `isRwa==YES`；Gate 筛选 `contract_type=="stocks"`
  （479 只，含非美上市与 9 只 `is_pre_market` 未上市公司，后者进 pre-IPO）；
  trade.xyz 用 Hyperliquid `metaAndAssetCtxs`（dex=xyz）的 `dayNtlVlm`。
- 映射以 `docs/tradfi_ticker_map.csv` 为准，但映射表本身有矛盾，不能只读
  它：未上市公司的行只有 Binance 标了未上市，OKX/Bitget/trade.xyz 都标
  US 股票（OPENAI 因此漏进主排名第 35 名）。代码里有显式覆盖名单
  `UNLISTED_OVERRIDE`（OPENAI/OURA/MOONSHOT/STRIPE/POLYMARKET/XAI，依据
  Binance PREMARKET、trade.xyz 实时 universe 等原始字段），名单内一律进
  pre-IPO。同一代码在各所 market 标记矛盾（US 与 HK/CN/KR/TW 并存）时
  非美标记优先，除非有已核对的美股行（SKHY ADR）或已知 ADR（JD/BILI）；
  KIOXIA 这类全表标 US 的境外上市股在 `NON_US_OVERRIDE` 里排除。
  Bitget 没有股票/盘前区分字段，未映射的 RWA 合约不再默认当美股纳入
  （会打印排除名单，等映射表补行）；Gate 没有映射表行，按基础代码对照
  其他所已证明的美股代码集合分类，非美/未知一律排除（SKHYNIX、SAMSUNG、
  TENCENT 等 104 只，量约 0.13 亿）；Binance EQUITY 未映射的
  仍按基础代码纳入，因为原始字段已证明是美股上市。
- 多空是账户数比例，取该股成交额最大一家的；trade.xyz 无多空，取不到为
  null（前端显示「暂无」）。资金费统一折算 8 小时，原始费率与周期保留在
  `data/tickers/<代码>.json` 的 `funding[]`。
- TradingView：NASDAQ/NYSE/AMEX、股价 ≥5 美元、股票+基金，成交额 =
  股价×股数；市值取 `market_cap_basic`，ETF 取 `aum` 并标「基金规模」。
  ApeWisdom 取 WSB 提及榜。
- 每源独立失败：`source_status` 写明 missing 原因，其余源照常出数；
  全部源失败时不写文件、退出码 1。缺失不拿旧数冒充。

## 今日答案 / 头条

默认模板生成（只用算出的事实）。设环境变量后走 LLM（OpenAI 兼容接口）：
`LLM_API_KEY`（GitHub Secrets）、`LLM_MODEL`、`LLM_BASE_URL`
（默认 DeepSeek）。输出校验：代码必须来自事实、数字必须能在事实里找到、
长度受限；校验不过自动退回模板。key 永不写进代码。

## 输出

`data/latest/{overview,top10,stocks,heat,venues,preipo,news,reports}.json`、
`data/tickers/<代码>.json`（前 50）、`data/history/YYYY-MM-DD.json`（每日
快照，名次变化与 30 天趋势靠它累积）、`data/reports/YYYY-MM-DD.md`（日报
存根）。news 的 items/events/voices 不由流水线编造：保留上一版文件内容，
等新闻/X 来源接入后填充；lead 头条每轮重新生成，配图字段保留。

## 已知缺口

- Bybit 已于 2026-12-26 移除：它按 IP 国家整站拦截，美国出口（含
  GitHub Actions）连公开行情接口都 403，官方备用/区域域名同样被拦。
  第五家换 Gate.io（`api.gateio.ws`；`api.gate.com` 本机不通）。
  Gate 单位：`volume_24h` 是张数、`volume_24h_base` 是币数
  （=张数×`quanto_multiplier`，多为 0.01）、`volume_24h_quote` 是
  USDT 成交额，直接用后者（NVDA 4,442,106 张×0.01=44,421 币
  ×$140.94≈622 万美元）；现货代币化 `quote_volume` 是 USDT。
  Gate 多空取 contracts 的 `long_users/short_users` 账户数。
- 30 天趋势/名次变化要靠 history 快照逐日累积，头几天为空（不补假数）。
- 交易所 profile 的最高杠杆 Bitget/trade.xyz/Gate 能从接口取，其余为 null；Gate 标的数按实际纳入的美股代码数计（映射表暂无 Gate 行）。
- 新闻条目、今日大事、大佬栏目（X）尚未接来源，现为保留上一版/空。
- 前端两处写死待改：首页环形图中心数字写死 147.96 亿；资金费为 null
  时 `app.js` 会报错（后端已尽量用别家费率兜底并标 funding_venue）。
