import { navigate } from '../router.js';
import { favoriteSync, getFavorites, storageHint } from '../lib/db.js';
import { showToast } from '../components/toast.js';
import { getByEmoji } from '../lib/search.js';
import { searchBoxHtml, bindSearchBox } from '../components/search-box.js';
import { burstSparkles } from '../components/sparkle.js';
import { icon } from '../components/icons.js';
import { emojiTileHtml } from '../components/emoji-tile.js';

export async function renderFavorites(root) {
  const favorites = getFavorites();
  const items = favorites
    .map((f) => getByEmoji(f.emoji) || { emoji: f.emoji, name_zh: f.emoji, meaning_xhs: '', tags: [] })
    .filter(Boolean);

  root.innerHTML = `
    <div class="top-bar">
      <button type="button" class="back-btn" id="back" aria-label="返回">${icon('back', { size: 20 })}</button>
      <div style="flex:1;min-width:0">
        <div class="brand-name" style="font-size:1.35rem;margin:0">
          我的收藏
          <span class="brand-spark">${icon('heartFill', { size: 14 })}</span>
        </div>
        <p class="brand-slogan" style="margin:2px 0 0">${storageHint()}</p>
      </div>
    </div>

    <div class="favorite-sync" hidden>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 18a5 5 0 0 1-.5-10A6.5 6.5 0 0 1 18 9a4.5 4.5 0 0 1 0 9"/>
        <path d="m9 15 3-3 3 3m-3-3v9"/>
      </svg>
      <div><strong>收藏云同步</strong><p>与当前账号合并收藏和取消记录。换设备后再点一次即可恢复。</p></div>
      <button type="button" id="sync-favorites">立即同步</button>
    </div>

    ${
      items.length
        ? `
      ${searchBoxHtml({ id: 'fav-q', value: '' })}
      <p id="fav-count" style="margin:12px 0;color:var(--color-text-soft);font-size:0.9rem">共 ${items.length} 个</p>
      <div class="emoji-grid" id="fav-grid">
        ${items.map((item) => emojiTileHtml(item)).join('')}
      </div>
      `
        : `
      <div class="empty">
        <span class="empty-emoji empty-icon">${icon('heart', { size: 56 })}</span>
        <p>还没有收藏的 emoji 呢～快去发现吧</p>
        <button type="button" class="btn btn-primary" id="go-home" style="margin-top:18px;max-width:240px">去首页逛逛</button>
      </div>
      `
    }
  `;

  root.querySelector('#back')?.addEventListener('click', () => navigate('/'));
  root.querySelector('#go-home')?.addEventListener('click', () => navigate('/'));

  const sync = root.querySelector('#sync-favorites');
  const input = root.querySelector('#fav-q');
  async function synchronize() {
    sync.disabled = true;
    sync.textContent = '同步中…';
    const message = await favoriteSync.run(getByEmoji);
    if (!root.contains(sync)) return;
    const filter = input?.value;
    await renderFavorites(root);
    const nextInput = root.querySelector('#fav-q');
    if (filter && nextInput) {
      nextInput.value = filter;
      nextInput.dispatchEvent(new Event('input'));
    }
    showToast(message, 2800);
  }
  favoriteSync.available().then(enabled => {
    if (!enabled || !root.contains(sync)) return;
    sync.parentElement.hidden = false;
    sync.addEventListener('click', synchronize);
    if (favoriteSync.running) synchronize();
  });

  const grid = root.querySelector('#fav-grid');
  const countEl = root.querySelector('#fav-count');

  root.querySelectorAll('#fav-grid [data-emoji]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      burstSparkles(e.currentTarget.querySelector('.emoji-tile__glyph') || e.currentTarget);
      navigate(`/emoji/${encodeURIComponent(btn.dataset.emoji)}`);
    });
  });

  if (grid) {
    bindSearchBox(root, { onSubmit: () => {} });
    input?.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let visible = 0;
      grid.querySelectorAll('[data-emoji]').forEach((btn) => {
        const hay = `${btn.dataset.emoji}${btn.dataset.name}${btn.dataset.tags}`.toLowerCase();
        const show = !q || hay.includes(q);
        btn.style.display = show ? '' : 'none';
        if (show) visible += 1;
      });
      if (countEl) countEl.textContent = q ? `匹配 ${visible} 个` : `共 ${items.length} 个`;
    });
  }
}
