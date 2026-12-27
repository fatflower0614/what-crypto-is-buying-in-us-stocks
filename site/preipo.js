/* pre-IPO：未上市公司单独一块，不进主排名 */
"use strict";
(async () => {
  let data;
  try { data = await load("preipo.json"); }
  catch(e){ missing($("preipo-table"), "pre-IPO 数据"); console.error(e); return; }
  const fmtTurnover = (it) => {
    const usd = it.turnover_usd != null ? it.turnover_usd : (it.turnover_yi||0)*1e8;
    if(usd >= 1e8) return fmt(usd/1e8) + " 亿";
    if(usd >= 1e4) return fmt(usd/1e4, 1) + " 万";
    return "$" + fmt(usd, 0);
  };
  const rows = [...(data.items || [])].sort((a,b) => (b.turnover_usd ?? (b.turnover_yi||0)*1e8) - (a.turnover_usd ?? (a.turnover_yi||0)*1e8));
  $("preipo-table").innerHTML = `<table class="stocks-table" style="min-width:680px">
    <thead><tr><th class="rank">#</th><th>公司</th><th>合约代码</th><th class="n">24h 成交额（各家合计）</th><th>来源</th><th>公司简介</th></tr></thead>
    <tbody>${rows.map((it,i) => `<tr>
      <td class="rank">${i+1}</td>
      <td class="tk">${logoHtml(it.code)}${esc(it.company)}</td>
      <td class="name" style="font-family:var(--mono)">${esc(it.code)}</td>
      <td class="n"><b>${fmtTurnover(it)}</b></td>
      <td class="name">${(it.venues||[]).map(esc).join(" · ")}</td>
      <td class="name">${esc(it.note||"")}</td>
    </tr>`).join("")}</tbody></table>`;
})();
