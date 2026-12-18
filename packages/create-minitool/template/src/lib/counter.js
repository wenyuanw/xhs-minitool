import { callMiniTool } from './minitool.js';

function parseCount(raw) {
  const count = JSON.parse(raw);
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('计数格式错误');
  return count;
}

export async function saveCount(key, count) {
  const result = await callMiniTool('setStorage', { key, data: JSON.stringify(count) });
  if (result?.errMsg !== 'setStorage:ok') throw new Error('计数未确认保存');
}

export async function loadCount(key) {
  const { data } = await callMiniTool('getStorage', { key });
  if (data !== null && data !== '') return parseCount(data);
  // Older templates stored an integer string. Never overwrite a native value or dual-write.
  const legacy = window.localStorage.getItem(key);
  if (legacy === null) return 0;
  const count = parseCount(legacy);
  await saveCount(key, count);
  const check = await callMiniTool('getStorage', { key });
  if (check.data !== String(count)) throw new Error('计数迁移未确认');
  window.localStorage.removeItem(key);
  return count;
}
