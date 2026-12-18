import assert from 'node:assert/strict';
import test from 'node:test';
import { openGameStorage } from '../apps/football-catch/src/lib/storage.js';
import { openSnapshot } from '../shared/mini-storage.js';
import {
  loadRecords, getFavorites, getRecent, pushRecent, pushSearchHistory,
  getSearchHistory, toggleFavorite,
} from '../apps/shu-emoji/src/lib/db.js';

const BEST = 'football-catch-best';
const MUTED = 'football-catch-muted';
const score = best => ({ version: 1, best, muted: false });

function host(build = 9460000, value = '') {
  const calls = [];
  const legacy = new Map([[BEST, '12'], [MUTED, '0'], ['other', 'untouched']]);
  const api = {
    async getStorage({ key }) {
      calls.push(['read', key]);
      return { errMsg: 'getStorage:ok', data: value };
    },
    async setStorage({ key, data }) {
      calls.push(['write', key, data]);
      value = data;
      return { errMsg: 'setStorage:ok' };
    },
  };
  const env = {
    xhs: { launchOptions: { miniToolEnv: { buildVersion: build } }, miniTool: api },
    localStorage: {
      getItem: k => { calls.push(['legacy', k]); return legacy.get(k) ?? null; },
      setItem: (k, v) => legacy.set(k, v),
      removeItem: k => legacy.delete(k),
    },
  };
  return { env, api, legacy, calls };
}

test('absent SDK, malformed or unknown build and absent methods never touch browser storage', async () => {
  for (const build of [0, true, 9459, '09459999', '9459999.0', [9459999], 1e18, null, 9460000]) {
    const { env, api, calls } = host(build);
    if (build === 9460000) delete api.setStorage;
    if (build === null) delete env.xhs;
    const store = await openGameStorage(env);
    assert.equal(store.mode, 'memory');
    assert.equal(await store.save(), false);
    assert.deepEqual(calls, []);
  }
});

test('only confirmed pre-9.46 clients continue the legacy layout', async () => {
  const { env, legacy, calls } = host(9459999);
  const store = await openGameStorage(env);
  assert.equal(store.mode, 'legacy');
  assert.deepEqual(store.value, score(12));
  store.value.best = 37;
  assert.equal(await store.save(), true);
  assert.equal(legacy.get(BEST), '37');
  assert.equal(calls.every(([type]) => type === 'legacy'), true);
});

test('async launch options, iOS empty strings and null trigger verified migration only once', async () => {
  for (const empty of ['', null]) {
    const { env, api, calls, legacy } = host(0, empty);
    api.getLaunchOptions = async () => ({ miniToolEnv: { buildVersion: '9460004' } });
    const store = await openGameStorage(env);
    assert.equal(store.mode, 'native');
    assert.deepEqual(store.value, score(12));
    assert.deepEqual([...legacy], [['other', 'untouched']]);
    assert.deepEqual(calls.map(([type]) => type), ['read', 'legacy', 'legacy', 'write', 'read', 'legacy', 'legacy']);
    assert.deepEqual(calls[3], ['write', 'football-catch-v1', JSON.stringify(score(12))]);
    legacy.set(BEST, '500');
    assert.deepEqual((await openGameStorage(env)).value, score(12));
    assert.equal(calls.length, 8);
    assert.equal(legacy.get(BEST), '500');
  }
});

test('unknown schemas, corrupt data and failed reads never overwrite a save', async () => {
  for (const data of ['{', 'null', '{}', JSON.stringify(score(-1)), JSON.stringify({ ...score(20), version: 2 }), score(1), undefined, null]) {
    const { env, api, calls } = host();
    api.getStorage = async () => {
      if (data === undefined) throw new Error('denied');
      return data === null ? { errMsg: 'getStorage:fail', data: '' } : { data };
    };
    const store = await openGameStorage(env);
    assert.equal(await store.save(), false);
    assert.deepEqual(calls, []);
  }
});

test('failed migration preserves both legacy keys and loaded progress for this session', async () => {
  for (const badAck of [true, false]) {
    const { env, api, legacy } = host();
    api.setStorage = async () => badAck ? {} : { errMsg: 'setStorage:ok' }; // no read-back
    const store = await openGameStorage(env);
    assert.deepEqual(store.value, score(12));
    assert.equal(await store.save(), false);
    assert.equal(legacy.get(BEST), '12');
    assert.equal(legacy.get(MUTED), '0');
  }
});

test('cleanup skips a legacy field edited while its migration was in progress', async () => {
  const { env, api, legacy } = host();
  const write = api.setStorage;
  api.setStorage = async request => {
    legacy.set(BEST, '32');
    return write(request);
  };
  const store = await openGameStorage(env);
  assert.equal(store.mode, 'native');
  assert.equal(legacy.get(BEST), '32');
  assert.equal(legacy.has(MUTED), false);
  assert.equal(legacy.get('other'), 'untouched');
});

test('an unreadable or malformed legacy record never becomes a default native save', async () => {
  for (const fault of ['denied', 'invalidScore', 'invalidMute']) {
    const { env, legacy, calls } = host();
    if (fault === 'denied') env.localStorage.getItem = () => { throw new Error('blocked'); };
    if (fault === 'invalidScore') legacy.set(BEST, 'NaN');
    if (fault === 'invalidMute') legacy.set(MUTED, 'false');
    const original = new Map(legacy);
    const store = await openGameStorage(env);
    assert.equal(store.mode, 'memory');
    assert.equal(await store.save(), false);
    assert.deepEqual(legacy, original);
    assert.ok(!calls.some(([action]) => action === 'write'));
  }
});

test('a verified migration remains usable when the browser refuses cleanup', async () => {
  const { env, legacy } = host();
  env.localStorage.removeItem = () => { throw new Error('blocked'); };
  const store = await openGameStorage(env);
  assert.equal(store.mode, 'native');
  assert.equal(legacy.get(BEST), '12');
  store.value.best = 21;
  assert.equal(await store.save(), true);
  assert.deepEqual((await openGameStorage(env)).value, score(21));
});

test('rapid changes are snapshotted in order and failed writes can retry without dual writes', async () => {
  const { env, api, calls } = host(9461000, JSON.stringify(score(14)));
  const store = await openGameStorage(env);
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const writes = [];
  api.setStorage = async ({ data }) => {
    writes.push(JSON.parse(data));
    if (writes.length === 1) { await pending; throw new Error('quota'); }
    return { errMsg: 'setStorage:ok' };
  };
  store.value.best = 22;
  const first = store.save();
  store.value.muted = true;
  const second = store.save();
  await Promise.resolve();
  assert.deepEqual(writes, [score(22)]);
  release();
  assert.deepEqual(await Promise.all([first, second]), [false, true]);
  assert.deepEqual(writes, [score(22), { ...score(22), muted: true }]);
  assert.deepEqual(calls, [['read', 'football-catch-v1']]);
  assert.equal(store.reason, '');
});

test('an unresponsive bridge cannot freeze startup or cause concurrent mutations', async () => {
  for (const method of ['getStorage', 'setStorage']) {
    const { env, api, calls } = host(9460000, JSON.stringify(score(1)));
    let count = 0;
    api[method] = () => { count++; return new Promise(() => {}); };
    const store = await openGameStorage(env, 15);
    assert.deepEqual(await Promise.all([store.save(), store.save()]), [false, false]);
    assert.equal(count, 1);
    assert.equal(store.mode, 'memory');
    assert.ok(!calls.some(([type]) => type === 'legacy'));
  }
});

test('an unconfirmed read-back never cleans up a legacy snapshot', async () => {
  const { env, api } = host();
  let removed = false;
  const legacy = { read: () => score(10), remove: () => { removed = true; } };
  api.getStorage = async () => ({ data: '' });
  const store = await openSnapshot({ env, legacy, initial: score(0), key: 'test', validate: x => x });
  assert.equal(removed, false);
  assert.equal(store.mode, 'memory');
});

test('emoji history stays deduplicated and bounded, including after a native reload', async () => {
  const record = { version: 1, favorites: [], recent: [], searchHistory: [] };
  const { env, calls } = host(9460000, JSON.stringify(record));
  await loadRecords(env);
  for (let i = 0; i < 22; i++) {
    pushRecent(String(i));
    pushSearchHistory('  q' + i);
  }
  pushSearchHistory('q7');
  pushRecent('3');
  await toggleFavorite('✨');
  await loadRecords(env);
  assert.equal(getFavorites()[0].emoji, '✨');
  assert.equal(getRecent().length, 20);
  assert.equal(getRecent()[0].emoji, '3');
  assert.equal(getSearchHistory(100).length, 20);
  assert.equal(getSearchHistory()[0].query, 'q7');
  assert.ok(calls.every(([, key]) => key === 'shu-emoji-v1'));
  assert.equal((await toggleFavorite('✨')).favorited, false);
  assert.equal(getFavorites().length, 0);
});
