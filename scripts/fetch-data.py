#!/usr/bin/env python3
"""実データ取得スクリプト（完全無料・公式/公開データのみ）。

1) e-Stat 統計ダッシュボード API（https://dashboard.e-stat.go.jp/）
   公共データ利用規約（第1.0版）PDL1.0。出典表示とAPI利用クレジットが必要。
   住宅・土地統計調査（2023年・2018年）、住宅着工統計（2025年・2024年）、
   住宅用地の標準価格（2024年）などを都道府県別・市区町村別に取得する。
2) Jグランツ補助金情報取得API（デジタル庁、https://www.jgrants-portal.go.jp/）
   Web-API利用規約に基づき出典「出典：Jグランツ」と政府・自治体が内容を
   保証しない旨を表示する。住宅関連キーワードで検索する。
3) OpenStreetMap / Overpass API（https://overpass-api.de/）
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
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
CACHE = Path(os.environ.get("HOUSING_DATA_CACHE", "/tmp/housing-data-cache"))
CACHE.mkdir(parents=True, exist_ok=True)
TODAY = datetime.now(timezone(timedelta(hours=9))).date().isoformat()  # 取得日は日本時間で記録する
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
    if b'"status":"1"' not in body and b'"status": "1"' not in body:
        cached.write_bytes(body)
    time.sleep(0.3)
    return body


def dashboard(code: str, rank: str, when: str) -> dict:
    """統計ダッシュボードAPIから {地域コード: 数値 or None} を返す。"""
    params = urllib.parse.urlencode(
        {"Lang": "JP", "IndicatorCode": code, "RegionalRank": rank, "Time": when}
    )
    try:
        body = fetch(
            f"https://dashboard.e-stat.go.jp/api/1.0/Json/getData?{params}",
            f"dash_{code}_{rank}_{when}.json",
        )
    except Exception:
        return {}
    doc = json.loads(body)
    try:
        objs = doc["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]
    except (KeyError, TypeError):
        return {}
    if isinstance(objs, dict):
        objs = [objs]
    out = {}
    for obj in objs:
        value = obj["VALUE"]
        raw = value.get("$", "")
        out[value["@regionCode"]] = None if raw in ("-", "***", "") else float(raw)
    return out


def dashboard_multi(codes: list, rank: str, when: str) -> dict:
    """複数指標をまとめて取得し {指標コード: {地域コード: 数値 or None}} を返す。
    指標数が多いと404になるため8件ずつに分割し、失敗した組は1件ずつ再試行する。"""
    if len(codes) > 8:
        merged = {}
        for i in range(0, len(codes), 8):
            merged.update(dashboard_multi(codes[i:i + 8], rank, when))
        return merged
    params = urllib.parse.urlencode(
        {"Lang": "JP", "IndicatorCode": ",".join(codes), "RegionalRank": rank, "Time": when}
    )
    try:
        body = fetch(
            f"https://dashboard.e-stat.go.jp/api/1.0/Json/getData?{params}",
            f"dash_multi_{rank}_{when}_{abs(hash(tuple(codes))) % 10**10}.json",
        )
    except Exception:
        return {code: dashboard(code, rank, when) for code in codes}
    doc = json.loads(body)
    out = {code: {} for code in codes}
    try:
        objs = doc["GET_STATS"]["STATISTICAL_DATA"]["DATA_INF"]["DATA_OBJ"]
    except (KeyError, TypeError):
        return out
    if isinstance(objs, dict):
        objs = [objs]
    for obj in objs:
        value = obj["VALUE"]
        raw = value.get("$", "")
        out.setdefault(value["@indicator"], {})[value["@regionCode"]] = (
            None if raw in ("-", "***", "") else float(raw)
        )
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
        # 2026-12-20追加: 所有関係・構造・建築時期・設備（市区町村表で公表される地域のみ）
        "owned": dashboard("0801010102010010000", "4", "2023CY00"),        # 持ち家数
        "rented": dashboard("0801010102020010000", "4", "2023CY00"),       # 借家数
        "publicRented": dashboard("0801010102020010020", "4", "2023CY00"), # 公営の借家数
        "urRented": dashboard("0801010102020010030", "4", "2023CY00"),     # UR・公社の借家数
        "privateRented": dashboard("0801010102020010040", "4", "2023CY00"),# 民営借家数
        "companyHousing": dashboard("0801010102020010050", "4", "2023CY00"),# 給与住宅数
        "nonWooden": dashboard("0801010104020010010", "4", "2023CY00"),    # 非木造住宅数
        "built1970before": dashboard("0801010105000010012", "4", "2023CY00"), # 1970年以前建築
        "built1971_80": dashboard("0801010105000010070", "4", "2023CY00"), # 1971～1980年建築
        "elderEquip": dashboard("0801010107040010000", "4", "2023CY00"),   # 高齢者等用設備のある住宅数
        "autoLock": dashboard("0801020101090010020", "4", "2023CY00"),     # オートロック式共同住宅に住む主世帯数
    }
    codes = sorted(c for c, v in series["total"].items() if v is not None)
    rows = []
    for code in codes:
        pref_index = int(code[:2]) - 1
        row = [code, display_name(code, info), pref_index]
        for key in (
            "total", "occupied", "vacant", "vacantRate", "vacantRate2018",
            "vacant2018", "total2018", "detached", "rowhouse", "apartment",
            "wooden", "floorArea", "rentTatami", "owned", "rented", "publicRented", "urRented",
            "privateRented", "companyHousing", "nonWooden", "built1970before", "built1971_80",
            "elderEquip", "autoLock",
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
                        "detached", "rowhouse", "apartment", "wooden", "floorArea", "rentTatami", "owned", "rented", "publicRented", "urRented", "privateRented", "companyHousing", "nonWooden", "built1970before", "built1971_80", "elderEquip", "autoLock"],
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


DETAIL_CY = [
    ("owned", "0801010102010010000"), ("rented", "0801010102020010000"),
    ("publicRented", "0801010102020010020"), ("urRented", "0801010102020010030"),
    ("privateRented", "0801010102020010040"), ("companyHousing", "0801010102020010050"),
    ("detachedWooden", "0801010103010010020"), ("apartmentNonWooden", "0801010103030010030"),
    ("elevator", "0801010103030010040"), ("nonWooden", "0801010104020010010"),
    ("rc", "0801010104020010030"), ("steel", "0801010104020010040"),
    ("built1970before", "0801010105000010012"), ("built1971_80", "0801010105000010070"),
    ("built1981_90", "0801010105000010080"), ("built1991_2000", "0801010105000010110"),
    ("built2001_05", "0801010105000010150"), ("built2006_10", "0801010105000010170"),
    ("built2011_15", "0801010105000010190"), ("built2016_20", "0801010105000010210"),
    ("built2021_23", "0801010105000010220"),
    ("elderEquip", "0801010107040010000"), ("handrail", "0801010107040010010"),
    ("stepFree", "0801010107040010040"), ("solarHeat", "0801010107080010010"),
    ("roomsPerHousehold", "0801010200000210010"), ("tatamiPerPerson", "0801010300000310010"),
    ("siteAreaDetached", "0801010503010010010"),
    ("mainHouseholds", "0801020101000010000"), ("elder65Households", "0801020101010010090"),
    ("autoLock", "0801020101090010020"),
]
DETAIL_FY = [
    ("ownedRate", "0801010102010020000"), ("rentedRate", "0801010102020020000"),
    ("privateRate", "0801010102020020040"), ("minStdRate", "0801020101020120020"),
]


def build_prefectures_detail() -> dict:
    """都道府県別 住宅詳細統計（所有関係・構造・建築時期・設備・世帯）。"""
    cy = dashboard_multi([c for _, c in DETAIL_CY], "3", "2023CY00")
    fy = dashboard_multi([c for _, c in DETAIL_FY], "3", "2023FY00")
    keys = [k for k, _ in DETAIL_CY] + [k for k, _ in DETAIL_FY]
    series = {k: cy[c] for k, c in DETAIL_CY} | {k: fy[c] for k, c in DETAIL_FY}
    for k in keys:
        print("detail", k, "nonnull", sum(1 for v in series[k].values() if v is not None))
    rows = []
    for i, pref in enumerate(PREFECTURES):
        code = f"{i + 1:02d}000"
        rows.append([code, pref] + [num(series[k].get(code)) for k in keys])
    return {
        "meta": {
            "title": "都道府県別 住宅詳細統計（所有関係・構造・建築時期・設備）",
            "source": "総務省統計局「令和5年住宅・土地統計調査」／社会・人口統計体系（e-Stat 統計ダッシュボードAPI経由）",
            "sourceUrl": "https://dashboard.e-stat.go.jp/",
            "period": "2023年10月1日現在（持ち家比率・借家比率・最低居住面積水準以上世帯割合は2023年度値として公表）",
            "fetched": TODAY,
            "license": "公共データ利用規約（第1.0版）PDL1.0（出典表示）",
            "note": "建築時期は居住世帯のある住宅の建築時期区分で、耐震性を示すものではない（個別住宅の耐震性は専門家診断で確認）。UR・公社の借家など対象が少ない都道府県は未公表の場合がある。標本調査の推計値のため誤差を含む。",
            "columns": ["code", "name"] + keys,
        },
        "rows": rows,
    }


def build_trends() -> dict:
    """全国の住宅・空き家・着工・住宅地価格の推移。"""
    housing_years = list(range(1968, 2024, 5))
    housing_codes = {
        "total": "0801010100000010000", "occupied": "0801010101000010010",
        "vacant": "0801010101000010040", "owned": "0801010102010010000",
        "rented": "0801010102020010000",
    }
    housing_rows = []
    for year in housing_years:
        cy = dashboard_multi(list(housing_codes.values()), "2", f"{year}CY00")
        fy = dashboard_multi(["0801010101000020040", "0801010102010020000"], "2", f"{year}FY00")
        row = [year] + [num(cy[c].get("00000")) for c in housing_codes.values()]
        row += [num(fy["0801010101000020040"].get("00000")), num(fy["0801010102010020000"].get("00000"))]
        housing_rows.append(row)
    rent_years = [2008, 2013, 2018, 2023]
    rent_codes = {
        "rentTatami": "0801050100000010000", "rentPublic": "0801050100000010010",
        "rentUr": "0801050100000010020", "rentPrivate": "0801050100000010030",
        "rentCompany": "0801050100000010040",
    }
    rent_rows = []
    for year in rent_years:
        cy = dashboard_multi(list(rent_codes.values()), "2", f"{year}CY00")
        rent_rows.append([year] + [num(cy[c].get("00000")) for c in rent_codes.values()])
    starts_codes = {
        "total": "0802010103000010000", "owner": "0802010103010010010",
        "rental": "0802010103010010020", "forSale": "0802010103010010030",
        "company": "0802010103010010040",
    }
    starts_rows = []
    for year in range(2013, 2026):
        cy = dashboard_multi(list(starts_codes.values()), "2", f"{year}CY00")
        starts_rows.append([year] + [num(cy[c].get("00000")) for c in starts_codes.values()])
    monthly_rows = []
    year, month = 2024, 11
    for _ in range(24):
        when = f"{year}{month:02d}00"
        got = dashboard_multi(list(starts_codes.values()), "2", when)
        monthly_rows.append([f"{year}-{month:02d}"] + [num(got[c].get("00000")) for c in starts_codes.values()])
        month += 1
        if month > 12:
            year, month = year + 1, 1
    land_years = list(range(2020, 2025))
    land_by_year = {}
    for year in land_years:
        got = dashboard_multi(["0703020000000010010"], "3", f"{year}CY00")
        land_by_year[year] = got["0703020000000010010"]
        print("land", year, sum(1 for v in land_by_year[year].values() if v is not None))
    land_rows = []
    for i, pref in enumerate(PREFECTURES):
        code = f"{i + 1:02d}000"
        land_rows.append([code, pref] + [num(land_by_year[y].get(code)) for y in land_years])
    print("trends housing", len(housing_rows), "rent", len(rent_rows),
          "starts", len(starts_rows), "monthly", len(monthly_rows), "land", len(land_rows))
    return {
        "meta": {
            "title": "全国 住宅・空き家・着工・住宅地価格の推移",
            "source": "総務省統計局「住宅・土地統計調査」、国土交通省「住宅着工統計調査」「都道府県地価調査」／社会・人口統計体系（e-Stat 統計ダッシュボードAPI経由）",
            "sourceUrl": "https://dashboard.e-stat.go.jp/",
            "period": "住宅・空き家は1968～2023年（5年ごと、10月1日現在）、家賃は2008～2023年、新設住宅着工は2013～2025年と2024年11月～2026年10月の月次、住宅地標準価格は都道府県別2020～2024年（全国系列は公表されていない）",
            "fetched": TODAY,
            "license": "公共データ利用規約（第1.0版）PDL1.0（出典表示）",
            "note": "1968年・1973年は空き家数・空き家率がこの系列で公表されていないため未公表と表示する。1972年以前は沖縄県を含まない年がある。月次着工は速報値を含み改定される場合がある。将来予測は含まない。",
            "columns": ["year", "total", "occupied", "vacant", "owned", "rented", "vacantRate", "ownedRate"],
        },
        "rows": housing_rows,
        "rentTrend": {"columns": ["year"] + list(rent_codes.keys()), "rows": rent_rows},
        "startsAnnual": {"columns": ["year"] + list(starts_codes.keys()), "rows": starts_rows},
        "startsMonthly": {"columns": ["month"] + list(starts_codes.keys()), "rows": monthly_rows},
        "landTrend": {"columns": ["code", "name"] + [f"y{y}" for y in land_years], "rows": land_rows},
    }


def build_subsidies() -> dict:
    """JグランツAPIから住宅関連キーワードの補助金・助成金を取得する。"""
    from datetime import datetime, timedelta, timezone
    keywords = ["住宅", "空き家", "リフォーム", "耐震", "移住", "家賃", "定住", "住宅改修", "断熱", "マンション", "住まい"]
    seen = {}
    for kw in keywords:
        params = urllib.parse.urlencode(
            {"keyword": kw, "sort": "created_date", "order": "DESC", "acceptance": "0"})
        body = fetch(f"https://api.jgrants-portal.go.jp/exp/v1/public/subsidies?{params}",
                     f"jgrants_{kw}.json")
        for record in json.loads(body).get("result", []):
            seen.setdefault(record["id"], record)
        print("jgrants", kw, "total", len(seen))
        time.sleep(0.3)
    jst = timezone(timedelta(hours=9))

    def jst_date(value):
        if not value:
            return ""
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(jst).date().isoformat()
        except ValueError:
            return ""

    terms = ["住宅", "空き家", "空家", "リフォーム", "耐震", "移住", "家賃", "定住",
             "住まい", "賃貸", "マンション", "戸建", "改修", "省エネ", "住居", "断熱"]
    records = [r for r in seen.values() if any(t in (r.get("title") or "") for t in terms)]
    print("jgrants filtered", len(seen), "->", len(records))
    rows = [[
        r.get("title") or "", r.get("target_area_search") or "",
        r.get("subsidy_max_limit"), jst_date(r.get("acceptance_start_datetime")),
        jst_date(r.get("acceptance_end_datetime")), r.get("institution_name") or "",
        r.get("name") or "",
    ] for r in records]
    rows.sort(key=lambda r: r[4], reverse=True)
    return {
        "meta": {
            "title": "住宅関連 補助金・助成金（Jグランツ登録分）",
            "source": "出典：Jグランツ（デジタル庁 補助金申請システム）補助金情報取得API",
            "sourceUrl": "https://www.jgrants-portal.go.jp/",
            "period": f"取得時点（{TODAY}）に登録されていた住宅関連キーワード該当分。受付期間は登録情報のまま表示",
            "fetched": TODAY,
            "license": "Jグランツ Web-API利用規約（出典表記必須）",
            "note": "このコンテンツは、政府公式の補助金申請システム jGrants の Web-API 機能を利用して取得した情報をもとに作成されたものです。コンテンツの内容は日本国政府及び自治体によって保証されたものではありません。公募期間・対象・上限額は取得時点の登録情報で、申請前に公式の公募要領で必ず確認してください。採択・受給を保証するものではありません。上限額が未登録のものは未確認と表示します。検索キーワード：" + "、".join(keywords) + "。制度名に住宅関連語を含むものに絞り込んでいます",
            "columns": ["title", "area", "maxLimit", "start", "end", "institution", "code"],
        },
        "rows": rows,
    }


def main() -> None:
    import sys
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = sys.argv[1:] or ["municipalities", "prefectures", "estate-agents",
                              "prefectures-detail", "trends", "subsidies"]
    builders = {
        "municipalities": lambda: (build_municipalities(region_names()), 450),
        "prefectures": lambda: (build_prefectures(), 0),
        "estate-agents": lambda: (build_agents(), 650),
        "prefectures-detail": lambda: (build_prefectures_detail(), 0),
        "trends": lambda: (build_trends(), 0),
        "subsidies": lambda: (build_subsidies(), 0),
    }
    for stem in wanted:
        data, chunk = builders[stem]()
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
