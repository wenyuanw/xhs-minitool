import { openSnapshot } from '../../../../shared/mini-storage.js';

const BEST = 'football-catch-best';
const MUTED = 'football-catch-muted';

function validate(record) {
  if (record?.version !== 1 || !Number.isSafeInteger(record.best) || record.best < 0 ||
      typeof record.muted !== 'boolean') throw new Error('无法读取比赛记录');
  return record;
}

export function openGameStorage(env = window, timeoutMs) {
  let best, muted;
  const legacy = {
    read() {
      best = env.localStorage.getItem(BEST);
      muted = env.localStorage.getItem(MUTED);
      if (best === null && muted === null) return null;
      if ((best !== null && !/^\d+$/.test(best)) || ![null, '0', '1'].includes(muted)) {
        throw new Error('旧记录格式错误');
      }
      return { version: 1, best: Number(best), muted: muted !== '0' };
    },
    write(record) {
      env.localStorage.setItem(BEST, String(record.best));
      env.localStorage.setItem(MUTED, record.muted ? '1' : '0');
    },
    remove() {
      // Never remove a key that has changed in another instance during migration.
      if (best !== null && env.localStorage.getItem(BEST) === best) env.localStorage.removeItem(BEST);
      if (muted !== null && env.localStorage.getItem(MUTED) === muted) env.localStorage.removeItem(MUTED);
    },
  };
  return openSnapshot({
    env, timeoutMs, key: 'football-catch-v1',
    initial: { version: 1, best: 0, muted: true }, validate, legacy,
  });
}
