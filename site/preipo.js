/* pre-IPO：未上市公司单独一块，不进主排名 */
"use strict";
(async () => {
  let data;
  try { data = await load("preipo.json"); }
  catch(e){ missing($("preipo-table"), "pre-IPO 数据"); console.error(e); return; }
  const rows = [...(data.items || [])].sort((a,b) => b.turnover_yi - a.turnover_yi);
  $("preipo-table").innerHTML = `<table class="stocks-table" style="min-width:680px">
    <thead><tr><th class="rank">#</th><th>公司</th><th>合约代码</th><th class="n">24h 成交额（各家合计）</th><th>来源</th><th>说明</th></tr></thead>
    <tbody>${rows.map((it,i) => `<tr>
      <td class="rank">${i+1}</td>
      <td class="tk">${logoHtml(it.code)}${esc(it.company)}</td>
      <td class="name" style="font-family:var(--mono)">${esc(it.code)}</td>
      <td class="n"><b>${fmt(it.turnover_yi)}</b> 亿</td>
      <td class="name">${(it.venues||[]).map(esc).join(" · ")}</td>
      <td class="name">${esc(it.note||"")}</td>
    </tr>`).join("")}</tbody></table>`;
})();
