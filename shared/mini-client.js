function clientVersion(options) {
  const raw = options?.miniToolEnv?.buildVersion;
  if (!['number', 'string'].includes(typeof raw) || !/^[1-9]\d{6,}$/.test(String(raw))) return null;
  return Number.isSafeInteger(Number(raw)) ? Math.floor(Number(raw) / 1000) : null;
}

export const timeout = new Error('客户端响应超时');
export async function bounded(request, ms = 6000) {
  let timer;
  try {
    return await Promise.race([request, new Promise((_, reject) => {
      timer = setTimeout(() => reject(timeout), ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export async function getClientVersion(env = window, ms = 4000) {
  const xhs = env.xhs;
  const version = clientVersion(xhs?.launchOptions);
  if (version !== null || typeof xhs?.miniTool?.getLaunchOptions !== 'function') return version;
  try {
    return clientVersion(await bounded(xhs.miniTool.getLaunchOptions(), ms));
  } catch {
    return null;
  }
}

// Presence and version gate UI only. Each call can still fail or be denied.
export async function hasMiniToolMethods(minimum, methods, env = window) {
  const api = env.xhs?.miniTool;
  if (!methods.every(name => typeof api?.[name] === 'function')) return false;
  const version = await getClientVersion(env);
  return version !== null && version >= minimum;
}
