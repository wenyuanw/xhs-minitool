import { guide, tasks } from './guide-tasks.mjs';

const root = guide + '/docs/';
const catalogUrl = root + 'topics.json';

async function read(fetcher, url, type) {
  const res = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  const mime = res.headers.get('content-type')?.split(';')[0].trim();
  if (!res.ok || mime !== type) throw new Error(`${url} 返回 ${res.status} ${mime}`);
  const text = await res.text();
  if (!text.trim()) throw new Error(`${url} 未返回内容`);
  return { text, etag: res.headers.get('etag'), revision: res.headers.get('x-minitool-document-revision') };
}

function urls(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) throw new Error('无效的官方文档路径');
  return { canonical_url: root + slug, markdown_url: root + slug + '.md' };
}

function indexTopics(topics) {
  const docs = new Map();
  for (const [id, topic] of Object.entries(topics)) {
    if (!Array.isArray(topic.documents) || !topic.documents.length) throw new Error(`专题 ${id} 缺少正文`);
    for (const doc of topic.documents) {
      const expected = urls(doc.slug);
      if (doc.markdown_url !== expected.markdown_url || doc.canonical_url !== expected.canonical_url) {
        throw new Error('专题路径已变化，请核对 ' + id);
      }
      if (!docs.has(doc.slug)) docs.set(doc.slug, { ...doc, topics: [] });
      docs.get(doc.slug).topics.push(id);
    }
  }
  // Prefer a dedicated topic over one that only includes this page as a prerequisite.
  for (const doc of docs.values()) {
    const primary = doc.topics.find(id => topics[id].documents[0].slug === doc.slug);
    if (primary && doc.topics[0] !== primary) {
      doc.topics = [primary, ...doc.topics.filter(id => id !== primary)];
    }
  }
  return docs;
}

// Only accept the Guide's own /docs/<slug>.md entries. Never fetch arbitrary index links.
function addIndex(docs, text) {
  let heading;
  const ordered = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## ')) heading = line.slice(3).trim();
    const entry = /^- \[([^\]]+)\]\(([^)]+)\)(?:[:：]\s*(.*))?/.exec(line);
    if (!entry || !entry[2].startsWith(root) || entry[2] === catalogUrl) continue;
    const slug = /^([a-z0-9-]+)\.md$/.exec(entry[2].slice(root.length))?.[1];
    if (!slug) throw new Error('llms.txt 中的官方文档路径已变化');
    if (!docs.has(slug)) {
      docs.set(slug, { slug, ...urls(slug), title: entry[1], summary: entry[3], topics: [] });
    }
    const doc = docs.get(slug);
    doc.title = entry[1];
    if (entry[3]) doc.summary = entry[3];
    doc.section = heading;
    ordered.add(slug);
  }
  if (!ordered.size) throw new Error('未能识别官方 llms.txt 文档索引');
  return [...ordered];
}

// API names such as submitScore are only in the first column of the live API table.
function apiTerms(markdown) {
  const terms = new Map();
  for (const line of markdown.split(/\r?\n/)) {
    const row = /^\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|/.exec(line);
    if (!row || !row[2].startsWith(root)) continue;
    const url = row[2].split('#')[0];
    const names = [...row[1].matchAll(/`([^`]+)`/g)].map(match => match[1]);
    terms.set(url, [...(terms.get(url) || []), ...names]);
  }
  if (!terms.size) throw new Error('官方 API 一览格式已变化，无法按方法名检索');
  return terms;
}

async function readCatalog(fetcher) {
  const { topics, catalog_revision, schema_version } = JSON.parse((await read(fetcher, catalogUrl, 'application/json')).text);
  if (schema_version !== 2 || !topics || !Object.keys(topics).length || !catalog_revision) {
    throw new Error('官方专题目录格式已变化，请检查 ' + catalogUrl);
  }
  return { topics, catalog_revision, docs: indexTopics(topics) };
}

// Bound concurrency, preserve the requested order and only return complete batches.
async function readDocuments(fetcher, documents) {
  for (let i = 0; i < documents.length; i += 4) {
    await Promise.all(documents.slice(i, i + 4).map(async doc => {
      const { text, etag, revision } = await read(fetcher, doc.markdown_url, 'text/markdown');
      Object.assign(doc, { markdown: text, revision, etag });
    }));
  }
}

// The catalog revision alone does not capture edits to individual pages.
export async function guideRevisions(fetcher = fetch) {
  const { docs, catalog_revision } = await readCatalog(fetcher);
  const revisions = { [catalogUrl]: catalog_revision };
  function record(url, { revision, etag }) {
    if (!revision && !etag) throw new Error(url + ' 缺少修订号和 ETag');
    // Proxies can add a weak prefix when compressing the same representation.
    revisions[url] = revision || etag.replace(/^W\//, '');
  }
  for (const name of ['llms.txt', 'skill.md', 'install.md']) {
    const url = guide + '/' + name;
    const page = await read(fetcher, url, name === 'llms.txt' ? 'text/plain' : 'text/markdown');
    if (name === 'llms.txt') addIndex(docs, page.text);
    record(url, page);
  }
  const documents = [...docs.values()].sort((a, b) => a.slug.localeCompare(b.slug, 'en'));
  await readDocuments(fetcher, documents);
  for (const doc of documents) record(doc.canonical_url, doc);
  return revisions;
}

export async function queryGuide(ids, { list = false, fetcher = fetch } = {}) {
  const search = ids[0] === 'search';
  const words = search ? ids.slice(1).join(' ').toLowerCase().trim().split(/\s+/) : [];
  if (search && !words[0]) throw new Error('请提供关键词，例如 pnpm guide search 排行榜');
  const { topics, catalog_revision, docs } = await readCatalog(fetcher);
  const result = { catalog_revision, sources: { catalog: catalogUrl } };
  if (!ids.length) {
    result.tasks = Object.fromEntries(Object.entries(tasks).map(([id, t]) => [id, t.title]));
    result.topics = Object.fromEntries(Object.entries(topics).map(([id, t]) => [id, t.when]));
    return result;
  }

  let ordered;
  const needsIndex = ids.some(id => Object.hasOwn(tasks, id)
    ? tasks[id].section : !Object.hasOwn(topics, id) && !docs.has(id));
  if (search || needsIndex) {
    const index = await read(fetcher, guide + '/llms.txt', 'text/plain');
    result.sources.index = { url: guide + '/llms.txt', etag: index.etag };
    ordered = addIndex(docs, index.text);
  }
  const selected = new Set();
  if (search) {
    const url = topics['api.index']?.documents[0].markdown_url;
    if (!url) throw new Error('专题目录缺少平台 API 一览');
    const api = await read(fetcher, url, 'text/markdown');
    result.sources.api = { url, etag: api.etag, revision: api.revision };
    const methods = apiTerms(api.text);
    const matches = fields => {
      const text = fields.join(' ').toLowerCase();
      return words.every(word => text.includes(word));
    };
    // Some terms appear only in examples or older SDKs. Suggest a task without
    // adding them to the list of methods reported by the live API table.
    result.suggestions = Object.entries(tasks)
      .filter(([id, task]) => matches([id, task.title, task.note, ...(task.keywords || [])]))
      .map(([id, task]) => ({ id, title: task.title }));
    for (const doc of docs.values()) {
      const names = methods.get(doc.markdown_url) || [];
      const fields = [doc.slug, doc.title, doc.summary, ...doc.topics, ...names, ...doc.topics.map(id => topics[id].when)];
      if (matches(fields)) {
        if (names.length) doc.methods = names;
        selected.add(doc.slug);
      }
    }
  } else {
    for (const id of ids) {
      const task = Object.hasOwn(tasks, id) ? tasks[id] : null;
      if (task?.note) result.note = task.note;
      if (task?.section) {
        const matches = ordered.filter(slug => task.section === 'core'
          ? docs.get(slug).section === '核心文档' : slug.startsWith('notice-'));
        if (!matches.length) throw new Error(`llms.txt 中未找到${task.title}，请核对当前索引`);
        for (const slug of matches) selected.add(slug);
        continue;
      }
      for (const key of task?.topics || [id]) {
        if (Object.hasOwn(topics, key)) {
          for (const doc of topics[key].documents) selected.add(doc.slug);
        } else if (!task && docs.has(key)) {
          selected.add(key);
        } else {
          throw new Error(`未知专题 ${key}，可用 pnpm guide search 关键词 查找`);
        }
      }
    }
  }
  result.documents = [...selected].map(slug => docs.get(slug));
  if (!list && !search) await readDocuments(fetcher, result.documents);
  return result;
}
