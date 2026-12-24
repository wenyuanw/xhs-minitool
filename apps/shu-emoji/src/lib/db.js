import { openSnapshot } from '../../../../shared/mini-storage.js';
import { createFavoriteSync } from './cloud.js';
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
  const known = new Set(data.favorites.map(row => row.emoji));
  if (!Array.isArray(data.removed ?? [])) throw new Error('取消收藏记录无效');
  for (const row of data.removed || []) {
    if (typeof row?.emoji !== 'string' || !row.emoji || known.has(row.emoji) ||
        !Number.isSafeInteger(row.savedAt) || row.savedAt < 0) throw new Error('取消收藏记录无效');
    known.add(row.emoji);
  }
  if (data.pendingFavorites !== undefined && (!Array.isArray(data.pendingFavorites) ||
      data.pendingFavorites.some(emoji => !known.has(emoji)))) throw new Error('待确认记录无效');
  return data;
}

let store;
export let favoriteSync;

export async function loadRecords(env = window) {
  store = await openSnapshot({
    env, key: 'shu-emoji-v1', validate, legacy: legacyDatabase(env),
    initial: { version: 1, favorites: [], recent: [], searchHistory: [] },
  });
  favoriteSync = createFavoriteSync(store, env);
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
  const removed = store.value.removed || [];
  const previous = favorites[index] || removed.find(row => row.emoji === emoji);
  const savedAt = Math.max(Date.now(), (previous?.savedAt || 0) + 1);
  store.value.removed = removed.filter(row => row.emoji !== emoji);
  if (index >= 0) {
    favorites.splice(index, 1);
    store.value.removed.push({ emoji, savedAt });
  } else favorites.unshift({ emoji, savedAt });
  // An explicit new edit supersedes an older unconfirmed operation.
  if (store.value.pendingFavorites) {
    store.value.pendingFavorites = store.value.pendingFavorites.filter(id => id !== emoji);
  }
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
