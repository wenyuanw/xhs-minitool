import './styles/app.css';
import { showToast } from './lib/toast.js';
import { callMiniTool, contentTop } from './lib/minitool.js';
import { loadCount, saveCount } from './lib/counter.js';

const key = 'hello-minitool-count';
const valueEl = document.querySelector('#counter-value');
const btn = document.querySelector('#counter-btn');
const status = document.querySelector('#counter-status');

function layout(info) {
  document.documentElement.style.setProperty('--chrome-top', contentTop(info) + 'px');
}
function measure() {
  callMiniTool('getWindowInfo').then(layout).catch(() => { /* Keep the CSS fallback. */ });
}
layout(window.xhs?.launchOptions?.miniToolEnv?.windowInfo);
measure();
window.addEventListener('resize', measure);

async function start() {
  let count = 0;
  let writable = false;
  let pending = Promise.resolve();
  try {
    count = await loadCount(key);
    writable = true;
    status.textContent = '点击数字加 1，计数保存在当前设备';
  } catch {
    status.textContent = '存储不可用，计数仅本次有效';
  }
  valueEl.textContent = String(count);
  btn.disabled = false;
  btn.addEventListener('click', () => {
    const next = ++count;
    valueEl.textContent = String(next);
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
    showToast(`+1 → ${next}`);
    if (writable) {
      pending = pending.then(() => saveCount(key, next)).then(() => {
        if (count === next) status.textContent = '点击数字加 1，计数已保存';
      }).catch(() => {
        status.textContent = '计数未确认保存，下次计数时将尝试保存最新值';
      });
    }
  });
}

start();
