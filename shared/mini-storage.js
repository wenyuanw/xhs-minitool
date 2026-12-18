// One versioned JSON snapshot per mini tool. Neither the account nor the keys
// are shared. The legacy store is only for older clients or a first migration.
function clientVersion(options) {
  const raw = options?.miniToolEnv?.buildVersion;
  if (!['number', 'string'].includes(typeof raw) || !/^[1-9]\d{6,}$/.test(String(raw))) return null;
  return Number.isSafeInteger(Number(raw)) ? Math.floor(Number(raw) / 1000) : null;
}

const timeout = new Error('存储响应超时');
async function bounded(request, ms) {
  let timer;
  try {
    return await Promise.race([request, new Promise((_, reject) => {
      timer = setTimeout(() => reject(timeout), ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export async function openSnapshot({ env, key, initial, validate, legacy, timeoutMs = 4000 }) {
  const api = env.xhs?.miniTool;
  const wait = request => bounded(request, timeoutMs);
  let version = clientVersion(env.xhs?.launchOptions);
  let value = initial;
  let mode = 'memory';
  let pending = Promise.resolve();
  let reason = '';

  async function readNative() {
    const result = await wait(api.getStorage({ key }));
    if (!result || result.errCode || (result.errMsg !== undefined && result.errMsg !== 'getStorage:ok') ||
        (result.data !== null && typeof result.data !== 'string')) throw new Error('无法确认存档');
    return result.data;
  }

  async function writeNative(data) {
    const response = await wait(api.setStorage({ key, data }));
    if (response?.errMsg !== 'setStorage:ok' || response.errCode) throw new Error('写入未确认');
  }

  async function restore() {
    if (version === null && typeof api?.getLaunchOptions === 'function') {
      version = clientVersion(await wait(api.getLaunchOptions()));
    }
    if (version === null || !api) {
      reason = '当前环境无法保存';
      return;
    }
    if (version < 9460) {
      const old = await wait(legacy.read());
      if (old !== null) value = validate(old);
      mode = 'legacy';
      return;
    }
    if (typeof api.getStorage !== 'function' || typeof api.setStorage !== 'function') {
      reason = '当前客户端缺少存储接口';
      return;
    }
    const raw = await readNative();
    if (raw !== '' && raw !== null) {
      value = validate(JSON.parse(raw));
    } else {
      const old = await wait(legacy.read());
      if (old !== null) {
        value = validate(old);
        const json = JSON.stringify(value);
        await writeNative(json);
        if (await readNative() !== json) throw new Error('迁移回读不一致');
        // Only remove the rows we actually read. If cleanup is unavailable,
        // the verified native copy still takes precedence on the next launch.
        try { await wait(legacy.remove(old)); } catch { /* keep the old copy */ }
      }
    }
    mode = 'native';
  }

  try {
    await restore();
  } catch {
    reason = '存档读取或迁移未确认';
  }

  function save() {
    // Snapshot immediately, before later UI changes mutate value.
    const json = JSON.stringify(value);
    pending = pending.then(async () => {
      if (mode === 'memory') return false;
      try {
        if (mode === 'native') await writeNative(json);
        else await wait(legacy.write(JSON.parse(json)));
        reason = '';
        return true;
      } catch (error) {
        // A timed-out mutation may still complete. Don't race it with another.
        if (error === timeout) mode = 'memory';
        reason = '本次修改未确认保存';
        return false;
      }
    });
    return pending;
  }

  return { value, save, get mode() { return mode; }, get reason() { return reason; } };
}
