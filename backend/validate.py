#!/usr/bin/env python3
"""Schema-check data/latest/*.json against site/sample-data shapes."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
latest, sample = ROOT/"data/latest", ROOT/"site/sample-data"
errors = []
def load(p):
    try: return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e: errors.append(f"{p.name}: unreadable {e}"); return {}
for name in ["overview","top10","stocks","heat","venues","preipo","news","reports"]:
    got, want = load(latest/f"{name}.json"), load(sample/f"{name}.json")
    for k in want:
        if k in ("sample","sample_note"): continue
        if k not in got: errors.append(f"{name}.json missing key {k}")
    if got.get("sample") is not False: errors.append(f"{name}.json sample != false")
    if "generated_at" not in got or "source_status" not in got:
        errors.append(f"{name}.json missing generated_at/source_status")
stocks = load(latest/"stocks.json").get("items",[])
top10 = load(latest/"top10.json").get("items",[])
if stocks and top10 and [s["ticker"] for s in stocks[:10]] != [t["ticker"] for t in top10]:
    errors.append("top10 != stocks[:10]")
for it in stocks[:50]:
    for k in ("rank","ticker","name","total_yi","contract_yi","tokenized_yi",
              "share_pct","market_cap_yi","cap_kind","tradfi_turnover_yi_usd"):
        if k not in it: errors.append(f"stocks item {it.get('ticker')} missing {k}")
    if abs(it["contract_yi"]+it["tokenized_yi"]-it["total_yi"]) > 0.01:
        errors.append(f"{it['ticker']} contract+tokenized != total")
venues = load(latest/"venues.json").get("venues",[])
if venues and abs(sum(v["share_pct"] for v in venues)-100) > 1:
    errors.append("venue shares do not sum to ~100")
print("ERRORS:\n"+"\n".join(errors) if errors else
      f"OK: {len(stocks)} stocks, top10={[t['ticker'] for t in top10]}")
sys.exit(1 if errors else 0)
