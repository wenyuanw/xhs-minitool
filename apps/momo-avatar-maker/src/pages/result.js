export function renderResult(root, ctx) {
  const hasImage = Boolean(ctx.state.resultImage);
  const api = window.xhs?.miniTool;
  const canSave = hasImage && typeof api?.saveMediaToPhotosAlbum === 'function';

  root.innerHTML = `
    <header class="tool-brand tool-brand--compact">
      <h1 class="tool-brand__title">
        <span class="tool-brand__mark">炫彩</span>
        <span class="tool-brand__name">momo</span>
      </h1>
    </header>

    <section class="module module--preview result-card">
      ${
        hasImage
          ? `
        <img class="result-image" src="${ctx.state.resultImage}" alt="已生成的头像图片" />
        <p class="result-tip" role="status">${canSave ? '头像已生成' : '长按图片可保存到相册'}</p>
      `
          : `
        <div class="empty-result">
          <strong>还没有生成头像</strong>
        </div>
      `
      }
    </section>

    <section class="action-bar action-bar--${canSave ? 'dual' : 'single'}">
      <button class="${canSave ? 'soft-btn' : 'primary-btn'}" type="button" data-nav-editor>${hasImage ? '继续编辑' : '返回编辑'}</button>
      ${canSave ? '<button class="primary-btn" type="button" data-save>保存到相册</button>' : ''}
    </section>
  `;

  root.querySelector('[data-nav-editor]')?.addEventListener('click', () => ctx.actions.goEditor());
  const save = root.querySelector('[data-save]');
  const tip = root.querySelector('.result-tip');
  save?.addEventListener('click', async () => {
    if (save.disabled) return;
    save.disabled = true;
    tip.textContent = '正在保存…';
    try {
      const response = await api.saveMediaToPhotosAlbum({
        items: [{ type: 'image', filePath: ctx.state.resultImage }]
      });
      if (response?.errMsg !== 'saveMediaToPhotosAlbum:ok' || response.results?.[0]?.errCode !== 0) {
        throw new Error('Image was not saved');
      }
      tip.textContent = '头像已保存到相册';
    } catch (error) {
      tip.textContent = error?.errCode === 20001
        ? '未获得相册权限，可长按图片保存'
        : '保存未完成，可重试或长按图片保存';
    } finally {
      save.disabled = false;
    }
  });
}
