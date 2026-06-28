#!/usr/bin/env python3
"""Merge authoritative school names (manual run-length) with reliable OCR fields
(score / 选科要求 / 备注) and map 投档分 -> 投档位次 via the 2026 一分一段表.
Outputs CSV per track: 年份,首选,院校代码,院校名称,专业组,选科要求,投档分,投档位次,备注
"""
import json, csv, os, re
from names_wuli import WULI
from names_lishi import LISHI

RAW = os.path.dirname(__file__)
OCR = os.path.join(RAW, "toudang_ocr")


def load_yifenyiduan(path):
    """Return list of (score, cumulative) sorted by score ascending."""
    rows = []
    for line in open(path, encoding="utf-8"):
        parts = line.split()
        if len(parts) != 3:
            continue
        score, _cnt, cum = (int(x) for x in parts)
        rows.append((score, cum))
    rows.sort()
    return rows


def make_rank_fn(table):
    scores = [s for s, _ in table]
    cums = [c for _, c in table]

    def rank(s):
        if s >= scores[-1]:
            return cums[-1]
        if s <= scores[0]:
            return cums[0]
        # find bracketing indices
        lo = 0
        hi = len(scores) - 1
        # linear scan acceptable (small table)
        for i in range(len(scores) - 1):
            if scores[i] <= s <= scores[i + 1]:
                lo, hi = i, i + 1
                break
        s0, s1 = scores[lo], scores[hi]
        c0, c1 = cums[lo], cums[hi]
        if s1 == s0:
            return c0
        # interpolate (cum decreases as score increases)
        frac = (s - s0) / (s1 - s0)
        return int(round(c0 + (c1 - c0) * frac))

    return rank


def expand(runlen):
    out = []
    for name, cnt in runlen:
        out.extend([name] * cnt)
    return out


def grp_from_code(code):
    """Extract trailing 2-digit group number from an OCR code (best effort)."""
    m = re.search(r"(\d{2})$", code or "")
    return m.group(1) if m else ""


def process(track, names_map, yfyd_file, out_file):
    table = load_yifenyiduan(os.path.join(RAW, yfyd_file))
    rank = make_rank_fn(table)
    first = "物理" if track == "wuli" else "历史"
    rows_out = []
    for img in range(11):
        ocr = json.load(open(os.path.join(OCR, f"{track}_{img:02d}.json"), encoding="utf-8"))
        names = expand(names_map[img])
        assert len(names) == len(ocr), f"{track} img{img}: names {len(names)} != ocr {len(ocr)}"
        for name, r in zip(names, ocr):
            score = r["score"]
            rows_out.append({
                "年份": 2025,
                "首选": first,
                "院校代码": r.get("code", ""),
                "院校名称": name,
                "专业组": grp_from_code(r.get("code", "")),
                "选科要求": r.get("sub", ""),
                "投档分": score,
                "投档位次": rank(score),
                "备注": r.get("note", ""),
            })
    with open(out_file, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=["年份", "首选", "院校代码", "院校名称",
                                          "专业组", "选科要求", "投档分", "投档位次", "备注"])
        w.writeheader()
        w.writerows(rows_out)
    print(f"{track}: {len(rows_out)} rows -> {out_file}")
    return rows_out


if __name__ == "__main__":
    w = process("wuli", WULI, "wuli.txt", os.path.join(RAW, "toudang_2025_wuli.csv"))
    l = process("lishi", LISHI, "lishi.txt", os.path.join(RAW, "toudang_2025_lishi.csv"))
    print("total", len(w) + len(l))
