import { FEEDS } from './feeds.js';
import { parseFeed } from './parse.js';
import { cluster } from './cluster.js';

const TTL = 5 * 60e3;
let cache = null, loading = null;

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'WorldlyReader/1.0' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

async function refresh() {
  const jobs = Object.entries(FEEDS).flatMap(([cat, list]) => list.map(([source, url]) => ({ cat, source, url })));
  const results = await Promise.allSettled(jobs.map(async (j) => parseFeed(await get(j.url), j.source, j.cat).slice(0, 20)));
  const seen = new Map();
  const failed = [];
  results.forEach((r, i) => {
    if (r.status === 'rejected') return failed.push(jobs[i].source + ' / ' + jobs[i].cat);
    for (const a of r.value) {
      const old = seen.get(a.id);
      // umumiy "world" lentasidan ko'ra aniq ruknni afzal ko'ramiz
      if (!old || old.category === 'world') seen.set(a.id, a);
    }
  });
  if (!seen.size) throw new Error('Yangilik manbalariga ulanib bo‘lmadi');
  const articles = [...seen.values()].sort((a, b) => b.published.localeCompare(a.published));
  return { at: Date.now(), updated: new Date().toISOString(), articles, clusters: cluster(articles), failed };
}

export async function getNews() {
  if (cache && Date.now() - cache.at < TTL) return cache;
  loading ??= refresh().then((d) => (cache = d)).finally(() => (loading = null));
  try { return await loading; }
  catch (e) { if (cache) return cache; throw e; } // manba ishlamasa eski kesh (sanalari bilan)
}
