"""CommunityDragon 최신 데이터에서 현재 세트 정보를 뽑아 data/data.js 를 만든다.

    python3 scripts/build_data.py            # 최신(latest) 패치 다운로드 후 생성
    python3 scripts/build_data.py --file ko_kr.json   # 이미 받은 파일 사용

새 패치/새 시즌이 나오면 이 스크립트만 다시 돌리면 된다.
(메타 덱 목록은 data/comps.js 에서 직접 관리)
"""
from __future__ import annotations
import argparse, json, re, sys, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://raw.communitydragon.org/latest"
UA = {"User-Agent": "Mozilla/5.0 (tft-helper local tool)"}


def get(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
        return r.read()


def icon(path: str | None) -> str | None:
    if not path:
        return None
    return path.lower().replace(".tex", ".png").replace(".dds", ".png")


def clean(text: str | None) -> str:
    if not text:
        return ""
    text = re.sub(r"<br\s*/?>", "\n", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"@[^@]*@", "?", text)
    text = re.sub(r"\(%i:[^)]*\)", "", text)
    return text.strip()


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", help="이미 다운로드한 ko_kr.json 경로")
    args = ap.parse_args(argv)

    try:
        version = json.loads(get(f"{BASE}/content-metadata.json"))["version"].split("+")[0]
    except Exception:
        version = "unknown"
    raw = Path(args.file).read_bytes() if args.file else get(f"{BASE}/cdragon/tft/ko_kr.json")
    d = json.loads(raw)

    mains = [s for s in d["setData"] if re.fullmatch(r"TFTSet\d+", s.get("mutator", ""))]
    cur = max(mains, key=lambda s: s["number"])
    setno = cur["number"]
    print(f"client {version}, set {setno} ({cur['mutator']})")

    items_by_api = {i["apiName"]: i for i in d["items"]}

    # ---- champions (상점에 나오는 1~5코스트 + 특성 보유) ----
    champs = []
    for c in cur["champions"]:
        if not c.get("traits") or not 1 <= (c.get("cost") or 0) <= 5:
            continue
        api = c["apiName"]
        variant = bool(re.search(r"Lux18_(?!Base)|Lux_", api))  # 럭스 특성 변형은 숨김
        champs.append({
            "id": api, "name": c["name"], "cost": c["cost"], "traits": c["traits"],
            "range": (c.get("stats") or {}).get("range"),
            "icon": icon(c.get("squareIcon") or c.get("tileIcon") or c.get("icon")),
            "ability": c.get("ability", {}).get("name", ""),
            "abilityDesc": clean(c.get("ability", {}).get("desc")),
            "hidden": variant,
        })

    traits = []
    for t in cur["traits"]:
        bps = sorted({e["minUnits"] for e in t.get("effects", []) if e.get("minUnits")})
        traits.append({"id": t["apiName"], "name": t["name"], "breakpoints": bps,
                       "icon": icon(t.get("icon")), "desc": clean(t.get("desc"))})

    # ---- items ----
    setitems = set(cur.get("items", []))
    comp_ids = [a for a in setitems if a.startswith("DA_Component_")]
    comp_by_name = {}
    components = []
    order = ["BFSword", "RecurveBow", "NeedlesslyLargeRod", "TearOfTheGoddess", "ChainVest",
             "NegatronCloak", "GiantsBelt", "SparringGloves", "Spatula", "FryingPan"]
    for key in order:
        a = f"DA_Component_{key}"
        if a in items_by_api:
            it = items_by_api[a]
            components.append({"id": a, "name": it["name"], "icon": icon(it.get("icon"))})
            comp_by_name[it["name"]] = a
    for a in comp_ids:
        if a not in {c["id"] for c in components}:
            it = items_by_api[a]
            components.append({"id": a, "name": it["name"], "icon": icon(it.get("icon"))})
            comp_by_name[it["name"]] = a

    completed = []
    seen_names = set()
    for a in sorted(setitems):
        it = items_by_api.get(a)
        if not it or not it.get("composition") or not a.startswith("DA_"):
            continue
        parts = []
        for p in it["composition"]:
            nm = items_by_api.get(p, {}).get("name")
            parts.append(comp_by_name.get(nm))
        if len(parts) != 2 or None in parts:
            continue
        key = (it["name"], tuple(sorted(parts)))
        if key in seen_names:
            continue
        seen_names.add(key)
        kind = "emblem" if "Emblem" in a else ("special" if "Spatula" in "".join(parts) or "FryingPan" in "".join(parts) else "normal")
        completed.append({"id": a, "name": it["name"], "from": sorted(parts), "kind": kind,
                          "icon": icon(it.get("icon")), "desc": clean(it.get("desc"))})

    out = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "clientVersion": version, "set": setno, "iconBase": f"{BASE}/game/",
        "champions": champs, "traits": traits, "components": components, "items": completed,
    }
    dest = ROOT / "data" / "data.js"
    dest.write_text("window.TFT_DATA = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"champions {len(champs)}, traits {len(traits)}, components {len(components)}, items {len(completed)} -> {dest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
