import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
test('未確認と未取得の表示がある', () => {
  assert.match(main, /未確認/);
  assert.match(main, /未取得/);
});
test('カテゴリカードは公式情報で確認済み表示がある', () => {
  assert.match(main, /公式情報で確認/);
  assert.match(main, /確認日：2026-12-20/);
  assert.doesNotMatch(main, /物件情報：未取得（公式ページで確認）/);
  assert.doesNotMatch(main, /出典・更新日時：未確認/);
});
test('公的情報源リンクがある', () => {
  assert.match(main, /mlit\.go\.jp/);
  assert.match(main, /ur-net\.go\.jp/);
});
test('公開サイトにGit情報がない', () => {
  assert.doesNotMatch(main, /github/i);
});
test('補助金の締切表示とCSV保存がある', () => {
  assert.match(main, /締切まで/);
  assert.match(main, /絞り込み結果を出典付きCSVで保存/);
});
test('都道府県比較と市区町村CSV保存がある', () => {
  assert.match(main, /都道府県比較（住宅統計）/);
  assert.match(main, /#\/compare/);
  assert.match(main, /差（\$\{nameA\}－\$\{nameB\}、加工値）/);
  assert.match(main, /比較結果を出典付きCSVで保存/);
  assert.match(main, /housing-municipalities\.csv/);
  assert.doesNotMatch(main, /github/i);
});
