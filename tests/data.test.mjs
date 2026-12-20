import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (stem) => {
  try {
    const first = JSON.parse(
      readFileSync(new URL(`../public/data/${stem}-1.json`, import.meta.url), 'utf8'),
    );
    const rows = [...first.rows];
    for (let i = 2; i <= (first.meta.parts ?? 1); i += 1) {
      const part = JSON.parse(
        readFileSync(new URL(`../public/data/${stem}-${i}.json`, import.meta.url), 'utf8'),
      );
      rows.push(...part.rows);
    }
    return { ...first, rows };
  } catch {
    return JSON.parse(readFileSync(new URL(`../public/data/${stem}.json`, import.meta.url), 'utf8'));
  }
};

test('市区町村別住宅・空き家統計の実データがある', () => {
  const data = load('municipalities');
  assert.ok(data.rows.length >= 1000, `rows=${data.rows.length}`);
  assert.match(data.meta.source, /住宅・土地統計調査/);
  assert.match(data.meta.license, /PDL1\.0/);
  assert.ok(data.meta.period && data.meta.fetched);
  const sapporo = data.rows.find((row) => row[0] === '01100');
  assert.ok(sapporo);
  assert.equal(sapporo[3], 1128200); // 住宅数（2023年）
  assert.equal(sapporo[5], 155800); // 空き家数（2023年）
});

test('都道府県別住宅統計の実データがある', () => {
  const data = load('prefectures');
  assert.equal(data.rows.length, 47);
  assert.equal(data.national.total, 65046700);
  assert.equal(data.national.vacant, 9001600);
  assert.match(data.meta.license, /PDL1\.0/);
  const tokyo = data.rows.find((row) => row[1] === '東京都');
  assert.ok(tokyo);
  assert.equal(tokyo[data.meta.columns.indexOf('vacant')], 896500);
});

test('不動産会社（OSM）の実データがある', () => {
  const data = load('estate-agents');
  assert.ok(data.rows.length >= 5000, `rows=${data.rows.length}`);
  assert.match(data.meta.license, /ODbL/);
  assert.ok(data.rows.some((row) => row[0] && row[7].startsWith('node/')));
});

test('実データ表示UIと出典表示がある', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /市区町村別 住宅・空き家統計/);
  assert.match(main, /都道府県別 住宅統計/);
  assert.match(main, /不動産会社一覧/);
  assert.match(main, /統計ダッシュボードのAPI機能を使用しています/);
  assert.match(main, /OpenStreetMap contributors/);
  assert.doesNotMatch(main, /github/i);
});

test('都道府県別住宅詳細統計の実データがある', () => {
  const data = load('prefectures-detail');
  assert.equal(data.rows.length, 47);
  assert.match(data.meta.source, /住宅・土地統計調査/);
  assert.match(data.meta.license, /PDL1\.0/);
  const col = (name) => data.meta.columns.indexOf(name);
  const tokyo = data.rows.find((row) => row[1] === '東京都');
  assert.ok(tokyo);
  assert.ok(tokyo[col('owned')] > 0 && tokyo[col('publicRented')] > 0);
  assert.ok(tokyo[col('ownedRate')] > 0 && tokyo[col('ownedRate')] < 100);
  assert.ok(data.rows.every((row) => row[col('built1970before')] !== null));
});

test('市区町村統計に所有関係等の追加項目がある', () => {
  const data = load('municipalities');
  const col = (name) => data.meta.columns.indexOf(name);
  for (const name of ['owned', 'rented', 'publicRented', 'privateRented', 'nonWooden', 'built1970before', 'elderEquip']) {
    assert.ok(col(name) >= 0, name);
  }
  const sapporo = data.rows.find((row) => row[0] === '01100');
  assert.equal(sapporo[col('owned')], 478300);
  assert.equal(sapporo[col('publicRented')], 27800);
});

test('全国推移の実データがある', () => {
  const data = load('trends');
  assert.equal(data.rows.length, 12); // 1968～2023年 5年ごと
  const last = data.rows[data.rows.length - 1];
  assert.equal(last[0], 2023);
  assert.equal(last[1], 65046700);
  assert.equal(last[3], 9001600);
  assert.ok(data.startsAnnual.rows.length >= 10);
  assert.equal(data.startsMonthly.rows.length, 24);
  assert.ok(data.landTrend.rows.length >= 5);
  assert.match(data.meta.license, /PDL1\.0/);
});

test('住宅関連補助金（Jグランツ）の実データがある', () => {
  const data = load('subsidies');
  assert.ok(data.rows.length >= 50, `rows=${data.rows.length}`);
  assert.match(data.meta.source, /Jグランツ/);
  assert.match(data.meta.note, /保証されたものではありません/);
  assert.ok(data.rows.some((row) => row[0].includes('住宅') || row[0].includes('空き家')));
});

test('追加データ表示UIがある', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /都道府県別 住宅詳細統計/);
  assert.match(main, /全国 住宅・空き家・着工・住宅地価格の推移/);
  assert.match(main, /住宅関連 補助金・助成金/);
  assert.match(main, /Jグランツ/);
  assert.doesNotMatch(main, /github/i);
});

test('費用シミュレーターとチェックリストがある', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /住まい費用シミュレーター/);
  assert.match(main, /住宅ローン審査の通過/);
  assert.match(main, /元利均等返済/);
  assert.match(main, /住宅性能・空き家活用チェックリスト/);
  assert.match(main, /建築時期だけで耐震性を判断せず/);
  assert.match(main, /#\/calculator/);
  assert.match(main, /#\/checklist/);
  assert.doesNotMatch(main, /github/i);
});
