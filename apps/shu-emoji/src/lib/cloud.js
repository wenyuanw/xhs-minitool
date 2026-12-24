import { bounded, hasMiniToolMethods, timeout } from '../../../../shared/mini-client.js';

const collection = 'emojiFavorites';
const methods = ['queryCloudStorage', 'addCloudStorage', 'updateCloudStorage'];
const batchSize = 100;

function newer(a, b) {
  return !b || a.savedAt > b.savedAt || (a.savedAt === b.savedAt && a.removed && !b.removed);
}

function localRows(value) {
  const rows = new Map();
  for (const removed of [false, true]) {
    for (const { emoji, savedAt } of (removed ? value.removed || [] : value.favorites)) {
      rows.set(emoji, { version: 1, emoji, savedAt, removed });
    }
  }
  return rows;
}

// Never turn a partial or unreadable collection into an empty cloud account.
async function readAll(api, known) {
  const rows = new Map();
  const cursors = new Set();
  let cursor;
  do {
    const params = { collection, limit: batchSize };
    if (cursor) params.cursor = cursor;
    const page = await bounded(api.queryCloudStorage(params));
    if (!Array.isArray(page?.items)) throw new Error('无法读取云端收藏');
    for (const row of page.items) {
      const item = row?.content;
      if (row?.collection !== collection || typeof row.id !== 'string' || !/^[0-9a-f]{24}$/i.test(row.id) ||
          item?.version !== 1 || !known(item.emoji) || typeof item.removed !== 'boolean' ||
          !Number.isSafeInteger(item.savedAt) || item.savedAt < 0) {
        throw new Error('云端收藏格式不兼容');
      }
      // Two devices may add the same emoji before either has seen the other's id.
      if (newer(item, rows.get(item.emoji)?.content)) rows.set(item.emoji, row);
    }
    cursor = page.nextCursor;
    if ((page.hasMore && !cursor) || (cursor && (typeof cursor !== 'string' || cursors.has(cursor)))) {
      throw new Error('云端分页未完成');
    }
    cursors.add(cursor);
  } while (cursor);
  return rows;
}

function merge(value, remote) {
  const rows = localRows(value);
  for (const { content } of remote.values()) {
    if (newer(content, rows.get(content.emoji))) rows.set(content.emoji, content);
  }
  value.favorites = [];
  value.removed = [];
  for (const { emoji, savedAt, removed } of rows.values()) {
    (removed ? value.removed : value.favorites).push({ emoji, savedAt });
  }
  value.favorites.sort((a, b) => b.savedAt - a.savedAt);
}

export function createFavoriteSync(store, env) {
  const api = env.xhs?.miniTool;
  const supported = hasMiniToolMethods(9510, methods, env);
  let denied = false;
  let running;
  const available = async () => await supported && !denied && store.mode === 'native';

  async function sync(known) {
    if (!await available()) return '本次仅保留本机收藏';
    const value = store.value;
    const remote = await readAll(api, known);
    const original = localRows(value);
    const pending = new Set(value.pendingFavorites || []);
    const add = [], update = [];
    for (const content of original.values()) {
      const { emoji } = content;
      if (!known(emoji)) continue; // Preserve unrecognized legacy entries only on this device.
      const row = remote.get(emoji);
      if (!newer(content, row?.content)) pending.delete(emoji);
      else if (!pending.has(emoji)) {
        if (row) update.push({ id: row.id, content });
        else if (!content.removed) add.push({ content });
      }
    }
    // Each emoji has its own timestamp so unrelated offline changes can merge.
    merge(value, remote);
    let failed = false;
    for (const [method, items] of [['addCloudStorage', add], ['updateCloudStorage', update]]) {
      for (let i = 0; i < items.length; i += batchSize) {
        const current = localRows(value);
        const batch = items.slice(i, i + batchSize).filter(({ content }) =>
          current.get(content.emoji)?.savedAt === content.savedAt);
        if (!batch.length) continue;
        // Journal before dispatch so a killed WebView cannot blindly repeat a write.
        const before = Array.from(pending);
        value.pendingFavorites = before.concat(batch.map(item => item.content.emoji));
        if (!await store.save()) {
          value.pendingFavorites = before;
          return '本机保存未确认，已暂停云同步';
        }
        let results;
        try {
          results = (await bounded(api[method]({ collection, items: batch })))?.data;
        } catch (error) {
          if (error !== timeout && error?.errCode !== 2004 && Number.isInteger(error?.errCode)) {
            value.pendingFavorites = before;
            await store.save();
            throw error;
          }
        }
        batch.forEach(({ content }, index) => {
          const status = results?.[index]?.status;
          if (status === 'FAILED') failed = true;
          else if (status !== 'SUCCESS' && value.pendingFavorites.includes(content.emoji)) {
            pending.add(content.emoji);
          }
        });
        value.pendingFavorites = Array.from(pending);
      }
    }

    if (pending.size && (add.length || update.length)) {
      const checked = await readAll(api, known);
      for (const emoji of pending) {
        if (!newer(original.get(emoji), checked.get(emoji)?.content)) pending.delete(emoji);
      }
      merge(value, checked);
    }
    value.pendingFavorites = Array.from(pending);
    if (!await store.save()) return '同步后未确认本机保存，请稍后再试';
    if (pending.size) return '部分收藏待确认，稍后同步可重新核对';
    if (failed) return '部分收藏未同步，请稍后重试';
    return '收藏已同步';
  }

  function run(known) {
    if (!running) {
      running = sync(known).catch(error => {
        if ([1006, 10003].includes(error?.errCode)) {
          denied = true;
          return '云存储未授权，继续使用本机收藏';
        }
        return error?.errCode === 2009 ? '同步频繁，请稍后再试' : '同步未完成，已保留本机收藏';
      }).then(message => {
        running = null;
        return message;
      });
    }
    return running;
  }
  return { available, run, get running() { return running; } };
}
