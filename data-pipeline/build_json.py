#!/usr/bin/env python3
"""Build JSON data files for the web app from raw txt + merged CSVs."""
import json, csv, os

RAW = os.path.dirname(__file__)
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "data")
os.makedirs(OUT, exist_ok=True)


def load_yfyd(path):
    rows = []
    for line in open(path, encoding="utf-8"):
        p = line.split()
        if len(p) != 3:
            continue
        rows.append({"score": int(p[0]), "count": int(p[1]), "cum": int(p[2])})
    rows.sort(key=lambda r: -r["score"])  # high score first
    return rows


def load_toudang(path):
    out = []
    with open(path, encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            out.append({
                "year": int(r["年份"]),
                "first": r["首选"],
                "code": r["院校代码"],
                "school": r["院校名称"],
                "group": r["专业组"],
                "subject": r["选科要求"],
                "score": int(r["投档分"]),
                "rank": int(r["投档位次"]),
                "note": r["备注"],
            })
    return out


def main():
    yw = load_yfyd(os.path.join(RAW, "wuli.txt"))
    yl = load_yfyd(os.path.join(RAW, "lishi.txt"))
    tw = load_toudang(os.path.join(RAW, "toudang_2025_wuli.csv"))
    tl = load_toudang(os.path.join(RAW, "toudang_2025_lishi.csv"))

    json.dump({"wuli": yw, "lishi": yl}, open(os.path.join(OUT, "yifenyiduan.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({"wuli": tw, "lishi": tl}, open(os.path.join(OUT, "toudang.json"), "w", encoding="utf-8"), ensure_ascii=False)
    meta = {
        "yfyd_wuli": len(yw), "yfyd_lishi": len(yl),
        "toudang_wuli": len(tw), "toudang_lishi": len(tl),
        "years": sorted({r["year"] for r in tw + tl}),
        "wuli_total": yw[-1]["cum"], "lishi_total": yl[-1]["cum"],
    }
    json.dump(meta, open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
