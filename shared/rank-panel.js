import { createLeaderboard } from './leaderboard.js';
import './rank-panel.css';

const trophy = `<svg class="rank-cup" viewBox="0 0 24 24" aria-hidden="true">
  <path d="M5 6H2v2c0 3 2 5 6 5m11-7h3v2c0 3-2 5-6 5M12 16v4m-5 1h10" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M5 3h14v4c0 6-3 10-7 10S5 13 5 7Z" fill="#ffca50" stroke="currentColor" stroke-width="1.5"/>
  <path d="M9 6v3" stroke="white" stroke-width="2"/>
</svg>`;
const periods = { day: '日榜', week: '周榜', month: '月榜', all: '总榜' };
const personal = { OVER_LIMIT: '500 名以外', NOT_PARTICIPATING: '还未参与', NO_SCORE: '本期暂无成绩' };

export function rankPanel(title, unit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'rank-panel';
  dialog.setAttribute('aria-labelledby', 'rank-title');
  dialog.innerHTML = `<header>${trophy}<strong id="rank-title">${title}</strong>
    <button type="button" aria-label="关闭排行榜" data-close>×</button></header>
    <div class="rank-periods">${Object.entries(periods).map(([id, name]) =>
      `<button type="button" data-period="${id}">${name}</button>`).join('')}</div>
    <div class="rank-mine" role="status"></div>
    <ol class="rank-list" aria-label="前一百名"></ol>
    <footer>按单局最佳成绩排名 · 最多显示前 100 名</footer>`;
  const mine = dialog.querySelector('.rank-mine');
  const list = dialog.querySelector('ol');
  const tabs = dialog.querySelectorAll('[data-period]');
  let selected = 'week';
  let generation = 0;
  const board = createLeaderboard(window, () => {
    if (dialog.open) dialog.close();
    document.querySelectorAll('[data-ranks]').forEach(button => { button.hidden = true; });
  });

  async function refresh(period) {
    const current = ++generation;
    selected = period;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.period === period)));
    mine.textContent = '正在查询排名…';
    list.textContent = '';
    list.scrollTop = 0;
    try {
      const result = await board.read(period);
      if (current !== generation || !dialog.open) return;
      const me = result.mine;
      mine.textContent = '我的排名  ·  ' + (me.status === 'EXACT'
        ? `第 ${me.rank} 名   /   ${me.score} ${unit}` : personal[me.status]);
      if (!result.rows.length) list.textContent = '本期还没有人上榜';
      for (const row of result.rows) {
        const item = document.createElement('li');
        item.innerHTML = '<b></b><span dir="auto"></span><strong></strong>';
        item.children[0].textContent = row.rank;
        item.children[1].textContent = typeof row.nickname === 'string' && row.nickname.trim() || '小红薯';
        item.children[2].textContent = row.score + ' ' + unit;
        list.appendChild(item);
      }
    } catch (error) {
      if (current !== generation || !dialog.open) return;
      mine.textContent = error?.errCode === 2002 ? '榜单正在更新' :
        error?.errCode === 2009 ? '查询频繁，请稍后再试' : '暂时无法获取排名';
      const retry = document.createElement('button');
      retry.textContent = '重新加载';
      retry.onclick = () => refresh(period);
      list.appendChild(retry);
    }
  }

  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    generation++;
    list.textContent = '';
  };
  tabs.forEach(tab => {
    tab.onclick = () => { if (selected !== tab.dataset.period) refresh(tab.dataset.period); };
  });

  async function bind(root) {
    if (!await board.ready || board.denied || typeof dialog.showModal !== 'function') return;
    if (!dialog.parentNode) document.body.appendChild(dialog);
    root.querySelectorAll('[data-ranks]').forEach(button => {
      button.hidden = false;
      button.innerHTML = trophy + '排行榜';
      button.onclick = () => {
        dialog.showModal();
        refresh(selected);
      };
    });
  }

  async function settle(score) {
    const entry = document.querySelector('[data-ranks="result"]');
    if (!entry || !await board.ready || board.denied || typeof dialog.showModal !== 'function') return;
    entry.innerHTML = trophy + '提交中…';
    try {
      await board.submit(score);
      entry.innerHTML = trophy + '查看排行榜';
    } catch {
      entry.textContent = '成绩未确认 · 查看榜单';
    }
  }

  return { bind, settle };
}
