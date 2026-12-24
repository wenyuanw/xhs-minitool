import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRecords, toggleFavorite, getFavorites, favoriteSync } from '../apps/shu-emoji/src/lib/db.js';

const known = emoji => ['✨', '🌟', '🧡'].includes(emoji);
const entry = (emoji, savedAt) => ({ emoji, savedAt });
const record = (...favorites) => ({
  version: 1, favorites, recent: [{ emoji: '🌟', usedAt: 15 }], searchHistory: [{ query: 'private', at: 11 }],
});
function row(emoji = '✨', savedAt = 30, removed = false, id = 1) {
  return { id: String(id).padStart(24, '0'), collection: 'emojiFavorites',
    content: { version: 1, emoji, savedAt, removed } };
}
function host(data = record(), buildVersion = 9510000) {
  let raw = JSON.stringify(data);
  const rows = [], writes = [];
  const api = {
    async getStorage() { return { data: raw }; },
    async setStorage({ data }) { raw = data; return { errMsg: 'setStorage:ok' }; },
    async queryCloudStorage({ collection }) {
      assert.equal(collection, 'emojiFavorites');
      return { items: rows.slice() };
    },
    async addCloudStorage({ collection, items }) {
      writes.push(items);
      return { data: items.map(({ content }) => {
        const id = String(rows.length + 1).padStart(24, '0');
        rows.push({ collection, id, content });
        return { status: 'SUCCESS', id };
      }) };
    },
    async updateCloudStorage({ collection, items }) {
      writes.push(items);
      return { data: items.map(({ id, content }) => {
        const index = rows.findIndex(r => r.id === id);
        rows[index] = { collection, id, content };
        return { status: 'SUCCESS', id };
      }) };
    },
  };
  return { env: { xhs: { launchOptions: { miniToolEnv: { buildVersion } }, miniTool: api } },
    api, rows, writes, saved: () => JSON.parse(raw) };
}

test('manual cloud sync transfers only favorites and newer deletions across devices', async () => {
  const a = host(record(entry('✨', 8)));
  const b = host();
  b.env.xhs.miniTool = { ...a.api, getStorage: b.api.getStorage, setStorage: b.api.setStorage };
  await loadRecords(a.env);
  assert.equal(await favoriteSync.available(), true);
  assert.equal(a.writes.length, 0);
  assert.equal(await favoriteSync.run(known), '收藏已同步');
  assert.deepEqual(a.writes[0], [{ content: row('✨', 8).content }]);
  await loadRecords(b.env);
  await favoriteSync.run(known);
  assert.deepEqual(getFavorites(), [entry('✨', 8)]);
  await toggleFavorite('✨');
  await toggleFavorite('🌟');
  await favoriteSync.run(known);
  await loadRecords(a.env);
  await favoriteSync.run(known);
  assert.deepEqual(getFavorites().map(f => f.emoji), ['🌟']);
  await loadRecords(a.env);
  assert.deepEqual(getFavorites().map(f => f.emoji), ['🌟']);
  assert.equal(a.writes.length, 3);
  assert.equal(a.rows[0].content.removed, true);
  assert.equal(a.saved().searchHistory[0].query, 'private');
  assert.equal(a.saved().recent[0].usedAt, 15);
});

test('pagination merges duplicate cloud rows and same-time removals, concurrent sync shares a request', async () => {
  const { env, api, writes } = host(record(entry('✨', 22)));
  let pages = 0;
  api.queryCloudStorage = async ({ cursor }) => {
    pages++;
    return cursor ? { items: [row('✨', 22, true, 3)] } :
      { items: [row('✨', 21), row('🧡', 10, false, 2)], nextCursor: 'next' };
  };
  await loadRecords(env);
  await Promise.all([favoriteSync.run(known), favoriteSync.run(known)]);
  assert.equal(pages, 2);
  assert.equal(writes.length, 0);
  assert.deepEqual(getFavorites(), [entry('🧡', 10)]);
});

test('failed, incomplete and untrusted reads never replace local records or trigger writes', async () => {
  for (const result of [{}, { items: [row('<span>')] }, { items: [], hasMore: true },
    { items: [], nextCursor: 'loop' }, null]) {
    const { env, api, writes } = host(record(entry('✨', 1)));
    api.queryCloudStorage = async () => { if (!result) throw new Error('offline'); return result; };
    await loadRecords(env);
    assert.match(await favoriteSync.run(known), /未完成/);
    assert.deepEqual(getFavorites(), [entry('✨', 1)]);
    assert.equal(writes.length, 0);
  }
});

test('UNKNOWN and 2004 are verified by reads and never blindly repeated after restart', async () => {
  for (const error of [true, false]) {
    const { api, env, rows, saved } = host(record(entry('✨', 8)));
    let adds = 0, reads = 0;
    api.queryCloudStorage = async () => { reads++; return { items: rows }; };
    api.addCloudStorage = async () => {
      adds++;
      if (error) throw { errCode: 2004 };
      return { data: [{ status: 'UNKNOWN', id: '' }] };
    };
    await loadRecords(env);
    assert.match(await favoriteSync.run(known), /待确认/);
    assert.equal(reads, 2);
    await loadRecords(env);
    assert.match(await favoriteSync.run(known), /待确认/);
    rows.push(row('✨', 8));
    assert.equal(await favoriteSync.run(known), '收藏已同步');
    assert.deepEqual(saved().pendingFavorites, []);
    assert.equal(adds, 1);
  }
});

test('batches are capped at 100 and only failed rows need a later write', async () => {
  const entries = Array.from({ length: 103 }, (_, i) => entry(String(i), i));
  const { env, api, writes } = host(record(...entries));
  const add = api.addCloudStorage;
  api.addCloudStorage = async ({ collection, items }) => {
    if (items.length !== 100) return add({ collection, items });
    const res = await add({ collection, items: items.slice(1) });
    res.data.unshift({ status: 'FAILED' });
    return res;
  };
  await loadRecords(env);
  assert.match(await favoriteSync.run(() => true), /部分收藏未同步/);
  assert.equal(writes.length, 2);
  assert.equal(await favoriteSync.run(() => true), '收藏已同步');
  assert.equal(writes[2].length, 1);
  assert.equal(writes[2][0].content.emoji, '102');
});

test('unavailable or denied cloud storage leaves native favorites functional', async () => {
  for (const code of [1006, 10003]) {
    const { env, api } = host();
    api.queryCloudStorage = async () => { throw { errCode: code }; };
    await loadRecords(env);
    assert.match(await favoriteSync.run(known), /未授权/);
    assert.equal(await favoriteSync.available(), false);
    assert.equal((await toggleFavorite('✨')).favorited, true);
    await loadRecords(env);
    assert.equal(getFavorites().length, 1);
  }
  for (const build of [null, 9509999]) {
    const { env } = host(record(), build);
    await loadRecords(env);
    assert.equal(await favoriteSync.available(), false);
  }
});
