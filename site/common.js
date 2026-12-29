/* 币圈美股在买啥 — 全站共享
   读 ../data/latest/ 下的真实数据 JSON（后端 backend/update_data.py 每 2–4 小时生成），
   字段结构按 PRD 第 7 节。某个文件读不到时，对应区块显示「数据缺失」，不拿旧数冒充。
   site/sample-data/ 仅作离线示例保留，不再被页面读取。 */
"use strict";
const DATA_BASE = "../data/latest/";
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const VENUE_ORDER = ["Binance","OKX","Bitget","trade.xyz","Gate"];
const VENUE_COLORS = Object.fromEntries(VENUE_ORDER.map((v,i)=>[v, cssVar("--chart-"+(i+1)) || "#888"]));
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (v, d=2) => Number(v).toLocaleString("zh-CN",{minimumFractionDigits:d,maximumFractionDigits:d});
/* 市值（单位：美元）→ 万亿/亿 两档显示；无值返回 — */
const fmtMarketCap = (yi) => yi == null ? "—"
  : yi >= 10000 ? fmt(yi/10000) + " 万亿"
  : fmt(yi, yi >= 100 ? 0 : 1) + " 亿";
/* 成交额数字后只写「亿」，单位（美元）在区块上方统一标注。数据文案里若数字后
   还带着币种后缀，展示时收成「亿」；国债拍卖的发行规模不是成交额，原样保留。 */
const volUnitText = (s) => String(s ?? "").replace(
  /(\d+(?:\.\d+)?)\s*亿\s*(?:USDT|美元)/g,
  (m, num, offset, str) =>
    str.slice(Math.max(0, offset - 6), offset).includes("发行规模") ? m : num + " 亿");

async function load(name){
  const r = await fetch(DATA_BASE + name, {cache:"no-store"});
  if(!r.ok) throw new Error(name + " " + r.status);
  return r.json();
}
function missing(el, what){
  if(el) el.innerHTML = `<div class="missing">数据缺失：${esc(what)}暂时读不到，这里不显示旧数据。</div>`;
}
/* 股票 logo：assets/logos/<代码>.svg → .png → 字母块。文件不存在也不报错，
   真实数据里出现新代码时先显示字母块，补图方法见 assets/logos/README.md。 */
const LOGO_BASE = "assets/logos/";
const MONO_COLORS = [1,2,3,4,5].map(i=>cssVar("--chart-"+i)).concat([cssVar("--accent"),cssVar("--ink-2")]).filter(Boolean);
window.logoErr = function(img){
  if(img.dataset.step === "svg"){ img.dataset.step = "png"; img.src = LOGO_BASE + img.dataset.tk + ".png"; return; }
  const tk = img.dataset.tk;
  let h = 0; for(const ch of tk) h = (h*31 + ch.charCodeAt(0)) >>> 0;
  const s = document.createElement("span");
  s.className = "logo-mono"; s.textContent = tk.slice(0,1);
  s.style.background = MONO_COLORS[h % MONO_COLORS.length];
  img.replaceWith(s);
};
function logoHtml(ticker, cls=""){
  const tk = String(ticker).toUpperCase().replace(/[^A-Z0-9.\-]/g,"");
  return `<span class="logo-chip ${cls}"><img src="${LOGO_BASE}${tk}.svg" data-tk="${tk}" data-step="svg" alt="" loading="lazy" onerror="logoErr(this)"></span>`;
}
const detailUrl = (ticker) => "stock.html?t=" + encodeURIComponent(String(ticker).toUpperCase());
/* 新闻配图：image {src,caption,credit}，src 相对 site/ 根目录。
   没图或图加载失败就整块隐藏，不留破图图标。 */
window.newsImgErr = function(img){ const f = img.closest("figure"); if(f) f.remove(); };
function newsFigureHtml(image, cls){
  if(!image || !image.src) return "";
  const cap = [image.caption, image.credit].filter(Boolean).join(" ");
  return `<figure class="${cls}"><img src="${esc(image.src)}" alt="${esc(image.caption||"")}" loading="lazy" onerror="newsImgErr(this)">${cap?`<figcaption>${esc(cap)}</figcaption>`:""}</figure>`;
}
function chgHtml(c){
  if(c > 0) return `<span class="chg up">↑${c}</span>`;
  if(c < 0) return `<span class="chg down">↓${-c}</span>`;
  return `<span class="chg flat">—</span>`;
}
/* 杠杆 ETF 标签：etf_leverage 非空才显示（如 3x多/2x空），null 不显示 */
function etfBadgeHtml(v){
  if(!v) return "";
  const cls = String(v).includes("空") ? "etf-short" : "etf-long";
  return `<span class="etf-badge ${cls}" title="杠杆/反向 ETF">${esc(v)}</span>`;
}
function tickerChip(t){
  const tk = typeof t === "string" ? t : t.ticker;
  const vol = (t && t.turnover_yi != null) ? `<span class="chip-vol">${fmt(t.turnover_yi)} 亿</span>` : "";
  return `<a class="ticker-chip" href="${detailUrl(tk)}">${logoHtml(tk,"logo-sm")}<span class="chip-tk">${esc(tk)}</span>${vol}</a>`;
}
/* 日期行/覆盖说明同样由数据驱动，不写死日期与家数 */
function genParts(o){
  const m = String((o&&o.generated_at)||"").match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? {y:+m[1], mo:+m[2], d:+m[3], hh:m[4], mm:m[5],
    date:`${m[1]}-${m[2]}-${m[3]}`, time:`${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}`} : null;
}
function dateLine(o){
  const g = genParts(o); if(!g) return "";
  const wd = "日一二三四五六"[new Date(Date.UTC(g.y, g.mo-1, g.d)).getUTCDay()];
  return `${g.y}年${g.mo}月${g.d}日 · 星期${wd}`;
}
const VENUE_SRC = [["Binance","binance_perp"],["OKX","okx"],["Bitget","bitget"],["trade.xyz","tradexyz"],["Gate","gate"]];
function missingVenues(o){
  const ss = (o && o.source_status) || {};
  return VENUE_SRC.filter(([,k]) => ss[k] && ss[k] !== "ok").map(([n]) => n);
}
function coverageNote(o){
  if(o && o.sample){ const g=genParts(o); return `${g?g.date.slice(5):""} 快照 · 五家合计`; }
  const miss = missingVenues(o), n = 5 - miss.length;
  const cn = ["零","一","二","三","四","五"][n];
  return miss.length ? `${cn}家合计 · ${miss.join("、")} 数据缺失` : "五家合计";
}
/* 数据标签由 overview.json 的 sample/generated_at 驱动：示例才标示例，真数据标数据时间 */
function applyDataMeta(o){
  const when = String(o.generated_at||"").replace(" +08:00","");
  document.querySelectorAll(".sample-flag").forEach(el=>{
    el.textContent = o.sample ? `示例数据 · ${when.slice(0,10)}` : `数据时间 · ${when}（北京时间）`;
  });
  document.querySelectorAll(".footer-note").forEach(el=>{
    el.textContent = o.sample
      ? `当前页面为示例数据版（${when.slice(0,10)} 快照 + 示例值），不构成投资建议。`
      : `数据时间 ${when}（北京时间），每 2 到 4 小时更新；缺失的源会标明，不构成投资建议。`;
  });
  const hs = $("hero-sample-note");
  if(hs) hs.textContent = o.sample ? "当前为示例数据，真实数据文件接入后替换" : "真实数据 · 缺失的源见口径说明";
  const hd = $("hero-date"); if(hd && dateLine(o)) hd.textContent = dateLine(o);
  const tk = document.querySelector(".ticker");
  if(tk) tk.setAttribute("aria-label", o.sample ? "滚动行情条（示例数据）" : "滚动行情条");
}
/* 滚动行情条（各页共用；股票项可点进详情页） */
async function renderTickerStrip(){
  const track = $("ticker-track");
  if(!track) return;
  try{
    const overview = await load("overview.json");
    applyDataMeta(overview);
    const items = overview.ticker_strip || [];
    if(!items.length) throw new Error("ticker empty");
    const kindLabel = {crypto:"永续·四家合计", stock:"24h成交额", commodity:"商品"};
    const html = items.map(it => {
      const inner = `${logoHtml(it.symbol,"logo-sm")}
        <span class="sym">${esc(it.symbol)}</span>
        <span class="kind">${esc(it.label !== it.symbol ? it.label : (kindLabel[it.kind]||""))}</span>
        <b>${fmt(it.turnover_yi,1)}</b><span class="unit">亿</span>`;
      return it.kind === "stock"
        ? `<a class="ticker-item" href="${detailUrl(it.symbol)}">${inner}</a>`
        : `<span class="ticker-item">${inner}</span>`;
    }).join("");
    track.innerHTML = html + html; /* 复制一份做无缝滚动 */
  }catch(e){
    track.innerHTML = '<span class="ticker-loading">数据缺失</span>';
    console.error(e);
  }
}
