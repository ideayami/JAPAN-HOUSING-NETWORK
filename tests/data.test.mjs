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
