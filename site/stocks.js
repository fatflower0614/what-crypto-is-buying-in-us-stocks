/* 全部股票：默认前 50，可搜索（全名单）、可点表头排序 */
"use strict";
(async () => {
  let data;
  try { data = await load("stocks.json"); }
  catch(e){ missing($("stocks-table"), "全部股票数据"); missing($("conc-strip"), "集中度"); console.error(e); return; }
  const items = data.items || [];
  const c = data.concentration || {};
  $("conc-strip").innerHTML = [
    [c.top10_pct, "前 10 占全市场"], [c.top20_pct, "前 20 占全市场"],
    [c.top30_pct, "前 30 占全市场"], [c.top50_pct, "前 50 占全市场"],
  ].map(([v,l]) => `<div class="stat-cell"><span class="sv">${v != null ? v.toFixed(1) + "%" : "—"}</span><span class="sl">${l}（2026-12-24）</span></div>`).join("");

  let sortKey = "rank", sortDir = 1, query = "";
  const COLS = [
    ["rank","#",""], ["ticker","代码",""], ["name","公司",""],
    ["total_yi","24h 成交额","n"], ["share_pct","占全市场","n"],
    ["rank_change_24h","名次变化","n"], ["funding_8h_pct","资金费/8h","n"],
  ];
  function render(){
    const q = query.trim().toUpperCase();
    let rows = q
      ? items.filter(it => it.ticker.includes(q) || (it.name||"").toUpperCase().includes(q))
      : items.slice(0, 50);
    rows = [...rows].sort((a,b) => {
      const va = a[sortKey], vb = b[sortKey];
      return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * sortDir;
    });
    $("count-note").textContent = q
      ? `搜「${query.trim()}」：${rows.length} 只（全名单 ${items.length} 只示例，共 ${data.ticker_count} 个代码）`
      : `默认前 50 · 全市场共 ${data.ticker_count} 个代码，总量 ${fmt(data.total_yi,1)} 亿 USDT（示例）`;
    const head = COLS.map(([k,label,cls]) =>
      `<th class="${cls}" data-key="${k}" title="点表头排序">${label}${sortKey===k ? `<span class="arrow">${sortDir>0?"▲":"▼"}</span>` : ""}</th>`).join("")
      + `<th>合约 / 代币化</th><th>多空（账户数）</th>`;
    const max = Math.max(...items.map(it => it.total_yi), 0.01);
    const body = rows.length ? rows.map(it => {
      const cw = it.total_yi ? it.contract_yi/it.total_yi*100 : 100;
      const ls = it.long_short_accounts;
      const f = it.funding_8h_pct;
      return `<tr>
        <td class="rank">${it.rank}</td>
        <td class="tk"><a class="tk-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}${esc(it.ticker)}</a></td>
        <td class="name">${esc(it.name)}</td>
        <td class="n"><b>${fmt(it.total_yi)}</b> 亿</td>
        <td class="n share-cell">${it.share_pct.toFixed(2)}%</td>
        <td class="n">${chgHtml(it.rank_change_24h)}</td>
        <td class="n"><span class="chg ${f>=0?"up":"down"}">${f>=0?"+":""}${f.toFixed(4)}%</span></td>
        <td><div class="mini-bar" style="width:${Math.max(14, it.total_yi/max*100).toFixed(0)}%" title="合约 ${fmt(it.contract_yi)} 亿 · 代币化 ${fmt(it.tokenized_yi)} 亿">
          <div class="seg-contract" style="width:${cw.toFixed(1)}%"></div><div class="seg-token" style="width:${(100-cw).toFixed(1)}%"></div></div></td>
        <td class="n" style="white-space:nowrap">${ls ? `多 ${(ls.long_share*100).toFixed(0)}% · 空 ${(ls.short_share*100).toFixed(0)}%` : "暂无"}</td>
      </tr>`;
    }).join("") : `<tr class="empty-row"><td colspan="9">没搜到「${esc(query.trim())}」。换个代码试试，或去 <a href="preipo.html">pre-IPO</a> 看看未上市公司。</td></tr>`;
    $("stocks-table").innerHTML = `<table class="stocks-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
    document.querySelectorAll(".stocks-table th[data-key]").forEach(th => {
      th.addEventListener("click", () => {
        const k = th.dataset.key;
        if(sortKey === k) sortDir *= -1;
        else { sortKey = k; sortDir = (k === "rank" || k === "ticker" || k === "name") ? 1 : -1; }
        render();
      });
    });
  }
  $("q").addEventListener("input", (e) => { query = e.target.value; render(); });
  render();
})();
