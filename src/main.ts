import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const PREFECTURES = ['北海道','青森県','岩手県','宮城県','秋田県','山形県','福島県','茨城県','栃木県','群馬県','埼玉県','千葉県','東京都','神奈川県','新潟県','富山県','石川県','福井県','山梨県','長野県','岐阜県','静岡県','愛知県','三重県','滋賀県','京都府','大阪府','兵庫県','奈良県','和歌山県','鳥取県','島根県','岡山県','広島県','山口県','徳島県','香川県','愛媛県','高知県','福岡県','佐賀県','長崎県','熊本県','大分県','宮崎県','鹿児島県','沖縄県'];
interface CategoryItem {
  name: string;
  overview: string;
  confirmed: string;
  sourceName: string;
  sourceUrl: string;
  unconfirmed: string;
}
const CHECKED = '確認日：2026-12-20／確認状態：公式情報で確認';
const RENTALS: CategoryItem[] = [
  { name: '賃貸マンション', overview: '共同住宅の住戸を借りて住む形態。統計上の「共同住宅」は一棟に二つ以上の住宅があり廊下・階段などを共用するもの等を指します。', confirmed: '契約前に更新時費用、退去時の原状回復範囲、解約申入れ時期・条件を確認するよう国土交通省が案内しています。', sourceName: '国土交通省「民間賃貸住宅」／e-Stat「H 居住」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000016.html', unconfirmed: '個別物件の家賃・空室・管理費は転載せず未確認（募集元の公式掲載で確認）。' },
  { name: '賃貸アパート', overview: '共同住宅や長屋建の住戸を借りる形態で、「アパート」と「マンション」の法令上の統一区分はありません。建て方・構造・設備で比べます。', confirmed: '統計では一戸建・長屋建・共同住宅に区分され、長屋建は各住宅が別々に外部への出入口を持つものと定義されています。', sourceName: 'e-Stat「H 居住」（住宅・土地統計調査の定義）', sourceUrl: 'https://www.e-stat.go.jp/node/1181', unconfirmed: '個別物件の家賃・空室・構造の詳細は未確認（募集元の公式掲載と契約書で確認）。' },
  { name: '一戸建て賃貸', overview: '一つの建物が一住宅である一戸建を借りる形態。庭や駐車場の有無、修繕負担の範囲が住戸ごとに異なります。', confirmed: '国土交通省は個人住宅の賃貸流通やDIY型賃貸借に関する調査・検討資料を公表しています。', sourceName: '国土交通省「民間賃貸住宅」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000016.html', unconfirmed: '個別物件の家賃・修繕負担・原状回復条件は未確認（契約書で確認）。' },
  { name: 'シェアハウス', overview: 'リビング・台所・浴室・トイレ等を他の入居者と共用する共同居住型賃貸住宅。生活ルールが設けられることが多い形態です。', confirmed: '国土交通省のガイドブックは運営管理の各段階の手続き・留意点と、敷金・礼金や保証人の扱いが事業者・物件ごとに異なることを示しています。', sourceName: '国土交通省「シェアハウス ガイドブック」', sourceUrl: 'https://www.mlit.go.jp/common/001207549.pdf', unconfirmed: '個別物件の家賃・共益費・入居条件は未確認（運営者の公式案内で確認）。' },
  { name: '家具付き住宅', overview: '家具・家電を備えて貸す形態で、公式な統一区分ではありません。付属品の範囲と故障時の負担は契約条件で決まります。', confirmed: '国土交通省は契約書への署名前に、入居・更新時の費用や退去時の原状回復範囲を理解するまで確認するよう案内しています。', sourceName: '国土交通省「民間賃貸住宅」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000016.html', unconfirmed: '付属家具・家電の一覧と修理負担は物件ごとに異なり未確認（契約書・設備表で確認）。' },
  { name: 'ペット可住宅', overview: 'ペット飼育が契約や管理規約で認められた住宅。種類・頭数・大きさの条件は物件ごとに異なります。', confirmed: '環境省は集合住宅を含む住宅密集地での犬猫の適正飼養ガイドラインを作成し、近隣と調和した居住環境の配慮事項を示しています。', sourceName: '環境省「住宅密集地における犬猫の適正飼養ガイドラインの策定について」', sourceUrl: 'https://www.env.go.jp/press/12244.html', unconfirmed: '個別物件で飼える動物の条件は未確認（賃貸借契約・管理規約で確認）。' },
  { name: '高齢者向け賃貸住宅', overview: '高齢者の入居を想定した賃貸住宅。代表例のサービス付き高齢者向け住宅は、バリアフリー化と生活支援の基準を満たし都道府県等に登録された住宅です。', confirmed: '登録基準には原則25㎡以上の床面積、バリアフリー構造、状況把握・生活相談サービスが含まれ、入居者は60歳以上または要支援・要介護認定者等です。', sourceName: '国土交通省「サービス付き高齢者向け住宅の登録制度の概要」', sourceUrl: 'https://koreisha.mlit.go.jp/service/dl/5-1_R07_service_point.pdf', unconfirmed: '個別住宅の家賃・サービス料・空室は未確認（事業者の公式情報で確認）。' },
  { name: '学生向け住宅', overview: '学生の入居を想定した賃貸住宅や学生寮。全国統一の制度区分ではなく、大学・学校や事業者ごとに条件が異なります。', confirmed: '日本学生支援機構の留学生寮では、対象学生・居室設備・寮費等が施設ごとに公式に案内されています。シェアハウス入居者には学生も多いと国土交通省資料にあります。', sourceName: '日本学生支援機構「留学生寮」', sourceUrl: 'https://www.jasso.go.jp/ryugaku/jlec/tjlec/life/dormitory.html', unconfirmed: '個別の学生向け物件の家賃・入居資格は未確認（大学・事業者の公式案内で確認）。' },
  { name: '移住者向け住宅', overview: '移住・定住を目的に自治体等が案内する住宅。空き家バンクや移住支援と組み合わされることがあります。', confirmed: '空き家バンクは空き家の売却・賃貸を希望する所有者の情報を、定住等を目的とする利用希望者に紹介する仕組みとして自治体要綱例に示されています。', sourceName: '国土交通省「『農地付き空き家』の手引き」', sourceUrl: 'https://www.mlit.go.jp/totikensangyo/content/001765865.pdf', unconfirmed: '自治体ごとの対象者・家賃・補助条件は未確認（移住先自治体の公式ページで確認）。' },
];
const SALES: CategoryItem[] = [
  { name: '新築マンション', overview: '新しく建てられた共同住宅の住戸を購入する形態。管理費・修繕積立金と長期修繕計画の確認が重要です。', confirmed: '国土交通省の長期修繕計画作成ガイドラインは、計画作成と修繕積立金設定の基本的な考え方を示しています。', sourceName: '国土交通省「長期修繕計画作成ガイドライン・同コメント」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/content/001747008.pdf', unconfirmed: '個別物件の販売価格・管理費・販売状況は未確認（売主の公式掲載で確認）。' },
  { name: '中古マンション', overview: '既存の共同住宅の住戸を購入する形態。建物の状態、管理状況、修繕履歴の確認が重要です。', confirmed: '安心Ｒ住宅は、耐震性がありインスペクションが行われ、リフォーム等の情報提供が行われる既存住宅を指します。', sourceName: '国土交通省「安心Ｒ住宅」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk2_000038.html', unconfirmed: '個別物件の価格・耐震性・管理状況は未確認（調査報告書等で確認し推測しません）。' },
  { name: '新築一戸建て', overview: '新しく建てられた一戸建を購入・建築する形態。住宅性能は評価書がある場合に第三者機関の評価で確認できます。', confirmed: '住宅性能表示制度は、国の共通ルールに基づき登録住宅性能評価機関が性能を等級などで評価し評価書を交付する制度です。', sourceName: '国土交通省「住宅の品質確保の促進等に関する法律」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk4_000016.html', unconfirmed: '個別物件の価格・性能等級は未確認（評価書・売主の公式掲載で確認）。' },
  { name: '中古一戸建て', overview: '既存の一戸建を購入する形態。劣化・雨漏り等のインスペクションや点検記録の有無が判断材料になります。', confirmed: 'インスペクションは目視や計測等により基礎・外壁等のひび割れや雨漏り等の劣化・不具合を調べることです。', sourceName: '国土交通省「安心Ｒ住宅」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk2_000038.html', unconfirmed: '個別物件の価格・耐震性・劣化状況は未確認（専門家調査で確認し推測しません）。' },
  { name: '土地', overview: '住宅用地等の土地を購入する形態。地価の目安は地価公示・都道府県地価調査、取引の参考は取引価格情報で確認できます。', confirmed: '不動産取引価格情報は取引当事者へのアンケートをもとに蓄積され、所在地（町・大字レベル）・取引時期・価格等が提供されています。', sourceName: '国土交通省「不動産取引価格情報提供制度」', sourceUrl: 'https://www.mlit.go.jp/totikensangyo/totikensangyo_tk5_000069.html', unconfirmed: '個別土地の販売価格・建築可否は未確認（売主・自治体の公式情報で確認）。' },
  { name: '分譲住宅', overview: '販売を目的に建てられた住宅で、分譲マンションと分譲一戸建てを含みます。着工統計でも利用関係の一つとして集計されます。', confirmed: '新設住宅着工は持家・貸家・分譲住宅・給与住宅の利用関係別に公表されています。', sourceName: '国土交通省「国土交通月例経済」', sourceUrl: 'https://www.mlit.go.jp/toukeijouhou/getsurei/r07/05/overview.pdf', unconfirmed: '個別物件の販売価格・販売状況は未確認（売主の公式掲載で確認）。' },
  { name: 'リノベーション住宅', overview: '既存住宅を改修して性能や間取りを更新した住宅。安心Ｒ住宅の「Ｒ」にはリノベーション（改修）の意味が含まれます。', confirmed: '安心Ｒ住宅ではリフォーム実施済み又はリフォーム提案が付いていること、点検記録等の保管状況の情報提供が要件に含まれます。', sourceName: '国土交通省「安心Ｒ住宅」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk2_000038.html', unconfirmed: '個別物件の改修範囲・価格・耐震性は未確認（工事記録・調査報告書で確認）。' },
  { name: '二世帯住宅', overview: '親世帯と子世帯等が同居・近居しやすいよう配慮した住宅。公式統計の建て方区分ではなく、間取り・設備の工夫による分類です。', confirmed: '国の改修支援では三世代同居対応の改修が性能向上型の対象の一つとして示されています。', sourceName: '国土交通省「住宅・建築物省エネ等改修推進事業」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/shienjigyo_r7-04.html', unconfirmed: '個別物件の価格・世帯分離の程度は未確認（売主の公式掲載・図面で確認）。' },
  { name: '平屋住宅', overview: '地上1階建ての住宅。公式統計では階数ではなく一戸建・長屋建・共同住宅の建て方で区分されます。', confirmed: '一戸建は一つの建物が一住宅であるものと定義され、本サイトの都道府県・市区町村統計でも建て方別に集計しています。', sourceName: 'e-Stat「H 居住」（住宅・土地統計調査の定義）', sourceUrl: 'https://www.e-stat.go.jp/node/1181', unconfirmed: '個別物件の価格・敷地条件は未確認（売主の公式掲載で確認）。' },
];
const VACANT: CategoryItem[] = [
  { name: '空き家バンク登録物件', overview: '自治体の空き家バンクに登録され、売却・賃貸希望の情報が利用希望者に紹介される物件です。', confirmed: '空き家バンクは情報のマッチングにより流通を促進し、空き家の解消と不動産ストックの活用に寄与する仕組みと説明されています。', sourceName: '国土交通省「『農地付き空き家』の手引き」', sourceUrl: 'https://www.mlit.go.jp/totikensangyo/content/001765865.pdf', unconfirmed: '個別物件の価格・状態・登録状況は未確認（自治体の公式掲載で確認し転載しません）。' },
  { name: '空き家活用物件', overview: '空き家を賃貸住宅、シェアハウス、地域拠点等に活用する取り組みの対象物件です。', confirmed: '国土交通省は空き家をシェアハウスに活用する際の運営管理の手続き・留意点をガイドブックで示しています。', sourceName: '国土交通省「シェアハウス ガイドブック」', sourceUrl: 'https://www.mlit.go.jp/common/001207549.pdf', unconfirmed: '個別物件の活用条件・改修費は未確認（所有者・自治体の公式案内で確認）。' },
  { name: '古民家', overview: '伝統的な工法・意匠を残す民家。歴史的集落・町並みでは伝統的建造物群保存地区制度で保存・活用が進められています。', confirmed: '伝建制度は歴史的な集落・町並みを市町村が保存地区として定め、国が価値の高い地区を選定して支援する制度です。', sourceName: '政府広報オンライン「暮らしに息づく”まちなみ遺産” 伝建制度50年」', sourceUrl: 'https://www.gov-online.go.jp/article/202507/radio-3048.html', unconfirmed: '個別建物の築年・耐震性・価格は未確認（専門家調査と公式掲載で確認）。' },
  { name: '空き家改修物件', overview: '空き家を改修して住まい等に使う物件。省エネ改修では改修後に耐震性が確保されることが求められる支援もあります。', confirmed: '住宅・建築物省エネ等改修推進事業は既存住宅の省エネ診断・設計・改修費用を支援対象としています。', sourceName: '国土交通省「住宅・建築物省エネ等改修推進事業」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/shienjigyo_r7-04.html', unconfirmed: '個別物件の改修範囲・費用・補助可否は未確認（自治体・事業の公式要領で確認）。' },
  { name: '移住者向け空き家', overview: '移住・定住希望者向けに自治体が紹介する空き家。農地付き空き家は田園回帰等の移住促進の文脈で手引きが作られています。', confirmed: '手引きは空き家バンクの設置・運営、農地付き空き家の提供から取得の流れ、市町村・農業委員会等の役割を示しています。', sourceName: '国土交通省「『農地付き空き家』の手引き」', sourceUrl: 'https://www.mlit.go.jp/totikensangyo/content/001765865.pdf', unconfirmed: '自治体ごとの移住条件・価格・農地取得条件は未確認（移住先自治体の公式ページで確認）。' },
  { name: '空き家再生プロジェクト', overview: '空き家の活用・改修・除却等を地域で進める取り組み。市町村の空家等対策計画に基づく活用・除却の取り組みが支援対象として示されています。', confirmed: '国土交通省の施策一覧には空き家対策総合支援事業や全国版空き家・空き地バンクが掲載されています。', sourceName: '国土交通省「二地域居住等関連施策一覧」', sourceUrl: 'https://www.mlit.go.jp/2chiiki/files/nichiikisesaku_r6240501.pdf', unconfirmed: '個別プロジェクトの募集状況・参加条件は未確認（実施自治体・団体の公式案内で確認）。' },
];
const PUBLIC: CategoryItem[] = [
  { name: '公営住宅', overview: '公営住宅法に基づき、住宅に困窮する低額所得者等へ国と地方公共団体が協力して低廉な家賃で供給する住宅です。', confirmed: '供給・管理の主体は地方公共団体で、災害公営住宅については被災者が対象に含まれます。', sourceName: '国土交通省「住宅セーフティネット法等の一部を改正する法律等について」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/content/001969956.pdf', unconfirmed: '募集時期・入居資格・家賃は自治体ごとに異なり未確認（各自治体の公式募集で確認）。' },
  { name: '県営住宅', overview: '都道府県が供給・管理する公営住宅。申込資格や募集方法は都道府県の条例・募集案内で決まります。', confirmed: '公営住宅の供給・管理主体は地方公共団体とされ、都道府県営もその一形態です。', sourceName: '国土交通省「住宅セーフティネット法等の一部を改正する法律等について」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/content/001969956.pdf', unconfirmed: '各都道府県の募集・資格・家賃は未確認（都道府県の公式募集で確認）。' },
  { name: '市営・町営住宅', overview: '市区町村が供給・管理する公営住宅。地域の住宅事情に応じて募集が行われます。', confirmed: '公営住宅は地方公共団体が建設（買取り・借上げを含む）し管理する住宅として説明されています。', sourceName: 'こども家庭庁掲載資料「国土交通省提出資料（住宅セーフティネット制度）」', sourceUrl: 'https://www.cfa.go.jp/assets/contents/node/basic_page/field_ref_resources/2b4de6e9-9653-4be7-8dba-731edeb5437d/1a782b77/20260114_councils_shingika_ihinkon_hitorioya_2b4de6e9_04.pdf', unconfirmed: '各市区町村の募集・資格・家賃は未確認（市区町村の公式募集で確認）。' },
  { name: 'UR賃貸住宅', overview: '独立行政法人都市再生機構（UR都市機構）が管理する賃貸住宅で、全国に約70万戸あります。', confirmed: 'UR公式案内では礼金・仲介手数料・更新料・保証人が不要で、入居時の費用は敷金（家賃2か月分）と日割り家賃・共益費とされています。', sourceName: 'UR賃貸住宅「礼金とは？」', sourceUrl: 'https://www.ur-net.go.jp/chintai/college/202401/000744.html', unconfirmed: '個別団地の家賃・空室・申込資格の詳細は未確認（UR公式ページで確認し転載しません）。' },
  { name: '災害公営住宅', overview: '災害で住まいを失った被災者の恒久的な住まいとして整備される公営住宅です。', confirmed: '令和6年能登半島地震では石川県・富山県内の10市町で計約3,000戸の災害公営住宅の整備が進められていると公表されています。', sourceName: '国土交通省「令和６年能登半島地震による被災者の住まいの確保」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000149.html', unconfirmed: '入居対象・募集時期は災害・自治体ごとに異なり未確認（各自治体の公式案内で確認）。' },
  { name: 'セーフティネット住宅', overview: '住宅確保要配慮者の入居を拒まない賃貸住宅として都道府県・政令市・中核市に登録された住宅です。', confirmed: '制度は登録制度、登録住宅の改修・入居への経済的支援、マッチング・入居支援の3つで構成されます。対象には低額所得者、被災者、高齢者、障害者、子育て世帯等が含まれます。', sourceName: '国土交通省「住宅セーフティネット制度Ｑ＆Ａ」', sourceUrl: 'https://www.mlit.go.jp/common/001207615.pdf', unconfirmed: '個別登録住宅の家賃・空室は未確認（セーフティネット住宅情報提供システムで確認）。' },
  { name: '高齢者向け住宅', overview: '高齢者が安心して暮らせるよう配慮された住宅。サービス付き高齢者向け住宅は登録制度で基準と情報開示が定められています。', confirmed: '料金やサービス内容などの情報が事業者から開示され、必須サービスとして状況把握・生活相談が求められます。', sourceName: '国土交通省「サービス付き高齢者向け住宅の登録制度の概要」', sourceUrl: 'https://koreisha.mlit.go.jp/service/dl/5-1_R07_service_point.pdf', unconfirmed: '個別住宅の費用・サービス内容・空室は未確認（事業者の公式情報で確認）。' },
  { name: '子育て世帯向け住宅', overview: '子どもの安全・安心や親同士の交流に配慮した共同住宅等。国の支援事業では転落防止・防犯設備や交流施設の設置が対象です。', confirmed: '子育て支援型共同住宅推進事業は賃貸住宅及び分譲マンションを対象に、新築・改修の取り組みを支援しています。', sourceName: '国土交通省「子育て支援型共同住宅推進事業について」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000127.html', unconfirmed: '個別住宅の家賃・入居条件は未確認（募集元の公式掲載で確認）。' },
];
const SUPPORT: CategoryItem[] = [
  { name: '住宅補助金', overview: '住宅の新築・改修・入居等を支援する補助制度の総称。制度ごとに目的・対象者・受付期間が異なります。', confirmed: 'Jグランツは府省庁・自治体の運営する補助金・助成金をキーワードや条件、テーマから検索できる国のサービスです。', sourceName: 'デジタル庁「Jグランツ」', sourceUrl: 'https://services.digital.go.jp/jgrants', unconfirmed: '利用できる補助金の有無・金額は世帯と工事内容で異なり未確認（公募要領で確認し受給を保証しません）。' },
  { name: 'リフォーム補助金', overview: '既存住宅の改修を支援する補助。省エネ改修や性能向上改修など、工事内容ごとに制度が分かれます。', confirmed: '性能向上型ではインスペクション実施と維持保全計画・履歴の作成、工事後の劣化対策・省エネ性・耐震性の確保等が要件です。', sourceName: '国土交通省「住宅・建築物省エネ等改修推進事業」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/shienjigyo_r7-04.html', unconfirmed: '対象工事・補助額・受付状況は年度と自治体で異なり未確認（公式要領で確認）。' },
  { name: '耐震改修支援', overview: '住宅の耐震診断と、診断結果に基づく耐震改修・建替えへの支援です。', confirmed: '国土交通省はまず耐震診断で耐震性を把握し、不十分な場合は耐震改修や建替えを検討するよう案内し、国と地方公共団体の支援制度活用を促しています。', sourceName: '国土交通省「住宅・建築物の耐震化について」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_fr_000043.html', unconfirmed: '個別住宅の耐震性と補助可否は未確認（専門家診断と自治体窓口で確認し推測しません）。' },
  { name: '省エネ住宅支援', overview: '住宅の断熱・設備効率化等の省エネ改修や、省エネ基準への適合を支援する制度です。', confirmed: '省エネ型（住宅）では省エネ診断・設計・改修費用が支援対象で、改修後に耐震性が確保されることが必要です。', sourceName: '国土交通省「住宅・建築物省エネ等改修推進事業」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/shienjigyo_r7-04.html', unconfirmed: '補助額・受付期間・対象住宅は年度で異なり未確認（公式要領で確認）。' },
  { name: '移住・定住支援', overview: '都市部から地方への移住・定住を後押しする自治体等の支援。住まい、仕事、交流の施策が組み合わされます。', confirmed: '地域おこし協力隊は都市地域から条件不利地域へ住民票を移した者を地方公共団体が委嘱し、地域協力活動を通じて定住・定着を図る取り組みです。', sourceName: '総務省「これまでの総務省の取組について」', sourceUrl: 'https://www.soumu.go.jp/main_content/000451799.pdf', unconfirmed: '移住先ごとの住宅支援・補助条件は未確認（自治体の公式ページで確認）。' },
  { name: '空き家活用補助', overview: '空き家の活用・改修・除却等への支援。市町村の空家等対策計画に基づく取り組みが対象として示されています。', confirmed: '国土交通省の施策一覧には空き家対策総合支援事業が掲載され、活用・除却に係る取り組みが示されています。', sourceName: '国土交通省「二地域居住等関連施策一覧」', sourceUrl: 'https://www.mlit.go.jp/2chiiki/files/nichiikisesaku_r6240501.pdf', unconfirmed: '自治体ごとの補助額・対象工事・受付は未確認（自治体の公式要領で確認）。' },
  { name: '子育て世帯向け住宅支援', overview: '子育て世帯の安全・安心な住まいづくりへの支援。共同住宅の事故防止・防犯設備や交流施設の設置が対象です。', confirmed: '令和8年度事業の申請期間は賃貸建設型・賃貸改修型・分譲改修型が令和9年2月26日までと公表されています（予算状況で変更の場合あり）。', sourceName: '国土交通省「子育て支援型共同住宅推進事業について」', sourceUrl: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000127.html', unconfirmed: '申請可否・補助額は事業要件で異なり未確認（事務局の公式要領で確認）。' },
  { name: '高齢者向け住宅支援', overview: '高齢者向け住宅の供給やバリアフリー化、生活支援サービス付き住宅の整備への支援です。', confirmed: 'サービス付き高齢者向け住宅の供給促進のため、建設・改修費に対して国が事業者等へ直接補助する整備事業が示されています。', sourceName: '国土交通省「サービス付き高齢者向け住宅の登録制度の概要」', sourceUrl: 'https://koreisha.mlit.go.jp/service/dl/5-1_R07_service_point.pdf', unconfirmed: '現在の募集・補助条件と個別住宅の費用は未確認（公式要領と事業者情報で確認）。' },
];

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
  items: CategoryItem[],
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
    for (const item of items.filter((i) => !q || `${i.name}${i.overview}${i.confirmed}`.includes(q))) {
      const card = el('article', 'card');
      const link = el('a', 'button secondary', '公式ページを開く');
      link.href = item.sourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer';
      card.append(
        el('h3', '', item.name),
        el('p', '', `概要：${item.overview}`),
        el('p', '', `確認した内容：${item.confirmed}`),
        el('p', 'meta', `出典：${item.sourceName}（${item.sourceUrl}）`),
        el('p', 'meta', CHECKED),
        el('p', 'meta', `未確認として残す項目：${item.unconfirmed}`),
        link,
      );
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
