import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
const RENTALS = ['賃貸マンション','賃貸アパート','一戸建て賃貸','シェアハウス','家具付き住宅','ペット可住宅','高齢者向け賃貸住宅','学生向け住宅','移住者向け住宅'];
const SALES = ['新築マンション','中古マンション','新築一戸建て','中古一戸建て','土地','分譲住宅','リノベーション住宅','二世帯住宅','平屋住宅'];
const VACANT = ['空き家バンク登録物件','空き家活用物件','古民家','空き家改修物件','移住者向け空き家','空き家再生プロジェクト'];
const PUBLIC = ['公営住宅','県営住宅','市営・町営住宅','UR賃貸住宅','災害公営住宅','セーフティネット住宅','高齢者向け住宅','子育て世帯向け住宅'];
const SUPPORT = ['住宅補助金','リフォーム補助金','耐震改修支援','省エネ住宅支援','移住・定住支援','空き家活用補助','子育て世帯向け住宅支援','高齢者向け住宅支援'];

const SOURCES = [
  { name: '総務省統計局 住宅・土地統計調査', url: 'https://www.stat.go.jp/data/jyutaku/', note: '住宅数・空き家数・家賃などの公式統計（公共データ利用規約PDL1.0）' },
  { name: 'e-Stat 統計ダッシュボード', url: 'https://dashboard.e-stat.go.jp/', note: '本サイトの統計データ取得元（API）。公共データ利用規約（第1.0版）PDL1.0' },
  { name: '国土交通省', url: 'https://www.mlit.go.jp/', note: '住宅政策・住宅着工統計の公式情報' },
  { name: 'UR都市機構', url: 'https://www.ur-net.go.jp/', note: 'UR賃貸住宅の公式情報（募集情報は転載せず公式ページへ案内）' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/', note: '不動産会社の名称・位置データ（ODbL、© OpenStreetMap contributors）' },
  { name: 'data.go.jp', url: 'https://www.data.go.jp/', note: '政府オープンデータ' },
  { name: 'e-Stat', url: 'https://www.e-stat.go.jp/', note: '政府統計の総合窓口' },
];

interface Bookmark { title: string; kind: string; note: string }

interface DataMeta {
  title: string;
  source: string;
  sourceUrl: string;
  period: string;
  fetched: string;
  license: string;
  note: string;
  columns: string[];
  part?: number;
  parts?: number;
  totalRows?: number;
}
type Cell = string | number | null;
interface Dataset {
  meta: DataMeta;
  rows: Cell[][];
  prefectures?: string[];
  national?: { total: number | null; vacant: number | null; vacantRate: number | null };
}

const dataCache = new Map<string, Promise<Dataset>>();
async function fetchDatasetFile(name: string): Promise<Dataset> {
  const res = await fetch(`./data/${name}`);
  if (!res.ok) throw new Error(`データ取得に失敗しました（${res.status}）`);
  return (await res.json()) as Dataset;
}
// 大きなデータは分割JSON（<stem>-1.json, <stem>-2.json, ...）で配信し、ここで結合する
function loadDataset(stem: string): Promise<Dataset> {
  const cached = dataCache.get(stem);
  if (cached) return cached;
  const promise = (async (): Promise<Dataset> => {
    try {
      const first = await fetchDatasetFile(`${stem}-1.json`);
      const parts = first.meta.parts ?? 1;
      if (parts <= 1) return first;
      const rest = await Promise.all(
        Array.from({ length: parts - 1 }, (_, i) => fetchDatasetFile(`${stem}-${i + 2}.json`)),
      );
      return { ...first, rows: [...first.rows, ...rest.flatMap((part) => part.rows)] };
    } catch {
      return fetchDatasetFile(`${stem}.json`);
    }
  })();
  dataCache.set(stem, promise);
  return promise;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function num(row: Cell[], index: number): number | null {
  const value = row[index];
  return typeof value === 'number' ? value : null;
}
function str(row: Cell[], index: number): string {
  const value = row[index];
  return typeof value === 'string' ? value : '';
}
function fmt(value: number | null, suffix = '', digits = 0): string {
  if (value === null) return '未公表';
  return `${value.toLocaleString('ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}`;
}
function fmtSigned(value: number | null, suffix = '', digits = 1): string {
  if (value === null) return '未公表';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toLocaleString('ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}`;
}

function sourceNote(meta: DataMeta): HTMLElement {
  const box = el('div', 'card source-note');
  const link = el('a', '', meta.sourceUrl);
  link.href = meta.sourceUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const sourceLine = el('p', 'meta');
  sourceLine.append(document.createTextNode(`出典：${meta.source}（`), link, document.createTextNode('）'));
  box.append(
    el('h3', '', '出典・利用条件'),
    sourceLine,
    el('p', 'meta', `対象期間：${meta.period}／取得日：${meta.fetched}`),
    el('p', 'meta', `利用条件：${meta.license}`),
    el('p', 'meta', meta.note),
  );
  if (meta.sourceUrl.includes('dashboard.e-stat.go.jp')) {
    box.append(
      el('p', 'meta', '統計ダッシュボード（https://dashboard.e-stat.go.jp/）のデータを加工して作成しています。差・割合の再計算など加工した値は、その旨を表示します。'),
      el('p', 'meta', 'このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。'),
    );
  }
  if (meta.license.includes('ODbL')) {
    box.append(el('p', 'meta', '© OpenStreetMap contributors（ODbL）。地図データの修正はOpenStreetMap側へお願いします。'));
  }
  return box;
}

function loadingBox(text = '実データを読み込んでいます…'): HTMLElement {
  return el('p', 'lead', text);
}
function errorBox(error: unknown): HTMLElement {
  const message = error instanceof Error ? error.message : '不明なエラー';
  return el('p', 'lead', `実データを取得できませんでした（${message}）。数値を推測で表示しません。時間をおいて再読み込みしてください。`);
}

function makeTable(headers: string[], rows: Array<Array<string | HTMLElement>>): HTMLElement {
  const wrap = el('div', 'table-wrap');
  const table = el('table', 'data-table');
  const thead = el('thead');
  const headRow = el('tr');
  for (const header of headers) headRow.append(el('th', '', header));
  thead.append(headRow);
  const tbody = el('tbody');
  for (const row of rows) {
    const tr = el('tr');
    row.forEach((cell, index) => {
      const td = el('td', index === 0 ? 'row-head' : '');
      if (typeof cell === 'string') td.textContent = cell;
      else td.append(cell);
      tr.append(td);
    });
    tbody.append(tr);
  }
  table.append(thead, tbody);
  wrap.append(table);
  return wrap;
}

function selectInput(label: string, options: Array<[string, string]>): HTMLSelectElement {
  const select = el('select', 'input');
  select.setAttribute('aria-label', label);
  for (const [value, text] of options) {
    const opt = el('option', '', text);
    opt.value = value;
    select.append(opt);
  }
  return select;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN HOUSING NETWORK</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/stats">都道府県別統計</a>
        <a href="#/municipalities">市区町村別統計</a>
        <a href="#/agents">不動産会社</a>
        <a href="#/rentals">賃貸</a>
        <a href="#/sales">売買</a>
        <a href="#/vacant">空き家</a>
        <a href="#/public">公営住宅</a>
        <a href="#/support">支援制度</a>
        <a href="#/regions">地域別</a>
        <a href="#/bookmarks">お気に入り</a>
        <a href="#/ai">AI住まい相談</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN HOUSING NETWORK — 全国住宅・住まい情報ネットワーク</p>
    <p>開発・運用は完全無料です。出典・対象期間・取得日・利用条件を表示します。</p>
    <p>統計：出典 総務省統計局「住宅・土地統計調査」等（統計ダッシュボードのデータを加工して作成、PDL1.0）／地図：© OpenStreetMap contributors（ODbL）</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '物件情報の無断スクレイピング・無断転載はしません。募集状況や入居資格は公式情報と更新日を確認してください。個人所有住宅の詳細情報は同意なく公開しません。');
}

function loadBookmarks(): Bookmark[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('japan-housing-network:bookmarks') ?? '[]') as Bookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function sourceCards(): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const source of SOURCES) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '公式ページを開く');
    link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    card.append(el('h3', '', source.name), el('p', '', source.note), link);
    grid.append(card);
  }
  return grid;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国の住まいを、つなぐ'), notice());
  const summary = el('div', 'card-grid');
  summary.append(loadingBox('全国の住宅統計を読み込んでいます…'));
  page.append(el('h2', '', '実データで見る日本の住まい'), summary);
  void Promise.all([loadDataset('prefectures'), loadDataset('municipalities'), loadDataset('estate-agents')])
    .then(([pref, muni, agents]) => {
      summary.replaceChildren();
      const national = pref.national ?? { total: null, vacant: null, vacantRate: null };
      const cards: Array<[string, string, string]> = [
        [fmt(national.total, '戸'), '全国の住宅数（2023年10月1日現在）', '#/stats'],
        [`${fmt(national.vacant, '戸')}（${fmt(national.vacantRate, '%', 1)}）`, '全国の空き家数・空き家率（2023年）', '#/municipalities'],
        [`${muni.rows.length.toLocaleString('ja-JP')}地域`, '市区町村別 住宅・空き家統計（2023年、公表対象地域）', '#/municipalities'],
        [`${agents.rows.length.toLocaleString('ja-JP')}件`, '不動産会社（OpenStreetMap登録分）', '#/agents'],
      ];
      for (const [value, label, href] of cards) {
        const card = el('article', 'card stat-card');
        const link = el('a', 'chip', '詳しく見る');
        link.href = href;
        card.append(el('p', 'stat-value', value), el('p', 'stat-label', label), link);
        summary.append(card);
      }
      const note = el('p', 'meta', `出典：${pref.meta.source}／${agents.meta.source}。対象期間・取得日・利用条件は各データページに表示します。`);
      summary.after(note);
    })
    .catch((error: unknown) => summary.replaceChildren(errorBox(error)));

  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['都道府県別住宅統計', '住宅数・空き家率・家賃・住宅地価格・着工戸数を47都道府県で比較', '#/stats'],
    ['市区町村別住宅・空き家統計', '市区町村ごとの住宅数・空き家率・延べ面積・家賃を検索', '#/municipalities'],
    ['不動産会社一覧', '住居関連施設として不動産会社の名称・位置を検索（物件情報ではありません）', '#/agents'],
    ['賃貸住宅検索', '賃貸の種類と公式情報への案内', '#/rentals'],
    ['売買住宅検索', '新築・中古・土地の案内', '#/sales'],
    ['空き家検索', '空き家バンク・活用情報と空き家率の実データ', '#/vacant'],
    ['公営住宅検索', '公営・UR・セーフティネット住宅', '#/public'],
    ['住宅支援制度検索', '補助金・支援制度の案内', '#/support'],
    ['地域別住宅情報', '47都道府県の住宅情報', '#/regions'],
    ['お気に入り住宅', '候補を保存（このブラウザ内）', '#/bookmarks'],
    ['AI住まい相談', '条件整理と費用試算の補助', '#/ai'],
    ['データソース', '公的情報源と利用条件', '#/sources'],
    ['運用方針', '個人情報保護と無料運用', '#/about'],
  ];
  for (const [title, text, href] of cards) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', '開く');
    link.href = href;
    card.append(el('h3', '', title), el('p', '', text), link);
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

// 都道府県別統計: columns は public/data/prefectures.json の meta.columns と対応
function renderStats(): void {
  const page = el('section', '');
  page.append(
    el('h1', '', '都道府県別 住宅統計'),
    el('p', 'lead', '住宅数・空き家数・空き家率・建て方・延べ面積・1畳当たり家賃（全体／公営／UR・公社／民営／給与住宅）・住宅地の標準価格・新設住宅着工戸数を、公式統計の実データで比較できます。家賃は現在の募集家賃ではなく、2023年調査時点の平均です。'),
  );
  const controls = el('div', 'controls');
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const sort = selectInput('並べ替え', [
    ['vacantRate', '空き家率が高い順'],
    ['total', '住宅数が多い順'],
    ['vacant', '空き家数が多い順'],
    ['rentPrivate', '民営借家の1畳当たり家賃が高い順'],
    ['rentPublic', '公営借家の1畳当たり家賃が高い順'],
    ['landPrice', '住宅地標準価格が高い順'],
    ['starts2025', '新設住宅着工戸数（2025年）が多い順'],
    ['floorArea', '1住宅当たり延べ面積が広い順'],
    ['name', '都道府県順'],
  ]);
  controls.append(search, sort);
  const body = el('div', '');
  body.append(loadingBox());
  page.append(controls, body);
  root.replaceChildren(page);

  void loadDataset('prefectures')
    .then((data) => {
      const col = (name: string) => data.meta.columns.indexOf(name);
      const draw = () => {
        const q = search.value.trim();
        let rows = data.rows.filter((row) => !q || str(row, 1).includes(q));
        const key = sort.value;
        if (key === 'name') rows = [...rows].sort((a, b) => str(a, 0).localeCompare(str(b, 0)));
        else {
          const index = col(key);
          rows = [...rows].sort((a, b) => (num(b, index) ?? -Infinity) - (num(a, index) ?? -Infinity));
        }
        const tableRows = rows.map((row) => {
          const rate = num(row, col('vacantRate'));
          const rate2018 = num(row, col('vacantRate2018'));
          const diff = rate !== null && rate2018 !== null ? rate - rate2018 : null;
          return [
            str(row, 1),
            fmt(num(row, col('total')), '戸'),
            fmt(num(row, col('vacant')), '戸'),
            fmt(rate, '%', 1),
            `${fmt(rate2018, '%', 1)}（${fmtSigned(diff, 'pt', 1)}）`,
            fmt(num(row, col('occupied')), '戸'),
            fmt(num(row, col('detached')), '戸'),
            fmt(num(row, col('rowhouse')), '戸'),
            fmt(num(row, col('apartment')), '戸'),
            fmt(num(row, col('wooden')), '戸'),
            fmt(num(row, col('floorArea')), '㎡', 2),
            fmt(num(row, col('rentTatami')), '円'),
            fmt(num(row, col('rentPublic')), '円'),
            fmt(num(row, col('rentUr')), '円'),
            fmt(num(row, col('rentPrivate')), '円'),
            fmt(num(row, col('rentCompany')), '円'),
            fmt(num(row, col('elderlyApartment')), '戸'),
            fmt(num(row, col('servicedElderly')), '戸'),
            fmt(num(row, col('solar')), '戸'),
            fmt(num(row, col('doubleGlazing')), '戸'),
            fmt(num(row, col('landPrice')), '円/㎡'),
            fmtSigned(num(row, col('landPriceChange')), '%', 1),
            fmt(num(row, col('starts2025')), '戸'),
            fmt(num(row, col('starts2024')), '戸'),
            fmt(num(row, col('startsOwner2025')), '戸'),
            fmt(num(row, col('startsRental2025')), '戸'),
            fmt(num(row, col('startsForSale2025')), '戸'),
            fmt(num(row, col('startsCompany2025')), '戸'),
          ];
        });
        body.replaceChildren(
          el('p', 'meta', `${rows.length}都道府県を表示中。空き家率の差（pt）は2023年と2018年の公表値から本サイトが計算した加工値です。「未公表」は公式統計で公表されていない項目です。`),
          makeTable(
            ['都道府県', '住宅数（2023年）', '空き家数', '空き家率', '空き家率2018年（差）', '居住世帯あり住宅数',
             '一戸建', '長屋建', '共同住宅', '木造住宅', '1住宅当たり延べ面積',
             '1畳当たり家賃（全体）', '同・公営借家', '同・UR・公社借家', '同・民営借家', '同・給与住宅',
             '高齢者対応型共同住宅', 'うちサービス付き高齢者住宅', '太陽光発電機器のある住宅', '二重サッシ・複層ガラスの住宅',
             '住宅地標準価格（2024年）', '同・対前年変動率', '新設住宅着工（2025年）', '同（2024年）',
             '着工・持家（2025年）', '着工・貸家（2025年）', '着工・分譲（2025年）', '着工・給与住宅（2025年）'],
            tableRows,
          ),
          sourceNote(data.meta),
        );
      };
      search.addEventListener('input', draw);
      sort.addEventListener('change', draw);
      draw();
    })
    .catch((error: unknown) => body.replaceChildren(errorBox(error)));
}

// 市区町村別統計: columns は public/data/municipalities.json の meta.columns と対応
function renderMunicipalities(params: URLSearchParams): void {
  const page = el('section', '');
  page.append(
    el('h1', '', '市区町村別 住宅・空き家統計'),
    el('p', 'lead', '2023年住宅・土地統計調査の市区町村表で公表された地域の住宅数・空き家数・空き家率・建て方・延べ面積・1畳当たり家賃です。公表対象外の小規模町村などは収録されていません（未取得として扱い、推測で補いません）。別荘の多い地域では空き家率が高くなります。'),
  );
  const controls = el('div', 'controls');
  const search = el('input', 'input');
  search.placeholder = '市区町村名で検索（例：熱海）';
  search.setAttribute('aria-label', '市区町村名で検索');
  const prefSelect = selectInput('都道府県で絞り込み', [['', 'すべての都道府県'], ...PREFECTURES.map((p, i): [string, string] => [String(i), p])]);
  const sort = selectInput('並べ替え', [
    ['vacantRate', '空き家率が高い順'],
    ['vacant', '空き家数が多い順'],
    ['total', '住宅数が多い順'],
    ['rentTatami', '1畳当たり家賃が高い順'],
    ['floorArea', '延べ面積が広い順'],
    ['apartmentShare', '共同住宅の割合が高い順（加工）'],
    ['code', '地域コード順'],
  ]);
  if (params.get('sort')) sort.value = params.get('sort') ?? 'vacantRate';
  const rateFilter = selectInput('空き家率で絞り込み', [
    ['', '空き家率：すべて'],
    ['10', '空き家率10%以上'],
    ['15', '空き家率15%以上'],
    ['20', '空き家率20%以上'],
    ['30', '空き家率30%以上'],
  ]);
  controls.append(search, prefSelect, sort, rateFilter);
  const body = el('div', '');
  body.append(loadingBox());
  page.append(controls, body);
  root.replaceChildren(page);

  void loadDataset('municipalities')
    .then((data) => {
      const col = (name: string) => data.meta.columns.indexOf(name);
      let shown = 100;
      const draw = () => {
        const q = search.value.trim();
        const pref = prefSelect.value;
        const minRate = rateFilter.value ? Number(rateFilter.value) : null;
        let rows = data.rows.filter((row) => {
          if (q && !str(row, 1).includes(q)) return false;
          if (pref !== '' && num(row, 2) !== Number(pref)) return false;
          if (minRate !== null && (num(row, col('vacantRate')) ?? -1) < minRate) return false;
          return true;
        });
        const key = sort.value;
        if (key === 'code') rows = [...rows].sort((a, b) => str(a, 0).localeCompare(str(b, 0)));
        else if (key === 'apartmentShare') {
          const share = (row: Cell[]) => {
            const apartment = num(row, col('apartment'));
            const occupied = num(row, col('occupied'));
            return apartment !== null && occupied ? apartment / occupied : -Infinity;
          };
          rows = [...rows].sort((a, b) => share(b) - share(a));
        } else {
          const index = col(key);
          rows = [...rows].sort((a, b) => (num(b, index) ?? -Infinity) - (num(a, index) ?? -Infinity));
        }
        const visible = rows.slice(0, shown);
        const tableRows = visible.map((row) => {
          const rate = num(row, col('vacantRate'));
          const rate2018 = num(row, col('vacantRate2018'));
          const diff = rate !== null && rate2018 !== null ? rate - rate2018 : null;
          const apartment = num(row, col('apartment'));
          const occupied = num(row, col('occupied'));
          const share = apartment !== null && occupied ? (apartment / occupied) * 100 : null;
          const prefName = PREFECTURES[num(row, 2) ?? -1] ?? '未確認';
          return [
            `${prefName} ${str(row, 1)}`,
            fmt(num(row, col('total')), '戸'),
            fmt(num(row, col('vacant')), '戸'),
            fmt(rate, '%', 2),
            `${fmt(rate2018, '%', 2)}（${fmtSigned(diff, 'pt', 2)}）`,
            fmt(num(row, col('occupied')), '戸'),
            fmt(num(row, col('detached')), '戸'),
            fmt(num(row, col('rowhouse')), '戸'),
            `${fmt(apartment, '戸')}（${fmt(share, '%', 1)}）`,
            fmt(num(row, col('wooden')), '戸'),
            fmt(num(row, col('floorArea')), '㎡', 2),
            fmt(num(row, col('rentTatami')), '円'),
          ];
        });
        const children: HTMLElement[] = [
          el('p', 'meta', `全${data.rows.length.toLocaleString('ja-JP')}地域中 ${rows.length.toLocaleString('ja-JP')}地域が該当し、${visible.length.toLocaleString('ja-JP')}地域を表示中。空き家率の差と共同住宅の割合は公表値から本サイトが計算した加工値です。`),
          makeTable(
            ['地域', '住宅数', '空き家数', '空き家率（2023年）', '空き家率2018年（差）', '居住世帯あり',
             '一戸建', '長屋建', '共同住宅（居住世帯ありに占める割合）', '木造住宅', '1住宅当たり延べ面積', '1畳当たり家賃'],
            tableRows,
          ),
        ];
        if (rows.length > shown) {
          const more = el('button', 'button secondary', `さらに表示（残り${(rows.length - shown).toLocaleString('ja-JP')}地域）`);
          more.type = 'button';
          more.addEventListener('click', () => { shown += 200; draw(); });
          children.push(more);
        }
        children.push(sourceNote(data.meta));
        body.replaceChildren(...children);
      };
      const reset = () => { shown = 100; draw(); };
      search.addEventListener('input', reset);
      prefSelect.addEventListener('change', reset);
      sort.addEventListener('change', reset);
      rateFilter.addEventListener('change', reset);
      draw();
    })
    .catch((error: unknown) => body.replaceChildren(errorBox(error)));
}

// 不動産会社（OSM）: columns は public/data/estate-agents.json の meta.columns と対応
function renderAgents(): void {
  const page = el('section', '');
  page.append(
    el('h1', '', '不動産会社一覧（住居関連施設）'),
    el('p', 'lead', 'OpenStreetMapに登録された不動産会社（office=estate_agent）の名称・ブランド・位置です。物件情報ではありません。利用者登録データのため閉店・移転している場合や、名称・住所が未登録の場合があります。住所タグがないものは都道府県・市区町村を「未確認」と表示します。'),
  );
  const controls = el('div', 'controls');
  const search = el('input', 'input');
  search.placeholder = '会社名・ブランド・市区町村で検索';
  search.setAttribute('aria-label', '会社名・ブランド・市区町村で検索');
  const prefSelect = selectInput('都道府県で絞り込み（住所タグ登録分のみ）', [
    ['', '都道府県：すべて'],
    ...PREFECTURES.map((p): [string, string] => [p, p]),
    ['__unknown', '都道府県：未確認（住所タグなし）'],
  ]);
  controls.append(search, prefSelect);
  const body = el('div', '');
  body.append(loadingBox());
  page.append(controls, body);
  root.replaceChildren(page);

  void loadDataset('estate-agents')
    .then((data) => {
      let shown = 100;
      const draw = () => {
        const q = search.value.trim();
        const pref = prefSelect.value;
        const rows = data.rows.filter((row) => {
          if (pref === '__unknown' && str(row, 4)) return false;
          if (pref && pref !== '__unknown' && str(row, 4) !== pref) return false;
          if (!q) return true;
          return [str(row, 0), str(row, 1), str(row, 4), str(row, 5)].some((v) => v.includes(q));
        });
        const visible = rows.slice(0, shown);
        const tableRows = visible.map((row) => {
          const lat = num(row, 2);
          const lon = num(row, 3);
          const mapLink = el('a', '', '地図で見る');
          mapLink.href = `https://www.openstreetmap.org/${str(row, 7)}`;
          mapLink.target = '_blank';
          mapLink.rel = 'noopener noreferrer';
          const site = str(row, 6);
          let siteCell: string | HTMLElement = '未確認';
          if (site) {
            const link = el('a', '', '公式サイト');
            link.href = site;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            siteCell = link;
          }
          return [
            str(row, 0) || '名称未登録（未確認）',
            str(row, 1) || '未確認',
            str(row, 4) || '未確認',
            str(row, 5) || '未確認',
            lat !== null && lon !== null ? `${lat.toFixed(5)}, ${lon.toFixed(5)}` : '未確認',
            mapLink,
            siteCell,
          ];
        });
        const children: HTMLElement[] = [
          el('p', 'meta', `全${data.rows.length.toLocaleString('ja-JP')}件中 ${rows.length.toLocaleString('ja-JP')}件が該当し、${visible.length.toLocaleString('ja-JP')}件を表示中。都道府県で絞り込めるのは住所タグが登録された分のみです。`),
          makeTable(['名称', 'ブランド', '都道府県', '市区町村', '緯度・経度', 'OpenStreetMap', '公式サイト'], tableRows),
        ];
        if (rows.length > shown) {
          const more = el('button', 'button secondary', `さらに表示（残り${(rows.length - shown).toLocaleString('ja-JP')}件）`);
          more.type = 'button';
          more.addEventListener('click', () => { shown += 200; draw(); });
          children.push(more);
        }
        children.push(sourceNote(data.meta));
        body.replaceChildren(...children);
      };
      const reset = () => { shown = 100; draw(); };
      search.addEventListener('input', reset);
      prefSelect.addEventListener('change', reset);
      draw();
    })
    .catch((error: unknown) => body.replaceChildren(errorBox(error)));
}

function categorySearch(
  title: string,
  lead: string,
  items: string[],
  placeholder: string,
  dataLink?: [string, string],
): void {
  const page = el('section', '');
  page.append(el('h1', '', title), notice(), el('p', '', lead));
  if (dataLink) {
    const card = el('article', 'card');
    const link = el('a', 'button secondary', dataLink[0]);
    link.href = dataLink[1];
    card.append(el('h3', '', '実データで確認する'), el('p', '', '公式統計・公開データの実数値を検索・比較できます。'), link);
    page.append(card);
  }
  const search = el('input', 'input');
  search.placeholder = placeholder;
  search.setAttribute('aria-label', placeholder);
  const list = el('div', 'card-grid');
  const sources = sourceCards();
  const draw = () => {
    list.replaceChildren();
    const q = search.value.trim();
    for (const item of items.filter((i) => !q || i.includes(q))) {
      const card = el('article', 'card');
      card.append(el('h3', '', item), el('p', '', '物件情報：未取得（公式ページで確認）'),
        el('p', 'meta', '出典・更新日時：未確認。家賃や販売価格を推測で補完しません。'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する項目がありません。'));
    for (const card of Array.from(sources.children) as HTMLElement[]) {
      card.style.display = !q || (card.textContent ?? '').includes(q) ? '' : 'none';
    }
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list, sources);
  root.replaceChildren(page);
}

function renderRegions(): void {
  const page = el('section', '');
  page.append(el('h1', '', '地域別住宅情報'), notice(),
    el('p', '', '都道府県ごとの住宅数・空き家率・民営借家の1畳当たり家賃（2023年調査）を実データで表示します。地域の住みやすさを単一の数値で断定しません。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  list.append(loadingBox());
  page.append(search, list);
  root.replaceChildren(page);

  void loadDataset('prefectures')
    .then((data) => {
      const col = (name: string) => data.meta.columns.indexOf(name);
      const draw = () => {
        list.replaceChildren();
        const q = search.value.trim();
        for (const row of data.rows.filter((r) => str(r, 1).includes(q))) {
          const card = el('article', 'card');
          const muniLink = el('a', 'chip', '市区町村別統計を見る');
          const prefIndex = PREFECTURES.indexOf(str(row, 1));
          muniLink.href = '#/municipalities';
          muniLink.addEventListener('click', () => {
            sessionStorage.setItem('japan-housing-network:prefIndex', String(prefIndex));
          });
          card.append(
            el('h3', '', str(row, 1)),
            el('p', '', `住宅数 ${fmt(num(row, col('total')), '戸')}／空き家 ${fmt(num(row, col('vacant')), '戸')}（空き家率 ${fmt(num(row, col('vacantRate')), '%', 1)}）`),
            el('p', '', `民営借家の1畳当たり家賃 ${fmt(num(row, col('rentPrivate')), '円')}／公営借家 ${fmt(num(row, col('rentPublic')), '円')}`),
            el('p', 'meta', '2023年10月1日現在。出典・利用条件は都道府県別統計ページに表示。'),
            muniLink,
          );
          list.append(card);
        }
        if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
      };
      search.addEventListener('input', draw);
      draw();
      page.append(sourceNote(data.meta));
    })
    .catch((error: unknown) => list.replaceChildren(errorBox(error)));
}

function renderBookmarks(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'お気に入り住宅・比較メモ'), notice(),
    el('p', '', 'お気に入りはこのブラウザ内にのみ保存されます。個人の氏名・電話番号・詳細住所は登録しないでください。'));
  const key = 'japan-housing-network:bookmarks';
  let items = loadBookmarks();
  const card = el('div', 'card');
  const draw = () => {
    card.replaceChildren();
    if (!items.length) card.append(el('p', '', 'お気に入りはまだありません。'));
    for (const item of items) {
      const row = el('div', 'row task-row');
      const del = el('button', 'button secondary', '削除');
      del.type = 'button';
      del.addEventListener('click', () => {
        if (!window.confirm(`「${item.title}」を削除しますか？`)) return;
        items = items.filter((x) => x !== item);
        localStorage.setItem(key, JSON.stringify(items));
        draw();
      });
      row.append(el('span', '', `${item.title}／種類：${item.kind}／メモ：${item.note || '未入力'}`), del);
      card.append(row);
    }
  };
  draw();
  const form = el('form', 'form');
  const title = el('input', 'input'); title.required = true; title.placeholder = '物件・地域の名称';
  const kind = el('select', 'input');
  for (const k of ['賃貸', '売買', '空き家', '公営住宅', 'その他']) {
    const opt = el('option', '', k); opt.value = k; kind.append(opt);
  }
  const note = el('input', 'input'); note.placeholder = 'メモ・公式URL';
  const add = el('button', 'button', '保存する'); add.type = 'submit';
  form.append(title, kind, note, add);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    items.unshift({ title: title.value.trim(), kind: kind.value, note: note.value.trim() });
    localStorage.setItem(key, JSON.stringify(items));
    draw();
    form.reset();
  });
  page.append(card, form);
  root.replaceChildren(page);
}

function renderAi(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'AI住まい相談'), notice(),
    el('p', '', 'AIは住宅の安全性を単独で判断せず、住宅ローンの審査通過や補助金の受給資格を保証しません。費用試算は概算です。'));
  const form = el('form', 'form');
  const input = el('input', 'input');
  input.required = true;
  input.placeholder = '相談を入力（例：地方移住で空き家を探したい）';
  input.setAttribute('aria-label', '住まいの相談');
  const button = el('button', 'button', '案内文を作成'); button.type = 'submit';
  const result = el('div', 'card');
  result.append(el('p', '', '相談を入力すると、確認項目の整理と、ブラウザ版AIへ貼り付けるための指示文を作成します。'));
  form.append(input, button);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = input.value.trim();
    result.replaceChildren(
      el('h3', '', '確認項目の整理（AI参考・未確認）'),
      el('p', '', `相談内容：${q}`),
      el('p', '', '確認すること：地域、予算、間取り、通勤・通学、住宅性能（証明書の有無）、災害リスクの公開情報、支援制度の対象条件、公式情報の更新日。'),
      el('p', 'meta', '以下の指示文をブラウザ版AIに貼り付けると、条件整理の補助に使えます。価格や安全性を断定させないでください。'),
      el('p', '', `次の住まい相談について、希望条件と確認項目の整理だけを行ってください。家賃・価格・安全性を推測で確定せず、公式情報で確認すべき点を明示してください。相談：${q}`),
    );
  });
  page.append(form, result);
  root.replaceChildren(page);
}

function renderSources(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース・更新状況'), notice(),
    el('p', '', '利用条件が確認できる公式・公開データだけを静的JSONとして組み込んでいます。利用条件が不明なデータや物件情報は取り込まず、公式ページへのリンクに留めます。未確認・未取得の項目はそのまま表示し、数値を捏造しません。'));
  const datasets = el('div', '');
  datasets.append(loadingBox('組み込み済みデータセットを確認しています…'));
  page.append(datasets, el('h2', '', '公式情報源'), sourceCards());
  root.replaceChildren(page);

  void Promise.all([loadDataset('prefectures'), loadDataset('municipalities'), loadDataset('estate-agents')])
    .then((all) => {
      datasets.replaceChildren(el('h2', '', '組み込み済み実データ'));
      for (const data of all) {
        const card = el('article', 'card');
        card.append(
          el('h3', '', `${data.meta.title}（${data.rows.length.toLocaleString('ja-JP')}件）`),
        );
        datasets.append(card, sourceNote(data.meta));
      }
    })
    .catch((error: unknown) => datasets.replaceChildren(errorBox(error)));
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージは禁止し、無料枠を超えた場合は処理を停止します。'),
    el('p', '', '初期段階は住宅情報の検索・比較と公式窓口への案内を中心とし、物件の仲介・契約・決済は扱いません。'),
    el('p', '', '公的情報と事業者の自己申告を区別し、物件情報の掲載期限を管理します。'),
    el('p', '', '実データは、公共データ利用規約（PDL1.0）の公式統計と、ODbLのOpenStreetMapデータのみを、出典・対象期間・取得日・利用条件を表示して掲載します。未公表・未確認の項目は推測で補完しません。'));
  root.replaceChildren(page);
}

function route(): void {
  const [path = '', query = ''] = location.hash.split('?');
  const params = new URLSearchParams(query);
  if (path.startsWith('#/stats')) renderStats();
  else if (path.startsWith('#/municipalities')) {
    const savedPref = sessionStorage.getItem('japan-housing-network:prefIndex');
    renderMunicipalities(params);
    if (savedPref !== null && !params.get('pref')) {
      sessionStorage.removeItem('japan-housing-network:prefIndex');
      window.setTimeout(() => {
        const select = root.querySelector<HTMLSelectElement>('select[aria-label="都道府県で絞り込み"]');
        if (select) {
          select.value = savedPref;
          select.dispatchEvent(new Event('change'));
        }
      }, 0);
    }
  }
  else if (path.startsWith('#/agents')) renderAgents();
  else if (path.startsWith('#/rentals')) categorySearch('賃貸住宅検索', '初期費用・管理費・敷金礼金などは公式掲載ページで確認してください。', RENTALS, '賃貸の種類で検索（例：ペット）', ['都道府県別の家賃統計を見る', '#/stats']);
  else if (path.startsWith('#/sales')) categorySearch('売買住宅検索', '初期段階では検索・比較と公式窓口への案内を中心にし、売買契約や決済は扱いません。', SALES, '売買の種類で検索（例：中古）', ['都道府県別の住宅地価格・着工戸数を見る', '#/stats']);
  else if (path.startsWith('#/vacant')) categorySearch('空き家検索', '空き家の所有者情報や個人宅の詳細情報は、同意や公開根拠がない限り公開しません。', VACANT, '空き家の種類で検索（例：古民家）', ['市区町村別の空き家率（実データ）を見る', '#/municipalities?sort=vacantRate']);
  else if (path.startsWith('#/public')) categorySearch('公営住宅・公的住宅検索', '募集期間・入居条件・家賃は必ず公式情報と更新日を確認してください。', PUBLIC, '公的住宅の種類で検索（例：UR）', ['公営・UR借家の家賃統計を見る', '#/stats']);
  else if (path.startsWith('#/support')) categorySearch('住宅支援制度検索', '補助金の受給資格は公式情報で確認してください。AIだけで確定しません。', SUPPORT, '支援制度で検索（例：耐震）');
  else if (path.startsWith('#/regions')) renderRegions();
  else if (path.startsWith('#/bookmarks')) renderBookmarks();
  else if (path.startsWith('#/ai')) renderAi();
  else if (path.startsWith('#/sources')) renderSources();
  else if (path.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
