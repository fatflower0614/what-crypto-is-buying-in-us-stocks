# 股票 logo

页面按代码找图：`assets/logos/<代码>.svg`，没有就找 `.png`，再没有就显示字母块
（`app.js` 的 `logoHtml` / `logoErr`）。所以新代码上榜不会出错，只是先没图。

## 给新代码补图

```bash
cd site/assets/logos
./fetch-logo.sh NVDA TSLA   # 一次可给多个代码
```

脚本依次试两个来源，存成本目录下的 `<代码>.svg` 或 `.png`：

1. Parqet：`https://assets.parqet.com/logos/symbol/<代码>`（多为 SVG，有些其实是 PNG，脚本按文件头判断）
2. FMP：`https://financialmodelingprep.com/image-stock/<代码>.png`

**下载完必须打开看一眼，确认是这家公司、且 22px 大小能认出来。** 已知坑（2026-12-26 核对）：

- `BTC`：Parqet 给的是灰度（Grayscale）的 G，不是比特币；现用 simple-icons 的比特币图。
- `SPCX`：这里指 SpaceX，Parqet 给的是 AXS 的同名 ETF；现用 simple-icons 的 SpaceX 图。
- `WTI` / `XAU`：石油/黄金商品，两个来源给的是 W&T Offshore 或没有；现用自制油滴 / Au 图。
- `ANT`：指 Anthropic，Parqet 没有；现用 simple-icons 的 Anthropic 图（FMP 的 ANT 也是这个标）。
- `SOXL` / `SOXS` / `KORU`：Direxion 杠杆 ETF，两家给的都是 Direxion 字样，小尺寸认不出；现用自制「3×▲/▼」色块。
- `HYPE`：两家都没有；现用 CoinMarketCap 的 Hyperliquid 图。
- `ETH`：Parqet 没有；现用 simple-icons 的以太坊图。

simple-icons 用法：`https://cdn.simpleicons.org/<品牌名小写>`，如 `anthropic`、`bitcoin`、`ethereum`、`spacex`。

自制图（SOXL/SOXS/KORU/XAU/WTI）就是本目录里手写的几个小 SVG，改颜色文字直接编辑即可。
