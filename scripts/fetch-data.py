#!/usr/bin/env python3
"""実データ取得スクリプト（完全無料・公式/公開データのみ）。

1) e-Stat 統計ダッシュボード API（https://dashboard.e-stat.go.jp/）
   公共データ利用規約（第1.0版）PDL1.0。出典表示とAPI利用クレジットが必要。
   住宅・土地統計調査（2023年・2018年）、住宅着工統計（2025年・2024年）、
   住宅用地の標準価格（2024年）などを都道府県別・市区町村別に取得する。
2) OpenStreetMap / Overpass API（https://overpass-api.de/）
   ODbL。出典「© OpenStreetMap contributors」を表示する。
   office=estate_agent（不動産会社）の名称・位置・住所タグを取得する。

取得結果は public/data/*.json に静的JSONとして書き出す。
数値が公表されていない地域は null（画面では「未公表」）とし、補完しない。
環境変数 HOUSING_DATA_CACHE にキャッシュ用ディレクトリを指定できる。
"""
import json
import os
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
CACHE = Path(os.environ.get("HOUSING_DATA_CACHE", "/tmp/housing-data-cache"))
CACHE.mkdir(parents=True, exist_ok=True)
TODAY = date.today().isoformat()
UA = {"User-Agent": "japan-housing-network/1.0 (public statistics display)"}

PREFECTURES = [
    "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県", "茨城県",
    "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県", "新潟県", "富山県",
    "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県",
    "滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県", "鳥取県", "島根県",
    "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県", "福岡県",
    "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
]


def fetch(url: str, cache_name: str, data: bytes | None = None) -> bytes:
    cached = CACHE / cache_name
    if cached.exists() and cached.stat().st_size > 0:
        return cached.read_bytes()
    req = urllib.request.Request(url, headers=UA, data=data)
    with urllib.request.urlopen(req, timeout=180) as res:
        body = res.read()
    cached.write_bytes(body)
    time.sleep(0.3)
    return body


def dashboard(code: str, rank: str, when: str) -> dict:
    """統計ダッシュボードAPIから {地域コード: 数値 or None} を返す。"""
    params = urllib.parse.urlencode(
        {"Lang": "JP", "IndicatorCode": code, "RegionalRank": rank, "Time": when}
    )
    body = fetch(
        f"https://dashboard.e-stat.go.jp/api/1.0/Json/getData?{params}",
        f"dash_{code}_{rank}_{when}.json",
    )
    doc = json.loads(body)
    objs = doc["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]
    if isinstance(objs, dict):
        objs = [objs]
    out = {}
    for obj in objs:
        value = obj["VALUE"]
        raw = value.get("$", "")
        out[value["@regionCode"]] = None if raw in ("-", "***", "") else float(raw)
    return out


def region_names() -> dict:
    """2023年10月時点で有効な地域名と親地域コードを返す。"""
    body = fetch(
        "https://dashboard.e-stat.go.jp/api/1.0/Json/getRegionInfo?Lang=JP",
        "dash_regions.json",
    )
    doc = json.loads(body)
    objs = doc["GET_META_REGION_INF"]["METADATA_INF"]["CLASS_INF"]["CLASS_OBJ"]
    info = {}
    for obj in objs:
        classes = obj["CLASS"] if isinstance(obj["CLASS"], list) else [obj["CLASS"]]
        for cls in classes:
            if cls.get("@fromDate", "0") <= "202310" <= cls.get("@toDate", "999912"):
                info[cls["@regionCode"]] = {
                    "name": cls["@name"],
                    "level": cls["@level"],
                    "parent": obj.get("@parentRegionCode", ""),
                }
    return info


def display_name(code: str, info: dict) -> str:
    entry = info.get(code)
    if not entry:
        return f"地域コード{code}（名称未確認）"
    parent = info.get(entry["parent"])
    # 政令指定都市の行政区などは親の市名を付ける（郡・振興局・特別区部は付けない）
    if parent and parent["level"] == "8":
        return f"{parent['name']}{entry['name']}"
    return entry["name"]


def num(value):
    if value is None:
        return None
    return int(value) if float(value).is_integer() else value


def build_municipalities(info: dict) -> dict:
    # 住宅・土地統計調査 2023年（市区町村表で公表される地域のみ数値がある）
    series = {
        "total": dashboard("0801010100000010000", "4", "2023CY00"),       # 住宅数
        "occupied": dashboard("0801010101000010010", "4", "2023CY00"),    # 居住世帯あり
        "vacant": dashboard("0801010101000010040", "4", "2023CY00"),      # 空き家数
        "vacantRate": dashboard("0801010101000020040", "4", "2023FY00"),  # 空き家比率
        "vacantRate2018": dashboard("0801010101000020040", "4", "2018FY00"),
        "vacant2018": dashboard("0801010101000010040", "4", "2018CY00"),
        "total2018": dashboard("0801010100000010000", "4", "2018CY00"),
        "detached": dashboard("0801010103010010010", "4", "2023CY00"),    # 一戸建
        "rowhouse": dashboard("0801010103020010010", "4", "2023CY00"),    # 長屋建
        "apartment": dashboard("0801010103030010010", "4", "2023CY00"),   # 共同住宅
        "wooden": dashboard("0801010104010010010", "4", "2023CY00"),      # 木造
        "floorArea": dashboard("0801010401000010000", "4", "2023CY00"),   # 1住宅当たり延べ面積
        "rentTatami": dashboard("0801050100000010000", "4", "2023CY00"),  # 1畳当たり家賃
    }
    codes = sorted(c for c, v in series["total"].items() if v is not None)
    rows = []
    for code in codes:
        pref_index = int(code[:2]) - 1
        row = [code, display_name(code, info), pref_index]
        for key in (
            "total", "occupied", "vacant", "vacantRate", "vacantRate2018",
            "vacant2018", "total2018", "detached", "rowhouse", "apartment",
            "wooden", "floorArea", "rentTatami",
        ):
            row.append(num(series[key].get(code)))
        rows.append(row)
    return {
        "meta": {
            "title": "市区町村別 住宅・空き家統計（2023年）",
            "source": "総務省統計局「令和5年住宅・土地統計調査」／社会・人口統計体系（e-Stat 統計ダッシュボードAPI経由）",
            "sourceUrl": "https://dashboard.e-stat.go.jp/",
            "period": "2023年10月1日現在（空き家比率の2018年比較を含む）",
            "fetched": TODAY,
            "license": "公共データ利用規約（第1.0版）PDL1.0（出典表示）",
            "note": "市区町村表で公表対象となった地域のみ収録。公表されていない項目は未公表と表示し、推測で補完しない。標本調査の推計値のため誤差を含む。",
            "columns": ["code", "name", "prefIndex", "total", "occupied", "vacant",
                        "vacantRate", "vacantRate2018", "vacant2018", "total2018",
                        "detached", "rowhouse", "apartment", "wooden", "floorArea", "rentTatami"],
        },
        "prefectures": PREFECTURES,
        "rows": rows,
    }


def build_prefectures() -> dict:
    series = {
        "total": dashboard("0801010100000010000", "3", "2023CY00"),
        "total2018": dashboard("0801010100000010000", "3", "2018CY00"),
        "occupied": dashboard("0801010101000010010", "3", "2023CY00"),
        "vacant": dashboard("0801010101000010040", "3", "2023CY00"),
        "vacant2018": dashboard("0801010101000010040", "3", "2018CY00"),
        "vacantRate": dashboard("0801010101000020040", "3", "2023FY00"),
        "vacantRate2018": dashboard("0801010101000020040", "3", "2018FY00"),
        "detached": dashboard("0801010103010010010", "3", "2023CY00"),
        "rowhouse": dashboard("0801010103020010010", "3", "2023CY00"),
        "apartment": dashboard("0801010103030010010", "3", "2023CY00"),
        "wooden": dashboard("0801010104010010010", "3", "2023CY00"),
        "floorArea": dashboard("0801010401000010000", "3", "2023CY00"),
        "rentTatami": dashboard("0801050100000010000", "3", "2023CY00"),
        "rentPublic": dashboard("0801050100000010010", "3", "2023CY00"),
        "rentUr": dashboard("0801050100000010020", "3", "2023CY00"),
        "rentPrivate": dashboard("0801050100000010030", "3", "2023CY00"),
        "rentCompany": dashboard("0801050100000010040", "3", "2023CY00"),
        "elderlyApartment": dashboard("0801010103030010060", "3", "2023CY00"),
        "servicedElderly": dashboard("0801010103030010070", "3", "2023CY00"),
        "solar": dashboard("0801010107080010020", "3", "2023CY00"),
        "doubleGlazing": dashboard("0801010107090010010", "3", "2023CY00"),
        "landPrice": dashboard("0703020000000010010", "3", "2024CY00"),
        "landPriceChange": dashboard("0703020000000030010", "3", "2024CY00"),
        "starts2025": dashboard("0802010103000010000", "3", "2025CY00"),
        "starts2024": dashboard("0802010103000010000", "3", "2024CY00"),
        "startsOwner2025": dashboard("0802010103010010010", "3", "2025CY00"),
        "startsRental2025": dashboard("0802010103010010020", "3", "2025CY00"),
        "startsForSale2025": dashboard("0802010103010010030", "3", "2025CY00"),
        "startsCompany2025": dashboard("0802010103010010040", "3", "2025CY00"),
    }
    keys = list(series.keys())
    rows = []
    for i, pref in enumerate(PREFECTURES):
        code = f"{i + 1:02d}000"
        rows.append([code, pref] + [num(series[k].get(code)) for k in keys])
    national = {
        "total": num(dashboard("0801010100000010000", "2", "2023CY00").get("00000")),
        "vacant": num(dashboard("0801010101000010040", "2", "2023CY00").get("00000")),
        "vacantRate": num(dashboard("0801010101000020040", "2", "2023FY00").get("00000")),
    }
    return {
        "meta": {
            "title": "都道府県別 住宅統計",
            "source": "総務省統計局「令和5年住宅・土地統計調査」、国土交通省「住宅着工統計調査」、社会・人口統計体系（e-Stat 統計ダッシュボードAPI経由）",
            "sourceUrl": "https://dashboard.e-stat.go.jp/",
            "period": "住宅・空き家・家賃等は2023年10月1日現在、住宅地標準価格は2024年、新設住宅着工戸数は2025年・2024年",
            "fetched": TODAY,
            "license": "公共データ利用規約（第1.0版）PDL1.0（出典表示）",
            "note": "家賃は専用住宅の1畳当たり家賃（円）。UR・公社の借家など、対象が少ない都道府県は未公表の場合がある。",
            "columns": ["code", "name"] + keys,
        },
        "national": national,
        "rows": rows,
    }


def build_agents() -> dict:
    query = (
        '[out:json][timeout:170];'
        'area["ISO3166-1"="JP"][admin_level=2]->.jp;'
        '(node["office"="estate_agent"](area.jp);'
        'way["office"="estate_agent"](area.jp););'
        'out center tags;'
    )
    body = fetch(
        "https://overpass-api.de/api/interpreter",
        "osm_estate_agent.json",
        data=urllib.parse.urlencode({"data": query}).encode(),
    )
    doc = json.loads(body)
    rows = []
    for el in doc["elements"]:
        tags = el.get("tags", {})
        center = el.get("center", {})
        lat = el.get("lat", center.get("lat"))
        lon = el.get("lon", center.get("lon"))
        if lat is None or lon is None:
            continue
        website = tags.get("website", "")
        if not website.startswith(("http://", "https://")):
            website = ""
        rows.append([
            tags.get("name", ""),
            tags.get("brand", ""),
            round(lat, 6),
            round(lon, 6),
            tags.get("addr:province", ""),
            tags.get("addr:city", ""),
            website,
            f"{el['type']}/{el['id']}",
        ])
    rows.sort(key=lambda r: (r[0] == "", r[0]))
    return {
        "meta": {
            "title": "不動産会社（住居関連施設）",
            "source": "OpenStreetMap（Overpass API、office=estate_agent）",
            "sourceUrl": "https://www.openstreetmap.org/",
            "period": f"OSMデータ時点 {doc.get('osm3s', {}).get('timestamp_osm_base', '未確認')}",
            "fetched": TODAY,
            "license": "ODbL（© OpenStreetMap contributors）",
            "note": "利用者が登録した地図データのため、閉店・移転・名称未登録の場合がある。住所タグがないものは都道府県・市区町村を未確認と表示する。物件情報ではない。",
            "columns": ["name", "brand", "lat", "lon", "province", "city", "website", "osm"],
        },
        "rows": rows,
    }


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    info = region_names()
    datasets = {
        "municipalities": (build_municipalities(info), 450),
        "prefectures": (build_prefectures(), 0),
        "estate-agents": (build_agents(), 650),
    }
    for stem, (data, chunk) in datasets.items():
        rows = data["rows"]
        parts = [rows] if not chunk else [rows[i:i + chunk] for i in range(0, len(rows), chunk)]
        for index, part_rows in enumerate(parts, start=1):
            part = dict(data)
            part["rows"] = part_rows
            part["meta"] = dict(data["meta"], part=index, parts=len(parts), totalRows=len(rows))
            name = f"{stem}.json" if len(parts) == 1 else f"{stem}-{index}.json"
            path = OUT / name
            path.write_text(
                json.dumps(part, ensure_ascii=False, separators=(",", ":")),
                encoding="utf-8",
            )
            print(name, len(part_rows), "rows", path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
