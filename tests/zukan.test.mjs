import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lookup, strokeNames, charPage } from '../js/zukan.js';

const data = JSON.parse(readFileSync(new URL('../data/zukan.json', import.meta.url), 'utf8'));

test('簡体字・繁体字・日本の字で引ける', () => {
  assert.deepEqual([lookup('发', data).kind, lookup('发', data).key], ['chars', '发']);
  assert.equal(lookup('發', data).key, '发');
  assert.equal(lookup('髪', data).key, '发');
  assert.equal(lookup('張', data).key, '张'); });
test('日本だけの字', () => assert.deepEqual([lookup('丼', data).kind, lookup('丼', data).key], ['jp_only', '丼']));
test('中国に対応する字がある日本だけの字も、その字を引く', () => { assert.equal(lookup('彫', data).kind, 'jp_only'); assert.equal(lookup('姪', data).key, '姪'); assert.equal(lookup('勤', data).key, '勤'); });
test('空・漢字でない・図鑑にない字', () => {
  assert.equal(lookup('', data).kind, 'empty');
  assert.equal(lookup('  ', data).kind, 'empty');
  assert.equal(lookup('a', data).kind, 'notHan');
  assert.equal(lookup('𪚥', data).kind, 'none'); });
test('部首の記号は統合漢字に直して引く', () => assert.equal(lookup('⾦', data).key, '金'));
test('2字以上入れたら初めの字', () => assert.equal(lookup('张三', data).key, '张'));
test('筆順の名前（GF 0023-2020 の1〜5）', () => {
  assert.deepEqual(strokeNames('12').map(x => x.zh), ['横', '竖']);
  assert.deepEqual(strokeNames('345').map(x => x.zh), ['撇', '点', '折']);
  assert.deepEqual(strokeNames(''), []); });
test('1字のページの中身', () => {
  const p = charPage('发', data);
  assert.deepEqual(p.jp.map(j => j.strokes), [9, 14, 15]);
  assert.equal(p.strokesCn, 5);
  assert.equal(p.simp, '发'); });
test('異体字セレクターが付いた字も引ける', () => {
  assert.equal(lookup('张︀', data).key, '张');
  assert.equal(lookup('葛\u{E0100}', data).key, '葛'); });
