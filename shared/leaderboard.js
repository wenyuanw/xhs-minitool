import { bounded, hasMiniToolMethods } from './mini-client.js';

const statuses = ['EXACT', 'OVER_LIMIT', 'NO_SCORE', 'NOT_PARTICIPATING'];
const validScore = n => Number.isFinite(n) && Math.abs(n) <= 1000000;
const validRank = row => Number.isInteger(row?.rank) && row.rank > 0 && validScore(row.score);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createLeaderboard(env, onDenied, wait = delay) {
  const api = env.xhs?.miniTool;
  const ready = hasMiniToolMethods(9510, ['submitScore', 'getRankList', 'getMyRank'], env);
  const cache = new Map();
  let denied = false;
  let pending = Promise.resolve();

  async function call(method, params) {
    if (denied) throw new Error('榜单不可用');
    try {
      return await bounded(api[method](params));
    } catch (error) {
      if ([1005, 10003].includes(error?.errCode) && !denied) {
        denied = true;
        cache.clear();
        onDenied();
      }
      throw error;
    }
  }

  function submit(score) {
    // Keep settlement independent from the local high score. Never replay a write.
    const request = pending.then(async () => {
      if (!await ready || denied) return;
      if (!validScore(score)) throw new Error('成绩超出范围');
      const result = await call('submitScore', { board: 1, score });
      cache.clear();
      if (!validScore(result?.score)) throw new Error('未确认成绩');
    });
    pending = request.catch(() => {});
    return request;
  }

  async function query(method, period) {
    for (let i = 0; ; i++) {
      try {
        return await call(method, { board: 1, period });
      } catch (error) {
        if (error?.errCode !== 2002 || i >= 2) throw error;
        await wait(500 * (i + 1));
      }
    }
  }

  async function read(period) {
    if (!['day', 'week', 'month', 'all'].includes(period) || !await ready || denied) {
      throw new Error('榜单不可用');
    }
    await pending;
    const entry = cache.get(period);
    if (entry && entry.expires > Date.now()) return entry.request;
    const request = Promise.all([query('getRankList', period), query('getMyRank', period)])
      .then(([list, mine]) => {
        if (!Array.isArray(list?.data) || !list.data.every(validRank) ||
            !statuses.includes(mine?.status) || (mine.status === 'EXACT' && !validRank(mine))) {
          throw new Error('排名未确认');
        }
        return { rows: list.data, mine };
      });
    cache.set(period, { request, expires: Date.now() + 45000 });
    request.catch(() => {
      if (cache.get(period)?.request === request) cache.delete(period);
    });
    return request;
  }

  return { ready, submit, read, get denied() { return denied; } };
}
