/* 股票详情：stock.html?t=SOXL
   K 线按 PRD 由浏览器直接拉 Hyperliquid 小时线（xyz:代码），拉不到就用示例线并标明；
   其余模块读 stocks.json（示例），名单外代码用确定性示例值 + 字母块 logo。 */
"use strict";
const TICKER = (new URLSearchParams(location.search).get("t") || "SOXL").toUpperCase().replace(/[^A-Z0-9.\-]/g,"") || "SOXL";
document.title = TICKER + " · 股票详情 · 币圈美股在买啥？";
/* 确定性伪随机：同一代码每次打开示例值一致 */
function seeded(seedStr){
  let h = 2166136261;
  for(const ch of seedStr) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
}
const rnd = seeded(TICKER);

function sampleCandles(n = 72){
  let price = 20 + rnd() * 280;
  const out = [], now = Date.now();
  for(let i = 0; i < n; i++){
    const open = price;
    price = Math.max(1, price * (1 + (rnd() - 0.47) * 0.035));
    out.push({ t: now - (n - i) * 3600e3, o: open, c: price,
      h: Math.max(open, price) * (1 + rnd() * 0.008),
      l: Math.min(open, price) * (1 - rnd() * 0.008), v: 0.4 + rnd() });
  }
  return out;
}
async function fetchHyperliquidCandles(){
  const end = Date.now(), start = end - 72 * 3600e3;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try{
    const r = await fetch("https://api.hyperliquid.xyz/info", {
      method: "POST", headers: {"Content-Type": "application/json"}, signal: ctrl.signal,
      body: JSON.stringify({type: "candleSnapshot", req: {coin: "xyz:" + TICKER, interval: "1h", startTime: start, endTime: end}}),
    });
    if(!r.ok) throw new Error("HL " + r.status);
    const rows = await r.json();
    if(!Array.isArray(rows) || rows.length < 8) throw new Error("HL empty");
    return rows.map(x => ({t: x.t, o: +x.o, c: +x.c, h: +x.h, l: +x.l, v: +x.v}));
  } finally { clearTimeout(timer); }
}
/* K 线：Lightweight Charts（TradingView 开源库，页面保留 NOTICE 并链接 tradingview.com） */
let kSeries = null;
function initKline(){
  const el = $("kline");
  if(!window.LightweightCharts){ el.textContent = "图表库没加载出来，刷新试试。"; return false; }
  const chart = LightweightCharts.createChart(el, {
    height: 380, autoSize: true,
    layout: { background: { color: "#ffffff" }, textColor: "#8f897d",
      fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 },
    grid: { vertLines: { color: "#f3efe6" }, horzLines: { color: "#ece8df" } },
    rightPriceScale: { borderColor: "#e3ddd0" },
    timeScale: { borderColor: "#e3ddd0", timeVisible: true, secondsVisible: false },
  });
  kSeries = chart.addCandlestickSeries({
    upColor: "#12994f", downColor: "#d64541",
    wickUpColor: "#12994f", wickDownColor: "#d64541", borderVisible: false,
  });
  return true;
}
function setKline(candles){
  if(!kSeries) return;
  const seen = new Set(), data = [];
  candles.forEach(c => {
    const t = Math.floor(c.t / 1000);
    if(seen.has(t)) return; seen.add(t);
    data.push({ time: t, open: c.o, high: c.h, low: c.l, close: c.c });
  });
  data.sort((a,b) => a.time - b.time);
  kSeries.setData(data);
}
function drawVol(canvas, series, leftLabel){
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,W,H);
  const padL = 8, padR = 8, padT = 18, padB = 24;
  const max = Math.max(...series) * 1.12;
  const bw = (W - padL - padR) / series.length;
  series.forEach((v, i) => {
    const h = v / max * (H - padT - padB);
    ctx.fillStyle = i === series.length - 1 ? "#c77400" : "#2456a6";
    ctx.fillRect(padL + i*bw + bw*0.16, H - padB - h, Math.max(1, bw*0.68), h);
  });
  ctx.font = "12px 'IBM Plex Mono', monospace"; ctx.fillStyle = "#8f897d";
  ctx.fillText("最高 " + (max/1.12).toFixed(1) + " 亿", padL, 13);
  ctx.fillText(leftLabel, padL, H - 6);
  const s = "今天"; ctx.fillText(s, W - padR - ctx.measureText(s).width, H - 6);
}

(async () => {
  $("st-logo").innerHTML = logoHtml(TICKER, "logo-xl");
  $("st-ticker").textContent = TICKER;
  let row = null, stocksMeta = null;
  try{
    const stocks = await load("stocks.json");
    stocksMeta = stocks;
    row = (stocks.items || []).find(it => it.ticker === TICKER) || null;
  }catch(e){ console.error(e); }
  const total = row ? row.total_yi : Math.round((0.1 + rnd() * 1.8) * 100) / 100;
  const ls = row && row.long_short_accounts
    ? row.long_short_accounts
    : {venue: "Binance", long_share: Math.round((0.4 + rnd() * 0.25) * 1000) / 1000};
  ls.short_share = Math.round((1 - ls.long_share) * 1000) / 1000;
  const funding = (row && row.funding_8h_pct != null) ? row.funding_8h_pct : Math.round((rnd() * 0.07 - 0.02) * 10000) / 10000;
  $("st-name").textContent = row ? row.name : "（名单外代码，示例值）";

  /* 成交量对照：币圈 24h vs 美股单日（TradingView 口径）。
     SOXL/ANT/NVDA 复用 heat.json volume_compare，其余读 stocks.json 的
     tradfi_turnover_yi_usd（示例），名单外代码用确定性示例值。 */
  let tradfiYi = row && row.tradfi_turnover_yi_usd != null ? row.tradfi_turnover_yi_usd : null;
  try{
    const heat = await load("heat.json");
    const vc = (heat.volume_compare || []).find(x => x.ticker === TICKER);
    if(vc && vc.tradfi_yi_usd != null) tradfiYi = vc.tradfi_yi_usd;
  }catch(e){ console.error(e); }
  if(tradfiYi == null) tradfiYi = Math.round(total / (0.05 + rnd() * 0.45) * 10) / 10;
  const vcShare = tradfiYi > 0 ? total / tradfiYi * 100 : 0;
  const vcShareTxt = vcShare >= 100 ? String(Math.round(vcShare))
    : vcShare.toFixed(1).replace(/\.0$/, "");

  /* 编辑部式大标题：按币圈成交占美股的比例生成（美股一侧为示例值，页面有示例徽章） */
  const headline =
    vcShare >= 150 ? TICKER + "，币圈炒得比美股还热" :
    vcShare >= 100 ? TICKER + "，币圈成交已经超过美股" :
    vcShare >= 70  ? TICKER + "，币圈成交快赶上美股了" :
    vcShare >= 60  ? TICKER + "，币圈成交顶得上美股大半" :
    vcShare >= 40  ? TICKER + "，币圈成交顶得上美股一半" :
    vcShare >= 15  ? TICKER + "，币圈成交约是美股的 " + vcShareTxt + "%" :
    vcShare >= 5   ? TICKER + "，币圈成交只占美股的 " + vcShareTxt + "%" :
                     TICKER + "，币圈这边还只是美股的零头";
  $("st-headline").textContent = headline;
  document.title = headline + " · 币圈美股在买啥？";
  $("st-kicker").innerHTML = "股票详情" +
    (row ? " · 全网第 " + row.rank + " 名" : "") +
    ' · <a href="stocks.html">全部股票</a>';
  $("st-meta").textContent = row
    ? `${row.name} · 全网第 ${row.rank} 名 · 名次变化 ${row.rank_change_24h > 0 ? "↑" + row.rank_change_24h : row.rank_change_24h < 0 ? "↓" + (-row.rank_change_24h) : "—"}（比 24 小时前）· 数据时间 ${genParts(stocksMeta)?genParts(stocksMeta).time:"—"}（北京时间${stocksMeta&&stocksMeta.sample?"，示例":""}）`
    : "不在示例名单里，下面是版式示例值；真实版按代码读 data/tickers/" + TICKER + ".json。";

  const vcMax = Math.max(total, tradfiYi);
  $("st-volcompare").innerHTML = `
  <div class="vol-compare st-vc">
    <div class="vc-head">
      <h3 class="col-title">成交量对照 · 币圈 vs 美股</h3>
      ${row && row.tradfi_sample ? '<span class="news-sample-stamp">美股一侧为示例值 · 接入 TradingView 后替换</span>' : ""}
    </div>
    <div class="vc-stats">
      <div class="vc-stat">
        <span class="vc-stat-label"><span class="col-tag tag-crypto">币圈美股</span>24h 成交额</span>
        <span class="vc-stat-num">${fmt(total)}<span class="vc-stat-unit">亿 USDT</span></span>
        <span class="vc-stat-note">${esc(coverageNote(stocksMeta))} · 24 小时滚动</span>
      </div>
      <div class="vc-share">
        <span class="vc-share-num">≈${vcShareTxt}%</span>
        <span class="vc-share-label">${vcShare >= 100 ? "币圈已超过美股单日成交" : "币圈约占美股单日成交"}</span>
      </div>
      <div class="vc-stat vc-stat-tradfi">
        <span class="vc-stat-label"><span class="col-tag tag-tradfi">传统金融</span>美股单日成交额</span>
        <span class="vc-stat-num">${fmt(tradfiYi, 1)}<span class="vc-stat-unit">亿美元${row&&row.tradfi_sample?"（示例）":""}</span></span>
        <span class="vc-stat-note">TradingView 口径</span>
      </div>
    </div>
    <div class="vc-bars st-vc-bars">
      <div class="vc-barline"><span class="vc-side vc-side-crypto">币圈</span>
        <span class="vc-track"><span class="vc-fill vc-fill-crypto" style="width:${(total/vcMax*100).toFixed(1)}%"></span></span>
        <span class="vc-val">${fmt(total)} 亿</span></div>
      <div class="vc-barline"><span class="vc-side vc-side-tradfi">美股</span>
        <span class="vc-track"><span class="vc-fill vc-fill-tradfi" style="width:${(tradfiYi/vcMax*100).toFixed(1)}%"></span></span>
        <span class="vc-val">${fmt(tradfiYi, 1)} 亿美元</span></div>
    </div>
    <p class="chart-note vc-note">口径：币圈为 24 小时滚动成交额（含夜盘/周末），美股为单日成交额（TradingView 口径${row&&row.tradfi_sample?"，当前为示例值":""}），两边时段不完全对齐；USDT 与 USD 按 1:1 对照，未做汇率折算。双条按真实比例等比画。</p>
  </div>`;
  $("st-stats").innerHTML = [
    [fmt(total) + " 亿", "24h 成交额（USDT）"],
    [row ? row.share_pct.toFixed(2) + "%" : "—", "占币圈美股全市场"],
    [row && row.market_cap_yi != null ? fmtMarketCap(row.market_cap_yi) + " 美元" : "—",
     (row && row.cap_kind === "基金规模" ? "基金规模（ETF 无市值）" : "市值") + (stocksMeta&&stocksMeta.sample?"（示例）":"")],
    [(funding >= 0 ? "+" : "") + funding.toFixed(4) + "%", "资金费（8 小时口径）"],
    [(ls.long_share * 100).toFixed(1) + "%", "多头账户占比（" + ls.venue + "）"],
  ].map(([v,l]) => `<div class="stat-cell"><span class="sv" style="font-size:24px">${esc(v)}</span><span class="sl">${esc(l)}</span></div>`).join("");

  /* K 线：先示例占位，再尝试 Hyperliquid 真线 */
  initKline();
  setKline(sampleCandles());
  $("kline-note").textContent = "示例 K 线（版式演示）。正在尝试读取 Hyperliquid 小时线…";
  try{
    const candles = await fetchHyperliquidCandles();
    setKline(candles);
    $("kline-note").textContent = "Hyperliquid 小时线（浏览器直连读取）。这是 Hyperliquid 上的合约价，不是美股交易所的成交价；盘前、盘后和周末也能看到。";
  }catch(e){
    $("kline-note").textContent = "示例 K 线（版式演示）：Hyperliquid 小时线这次没读到（" + TICKER + " 可能不在 xyz 市场或网络不通）。真实线为 Hyperliquid 合约价，不是美股交易所成交价。";
    console.error(e);
  }

  /* 成交额趋势：7 / 30 / 365 天三档（示例序列，365 档为自合约上线起） */
  const base = total || 1;
  function volSeries(days){
    const r = seeded(TICKER + "-vol-" + days);
    const n = days === 365 ? 180 : days; /* 示例：合约上线约半年 */
    const s = Array.from({length: n}, (_, i) =>
      Math.round(base * (0.3 + 0.7 * (i / Math.max(1, n - 1))) * (0.65 + r() * 0.75) * 100) / 100);
    s[n - 1] = total;
    return s;
  }
  function showVol(days){
    document.querySelectorAll(".vol-tabs button").forEach(b =>
      b.classList.toggle("on", +b.dataset.days === days));
    $("vol-title").textContent = days === 365
      ? "成交额趋势 · 自合约上线起（示例）"
      : "近 " + days + " 天成交额（示例）";
    drawVol($("voltrend"), volSeries(days),
      days === 365 ? "合约上线" : days + " 天前");
  }
  document.querySelectorAll(".vol-tabs button").forEach(b =>
    b.addEventListener("click", () => showVol(+b.dataset.days)));
  showVol(30);

  /* 分析师观点与财报：只放链接，不放数字 */
  const tk = encodeURIComponent(TICKER);
  $("st-links").innerHTML = [
    ["StockAnalysis 财报与分析师", "https://stockanalysis.com/stocks/" + tk + "/financials/"],
    ["Finviz 报价与分析师观点", "https://finviz.com/quote.ashx?t=" + tk],
    ["SEC EDGAR filings 检索", "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&ticker=" + tk + "&type=10-K"],
  ].map(([label, url]) =>
    `<a href="${url}" target="_blank" rel="noopener">${esc(TICKER)} · ${label} ↗</a>`).join("<br>");

  /* 各家分布 + 五家资金费：读 data/tickers/{CODE}.json 真实字段。
     by_venue_yi 为各家 24h 成交额（亿 USDT），funding 为各家费率数组。
     读不到就如实显示暂无，不用随机份额冒充。 */
  let detail = null;
  try{
    const r = await fetch("../data/tickers/" + encodeURIComponent(TICKER) + ".json", {cache:"no-store"});
    if(r.ok) detail = await r.json();
  }catch(e){ console.error(e); }
  const byVenue = (detail && detail.by_venue_yi) || null;
  if(byVenue && Object.keys(byVenue).length){
    const vTotal = VENUE_ORDER.reduce((sum,v) => sum + (byVenue[v]||0), 0);
    const shares = VENUE_ORDER.map(v => ({venue:v, yi:byVenue[v]||0,
      pct: vTotal ? (byVenue[v]||0)/vTotal*100 : 0}));
    $("st-venues").innerHTML = `
    <div class="venue-stack">${shares.filter(x=>x.pct>0).map(x =>
      `<div style="width:${x.pct.toFixed(1)}%;background:${VENUE_COLORS[x.venue]}" title="${esc(x.venue)} ${x.pct.toFixed(1)}%">${x.pct >= 9 ? x.pct.toFixed(0) + "%" : ""}</div>`).join("")}</div>
    <div class="venue-legend">${shares.map(x => `
      <div class="venue-legend-row"><span class="sw" style="background:${VENUE_COLORS[x.venue]}"></span>
      <span class="vn">${esc(x.venue)}</span><span class="vs">${fmt(x.yi)} 亿 · ${x.pct.toFixed(1)}%</span></div>`).join("")}</div>
    <p class="chart-note">各家 24h 成交额（亿 USDT）与占比，合计 ${fmt(vTotal)} 亿。</p>`;
  } else {
    $("st-venues").innerHTML = `<div class="missing">暂无各家分布数据。</div>`;
  }
  const fundingRows = (detail && detail.funding) || [];
  const fundingByVenue = Object.fromEntries(fundingRows.map(f => [f.venue, f]));
  $("st-funding-venues").innerHTML = `
    <div class="venue-legend">${VENUE_ORDER.map(v => {
      const f = fundingByVenue[v];
      const rate = f && f.rate_8h != null ? f.rate_8h * 100 : null;
      return `<div class="venue-legend-row"><span class="sw" style="background:${VENUE_COLORS[v]}"></span>
      <span class="vn">${esc(v)}</span>
      <span class="vs">${rate == null ? "暂无" : `<span class="chg ${rate>=0?"up":"down"}">${rate>=0?"+":""}${rate.toFixed(4)}%</span>`}</span>
      <span class="vv">${f && f.interval_hours ? "每 " + f.interval_hours + " 小时结算" : ""}</span></div>`;
    }).join("")}</div>
    <p class="chart-note">统一换算为 8 小时口径对比。美股休市期间，Binance/Bitget/Gate 等会把股票合约资金费设为 0（接口原始值，合约照常交易），美股开市后恢复计费；trade.xyz 链上仍逐小时计费。显示「暂无」才是没取到。</p>`;

  /* 多空 */
  $("st-ls").innerHTML = `
    <div class="ls-bar" style="height:14px"><div class="ls-long" style="width:${(ls.long_share*100).toFixed(1)}%"></div><div class="ls-short" style="width:${(ls.short_share*100).toFixed(1)}%"></div></div>
    <div class="ls-note" style="font-size:13px">多 ${(ls.long_share*100).toFixed(1)}% · 空 ${(ls.short_share*100).toFixed(1)}%（${esc(ls.venue)}，账户数）</div>
    <p class="chart-note">账户数比例，不是资金金额；显示成交额最大那一家的口径，取不到时显示「暂无」。</p>`;

  /* 个股新闻：读 news.json 里该代码的真实标题+外链（后端 RSS，
     范围为币圈成交前十）；不在前十或读不到就如实显示暂无。 */
  try{
    const news = await load("news.json");
    const rows = (news.items || []).filter(it => (it.tickers || []).includes(TICKER));
    $("st-news").innerHTML = rows.length ? rows.map(it => `<article class="news-item" style="border-bottom:1px solid var(--line-soft)">
      <p class="news-kicker kicker-sm">${esc(it.kicker || "个股")}</p>
      <h4 class="news-headline">${it.url?`<a class="news-link" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.headline)}</a>`:esc(it.headline)}</h4>
      <div class="news-item-foot"><p class="news-meta">${esc(it.source || "")}<span class="dot">·</span>${esc(it.time || "")}</p>
      <span class="news-item-tks">${logoHtml(TICKER,"logo-sm")}</span></div>
    </article>`).join("")
      : `<div class="missing">暂无 ${esc(TICKER)} 的个股新闻（新闻范围为币圈成交前十，每轮更新刷新）。</div>`;
  }catch(e){
    console.error(e);
    $("st-news").innerHTML = `<div class="missing">数据缺失：个股新闻暂时读不到。</div>`;
  }

  /* 资金费计算器 */
  $("c-rate").value = funding.toFixed(4);
  function calc(){
    const principal = Math.max(0, +$("c-principal").value || 0);
    const lev = Math.max(0, +$("c-lev").value || 0);
    const side = $("c-side").value;
    const ratePct = +$("c-rate").value || 0;
    const hours = Math.max(0, +$("c-hours").value || 0);
    const interval = +$("c-interval").value || 8;
    const position = principal * lev;
    const count = Math.floor(hours / interval);
    const per = position * ratePct / 100;              /* 多头视角：正=付出 */
    const totalFee = per * count * (side === "long" ? 1 : -1);
    const perSide = per * (side === "long" ? 1 : -1);
    const word = v => v > 0 ? `<span class="pay">付出</span>` : v < 0 ? `<span class="recv">收取</span>` : "不付不收";
    $("calc-out").innerHTML = `
      <div class="co-row"><span>仓位名义价值</span><b>${fmt(position,0)} USDT</b></div>
      <div class="co-row"><span>每 ${interval} 小时结算一次，你${word(perSide)}</span><b>${fmt(Math.abs(perSide))} USDT</b></div>
      <div class="co-row"><span>持有 ${hours} 小时，结算次数（向下取整）</span><b>${count} 次</b></div>
      <div class="co-row co-main"><span>合计${word(totalFee)}（按当前费率估算）</span><b>${fmt(Math.abs(totalFee))} USDT</b></div>`;
  }
  ["c-principal","c-lev","c-side","c-rate","c-hours","c-interval"].forEach(id =>
    $(id).addEventListener("input", calc));
  calc();
})();
