import assert from 'node:assert/strict';
import test from 'node:test';
import { guideRevisions, queryGuide } from '../.agents/skills/xiaohongshu-mini-tool-dev/scripts/guide-index.mjs';
import { guide, tasks } from '../.agents/skills/xiaohongshu-mini-tool-dev/scripts/guide-tasks.mjs';

const root = guide + '/docs/';
const doc = slug => ({ slug, title: slug, canonical_url: root + slug, markdown_url: root + slug + '.md' });
const topic = (...slugs) => ({ when: '查询专题', documents: slugs.map(doc) });
const topicData = {
  'api.index': topic('api-list'),
  'api.example': topic('example', 'notice-change'),
  related: topic('example'),
  support: topic('faq'),
};

function fixture({ topics = topicData, index, api } = {}) {
  const requests = [];
  const table = api ?? '| [`firstAction` / `secondAction`](' + root + 'example.md) | 功能 |';
  const docs = index ?? [
    '## Agent 入口',
    `- [专题目录](${root}topics.json)`,
    '## 核心文档',
    `- [创作](${root}example.md): 发布作品`,
    `- [变更](${root}notice-change.md): 示例通知`,
    '- [外链](https://example.org/notice-no.md)',
    '## Optional',
    `- [新公告](${root}notice-new.md): 新功能`,
    `- [常见问题](${root}faq.md)`,
  ].join('\r\n');
  const fetcher = async (url, options) => {
    assert.equal(options.redirect, 'error');
    assert.ok(url.startsWith(guide + '/'));
    requests.push(url);
    const send = (type, text) => new Response(text, { headers: {
      'Content-Type': type + '; charset=utf-8', ETag: '"etag"', 'x-minitool-document-revision': 'test-rev',
    } });
    if (url === root + 'topics.json') {
      return send('application/json', JSON.stringify({ topics, catalog_revision: 'test-cat', schema_version: 2 }));
    }
    if (url === guide + '/llms.txt') return send('text/plain', docs);
    if (url === root + 'faq.md') return send('text/html', 'unexpected login page');
    return send('text/markdown', url === root + 'api-list.md' ? table : '# ' + url);
  };
  return { fetcher, requests };
}

test('guide resolves method names and Chinese terms without sending search terms to the server', async () => {
  const { fetcher, requests } = fixture();
  const result = await queryGuide(['search', '创作', 'SECONDACTION'], { fetcher });
  assert.deepEqual(requests, [root + 'topics.json', guide + '/llms.txt', root + 'api-list.md']);
  assert.equal(result.documents.length, 1);
  assert.deepEqual(result.documents[0].topics, ['api.example', 'related']);
  assert.deepEqual(result.documents[0].methods, ['firstAction', 'secondAction']);
  assert.equal(result.documents[0].markdown, undefined);
  assert.equal(result.sources.index.etag, '"etag"');
  assert.deepEqual((await queryGuide(['search', 'unrelated-term'], { fetcher })).documents, []);
  assert.equal((await queryGuide(['search', '付费'], { fetcher })).suggestions[0].id, 'featured');
});

test('core and notices use live index order including new documents and skip unrelated links', async () => {
  const { fetcher, requests } = fixture();
  const core = await queryGuide(['core'], { fetcher, list: true });
  assert.deepEqual(core.documents.map(d => d.slug), ['example', 'notice-change']);
  assert.equal(requests.length, 2);
  const notices = await queryGuide(['notices'], { fetcher });
  assert.deepEqual(notices.documents.map(d => d.slug), ['notice-change', 'notice-new']);
  assert.equal((await queryGuide(['notice-new'], { fetcher })).documents[0].markdown, '# ' + root + 'notice-new.md');
});

test('batch returns each body and linked notice once, retaining exact revisions and ETags', async () => {
  const { fetcher, requests } = fixture();
  const result = await queryGuide(['api.example', 'related', 'notices', 'api.example'], { fetcher });
  assert.equal(new Set(requests).size, requests.length);
  assert.equal(result.catalog_revision, 'test-cat');
  assert.deepEqual(result.documents.map(d => d.slug), ['example', 'notice-change', 'notice-new']);
  for (const d of result.documents) {
    assert.equal(d.revision, 'test-rev');
    assert.equal(d.etag, '"etag"');
    assert.equal(d.markdown, '# ' + d.canonical_url + '.md');
  }
});

test('direct IDs work without llms.txt and failures cannot become a partial success', async () => {
  const { fetcher, requests } = fixture();
  await queryGuide(['api.example'], { fetcher });
  assert.ok(!requests.includes(guide + '/llms.txt'));
  await assert.rejects(queryGuide(['api.example', 'support'], { fetcher }), /text\/html/);
  await assert.rejects(queryGuide(['unknown'], { fetcher }), /未知专题/);
  await assert.rejects(queryGuide(['search'], { fetcher }), /关键词/);
  await assert.rejects(queryGuide(['core'], fixture({ index: 'format changed' })), /llms.txt/);
  await assert.rejects(queryGuide(['search', 'x'], fixture({ api: 'format changed' })), /API/);
});

test('guide refuses unexpected document paths before reading bodies', async () => {
  const bad = topic('entry');
  bad.documents[0].markdown_url = 'https://example.org/other.md';
  const mock = fixture({ topics: { bad } });
  await assert.rejects(queryGuide(['bad'], mock), /路径/);
  assert.deepEqual(mock.requests, [root + 'topics.json']);
  const changed = fixture({ index: '## 核心文档\n- [bad](' + root + '../other.md)' });
  await assert.rejects(queryGuide(['core'], changed), /路径/);
  assert.equal(changed.requests.length, 2);
});

test('cloud, leaderboard and creator tasks include operational prerequisites', async () => {
  const topics = Object.fromEntries(['storage', 'api.local-storage', 'api.cloud-storage', 'api.call',
    'api.client-version', 'permissions', 'api.leaderboard'].map(id => [id, topic(id.replace('.', '-'))]));
  const result = await queryGuide(['cloud', 'leaderboard'], { ...fixture({ topics }), list: true });
  assert.deepEqual(result.documents.map(d => d.slug).sort(), Object.values(topics).map(t => t.documents[0].slug).sort());
  for (const id of ['api.reward', 'api.close-retention']) assert.ok(tasks.featured.topics.includes(id));
  for (const id of ['permissions', 'api.ai-text', 'api.leaderboard', 'api.reward', 'api.close-retention']) {
    assert.ok(tasks.agent.topics.includes(id));
  }
});

test('friend rank, invite and image tasks follow the official multi-document topics', async () => {
  const topics = {
    permissions: topic('notice-permission-check'),
    'api.image-processing': topic('image-processing', 'version'),
    'api.client-version': topic('version'),
    'api.call': topic('convention'),
    'api.friend-rank': topic('friend-rank'),
    'fullscreen-note': topic('fullscreen'),
    'api.share': topic('share', 'invite'),
    'image-creation': topic('image-creation-faq'),
    'api.temp-file': topic('temp-file'),
    'api.save-media': topic('save-media'),
    'api.post-note': topic('post-note'),
  };
  const { fetcher, requests } = fixture({ topics });
  const ids = ['friend-rank', 'invite', 'image', 'album'];
  const result = await queryGuide(ids, { fetcher });
  assert.deepEqual(result.documents.map(d => d.slug), [
    'notice-permission-check', 'version', 'convention', 'friend-rank', 'fullscreen',
    'share', 'invite', 'image-creation-faq', 'image-processing', 'temp-file', 'save-media', 'post-note',
  ]);
  assert.equal(new Set(requests).size, requests.length);
  assert.equal(result.documents.find(d => d.slug === 'version').topics[0], 'api.client-version');
  for (const id of ['api.friend-rank', 'api.share', 'api.image-processing', 'image-creation']) {
    assert.ok(tasks.featured.topics.includes(id));
  }
});

test('revision checks include index-only and catalog-only pages and fail on incomplete results', async () => {
  const { fetcher, requests } = fixture({ index: '## 核心文档\n- [新文档](' + root + 'new.md)',
    topics: { first: topic('one', 'two'), second: topic('two') } });
  const result = await guideRevisions(fetcher);
  assert.equal(result[root + 'topics.json'], 'test-cat');
  for (const key of ['llms.txt', 'skill.md', 'install.md', 'docs/one', 'docs/two', 'docs/new']) {
    assert.equal(result[guide + '/' + key], 'test-rev');
  }
  assert.equal(requests.length, 7);
  const fallback = await guideRevisions(async (url, options) => {
    const response = await fetcher(url, options);
    response.headers.delete('x-minitool-document-revision');
    response.headers.set('etag', 'W/"tag"');
    return response;
  });
  assert.equal(fallback[guide + '/llms.txt'], '"tag"');
  assert.equal(fallback[root + 'one'], '"tag"');
  await assert.rejects(guideRevisions(fixture().fetcher), /text\/html/);
  await assert.rejects(guideRevisions(async (url, options) => {
    const response = await fetcher(url, options);
    response.headers.delete('etag');
    response.headers.delete('x-minitool-document-revision');
    return response;
  }), /缺少修订号/);
});

test('search separates official API methods from local hints for fields, examples and retired calls', async () => {
  const { fetcher } = fixture({
    topics: { ...topicData, 'api.share': topic('share', 'invite') },
    api: '| [`share`](' + root + 'share.md) | 普通分享 |\n' +
      '| [`shareWithInvite`](' + root + 'invite.md) | 活动邀请 |',
  });
  const invite = await queryGuide(['search', 'shareWithInvite'], { fetcher });
  assert.deepEqual(invite.documents.map(d => d.slug), ['invite']);
  assert.deepEqual(invite.documents[0].methods, ['shareWithInvite']);
  for (const [hint, task] of [['chooseMedia', 'image'], ['friendScore', 'friend-rank'],
    ['activityId', 'invite'], ['getFollowStatus', 'notices']]) {
    const result = await queryGuide(['search', hint], { fetcher });
    assert.deepEqual(result.suggestions.map(s => s.id), [task]);
    assert.deepEqual(result.documents, []);
  }
});
