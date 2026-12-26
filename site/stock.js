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
function drawKline(canvas, candles){
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = canvas.width, H = canvas.height;
  canvas.style.aspectRatio = W + "/" + H;
  const ctx = canvas.getContext("2d");
  ctx.scale(1,1); ctx.clearRect(0,0,W,H);
  const padL = 8, padR = 74, padT = 16, padB = 30;
  const hi = Math.max(...candles.map(c => c.h)), lo = Math.min(...candles.map(c => c.l));
  const span = (hi - lo) || 1, top = hi + span * 0.06, bot = lo - span * 0.06;
  const x = i => padL + (i + 0.5) * (W - padL - padR) / candles.length;
  const y = v => padT + (top - v) / (top - bot) * (H - padT - padB);
  ctx.font = "12px 'IBM Plex Mono', monospace";
  for(let g = 0; g <= 4; g++){
    const v = bot + (top - bot) * g / 4, yy = y(v);
    ctx.strokeStyle = "#ece8df"; ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
    ctx.fillStyle = "#8f897d"; ctx.fillText(v >= 100 ? v.toFixed(0) : v.toFixed(2), W - padR + 8, yy + 4);
  }
  const bw = Math.max(2, (W - padL - padR) / candles.length * 0.62);
  candles.forEach((c, i) => {
    const up = c.c >= c.o, col = up ? "#12994f" : "#d64541";
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x(i), y(c.h)); ctx.lineTo(x(i), y(c.l)); ctx.stroke();
    const y1 = y(Math.max(c.o, c.c)), y2 = y(Math.min(c.o, c.c));
    ctx.fillRect(x(i) - bw/2, y1, bw, Math.max(1.5, y2 - y1));
  });
  const fmtT = t => { const d = new Date(t); return (d.getMonth()+1) + "-" + String(d.getDate()).padStart(2,"0") + " " + String(d.getHours()).padStart(2,"0") + ":00"; };
  ctx.fillStyle = "#8f897d";
  ctx.fillText(fmtT(candles[0].t), padL, H - 8);
  const last = fmtT(candles[candles.length-1].t);
  ctx.fillText(last, W - padR - ctx.measureText(last).width, H - 8);
  return candles[candles.length-1].c;
}
function drawVol(canvas, series){
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,W,H);
  const padL = 8, padR = 8, padT = 18, padB = 24;
  const max = Math.max(...series) * 1.12;
  const bw = (W - padL - padR) / series.length;
  series.forEach((v, i) => {
    const h = v / max * (H - padT - padB);
    ctx.fillStyle = i === series.length - 1 ? "#c77400" : "#2456a6";
    ctx.fillRect(padL + i*bw + bw*0.16, H - padB - h, bw*0.68, h);
  });
  ctx.font = "12px 'IBM Plex Mono', monospace"; ctx.fillStyle = "#8f897d";
  ctx.fillText("最高 " + max.toFixed(1) + " 亿", padL, 13);
  ctx.fillText("30 天前", padL, H - 6);
  const s = "今天"; ctx.fillText(s, W - padR - ctx.measureText(s).width, H - 6);
}

(async () => {
  $("st-logo").innerHTML = logoHtml(TICKER, "logo-xl");
  $("st-ticker").textContent = TICKER;
  let row = null;
  try{
    const stocks = await load("stocks.json");
    row = (stocks.items || []).find(it => it.ticker === TICKER) || null;
  }catch(e){ console.error(e); }
  const total = row ? row.total_yi : Math.round((0.1 + rnd() * 1.8) * 100) / 100;
  const ls = row && row.long_short_accounts
    ? row.long_short_accounts
    : {venue: "Binance", long_share: Math.round((0.4 + rnd() * 0.25) * 1000) / 1000};
  ls.short_share = Math.round((1 - ls.long_share) * 1000) / 1000;
  const funding = row ? row.funding_8h_pct : Math.round((rnd() * 0.07 - 0.02) * 10000) / 10000;
  $("st-name").textContent = row ? row.name : "（名单外代码，示例值）";
  $("st-meta").textContent = row
    ? `全网第 ${row.rank} 名 · 名次变化 ${row.rank_change_24h > 0 ? "↑" + row.rank_change_24h : row.rank_change_24h < 0 ? "↓" + (-row.rank_change_24h) : "—"}（比 24 小时前）· 数据时间 2026-12-24 15:05（北京时间，示例）`
    : "不在示例名单里，下面是版式示例值；真实版按代码读 data/tickers/" + TICKER + ".json。";
  $("st-stats").innerHTML = [
    [fmt(total) + " 亿", "24h 成交额（USDT）"],
    [row ? row.share_pct.toFixed(2) + "%" : "—", "占币圈美股全市场"],
    [(funding >= 0 ? "+" : "") + funding.toFixed(4) + "%", "资金费（8 小时口径）"],
    [(ls.long_share * 100).toFixed(1) + "%", "多头账户占比（" + ls.venue + "）"],
  ].map(([v,l]) => `<div class="stat-cell"><span class="sv" style="font-size:24px">${esc(v)}</span><span class="sl">${esc(l)}</span></div>`).join("");

  /* K 线：先示例占位，再尝试 Hyperliquid 真线 */
  const kCanvas = $("kline");
  drawKline(kCanvas, sampleCandles());
  $("kline-note").textContent = "示例 K 线（版式演示）。正在尝试读取 Hyperliquid 小时线…";
  try{
    const candles = await fetchHyperliquidCandles();
    drawKline(kCanvas, candles);
    $("kline-note").textContent = "Hyperliquid 小时线（浏览器直连读取）。这是 Hyperliquid 上的合约价，不是美股交易所的成交价；盘前、盘后和周末也能看到。";
  }catch(e){
    $("kline-note").textContent = "示例 K 线（版式演示）：Hyperliquid 小时线这次没读到（" + TICKER + " 可能不在 xyz 市场或网络不通），真实版读到后标明「Hyperliquid 合约价，不是美股交易所成交价」。";
    console.error(e);
  }

  /* 成交额趋势（示例 30 天） */
  const base = total || 1;
  const series = Array.from({length: 30}, (_, i) =>
    Math.round(base * (0.45 + 0.55 * (i / 29)) * (0.7 + rnd() * 0.7) * 100) / 100);
  series[29] = total;
  drawVol($("voltrend"), series);

  /* 各家分布（示例份额） */
  let weights = VENUE_ORDER.map(() => 0.3 + rnd());
  weights[0] *= 3.2; /* Binance 通常最大 */
  const wSum = weights.reduce((a,b) => a+b, 0);
  const shares = VENUE_ORDER.map((v,i) => ({venue: v, pct: weights[i]/wSum*100}));
  $("st-venues").innerHTML = `
    <div class="venue-stack">${shares.map(s =>
      `<div style="width:${s.pct.toFixed(1)}%;background:${VENUE_COLORS[s.venue]}" title="${esc(s.venue)} ${s.pct.toFixed(1)}%">${s.pct >= 9 ? s.pct.toFixed(0) + "%" : ""}</div>`).join("")}</div>
    <div class="venue-legend">${shares.map(s => `
      <div class="venue-legend-row"><span class="sw" style="background:${VENUE_COLORS[s.venue]}"></span>
      <span class="vn">${esc(s.venue)}</span><span class="vs">${s.pct.toFixed(1)}%</span>
      <span class="vv">${fmt(total * s.pct / 100)} 亿</span></div>`).join("")}</div>
    <p class="chart-note">100% 横向堆叠条，示例份额；真实版按各家该股成交额计算。</p>`;

  /* 多空 */
  $("st-ls").innerHTML = `
    <div class="ls-bar" style="height:14px"><div class="ls-long" style="width:${(ls.long_share*100).toFixed(1)}%"></div><div class="ls-short" style="width:${(ls.short_share*100).toFixed(1)}%"></div></div>
    <div class="ls-note" style="font-size:13px">多 ${(ls.long_share*100).toFixed(1)}% · 空 ${(ls.short_share*100).toFixed(1)}%（${esc(ls.venue)}，账户数）</div>
    <p class="chart-note">账户数比例，不是资金金额；显示成交额最大那一家的口径，取不到时显示「暂无」。</p>`;

  /* 个股新闻（示例） */
  $("st-news").innerHTML = [
    ["个股", TICKER + " 成交额排全网第 " + (row ? row.rank : "—") + "，币圈这边比传统金融热", "示例摘要：真实版放 Yahoo 按代码 RSS 与 Google News 标题和外链，只放标题不转载正文。"],
    ["资金面", "多头账户 " + (ls.long_share*100).toFixed(0) + "%，资金费 " + (funding >= 0 ? "为正，多头在付钱" : "为负，空头在付钱"), "示例摘要：热度归因只给带来源的「可能原因」，注明不是因果。"],
    ["X 热帖", "大佬们在 X 上怎么聊 " + TICKER, "示例占位：真实版只放帖子链接、作者、时间、互动数和一句短摘录。"],
  ].map(([k,h,d]) => `<article class="news-item" style="border-bottom:1px solid var(--line-soft)">
      <p class="news-kicker kicker-sm">${esc(k)}</p>
      <h4 class="news-headline">${esc(h)}</h4>
      <p class="news-dek">${esc(d)}</p>
      <div class="news-item-foot"><p class="news-meta">示例来源<span class="dot">·</span>接入后替换</p>
      <span class="news-item-tks">${logoHtml(TICKER,"logo-sm")}</span></div>
    </article>`).join("");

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
