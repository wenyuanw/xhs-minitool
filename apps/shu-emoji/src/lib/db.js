import { openSnapshot } from '../../../../shared/mini-storage.js';
import { showToast } from '../components/toast.js';
import { legacyDatabase, tables } from './legacy.js';

function validate(data) {
  if (data?.version !== 1) throw new Error('无法识别的记录版本');
  for (const [name, [key, time]] of Object.entries(tables)) {
    const rows = data[name];
    const ids = new Set();
    if (!Array.isArray(rows)) throw new Error('记录不完整');
    for (const row of rows) {
      const id = row?.[key];
      if (typeof id !== 'string' || !id.trim() || ids.has(id) ||
          (key === 'emoji' && /[<>&"']/.test(id)) ||
          !Number.isSafeInteger(row[time]) || row[time] < 0) {
        throw new Error('记录格式错误');
      }
      ids.add(id);
    }
    rows.sort((a, b) => b[time] - a[time]);
  }
  return data;
}

let store;

export async function loadRecords(env = window) {
  store = await openSnapshot({
    env, key: 'shu-emoji-v1', validate, legacy: legacyDatabase(env),
    initial: { version: 1, favorites: [], recent: [], searchHistory: [] },
  });
  return store.reason;
}

export function storageHint() {
  if (store.mode === 'memory') return '当前收藏仅本次有效';
  return store.reason || '保存在当前设备';
}

export function getFavorites() {
  return store.value.favorites.slice();
}

export function isFavorite(emoji) {
  return store.value.favorites.some(row => row.emoji === emoji);
}

export async function toggleFavorite(emoji) {
  const favorites = store.value.favorites;
  const index = favorites.findIndex(row => row.emoji === emoji);
  if (index >= 0) favorites.splice(index, 1);
  else favorites.unshift({ emoji, savedAt: Date.now() });
  const saved = await store.save();
  const message = index >= 0 ? '已取消收藏' : '已收藏';
  const suffix = store.mode === 'memory' ? '，仅本次有效' : saved ? '' : '，未确认保存';
  return { favorited: index < 0, message: message + suffix };
}

function remember(name, id) {
  const [key, time] = tables[name];
  const rows = store.value[name].filter(row => row[key] !== id);
  rows.unshift({ [key]: id, [time]: Date.now() });
  store.value[name] = rows.slice(0, 20);
  // Opening a search or detail must not wait for a bridge write.
  if (store.mode === 'memory') return;
  store.save().then(saved => {
    if (!saved) showToast('记录未确认保存，已保留在本次浏览中');
  });
}

export function getRecent(limit = 20) {
  return store.value.recent.slice(0, limit);
}

export function pushRecent(emoji) {
  remember('recent', emoji);
}

export function getSearchHistory(limit = 8) {
  return store.value.searchHistory.slice(0, limit);
}

export function pushSearchHistory(query) {
  const q = String(query || '').trim();
  if (q) remember('searchHistory', q);
}
