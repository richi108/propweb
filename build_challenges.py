#!/usr/bin/env python3
import csv, json, re, sys
from pathlib import Path

def parse_bool(v: str) -> bool:
    return str(v).strip().lower() in ("1", "true", "yes", "y")

def parse_size_label(n: int) -> str:
    if n >= 1_000_000:
        return f"${n/1_000_000:.0f}M"
    if n >= 1000:
        return f"${n//1000}K"
    return f"${n}"

def expand_row(r: dict):
    firm = r["firm"].strip()
    market = r["market"].strip().lower()
    plan = r["plan"].strip()
    steps = int(float(r["steps"] or 0))
    t1 = float(r["target1"] or 0)
    t2 = float(r["target2"] or 0)
    daily = float(r["daily_loss"] or 0)
    max_loss = float(r["max_loss"] or 0)
    dd_type = r["dd_type"].strip().lower()
    split = int(float(r["split"] or 0))
    payout_days = int(float(r["payout_days"] or 0))
    min_payout = float(r["min_payout"] or 0)
    platforms = [p.strip() for p in r["platforms"].split(",") if p.strip()]
    ea = parse_bool(r["ea"])
    news = parse_bool(r["news"])
    scaling = int(float(r["scaling"] or 0))
    verified = parse_bool(r["verified"])
    updated = r["updated"].strip()
    source = r["source"].strip()
    promo = r.get("promo_code", "").strip()

    total_target = t1 + (t2 if steps >= 2 else 0)
    # PT:DD = Max loss / Total target (เหมือน logic เดิมใน app.txt)
    pt_dd = round(max_loss / total_target, 2) if total_target > 0 else 0

    out = []
    for idx, tier in enumerate(r["tiers"].split(";"), start=1):
        tier = tier.strip()
        if not tier:
            continue
        parts = [p.strip() for p in tier.split("|")]
        size = int(float(parts[0]))
        price = float(parts[1])
        discount_price = float(parts[2]) if len(parts) > 2 and parts[2] else price
        price_per_1k = round(price / (size / 1000), 2)
        discount_per_1k = round(discount_price / (size / 1000), 2)
        slug = re.sub(r"[^a-z0-9]+", "-", f"{firm}-{plan}".lower()).strip("-")
        out.append({
            "id": f"{slug}-{size//1000}k-{idx}",
            "firm": firm,
            "market": market,
            "plan": plan,
            "steps": steps,
            "account_size": size,
            "size_label": parse_size_label(size),
            "price": price,
            "discount_price": discount_price,
            "promo_code": promo,
            "price_per_1k": price_per_1k,
            "discount_per_1k": discount_per_1k,
            "target_1_pct": t1,
            "target_2_pct": t2,
            "target_total_pct": total_target,
            "daily_loss_pct": daily,
            "max_loss_pct": max_loss,
            "dd_type": dd_type,
            "pt_dd_ratio": pt_dd,
            "profit_split": split,
            "payout_days": payout_days,
            "min_payout": min_payout,
            "platforms": platforms,
            "ea_allowed": ea,
            "news_allowed": news,
            "scaling_max": scaling,
            "verified": verified,
            "updated": updated,
            "source": source
        })
    return out

def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else "plans.csv")
    dst = Path(sys.argv[2] if len(sys.argv) > 2 else "data/challenges.json")
    rows = []
    with src.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            rows.extend(expand_row(r))
    dst.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "updated": "2026-12-18",
        "count": len(rows),
        "plans": rows
    }
    dst.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"OK -> {dst} ({len(rows)} plans)")

if __name__ == "__main__":
    main()