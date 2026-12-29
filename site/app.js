/* 币圈美股在买啥 — 首页（共享工具在 common.js） */
"use strict";
/* 总量（并入前10区块头）+ 行情条；头条在 renderHero 里与 news.lead 一起渲染 */
async function renderOverview(o){
  $("data-time").textContent = "数据时间：" + o.generated_at.replace(" +08:00","") + "（北京时间）";
  $("total-num").textContent = fmt(o.total_yi,1);
  $("total-note").textContent = volUnitText(o.total_note) + `。共 ${o.ticker_count} 个代码。`;
  $("total-time").textContent = o.generated_at.replace(" +08:00","") + " 北京时间";
}
/* 第一屏头条：news.json 的 lead 置顶为全页最大标题，一句答案并入导语下；
   lead 缺失时退回用一句答案做标题，不留空白。 */
function renderHero(overview, news){
  const ans = overview && overview.headline_answer;
  if(ans) $("hero-answer").innerHTML = esc(volUnitText(ans)).replace(/\b(SOXL|ANT|NVDA)\b/g, "<b>$1</b>");
  else $("hero-answer").textContent = "数据缺失：当天答案暂时读不到。";
  const L = news && news.lead;
  if(L && L.headline){
    $("hero-lead-kicker").textContent = L.kicker || "头条";
    $("hero-headline").textContent = volUnitText(L.headline);
    $("hero-dek").textContent = volUnitText(L.dek || "");
    $("hero-byline").innerHTML = `${esc(L.byline || "")}<span class="dot">·</span>${esc(L.time || "")} 更新`;
    $("hero-chips").innerHTML = (L.tickers||[]).map(tickerChip).join("");
    $("hero-stat").innerHTML = L.stat
      ? `<span class="lead-stat-v">${esc(L.stat.value)}</span><span class="lead-stat-l">${esc(L.stat.label)}</span>` : "";
    const fig = $("hero-figure");
    if(L.image && L.image.src){
      fig.outerHTML = newsFigureHtml(L.image, "hero-figure").replace("<figure", '<figure id="hero-figure"');
    } else { fig.hidden = true; fig.innerHTML = ""; }
  } else if(ans){
    /* 退回：一句答案做标题 */
    $("hero-lead-kicker").textContent = "今日答案";
    $("hero-headline").textContent = volUnitText(ans);
    $("hero-dek").textContent = "";
    $("hero-byline").textContent = "";
    $("hero-chips").innerHTML = "";
    $("hero-stat").innerHTML = "";
    document.querySelector(".hero-answer").style.display = "none";
  } else {
    $("hero-lead-kicker").textContent = "头条";
    $("hero-headline").textContent = "币圈美股在买啥？";
    $("hero-dek").textContent = "数据缺失：今日头条暂时读不到，这里不显示旧内容。";
  }
}

/* 成交量对照带：币圈美股 24h 总量 vs 美股全市场单日成交额（TradingView 口径）。
   比例条按真实比例等比画（币圈约占 3.9%，就是一小段），另加放大示意并明确标注非等比，
   不偷偷拉长。个股小对照：同一只股票币圈成交 vs 美股成交。 */
function renderVolumeCompare(overview, heat){
  const box = $("vol-compare");
  const tv = heat && heat.tradfi_total_volume;
  const cryptoYi = overview && overview.total_yi;
  if(!tv || !(tv.turnover_yi_usd > 0) || !(cryptoYi > 0)){
    missing(box, "成交量对照数据"); return;
  }
  const tradfiYi = tv.turnover_yi_usd;
  const share = cryptoYi / tradfiYi * 100;
  const shareTxt = share >= 1 ? share.toFixed(1) : share.toFixed(2);
  const zoom = 10; /* 放大倍数，仅示意 */
  const rows = (heat.volume_compare || []).map(it => {
    const max = Math.max(it.crypto_yi, it.tradfi_yi_usd);
    const ratio = it.crypto_yi / it.tradfi_yi_usd * 100;
    return `<div class="vc-row">
      <a class="tk-link vc-tk" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}<span class="chip-tk">${esc(it.ticker)}</span></a>
      <div class="vc-bars">
        <div class="vc-barline"><span class="vc-side vc-side-crypto">币圈</span>
          <div class="vc-track"><div class="vc-fill vc-fill-crypto" style="width:${(it.crypto_yi/max*100).toFixed(1)}%"></div></div>
          <span class="vc-val">${fmt(it.crypto_yi)} 亿</span></div>
        <div class="vc-barline"><span class="vc-side vc-side-tradfi">美股</span>
          <div class="vc-track"><div class="vc-fill vc-fill-tradfi" style="width:${(it.tradfi_yi_usd/max*100).toFixed(1)}%"></div></div>
          <span class="vc-val">${fmt(it.tradfi_yi_usd,1)} 亿</span></div>
      </div>
      <span class="vc-ratio${ratio>=100?" vc-ratio-over":""}">币圈 ≈ 美股的 ${ratio>=100?Math.round(ratio):ratio.toFixed(1)}%</span>
    </div>`;
  }).join("");
  box.innerHTML = `
    <p class="unit-note">单位：美元</p>
    <div class="vc-head">
      <h3 class="col-title">成交量对照 · 币圈 vs 美股全市场</h3>
      ${tv.sample ? '<span class="news-sample-stamp">美股一侧为示例值 · 接入 TradingView 后替换</span>' : ""}
    </div>
    <div class="vc-stats">
      <div class="vc-stat vc-stat-crypto">
        <span class="vc-stat-label"><span class="col-tag tag-crypto">币圈美股</span>24h 成交额</span>
        <span class="vc-stat-num">${fmt(cryptoYi,1)}<span class="vc-stat-unit">亿</span></span>
        <span class="vc-stat-note">${esc(coverageNote(overview))}</span>
      </div>
      <div class="vc-share">
        <span class="vc-share-num">${shareTxt}%</span>
        <span class="vc-share-label">币圈约占美股全市场</span>
      </div>
      <div class="vc-stat vc-stat-tradfi">
        <span class="vc-stat-label"><span class="col-tag tag-tradfi">传统金融</span>美股全市场单日成交额</span>
        <span class="vc-stat-num">${Number(tradfiYi).toLocaleString()}<span class="vc-stat-unit">亿${tv.sample?"（示例）":""}</span></span>
        <span class="vc-stat-note">TradingView 口径</span>
      </div>
    </div>
    <div class="vc-prop" role="img" aria-label="等比条：币圈美股成交额约占美股全市场的 ${shareTxt}%">
      <div class="vc-prop-crypto" style="width:${share.toFixed(2)}%"></div>
      <span class="vc-prop-label">等比条：青色一小段就是币圈的 ${shareTxt}%，其余为美股全市场</span>
    </div>
    <div class="vc-zoom">
      <span class="vc-zoom-tag">放大 ${zoom} 倍示意（非等比）</span>
      <div class="vc-zoom-track"><div class="vc-zoom-fill" style="width:${Math.min(100, share*zoom).toFixed(1)}%"></div></div>
      <span class="vc-zoom-note">把青色段放大 ${zoom} 倍才看得清——真实比例以上面等比条为准。</span>
    </div>
    ${rows ? `<p class="sub-table-title vc-rows-title">个股对照：同一只股票，两边各成交多少${tv.sample?"（美股一侧示例）":""}</p>
    <div class="vc-rows">${rows}</div>` : ""}
    <p class="col-note vc-note">口径：币圈为 24 小时滚动成交额（含夜盘与周末），美股为单日成交额，两边时段不完全对齐；USDT 与 USD 按 1:1 对照，未做汇率折算。美股全市场为 TradingView scanner 按成交额（股数×股价）汇总、过滤 OTC 与仙股后的口径${tv.sample?"，当前为示例值":""}。币圈炒的是杠杆和新标的，不是复制美股。</p>`;
}

/* 对照：左币圈前10，右传统金融两榜 */
async function renderCompare(top10, heat){
  const tt=$("tradfi-title"), tn=$("tradfi-note");
  if(tt) tt.innerHTML = `<span class="col-tag tag-tradfi">传统金融</span>热门榜${heat.sample?"（示例）":""}`;
  if(tn) tn.textContent = "上：美股成交额榜（TradingView 口径）；下：WallStreetBets 提及榜（ApeWisdom 口径）。" + (heat.sample?"示例值，接入后替换。":"");
  const tradfiSet = new Set([...heat.wsb_mentions, ...heat.tradfi_turnover].map(x => x.ticker));
  const cryptoSet = new Set(top10.items.map(x => x.ticker));
  const rows = top10.items.map(it => `
    <tr>
      <td class="rank">${it.rank}</td>
      <td class="tk"><a class="tk-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}${esc(it.ticker)}</a></td>
      <td class="n">${fmt(it.total_yi)} 亿</td>
      <td class="n">${chgHtml(it.rank_change_24h)}</td>
      <td>${tradfiSet.has(it.ticker) ? '<span class="mark mark-both">两边都在</span>' : '<span class="mark mark-only">只在币圈榜</span>'}</td>
    </tr>`).join("");
  $("compare-crypto").innerHTML = `
    <table><thead><tr><th class="rank">#</th><th>代码</th><th class="n">24h 成交额</th><th class="n">名次变化</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table>`;

  const mark = (t) => cryptoSet.has(t) ? '<span class="mark mark-both">两边都在</span>' : '<span class="mark mark-only">只在传统金融榜</span>';
  const wsb = heat.wsb_mentions.map(it => `
    <tr><td class="rank">${it.rank}</td><td class="tk"><a class="tk-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}${esc(it.ticker)}</a></td>
    <td class="n">${it.mentions.toLocaleString()} 次</td><td class="n">${chgHtml(it.rank_change_24h)}</td><td>${mark(it.ticker)}</td></tr>`).join("");
  const tv = heat.tradfi_turnover.map(it => `
    <tr><td class="rank">${it.rank}</td><td class="tk"><a class="tk-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker)}${esc(it.ticker)}</a></td>
    <td class="n">${fmt(it.turnover_yi_usd,1)} 亿</td><td class="n">${chgHtml(it.rank_change_24h)}</td><td>${mark(it.ticker)}</td></tr>`).join("");
  $("compare-tradfi").innerHTML = `
    <p class="sub-table-title">美股成交额榜</p>
    <table><thead><tr><th class="rank">#</th><th>代码</th><th class="n">成交额</th><th class="n">名次变化</th><th></th></tr></thead><tbody>${tv}</tbody></table>
    <p class="sub-table-title">WallStreetBets 提及榜</p>
    <table><thead><tr><th class="rank">#</th><th>代码</th><th class="n">24h 提及</th><th class="n">名次变化</th><th></th></tr></thead><tbody>${wsb}</tbody></table>`;

  const both = top10.items.filter(it => tradfiSet.has(it.ticker)).map(it => it.ticker);
  const onlyCrypto = top10.items.filter(it => !tradfiSet.has(it.ticker)).map(it => it.ticker);
  $("compare-legend").innerHTML =
    `两边都在：<b>${both.join("、") || "无"}</b>。只在币圈榜上：<b>${onlyCrypto.join("、") || "无"}</b>——币圈这边杠杆 ETF 和 ANT、SPCX 这类标的占了大头，传统金融榜上没有。`;
}

/* 前10：堆叠条 + 多空 + 资金费 + 30天小趋势 */
function sparkline(series, w=104, h=34){
  const pts = series.map((v,i) => [i, v]).filter(([,v]) => v != null);
  if(pts.length < 2) return "";
  const max = Math.max(...pts.map(p => p[1])), min = Math.min(...pts.map(p => p[1]));
  const sx = i => (i/(series.length-1))*(w-4)+2;
  const sy = v => h-3-((v-min)/((max-min)||1))*(h-8);
  const d = pts.map(([i,v],k) => (k?"L":"M") + sx(i).toFixed(1) + " " + sy(v).toFixed(1)).join(" ");
  const last = pts[pts.length-1];
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="近30天成交额趋势">
    <path d="${d}" fill="none" style="stroke:var(--spark,var(--accent))" stroke-width="1.6"/>
    <circle cx="${sx(last[0]).toFixed(1)}" cy="${sy(last[1]).toFixed(1)}" r="2.4" style="fill:var(--blue)"/></svg>`;
}
async function renderTop10(top10){
  const tf=$("top10-foot"), g=genParts(top10);
  if(tf) tf.textContent = top10.sample
    ? `前 10 总额为 ${g?g.time:""}（北京时间）快照，含 Bitget rToken、Binance bStocks 与 USDC 计价合约；合约/代币化拆分、多空、资金费与 30 天趋势为示例值。`
    : `数据时间 ${g?g.time:""}（北京时间），含 Bitget rToken、Binance bStocks 与 USDC 计价合约；${coverageNote(top10)}。`;
  const max = Math.max(...top10.items.map(it => it.total_yi));
  const head = `<div class="top10-head"><span>#</span><span>代码</span><span>24h 成交额（合约 / 代币化现货）</span>
    <span class="r">总额</span><span>多空（账户数）</span><span class="r">资金费</span><span class="r">成交额趋势（积累中）</span></div>`;
  const rows = top10.items.map(it => {
    const w = it.total_yi/max*100, cw = it.contract_yi/it.total_yi*100;
    const ls = it.long_short_accounts;
    const lsHtml = ls ? `
      <div class="ls-bar"><div class="ls-long" style="width:${(ls.long_share*100).toFixed(1)}%"></div><div class="ls-short" style="width:${(ls.short_share*100).toFixed(1)}%"></div></div>
      <div class="ls-note">多 ${(ls.long_share*100).toFixed(1)}% · 空 ${(ls.short_share*100).toFixed(1)}%（${esc(ls.venue)}）</div>`
      : `<div class="ls-note">暂无</div>`;
    const f = it.funding_8h_pct;
    return `<div class="top10-row">
      <div class="t10-rank${it.rank<=3?" top3":""}">${it.rank}</div>
      <div class="t10-id"><a class="tk-link t10-link" href="${detailUrl(it.ticker)}">${logoHtml(it.ticker,"logo-lg")}<div><div class="t10-tk">${esc(it.ticker)}</div><div class="t10-name">${esc(it.name)}</div></div></a></div>
      <div class="t10-barwrap">
        <div class="t10-bar" style="width:${w.toFixed(1)}%">
          <div class="seg-contract" style="width:${cw.toFixed(1)}%"></div>
          <div class="seg-token" style="width:${(100-cw).toFixed(1)}%"></div>
        </div>
        <div class="t10-bar-note">合约 ${fmt(it.contract_yi)} 亿 · 代币化 ${fmt(it.tokenized_yi)} 亿</div>
      </div>
      <div class="t10-total"><span class="v">${fmt(it.total_yi)}</span><span class="u"> 亿</span></div>
      <div class="t10-ls">${lsHtml}</div>
      ${f == null ? `<div class="funding">暂无</div>` : `<div class="funding ${f>=0?"pos":"neg"}">${f>=0?"+":""}${f.toFixed(4)}%<span class="u">8 小时</span></div>`}
      <div class="t10-spark">${sparkline(it.turnover_30d_yi)}</div>
    </div>`;
  }).join("");
  $("top10-list").innerHTML = head + rows;
}
/* 交易所：环形图 + 30天堆叠柱/合计线 */
function donut(venues, top10TotalYi){
  const R=78, r=50, cx=90, cy=90; let a=-Math.PI/2, paths="";
  for(const v of venues){
    const sweep = v.share_pct/100*Math.PI*2, a2=a+sweep, large=sweep>Math.PI?1:0;
    const p=(rad,ang)=>[cx+rad*Math.cos(ang), cy+rad*Math.sin(ang)];
    const [x1,y1]=p(R,a),[x2,y2]=p(R,a2),[x3,y3]=p(r,a2),[x4,y4]=p(r,a);
    paths+=`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} A${r} ${r} 0 ${large} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z" fill="${VENUE_COLORS[v.name]||"#888"}"><title>${esc(v.name)} ${v.share_pct}%</title></path>`;
    a=a2;
  }
  return `<svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="各交易所贡献占比环形图">${paths}
    <text x="90" y="86" text-anchor="middle" font-size="12" style="fill:var(--ink-3)">前10合计</text>
    <text x="90" y="106" text-anchor="middle" font-size="15" font-weight="600" style="fill:var(--blue-deep)" font-family="IBM Plex Mono,monospace">${top10TotalYi != null ? fmt(top10TotalYi) : "—"} 亿</text></svg>`;
}
function stackedChart(data, names){
  const W=640,H=250,padL=8,padB=22,padT=14;
  const max=Math.max(...data.map(d=>d.total_yi))*1.12;
  const bw=(W-padL*2)/data.length;
  const y=v=>padT+(H-padT-padB)*(1-v/max);
  let bars="", line="";
  data.forEach((d,i)=>{
    let acc=0; const x=padL+i*bw+bw*.18, w=bw*.64;
    for(const n of names){
      const v=d[n]||0, y1=y(acc+v), y2=y(acc);
      bars+=`<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0,y2-y1).toFixed(1)}" fill="${VENUE_COLORS[n]}"><title>${esc(d.date)} ${esc(n)} ${fmt(v,1)} 亿</title></rect>`;
      acc+=v;
    }
    line+=(i?"L":"M")+(x+w/2).toFixed(1)+" "+y(d.total_yi).toFixed(1)+" ";
  });
  const ticks=[0,.5,1].map(f=>{
    const v=max*f;
    return `<line x1="${padL}" x2="${W-padL}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line-soft)"/>
            <text x="${padL}" y="${y(v)-4}" font-size="10.5" style="fill:var(--ink-3)" font-family="IBM Plex Mono,monospace">${Math.round(v)}</text>`;
  }).join("");
  const first=data[0].date.slice(5), last=data[data.length-1].date.slice(5);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="近30天各交易所成交额堆叠柱与合计线">
    ${ticks}${bars}<path d="${line}" fill="none" style="stroke:var(--blue-deep)" stroke-width="1.8"/>
    <text x="${padL}" y="${H-6}" font-size="10.5" style="fill:var(--ink-3)" font-family="IBM Plex Mono,monospace">${first}</text>
    <text x="${W-padL}" y="${H-6}" font-size="10.5" style="fill:var(--ink-3)" text-anchor="end" font-family="IBM Plex Mono,monospace">${last}</text></svg>`;
}
async function renderVenues(){
  const v = await load("venues.json");
  const vs=$("venues-sub"), vt=$("venues-chart-title"), g=genParts(v);
  if(vs) vs.textContent = `左边看各家交易所各占多少、每家最热的三只${v.sample?"（示例）":""}；右边是今日大事和个股新闻。贡献占比为 ${g?g.time:""} 前 10 合计口径，trade.xyz 单独列。${v.sample?"":"" + coverageNote(v) + "。"}`;
  if(vt) vt.textContent = "各家成交额 · 历史积累中（已收集 " + (v.history_30d||[]).length + " 天）";
  $("donut").innerHTML = donut(v.venues, v.top10_total_yi);
  $("venue-legend").innerHTML = v.venues.map(x=>`
    <div class="venue-legend-row"><span class="sw" style="background:${VENUE_COLORS[x.name]}"></span>
    <span class="vn">${esc(x.name)}</span><span class="vs">${x.share_pct.toFixed(1)}%</span>
    <span class="vv">${fmt(x.turnover_yi,1)} 亿</span></div>`).join("");
  $("venues-chart").innerHTML = stackedChart(v.history_30d, v.venues.map(x=>x.name));
  $("venue-intros").innerHTML = v.venues.map(x=>{
    const pr = x.profile || {};
    const profile = pr.products ? `<dl class="venue-profile">
      <div><dt>产品</dt><dd>${esc(pr.products)}</dd></div>
      <div><dt>美股标的</dt><dd class="num">${pr.listings != null ? esc(pr.listings) + " 只" : "—"}${pr.sample ? '<span class="sample-mark">示例</span>' : ""}</dd></div>
      <div><dt>最高杠杆</dt><dd class="num">${esc(pr.max_leverage || "—")}${pr.sample ? '<span class="sample-mark">示例</span>' : ""}</dd></div>
    </dl>` : "";
    return `
    <div class="venue-intro" style="border-top:3px solid ${VENUE_COLORS[x.name]||"#888"}"><h4>${esc(x.name)}<span class="venue-share">${x.share_pct.toFixed(1)}%</span></h4>
    <p class="venue-tagline">${esc(pr.tagline || x.intro)}</p>
    ${profile}
    ${(x.top_tickers||[]).length ? `<ol class="venue-top">${x.top_tickers.map(t=>`
      <li><a class="tk-link" href="${detailUrl(t.ticker)}">${logoHtml(t.ticker,"logo-sm")}<span class="chip-tk">${esc(t.ticker)}</span></a><span class="chip-vol">${fmt(t.turnover_yi,1)} 亿</span></li>`).join("")}</ol>`
      : `<p class="col-note">最热三只：数据缺失</p>`}
    </div>`;
  }).join("");
}

/* 新闻：次条 + 今日大事时间线 + 两个大佬栏目（头条 lead 在第一屏渲染），结构见 sample-data/news.json */
function newsMeta(it){
  return `<p class="news-meta">${esc(it.source)}<span class="dot">·</span><span class="news-time">${esc(it.time)}</span></p>`;
}
async function renderNews(n){
  if(!Array.isArray(n.items) || !Array.isArray(n.events)) throw new Error("news schema");
  $("news-items").innerHTML = n.items.map(it=>`
    <article class="news-item">
      ${newsFigureHtml(it.image, "news-thumb")}
      <p class="news-kicker kicker-sm">${esc(it.kicker)}</p>
      <h4 class="news-headline">${it.url?`<a class="news-link" href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.headline)}</a>`:esc(it.headline)}</h4>
      ${it.dek?`<p class="news-dek">${esc(volUnitText(it.dek))}</p>`:""}
      <div class="news-item-foot">
        ${newsMeta(it)}
        <span class="news-item-tks">${(it.tickers||[]).map(t=>logoHtml(t,"logo-sm")).join("")}</span>
      </div>
    </article>`).join("");
  $("news-events").innerHTML = n.events.map(ev=>{
    const [m,d] = String(ev.date).split("-");
    return `<div class="event-item${ev.today?" event-today":""}">
      <div class="event-dateblock"><span class="event-day">${esc(d||ev.date)}</span><span class="event-month">${esc(m)}月<br>${esc(ev.weekday||"")}</span></div>
      <div class="event-body">
        <p class="event-title">${ev.today?'<span class="today-dot" aria-hidden="true"></span>':""}${esc(ev.title)}<span class="event-time">${esc(ev.time)}</span></p>
        <p class="event-detail">${esc(volUnitText(ev.detail))}</p>
        ${(ev.tickers||[]).length?`<p class="event-tks">${ev.tickers.map(tickerChip).join("")}</p>`:""}
      </div>
    </div>`;
  }).join("");
  /* 两个声音栏目：voices 按 side 分币圈 / 传统金融，后端负责给账号分类 */
  const voiceCard = (x) => `
    <figure class="x-card">${x.url?`<a class="x-card-link" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="查看原帖"></a>`:""}
      <div class="x-quote" aria-hidden="true">“</div>
      <blockquote class="x-excerpt">${esc(volUnitText(x.excerpt))}</blockquote>
      <figcaption class="x-author">
        <span class="x-avatar" aria-hidden="true">${esc(String(x.author||"X").slice(0,1))}</span>
        <span class="x-who"><b>${esc(x.author)}</b><span class="x-handle">${esc(x.handle)} · ${esc(x.time)}</span></span>
        <span class="x-tks">${(x.tickers||[]).map(t=>logoHtml(t,"logo-sm")).join("")}</span>
      </figcaption>
      <p class="x-stats">回复 ${Number(x.replies).toLocaleString()}<span class="dot">·</span>转发 ${Number(x.reposts).toLocaleString()}<span class="dot">·</span>喜欢 ${Number(x.likes).toLocaleString()}</p>
    </figure>`;
  const voices = Array.isArray(n.voices) ? n.voices : [];
  for(const side of ["crypto","tradfi"]){
    const posts = voices.filter(v => v.side === side);
    $("voices-"+side).innerHTML = posts.length ? posts.map(voiceCard).join("")
      : `<div class="missing">数据缺失：这一栏暂时没有帖子。</div>`;
  }
}

/* 各区块独立加载，互不拖累 */
(async () => {
  const overviewP = load("overview.json"), newsP = load("news.json");
  overviewP.then(renderOverview).catch(e => {
    $("total-note").textContent = "数据缺失。";
    console.error(e);
  });
  Promise.allSettled([overviewP, newsP]).then(([o,n]) =>
    renderHero(o.status==="fulfilled" ? o.value : null, n.status==="fulfilled" ? n.value : null));
  const top10P = load("top10.json"), heatP = load("heat.json");
  Promise.all([overviewP, heatP]).then(([o,h]) => renderVolumeCompare(o,h))
    .catch(e => { missing($("vol-compare"), "成交量对照数据"); console.error(e); });
  top10P.then(renderTop10).catch(e => { missing($("top10-list"), "前 10 数据"); console.error(e); });
  Promise.all([top10P, heatP]).then(([t,h]) => renderCompare(t,h))
    .catch(e => { missing($("compare-crypto"), "对照数据"); missing($("compare-tradfi"), "对照数据"); console.error(e); });
  renderVenues().catch(e => { missing($("donut"), "交易所数据"); console.error(e); });
  newsP.then(renderNews).catch(e => {
    missing($("news-items"), "个股新闻"); missing($("news-events"), "今日大事");
    missing($("voices-crypto"), "币圈声音"); missing($("voices-tradfi"), "传统金融声音");
    console.error(e);
  });
})();
