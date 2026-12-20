# JAPAN HOUSING NETWORK
全国住宅・住まい情報ネットワーク。開発・運用は完全無料です。

実データ:
- 都道府県別住宅統計（47件）と市区町村別住宅・空き家統計（1,235地域）: 総務省統計局「令和5年住宅・土地統計調査」等を e-Stat 統計ダッシュボードAPI経由で取得（公共データ利用規約PDL1.0）。
- 不動産会社一覧（7,802件）: OpenStreetMap（ODbL、© OpenStreetMap contributors）。

データ再取得: `python3 scripts/fetch-data.py`（public/data/*.json を更新）
ビルド: `npm run build` / テスト: `npm test`
