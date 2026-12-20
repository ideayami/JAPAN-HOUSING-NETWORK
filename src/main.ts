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
  { name: '国土交通省', url: 'https://www.mlit.go.jp/', note: '住宅政策の公式情報' },
  { name: 'UR都市機構', url: 'https://www.ur-net.go.jp/', note: 'UR賃貸住宅の公式情報' },
  { name: 'data.go.jp', url: 'https://www.data.go.jp/', note: '政府オープンデータ' },
  { name: 'e-Stat', url: 'https://www.e-stat.go.jp/', note: '住宅・土地統計' },
];

interface Bookmark { title: string; kind: string; note: string }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN HOUSING NETWORK</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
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
    <p>開発・運用は完全無料です。出典・更新日時を表示します。</p>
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
    card.append(el('h3', '', source.name), el('p', '', source.note), el('p', 'meta', '取得状況：公式ページへのリンク（自動取得は利用条件確認後に段階実装）'), link);
    grid.append(card);
  }
  return grid;
}

function renderHome(): void {
  const page = el('section', '');
  page.append(el('h1', '', '全国の住まいを、つなぐ'), notice());
  const grid = el('div', 'card-grid');
  const cards: Array<[string, string, string]> = [
    ['賃貸住宅検索', '賃貸の種類と公式情報への案内', '#/rentals'],
    ['売買住宅検索', '新築・中古・土地の案内', '#/sales'],
    ['空き家検索', '空き家バンク・活用情報', '#/vacant'],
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

function categorySearch(title: string, lead: string, items: string[], placeholder: string): void {
  const page = el('section', '');
  page.append(el('h1', '', title), notice(), el('p', '', lead));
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
    el('p', '', '地域の住みやすさを単一の数値で断定しません。家賃相場や空き家率は公表統計に基づいて表示します。'));
  const search = el('input', 'input');
  search.placeholder = '都道府県名で検索';
  search.setAttribute('aria-label', '都道府県名で検索');
  const list = el('div', 'card-grid');
  const draw = () => {
    list.replaceChildren();
    for (const pref of PREFECTURES.filter((p) => p.includes(search.value.trim()))) {
      const card = el('article', 'card');
      card.append(el('h3', '', pref), el('p', '', '賃貸・売買・空き家・公営住宅情報：未取得（公式ページで確認）'));
      list.append(card);
    }
    if (!list.children.length) list.append(el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, list);
  root.replaceChildren(page);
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
    el('p', '', '国土交通省、自治体の空き家バンク、公営住宅募集情報などを優先して調査します。物件データの利用許諾が確認できない場合は、公式ページへのリンクと公開統計を中心に構築します。'),
    sourceCards());
  root.replaceChildren(page);
}

function renderAbout(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'),
    el('p', 'lead', '開発・運用は完全無料です。有料API・従量課金・自動アップグレード・自動チャージは禁止し、無料枠を超えた場合は処理を停止します。'),
    el('p', '', '初期段階は住宅情報の検索・比較と公式窓口への案内を中心とし、物件の仲介・契約・決済は扱いません。'),
    el('p', '', '公的情報と事業者の自己申告を区別し、物件情報の掲載期限を管理します。'));
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash;
  if (hash.startsWith('#/rentals')) categorySearch('賃貸住宅検索', '初期費用・管理費・敷金礼金などは公式掲載ページで確認してください。', RENTALS, '賃貸の種類で検索（例：ペット）');
  else if (hash.startsWith('#/sales')) categorySearch('売買住宅検索', '初期段階では検索・比較と公式窓口への案内を中心にし、売買契約や決済は扱いません。', SALES, '売買の種類で検索（例：中古）');
  else if (hash.startsWith('#/vacant')) categorySearch('空き家検索', '空き家の所有者情報や個人宅の詳細情報は、同意や公開根拠がない限り公開しません。', VACANT, '空き家の種類で検索（例：古民家）');
  else if (hash.startsWith('#/public')) categorySearch('公営住宅・公的住宅検索', '募集期間・入居条件・家賃は必ず公式情報と更新日を確認してください。', PUBLIC, '公的住宅の種類で検索（例：UR）');
  else if (hash.startsWith('#/support')) categorySearch('住宅支援制度検索', '補助金の受給資格は公式情報で確認してください。AIだけで確定しません。', SUPPORT, '支援制度で検索（例：耐震）');
  else if (hash.startsWith('#/regions')) renderRegions();
  else if (hash.startsWith('#/bookmarks')) renderBookmarks();
  else if (hash.startsWith('#/ai')) renderAi();
  else if (hash.startsWith('#/sources')) renderSources();
  else if (hash.startsWith('#/about')) renderAbout();
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
