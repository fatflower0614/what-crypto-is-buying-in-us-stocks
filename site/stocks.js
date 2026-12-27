/* 全部股票：默认前 50，可搜索（全名单）、可点表头排序。
   排名口径三档切换：按币圈成交额 / 按市值 / 按 TradingView 交易量（美股成交额），
   ?basis=cap|tv 直达对应模式。市值 market_cap_yi、美股成交额 tradfi_turnover_yi_usd
   均为亿美元示例值（ETF 市值为基金规模，cap_kind 标明），真实版后端填。 */
"use strict";
(async () => {
  let data, overview = null;
  try { data = await load("stocks.json"); }
  catch(e){ missing($("stocks-table"), "全部股票数据"); missing($("conc-strip"), "集中度"); console.error(e); return; }
  try { overview = await load("overview.json"); } catch(e){ console.error(e); }
  const items = data.items || [];
  /* 两种口径的名次都预先算好，切换只换展示，不重排数据文件 */
  const byCap = [...items].sort((a,b) => (b.market_cap_yi||0) - (a.market_cap_yi||0));
  byCap.forEach((it,i) => it.cap_rank = i + 1);
  const capTotal = items.reduce((s,it) => s + (it.market_cap_yi||0), 0);
  const byTv = [...items].sort((a,b) => (b.tradfi_turnover_yi_usd||0) - (a.tradfi_turnover_yi_usd||0));
  byTv.forEach((it,i) => it.tv_rank = i + 1);
  const tvTotal = items.reduce((s,it) => s + (it.tradfi_turnover_yi_usd||0), 0);
  const concOf = (ranked, key, total) => Object.fromEntries([10,20,30,50].map(n =>
    ["top"+n+"_pct", total ? ranked.slice(0,n).reduce((s,it)=>s+(it[key]||0),0)/total*100 : null]));

  const basisParam = new URLSearchParams(location.search).get("basis");
  let basis = ["cap","tv"].includes(basisParam) ? basisParam : "volume";
  let sortKey = null, sortDir = 1, query = ""; /* sortKey=null 表示按当前口径名次 */

  const g = genParts(data), when = g ? g.time : "", isSample = !!data.sample;
  const TEXT = {
    volume: {
      kicker: "全部股票 · 按 24h 成交额",
      dek: "默认列出成交额前 50，前 50 以外也能搜。黄金、白银、原油和外汇不算股票，不进这个名单；未上市公司在 <a href=\"preipo.html\">pre-IPO</a> 单独一块。",
      stamp: isSample ? "示例数据 · 11 名以后为版式示例" : `数据时间 · ${when}（北京时间）`,
      foot: isSample ? `前 10 总额为 ${when}（北京时间）快照；集中度按当天总量计算。多空为账户数，不是资金金额；资金费统一为 8 小时口径。点代码进详情页。` : `数据时间 ${when}（北京时间）；${coverageNote(data)}，集中度按当天总量计算。多空为账户数，不是资金金额；资金费统一为 8 小时口径。点代码进详情页。`,
      conc: data.concentration || {}, concLabel: "占全市场",
    },
    cap: {
      kicker: "全部股票 · 按市值",
      dek: "同一批币圈在交易的美股标的，改按公司市值排：成交最热的 SOXL、ANT 不一定是体量最大的。ETF 没有市值，用基金规模代替并标明；未上市公司在 <a href=\"preipo.html\">pre-IPO</a> 单独一块。",
      stamp: isSample ? "市值示例 · 量级示意" : "市值 · 后端数据",
      foot: (isSample ? "市值是示例值（亿美元，量级示意）；" : "市值由后端填（亿美元）；") + "ETF 无市值，显示基金规模。集中度按本页样本市值合计计算。多空为账户数，不是资金金额；资金费统一为 8 小时口径。点代码进详情页。",
      conc: data.cap_concentration || {}, concLabel: "占样本市值",
    },
    tv: {
      kicker: "全部股票 · 按 TradingView 交易量",
      dek: "同一批币圈在交易的美股标的，改按美股成交额排（TradingView 口径）：华尔街那边谁成交最多，再对照币圈名次，看两边热度差多远。未上市公司在 <a href=\"preipo.html\">pre-IPO</a> 单独一块。",
      stamp: isSample ? "美股成交额示例 · 接入 TradingView 后替换" : "美股成交额 · TradingView 口径",
      foot: (isSample ? "美股成交额是示例值（亿美元，单日，TradingView 口径）；" : "美股成交额由后端从 TradingView scanner 按成交额（股数×股价）取、过滤 OTC 与仙股；") + "币圈为 24 小时滚动成交额，两边时段不完全对齐，USDT 与 USD 按 1:1 对照。集中度按本页样本美股成交额合计计算。多空为账户数，不是资金金额；资金费统一为 8 小时口径。点代码进详情页。",
      conc: concOf(byTv, "tradfi_turnover_yi_usd", tvTotal), concLabel: "占样本美股成交",
    },
  };

  const titleEl = $("stocks-title");
  if(titleEl && data.ticker_count) titleEl.textContent = `币圈美股全量榜：共 ${data.ticker_count} 只，默认看前 50，全量可搜`;
  function renderChrome(){
    const t = TEXT[basis];
    $("basis-kicker").textContent = t.kicker;
    $("basis-dek").innerHTML = t.dek;
    $("basis-stamp").textContent = t.stamp;
    $("basis-foot").textContent = t.foot;
    document.querySelectorAll(".basis-switch button").forEach(b => {
      const on = b.dataset.basis === basis;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
    $("conc-strip").innerHTML = [
      [t.conc.top10_pct, "前 10 " + t.concLabel], [t.conc.top20_pct, "前 20 " + t.concLabel],
      [t.conc.top30_pct, "前 30 " + t.concLabel], [t.conc.top50_pct, "前 50 " + t.concLabel],
    ].map(([v,l]) => `<div class="stat-cell"><span class="sv">${v != null ? v.toFixed(1) + "%" : "—"}</span><span class="sl">${l}</span></div>`).join("")
      + (overview && overview.leveraged_etf_share_pct != null
        ? `<div class="stat-cell stat-cell-etf"><span class="sv">${overview.leveraged_etf_share_pct.toFixed(1)}%</span><span class="sl">杠杆 ETF 成交占比（${fmt(overview.leveraged_etf_yi)} 亿${overview.leveraged_etf_count ? " · " + overview.leveraged_etf_count + " 只" : ""}）</span></div>` : "");
  }

  function cols(){
    const vol = ["total_yi","币圈 24h 成交额","n"], cap = ["market_cap_yi", isSample ? "市值（示例）" : "市值","n"],
          tv = ["tradfi_turnover_yi_usd", isSample ? "美股成交额（示例）" : "美股成交额","n"];
    if(basis === "cap") return [["cap_rank","#",""], ["ticker","代码",""], ["name","公司",""], cap, vol,
         ["cap_share_pct","占样本市值","n"], ["rank","币圈成交额名次","n"], ["funding_8h_pct","资金费/8h","n"]];
    if(basis === "tv") return [["tv_rank","#",""], ["ticker","代码",""], ["name","公司",""], tv, vol,
         ["tv_share_pct","占样本美股成交","n"], ["rank","币圈成交额名次","n"], ["funding_8h_pct","资金费/8h","n"]];
    return [["rank","#",""], ["ticker","代码",""], ["name","公司",""], vol, cap,
         ["share_pct","占全市场","n"], ["rank_change_24h","名次变化","n"], ["funding_8h_pct","资金费/8h","n"]];
  }

  function render(){
    renderChrome();
    const q = query.trim().toUpperCase();
    const ranked = basis === "cap" ? byCap : basis === "tv" ? byTv : items;
    let rows = q
      ? ranked.filter(it => it.ticker.includes(q) || (it.name||"").toUpperCase().includes(q))
      : ranked.slice(0, 50);
    if(sortKey){
      rows = [...rows].sort((a,b) => {
        const shareKey = {cap_share_pct:"market_cap_yi", tv_share_pct:"tradfi_turnover_yi_usd"}[sortKey] || sortKey;
        const va = a[shareKey], vb = b[shareKey];
        return (typeof va === "string" ? va.localeCompare(vb) : (va||0) - (vb||0)) * sortDir;
      });
    }
    $("count-note").textContent = q
      ? `搜「${query.trim()}」：${rows.length} 只（全名单 ${items.length} 只${isSample?"示例":""}，共 ${data.ticker_count} 个代码）`
      : basis === "cap"
        ? `默认市值前 50 · 样本市值合计 ${fmtMarketCap(capTotal)} 美元${isSample?"（示例）":""}`
        : basis === "tv"
          ? `默认美股成交额前 50 · 样本美股成交额合计 ${fmt(tvTotal,1)} 亿美元${isSample?"（示例）":""}`
          : `默认前 50 · 全市场共 ${data.ticker_count} 个代码，总量 ${fmt(data.total_yi,1)} 亿 USDT${isSample?"（示例）":""}`;
    const COLS = cols();
    const head = COLS.map(([k,label,cls]) =>
      `<th class="${cls}" data-key="${k}" title="点表头排序">${label}${sortKey===k ? `<span class="arrow">${sortDir>0?"▲":"▼"}</span>` : ""}</th>`).join("")
      + `<th>多空（账户数）</th>`;
    const maxVol = Math.max(...items.map(it => it.total_yi), 0.01);
    const maxTv = Math.max(...items.map(it => it.tradfi_turnover_yi_usd||0), 0.01);
    const maxLogCap = Math.log10(Math.max(...items.map(it => it.market_cap_yi||1)));
    const body = rows.length ? rows.map(it => {
      const cw = it.total_yi ? it.contract_yi/it.total_yi*100 : 100;
      const ls = it.long_short_accounts;
      const f = it.funding_8h_pct;
      const barW = basis === "cap"
        ? Math.max(14, Math.log10(Math.max(it.market_cap_yi||1,1))/maxLogCap*100)
        : basis === "tv"
          ? Math.max(14, (it.tradfi_turnover_yi_usd||0)/maxTv*100)
          : Math.max(14, it.total_yi/maxVol*100);
      const capCell = `<td class="n"><b>${fmtMarketCap(it.market_cap_yi)}</b>${it.cap_kind && it.cap_kind !== "市值" ? ` <span class="cap-kind">${esc(it.cap_kind)}</span>` : ""}</td>`;
      const volCell = `<td class="n"><b>${fmt(it.total_yi)}</b> 亿</td>`;
      const tvCell = `<td class="n"><b>${fmt(it.tradfi_turnover_yi_usd,1)}</b> 亿美元</td>`;
      const mid = basis === "cap"
        ? `${capCell}${volCell}
           <td class="n share-cell">${capTotal ? ((it.market_cap_yi||0)/capTotal*100).toFixed(2) : "—"}%</td>
           <td class="n">#${it.rank}</td>`
        : basis === "tv"
          ? `${tvCell}${volCell}
             <td class="n share-cell">${tvTotal ? ((it.tradfi_turnover_yi_usd||0)/tvTotal*100).toFixed(2) : "—"}%</td>
             <td class="n">#${it.rank}</td>`
          : `${volCell}${capCell}
             <td class="n share-cell">${it.share_pct.toFixed(2)}%</td>
             <td class="n">${chgHtml(it.rank_change_24h)}</td>`;
      return `<tr>
        <td class="rank">${basis === "cap" ? it.cap_rank : basis === "tv" ? it.tv_rank : it.rank}</td>
        <td class="tk"><a class="tk-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}${esc(it.ticker)}</a>${etfBadgeHtml(it.etf_leverage)}</td>
        <td class="name">${esc(it.name)}</td>
        ${mid}
        <td class="n">${f == null ? "暂无" : `<span class="chg ${f>=0?"up":"down"}">${f>=0?"+":""}${f.toFixed(4)}%</span>`}</td>
        <td class="n" style="white-space:nowrap">${ls ? `多 ${(ls.long_share*100).toFixed(0)}% · 空 ${(ls.short_share*100).toFixed(0)}%` : "暂无"}</td>
      </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="9">没搜到「${esc(query.trim())}」。换个代码试试，或去 <a href="preipo.html">pre-IPO</a> 看看未上市公司。</td></tr>`;
    $("stocks-table").innerHTML = `<table class="stocks-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    document.querySelectorAll(".stocks-table th[data-key]").forEach(th => {
      th.addEventListener("click", () => {
        const k = th.dataset.key;
        if(sortKey === k) sortDir *= -1;
        else { sortKey = k; sortDir = (k === "rank" || k === "cap_rank" || k === "tv_rank" || k === "ticker" || k === "name") ? 1 : -1; }
        render();
      });
    });
  }
  document.querySelectorAll(".basis-switch button").forEach(b => {
    b.addEventListener("click", () => {
      if(basis === b.dataset.basis) return;
      basis = b.dataset.basis;
      sortKey = null; sortDir = 1;
      const url = new URL(location.href);
      if(basis === "volume") url.searchParams.delete("basis"); else url.searchParams.set("basis", basis);
      history.replaceState(null, "", url);
      render();
    });
  });
  $("q").addEventListener("input", (e) => { query = e.target.value; render(); });
  render();
})();
