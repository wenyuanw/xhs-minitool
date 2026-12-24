import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeaderboard } from '../shared/leaderboard.js';

function fixture(overrides = {}, buildVersion = 9510000) {
  const calls = [];
  const api = {
    async submitScore(params) { calls.push(['submit', params]); return { score: 999 }; },
    async getRankList(params) { calls.push(['list', params]); return { data: [] }; },
    async getMyRank(params) { calls.push(['me', params]); return { status: 'NO_SCORE' }; },
    ...overrides,
  };
  const env = { xhs: { launchOptions: { miniToolEnv: { buildVersion } }, miniTool: api } };
  const board = createLeaderboard(env, () => calls.push(['denied']), ms => calls.push(['wait', ms]));
  return { board, calls };
}

test('one settlement sends the actual score only, repeated reads share a per-period cache', async () => {
  const { board, calls } = fixture();
  await Promise.all([board.read('week'), board.read('week')]);
  await board.read('week');
  await board.read('month');
  const submit = board.submit(12.5);
  const after = await board.read('week');
  await submit;
  assert.equal(after.mine.status, 'NO_SCORE');
  assert.deepEqual(calls.map(([method]) => method), ['list', 'me', 'list', 'me', 'submit', 'list', 'me']);
  assert.deepEqual(calls[4][1], { board: 1, score: 12.5 });
  assert.deepEqual(calls[5][1], { board: 1, period: 'week' });
  for (const score of [NaN, Infinity, 1000001, '7']) await assert.rejects(board.submit(score));
  await assert.rejects(board.read('year'));
  assert.equal(calls.length, 7);
});

test('missing, old and unauthorized clients never show or keep requesting rankings', async () => {
  for (const { board, calls } of [fixture({}, null), fixture({}, 9509999), fixture({ getMyRank: null })]) {
    assert.equal(await board.ready, false);
    await board.submit(5);
    assert.equal(calls.length, 0);
  }
  for (const errCode of [1005, 10003]) {
    let count = 0;
    const { board, calls } = fixture({ async submitScore() { count++; throw { errCode }; } });
    await assert.rejects(board.submit(7), { errCode });
    await board.submit(8);
    await assert.rejects(board.read('day'));
    assert.deepEqual(calls, [['denied']]);
    assert.equal(count, 1);
  }
});

test('rank not ready backs off finitely and permits a later retry, malformed pages are not empty', async () => {
  let n = 0;
  const { board, calls } = fixture({
    async getRankList() {
      n++;
      if (n <= 3) throw { errCode: 2002 };
      if (n === 4) return {};
      return { data: [{ rank: 1, score: 123, nickname: null }] };
    },
    async getMyRank() { return { status: 'OVER_LIMIT', score: null, rank: null }; },
  });
  await assert.rejects(board.read('day'), { errCode: 2002 });
  assert.deepEqual(calls, [['wait', 500], ['wait', 1000]]);
  await assert.rejects(board.read('day'));
  const data = await board.read('day');
  assert.equal(data.rows.length, 1);
  assert.equal(data.mine.status, 'OVER_LIMIT');
});

test('a failed settlement does not prevent reading the latest rank and is never replayed', async () => {
  let count = 0;
  const { board } = fixture({
    async submitScore() { count++; throw { errCode: 2004 }; },
    async getMyRank() { return { status: 'EXACT', rank: 7, score: 89 }; },
  });
  await assert.rejects(board.submit(60), { errCode: 2004 });
  assert.equal((await board.read('all')).mine.rank, 7);
  assert.equal(count, 1);
});
