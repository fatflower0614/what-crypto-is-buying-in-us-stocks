/* 报告列表：日报 / 周报 / 月报 / 季报，头条式标题 */
"use strict";
(async () => {
  let data;
  try { data = await load("reports.json"); }
  catch(e){ missing($("reports-list"), "报告列表"); console.error(e); return; }
  const cls = {"日报":"", "周报":" t-week", "月报":" t-month", "季报":" t-quarter", "年报":" t-quarter"};
  $("reports-list").innerHTML = (data.items || []).map(r => `
    <article class="report-item">
      <div class="report-date">
        <span class="report-type${cls[r.type]||""}">${esc(r.type)}</span>
        <span class="report-when">${esc(r.date)}</span>
      </div>
      <div class="report-body">
        <h3 class="report-headline">${esc(r.headline)}</h3>
        <p class="report-dek">${esc(volUnitText(r.dek))}</p>
        <p class="report-tks">${(r.tickers||[]).map(tickerChip).join("")}</p>
      </div>
    </article>`).join("");
})();
