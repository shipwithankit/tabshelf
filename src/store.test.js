import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from './store.js';

const ids = (c) => c.items.map((i) => i.id);
const setup = () => {
  const d = S.blank();
  const sp = S.space(d);
  sp.cats.push({ id: 'b', name: 'B', items: [] });
  sp.cats[0].items = [{ id: '1' }, { id: '2' }, { id: '3' }];
  return { d, a: sp.cats[0].id };
};

test('moveItem reorders within a category', () => {
  const { d, a } = setup();
  assert.deepEqual(ids(S.findCat(S.moveItem(d, a, '1', a, 3), a)), ['2', '3', '1']);
  assert.deepEqual(ids(S.findCat(S.moveItem(d, a, '3', a, 0), a)), ['3', '1', '2']);
  assert.deepEqual(ids(S.findCat(d, a)), ['1', '2', '3'], 'original untouched');
});

test('moveItem moves across categories', () => {
  const { d, a } = setup();
  const n = S.moveItem(d, a, '2', 'b');
  assert.deepEqual(ids(S.findCat(n, a)), ['1', '3']);
  assert.deepEqual(ids(S.findCat(n, 'b')), ['2']);
});

test('saveToInbox skips browser pages and recreates a missing inbox', () => {
  const d = S.blank();
  S.space(d).cats = [];
  const n = S.saveToInbox(d, [{ url: 'https://a.com', title: 'A' }, { url: 'brave://settings' }, { url: 'chrome://newtab' }]);
  assert.equal(S.space(n).cats.length, 1);
  assert.deepEqual(S.space(n).cats[0].items.map((i) => i.url), ['https://a.com']);
});
