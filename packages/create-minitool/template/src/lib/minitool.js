import { getClientVersion } from './mini-client.js';
export { getClientVersion, hasMiniToolMethods } from './mini-client.js';

// Only one-shot Promise APIs. A null minimum means the guide gives no common floor.
const minimum = {
  postNote: null, writeTempFile: null, saveMediaToPhotosAlbum: null, saveImageToPhotosAlbum: 9420,
  setStorage: 9460, getStorage: 9460, getStorageInfo: 9460, removeStorage: 9460, clearStorage: 9460,
  saveFile: 9490, writeFile: 9490, appendFile: 9490, readFile: 9490, readDir: 9490,
  statFile: 9490, unlink: 9490, mkdir: 9490, getFileStorageInfo: 9490,
  interactionOpenApi: 9490, getWindowInfo: 9490, getLocation: 9490,
  vibrateShort: 9500, vibrateLong: 9500, startGyroscope: 9500, stopGyroscope: 9500,
  addCloudStorage: 9510, updateCloudStorage: 9510, queryCloudStorage: 9510, removeCloudStorage: 9510,
  submitScore: 9510, getRankList: 9510, getMyRank: 9510,
  share: 9530, rewardAuthor: 9533, setCloseRetentionEnabled: 9533, setKeepScreenOn: 9550,
  prepareAlgorithm: 9560, runAlgorithm: 9560, releaseAlgorithm: 9560,
  chooseMedia: 9590, // Album selection in the Guide's image processing example.
  setImRankData: 9610, getImRankList: 9610,
  shareWithInvite: 9610, getShareEntryResult: 9610, getMyInviteStats: 9610,
};

export async function callMiniTool(name, options = {}) {
  if (!Object.prototype.hasOwnProperty.call(minimum, name)) throw new Error('未收录的异步接口');
  if (['success', 'fail', 'complete'].some(key => key in options)) throw new TypeError('请使用 Promise');
  let required = minimum[name];
  if (name === 'postNote' && (options.pageType || options.mediaInfo?.live_photo_resources)) required = 9430;
  if (name === 'saveMediaToPhotosAlbum' && options.items?.some(item => item.type === 'livePhoto')) required = 9560;
  const hasMention = name === 'postNote' && 'mentionAuthor' in options;
  const version = required !== null || hasMention ? await getClientVersion() : null;
  if (required !== null && (version === null || version < required)) {
    throw new Error(`当前客户端版本无法使用 ${name}`);
  }
  // Attribution is optional. Keep the original publishing flow on older or unknown clients.
  if (hasMention && (version === null || version < 9620)) {
    options = { ...options };
    delete options.mentionAuthor;
  }
  const api = window.xhs?.miniTool;
  if (typeof api?.[name] !== 'function') throw new Error(`当前环境未提供 ${name}`);
  // Preserve per-item results, rank status and the SDK's original errors for the caller.
  return api[name](options);
}

export async function generateText(messages, modelId = 'DeepSeek-V4.1-Flash-1017') {
  const ai = window.xhs?.AI;
  if (typeof ai?.createModel !== 'function') throw new Error('当前环境未提供 AI 文本生成');
  const model = ai.createModel(modelId);
  if (typeof model?.generateText !== 'function') throw new Error('模型不可用');
  const result = await model.generateText({ messages });
  const text = result?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) {
    const error = new Error('模型未返回文本');
    error.requestId = result?.request_id;
    throw error;
  }
  return { text, requestId: result.request_id };
}

export function contentTop(info) {
  const buttons = info?.menuButtons || {};
  const visible = rect => rect?.width > 0 && rect.height > 0 && Number.isFinite(rect.bottom);
  const rects = visible(buttons.capsule)
    ? [buttons.capsule] : [buttons.back, buttons.me, buttons.share].filter(visible);
  return Math.max(info?.safeArea?.top || 0, ...(rects.length ? rects.map(r => r.bottom) : [76]));
}
