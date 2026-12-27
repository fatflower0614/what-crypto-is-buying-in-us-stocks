/* 热股雷达：读 data/latest/radar.json。
   热力图面积 = total_yi（24h 成交额，亿 USDT），颜色 = change_24h_pct（美股习惯绿涨红跌，null 灰）。
   事件只用数据文件里的真实新闻/X 观点；没有 event 就明说没有，不编原因。 */
"use strict";

const VENUES = ["Binance", "OKX", "Bitget", "Gate", "trade.xyz"];
let radar = null;
let selected = null;
let gapFilter = "全部";

const chgText = (v) => v == null ? "暂无涨跌" : (v > 0 ? "+" : "") + Number(v).toFixed(2) + "%";
const chgCls = (v) => v == null || v === 0 ? "flat" : v > 0 ? "up" : "down";
const rankText = (v) => v == null ? "" : v > 0 ? `排名 ↑${v}` : v < 0 ? `排名 ↓${-v}` : "排名持平";

/* 涨跌 → 颜色：|涨跌| 2% 封顶，越深越极端；null 中性灰，不当 0。 */
function tileColor(v) {
  if (v == null) return "#6b7686";
  const t = Math.min(Math.abs(v) / 2, 1);
  const mix = (a, b) => Math.round(a + (b - a) * t);
  const from = [141, 153, 168];
  const to = v >= 0 ? [10, 110, 60] : [168, 28, 34];
  return `rgb(${mix(from[0], to[0])},${mix(from[1], to[1])},${mix(from[2], to[2])})`;
}

/* Squarified treemap：items 带 value，返回每个 item 的 {x,y,w,h}（像素）。 */
function squarify(items, x, y, w, h) {
  const out = new Map();
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total || w <= 0 || h <= 0) return out;
  const scale = (w * h) / total;
  let rest = items.map(i => ({ ...i, area: i.value * scale }));
  let rx = x, ry = y, rw = w, rh = h;
  const worst = (row, side) => {
    const s = row.reduce((a, r) => a + r.area, 0);
    return Math.max(...row.map(r => Math.max(side * side * r.area / (s * s), (s * s) / (side * side * r.area))));
  };
  while (rest.length) {
    const side = Math.min(rw, rh);
    let row = [rest[0]];
    while (rest.length > row.length && worst(row, side) >= worst([...row, rest[row.length]], side)) {
      row.push(rest[row.length]);
    }
    const rowArea = row.reduce((a, r) => a + r.area, 0);
    if (rw >= rh) {
      const colW = rowArea / rh;
      let cy = ry;
      for (const r of row) { const hh = r.area / colW; out.set(r.key, { x: rx, y: cy, w: colW, h: hh }); cy += hh; }
      rx += colW; rw -= colW;
    } else {
      const rowH = rowArea / rw;
      let cx = rx;
      for (const r of row) { const ww = r.area / rowH; out.set(r.key, { x: cx, y: ry, w: ww, h: rowH }); cx += ww; }
      ry += rowH; rh -= rowH;
    }
    rest = rest.slice(row.length);
  }
  return out;
}

function eventHtml(ev) {
  if (!ev) return `<p class="dc-none">这只暂时没有关联的真实新闻或 X 观点，不硬编原因。</p>`;
  const kind = ev.kind === "voice" ? "X 观点" : "新闻";
  return `<div class="dc-event"><span class="kind">${kind}</span>
    <div><a href="${esc(ev.url)}" target="_blank" rel="noopener">${esc(ev.title)}</a></div>
    <div class="dc-meta">${esc(ev.source || "")}${ev.time ? " · " + esc(ev.time) : ""} · 点标题看原文</div></div>`;
}

function showDetail(h) {
  selected = h.ticker;
  document.querySelectorAll(".tile").forEach(t => t.classList.toggle("sel", t.dataset.tk === h.ticker));
  $("detail-card").innerHTML = `
    <div class="dc-kicker">${esc(h.sector)}${h.etf_leverage ? " · " + esc(h.etf_leverage) : ""}</div>
    <h3>${esc(h.ticker)}</h3>
    <div class="dc-name">${esc(h.name || "")}</div>
    <div class="dc-grid">
      <div>24h 涨跌<b class="${chgCls(h.change_24h_pct)}">${chgText(h.change_24h_pct)}</b></div>
      <div>24h 成交额<b>${fmt(h.total_yi)} 亿</b></div>
      <div>占前 40<b>${h.share_pct != null ? fmt(h.share_pct, 1) + "%" : "—"}</b></div>
      <div>最热交易所<b>${esc(h.top_venue || "—")}</b></div>
    </div>
    ${h.rank_change_24h != null ? `<div class="dc-meta" style="margin-bottom:10px">${rankText(h.rank_change_24h)}（24h）${h.change_venue ? " · 涨跌取 " + esc(h.change_venue) + " 合约" : ""}</div>` : ""}
    ${eventHtml(h.event)}
    <a class="dc-link" href="stock.html?t=${encodeURIComponent(h.ticker)}">看 ${esc(h.ticker)} 详情 →</a>`;
}

function renderHeatmap() {
  const box = $("treemap");
  const W = box.clientWidth, H = box.clientHeight;
  const bySector = new Map();
  for (const h of radar.heatmap) {
    if (!bySector.has(h.sector)) bySector.set(h.sector, []);
    bySector.get(h.sector).push(h);
  }
  const sectors = [...bySector.entries()]
    .map(([name, items]) => ({ key: name, name, items, value: items.reduce((s, i) => s + i.total_yi, 0) }))
    .sort((a, b) => b.value - a.value);
  const sectorRects = squarify(sectors, 0, 0, W, H);
  let html = "";
  for (const s of sectors) {
    const r = sectorRects.get(s.key);
    if (!r) continue;
    const labelH = r.h > 70 && r.w > 90 ? 19 : 0;
    const tiles = squarify(
      s.items.map(h => ({ key: h.ticker, h, value: Math.max(h.total_yi, 0.001) })),
      0, labelH, r.w, r.h - labelH);
    html += `<div class="sector-box" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">`;
    if (labelH) html += `<div class="sector-label">${esc(s.name)}<span>${fmt(s.value)} 亿</span></div>`;
    for (const h of s.items) {
      const t = tiles.get(h.ticker);
      if (!t) continue;
      const big = t.w > 86 && t.h > 58, mid = t.w > 52 && t.h > 34;
      const tkSize = big ? 21 : mid ? 15 : 11.5;
      html += `<button type="button" class="tile${selected === h.ticker ? " sel" : ""}" data-tk="${esc(h.ticker)}"
        style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;background:${tileColor(h.change_24h_pct)}"
        title="${esc(h.ticker)} ${chgText(h.change_24h_pct)} · 成交 ${fmt(h.total_yi)} 亿">
        ${h.event ? `<span class="evdot" aria-label="有真实关联事件"></span>` : ""}
        <span class="tk" style="font-size:${tkSize}px">${esc(h.ticker)}${h.etf_leverage && mid ? ` <span class="lev">${esc(h.etf_leverage)}</span>` : ""}</span>
        ${t.h > 30 ? `<span class="chg" style="font-size:${big ? 14 : 11.5}px">${chgText(h.change_24h_pct)}</span>` : ""}
        ${big ? `<span class="vol" style="font-size:11.5px">${fmt(h.total_yi)} 亿</span>` : ""}
      </button>`;
    }
    html += `</div>`;
  }
  box.innerHTML = html;
  box.querySelectorAll(".tile").forEach(el => el.addEventListener("click", () => {
    const h = radar.heatmap.find(x => x.ticker === el.dataset.tk);
    if (h) showDetail(h);
  }));
}

function renderMovers() {
  $("movers-rule").textContent = radar.movers_rule || "";
  $("mover-list").innerHTML = radar.movers.map(m => {
    const tagCls = m.reason_tag === "排名跃升" ? "rank" : m.reason_tag === "成交领跑" ? "vol" : "";
    const evs = (m.events || []).map(ev => `
      <div class="ev"><a href="${esc(ev.url)}" target="_blank" rel="noopener">${esc(ev.title)}</a>
      <div class="meta">${ev.kind === "voice" ? "X 观点" : "新闻"} · ${esc(ev.source || "")}${ev.time ? " · " + esc(ev.time) : ""}</div></div>`).join("");
    return `<article class="mover">
      <div class="mover-top">
        <a class="tk" href="stock.html?t=${encodeURIComponent(m.ticker)}">${esc(m.ticker)}</a>
        ${m.etf_leverage ? `<span class="tag" style="background:#0e7c86">${esc(m.etf_leverage)}</span>` : ""}
        <span class="tag ${tagCls}">${esc(m.reason_tag || "")}</span>
        <span class="chg ${chgCls(m.change_24h_pct)}">${chgText(m.change_24h_pct)}</span>
      </div>
      <div class="sub">币圈成交第 ${m.rank} 名${m.rank_change_24h != null ? " · " + rankText(m.rank_change_24h) : ""}${m.total_yi != null ? " · " + fmt(m.total_yi) + " 亿" : ""}</div>
      ${evs || `<div class="ev" style="color:var(--ink-3)">暂无关联新闻 / X 观点</div>`}
    </article>`;
  }).join("");
  $("macro-list").innerHTML = radar.macro_events.map(e => `
    <li><div class="when">${esc(e.date)} ${esc(e.weekday || "")} ${esc(e.time || "")}</div>
    <div>${esc(e.title)}${e.today ? "（今天）" : ""}</div>
    ${e.detail ? `<div class="detail">${esc(e.detail)}</div>` : ""}</li>`).join("")
    || `<li>接下来暂时没有排期大事。</li>`;
}

function cellHtml(v) {
  if (!v || v.venue_ok === false) return `<td class="cell na"><span class="st st-na"></span>暂无</td>`;
  if (!v.listed) return `<td class="cell miss"><span class="st st-miss"></span>未上架</td>`;
  if (!(v.turnover_yi > 0)) return `<td class="cell zero"><span class="st st-zero"></span>已上架 · 零成交</td>`;
  return `<td class="cell"><span class="st st-ok"></span>${fmt(v.turnover_yi, v.turnover_yi < 0.1 ? 4 : 2)} 亿</td>`;
}

function renderGaps() {
  const filters = ["全部", ...VENUES];
  $("gap-filters").innerHTML = filters.map(f =>
    `<button type="button" data-f="${esc(f)}" class="${gapFilter === f ? "on" : ""}">${f === "全部" ? "全部缺口" : "缺 " + esc(f)}</button>`).join("");
  $("gap-filters").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    gapFilter = b.dataset.f; renderGaps();
  }));
  const rows = radar.gaps.filter(g => gapFilter === "全部" || (g.missing_venues || []).includes(gapFilter));
  $("gap-matrix").innerHTML = `
    <thead><tr><th>股票</th><th>24h 成交</th><th>涨跌</th>${VENUES.map(v => `<th>${esc(v)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(g => `<tr>
      <td><a class="tk" href="stock.html?t=${encodeURIComponent(g.ticker)}">${esc(g.ticker)}</a>
        ${g.etf_leverage ? ` <span class="sec">${esc(g.etf_leverage)}</span>` : ""}<br><span class="sec">第 ${g.rank} 名 · ${esc(g.sector || "")}</span></td>
      <td class="cell">${fmt(g.total_yi)} 亿</td>
      <td class="cell ${chgCls(g.change_24h_pct)}">${chgText(g.change_24h_pct)}</td>
      ${VENUES.map(v => cellHtml(g.venues && g.venues[v])).join("")}
    </tr>`).join("") || `<tr><td colspan="8" style="color:var(--ink-3)">这个筛选下没有缺口热股。</td></tr>`}</tbody>`;

  $("tradfi-gaps").innerHTML = radar.tradfi_hot_gaps.map(g => `
    <article class="tg"><span class="tk">${esc(g.ticker)}</span>
      <div class="sub">${g.wsb_rank ? `WSB 提及第 ${g.wsb_rank}（${g.wsb_mentions} 次）` : ""}${g.tradfi_rank ? `美股成交额第 ${g.tradfi_rank}` : ""}
      <br>币圈 24h 成交 ${fmt(g.crypto_yi, 4)} 亿${g.crypto_rank ? ` · 币圈第 ${g.crypto_rank} 名` : ""}
      <br>已上架：${esc((g.listed_venues || []).join("、") || "无")}
      ${g.ticker === "GOOG" ? `<br>注：Alphabet 的币圈成交主要在 GOOGL 上，这只 C 类本身没量。` : ""}</div>
    </article>`).join("");
}

async function init() {
  try {
    radar = await load("radar.json");
  } catch (e) {
    missing($("treemap"), "热股雷达数据");
    missing($("mover-list"), "异动数据");
    return;
  }
  $("data-time").textContent = "数据时间 · " + (radar.generated_at || "—");
  const heat = radar.heatmap || [];
  const up = heat.filter(h => h.change_24h_pct > 0).length;
  const down = heat.filter(h => h.change_24h_pct < 0).length;
  const withEvent = heat.filter(h => h.event).length;
  const total = heat.reduce((s, h) => s + h.total_yi, 0);
  const top = [...heat].sort((a, b) => (b.change_24h_pct ?? -99) - (a.change_24h_pct ?? -99))[0];
  $("radar-stats").innerHTML = `
    <span>前 40 合计 <b>${fmt(total)} 亿</b> USDT</span>
    <span><b class="up">${up} 涨</b> / <b class="down">${down} 跌</b></span>
    <span>涨幅领跑 <b>${top ? esc(top.ticker) + " " + chgText(top.change_24h_pct) : "—"}</b></span>
    <span><b>${withEvent}</b> 只有真实新闻 / X 观点</span>
    <span>缺口热股 <b>${(radar.gaps || []).length}</b> 只</span>`;
  renderHeatmap();
  if (heat.length) showDetail(heat[0]);
  renderMovers();
  renderGaps();
  $("foot-note").textContent =
    "口径：涨跌幅取该标的成交额最大、且有有效 24h 涨跌幅的交易所合约行情；没有有效行情时显示灰色，不当作 0。" +
    "缺口矩阵里「已上架 · 零成交」和「未上架」是两回事；某所本次抓取失败时显示「暂无」，不标未上架。" +
    "新闻与 X 观点均为真实外链，带发布时间，不转载正文。数据每 2–4 小时更新。";
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderHeatmap, 180); });
}
init();
