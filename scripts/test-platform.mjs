import test from 'node:test';
import assert from 'node:assert/strict';
import { callMiniTool, contentTop, generateText, getClientVersion, hasMiniToolMethods } from '../packages/create-minitool/template/src/lib/minitool.js';
import { loadCount, saveCount } from '../packages/create-minitool/template/src/lib/counter.js';

function host(buildVersion, miniTool = {}) {
  globalThis.window = { xhs: { launchOptions: { miniToolEnv: { buildVersion } }, miniTool } };
  return window.xhs;
}

test('invalid builds are unknown, with an async second chance', async () => {
  for (const value of [0, null, '09460000', '9460', [9460000], 9460000.1, '9.46.0', 1e18]) {
    host(value);
    assert.equal(await getClientVersion(), null);
  }
  host(null, { getLaunchOptions: async () => ({ miniToolEnv: { buildVersion: '9462004' } }) });
  assert.equal(await getClientVersion(), 9462);
  host(null, { getLaunchOptions: async () => { throw Error('denied'); } });
  assert.equal(await getClientVersion(), null);
});

test('version gates run before dispatch, including Live Photo fields', async () => {
  for (const [name, floor, options] of [
    ['getStorage', 9460], ['getLocation', 9490], ['getRankList', 9510], ['share', 9530, { type: 'card' }],
    ['rewardAuthor', 9533], ['setKeepScreenOn', 9550, { keepScreenOn: true }],
    ['postNote', 9430, { mediaInfo: { live_photo_resources: [{ url: 'a', video_url: 'b' }] } }],
    ['saveMediaToPhotosAlbum', 9560, { items: [{ type: 'livePhoto' }] }],
  ]) {
    let calls = 0;
    const api = { [name]: async () => ++calls };
    for (const build of [floor * 1000 - 1, null]) {
      host(build, api);
      await assert.rejects(callMiniTool(name, options));
    }
    host(floor * 1000, api);
    assert.equal(await callMiniTool(name, options), 1);
  }
});

test('cloud partial success, leaderboard states, permissions and media results survive dispatch', async () => {
  const partial = { data: [{ id: '', status: 'UNKNOWN' }, { id: 'x', status: 'SUCCESS' }] };
  const media = { errMsg: 'saveMediaToPhotosAlbum:ok', results: [{ index: 0, errCode: 15101 }] };
  const xhs = host(9560000, {
    async addCloudStorage({ items }) { assert.equal(items[0].content.text, '输入'); return partial; },
    async getMyRank() { return { status: 'OVER_LIMIT', score: null, rank: null }; },
    async submitScore() { throw { errCode: 1005 }; },
    async share() { throw { errCode: 15502 }; },
    async saveMediaToPhotosAlbum() { return media; },
    async postNote(options) { assert.equal(this, xhs.miniTool); return options; },
  });
  assert.equal(await callMiniTool('addCloudStorage', { collection: 'drafts',
    items: [{ content: { text: '输入' } }, { content: { text: '其他' } }] }), partial);
  assert.equal((await callMiniTool('getMyRank')).status, 'OVER_LIMIT');
  await assert.rejects(callMiniTool('submitScore', { score: 3 }), { errCode: 1005 });
  await assert.rejects(callMiniTool('share', { type: 'card' }), { errCode: 15502 });
  assert.equal(await callMiniTool('saveMediaToPhotosAlbum', { items: [{ type: 'image', filePath: 'xhsfile://usr/a' }] }), media);
  const note = { mediaInfo: { image_resources: [{ url: 'xhsfile://usr/a' }] } };
  assert.equal(await callMiniTool('postNote', note), note);
  await assert.rejects(callMiniTool('share', { complete() {} }), TypeError);
  await assert.rejects(callMiniTool('pay'));
  await assert.rejects(callMiniTool('constructor'));
});

test('AI uses the separate SDK, handles empty results and keeps diagnostics', async () => {
  const xhs = host(9560000);
  await assert.rejects(generateText([]), /AI/);
  const reply = { request_id: 'abc', choices: [] };
  xhs.AI = { createModel(id) {
    assert.equal(id, 'DeepSeek-V4.1-Flash-1017');
    return { generateText: async ({ messages }) => {
      assert.equal(messages[0].role, 'user');
      return reply;
    } };
  } };
  const messages = [{ role: 'user', content: '给我一句话' }];
  await assert.rejects(generateText(messages), { requestId: 'abc' });
  reply.choices.push({ message: { content: '文字' } });
  assert.deepEqual(await generateText(messages), { text: '文字', requestId: 'abc' });
});

test('Storage never falls back on missing SDK, ambiguous reads, quota or unknown version', async () => {
  let touched = false;
  for (const [build, api] of [[null, {}], [9460000, {}], [9460000, {
    getStorage: async () => ({ data: 'bad' }), setStorage: async () => { throw Error('quota'); },
  }]]) {
    host(build, api);
    Object.defineProperty(window, 'localStorage', { get() { touched = true; throw Error('browser storage'); } });
    await assert.rejects(loadCount('count'));
    await assert.rejects(saveCount('count', 6));
  }
  assert.equal(touched, false);
});

test('migrate only after confirmed absence, verify before cleaning up', async () => {
  let native = '10', legacy = '8';
  const api = {
    getStorage: async () => ({ data: native }),
    setStorage: async ({ data }) => { assert.equal(data, '8'); return { errMsg: 'setStorage:ok' }; },
  };
  host(9460000, api);
  window.localStorage = { getItem: () => legacy, removeItem: () => { legacy = null; } };
  assert.equal(await loadCount('counter'), 10);
  native = '';
  await assert.rejects(loadCount('counter'), /迁移/);
  assert.equal(legacy, '8');
  api.setStorage = async ({ data }) => { native = data; return { errMsg: 'setStorage:ok' }; };
  assert.equal(await loadCount('counter'), 8);
  assert.equal(legacy, null);
});

test('capsule, individual buttons and fallback use logical coordinates', () => {
  const rect = bottom => ({ width: 30, height: 20, bottom });
  const info = { menuButtons: { capsule: rect(52), share: rect(90) }, safeArea: { top: 60 } };
  assert.equal(contentTop(info), 60);
  info.menuButtons.capsule = null;
  assert.equal(contentTop(info), 90);
  assert.equal(contentTop(), 76);
});

test('UI preflight requires the version and every method without calling the APIs', async () => {
  const methods = ['getMyRank', 'submitScore'];
  const api = { getMyRank: assert.fail, submitScore: assert.fail };
  for (const build of [null, 9509999, 9510000]) {
    host(build, api);
    assert.equal(await hasMiniToolMethods(9510, methods), build === 9510000);
  }
  host(9600000, { submitScore: assert.fail });
  assert.equal(await hasMiniToolMethods(9510, methods), false);
});
