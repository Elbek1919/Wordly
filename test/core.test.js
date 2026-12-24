import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../server/parse.js';
import { cluster } from '../server/cluster.js';
import { search } from '../src/lib.js';

const item = (t, u, d = 'Mon, 21 Dec 2026 10:00:00 GMT') => `<item><title><![CDATA[${t}]]></title><link>${u}</link><pubDate>${d}</pubDate><description>&lt;p&gt;Text &amp;amp; more&lt;/p&gt;</description></item>`;

test('parse: entity, HTML, sanasiz va xavfli havola', () => {
  const r = parseFeed(item('A &amp; B', 'https://x.test/1') + item('No date', 'https://x.test/2', '') + item('Bad', 'javascript:alert(1)'), 'X', 'world');
  assert.equal(r.length, 1);
  assert.equal(r[0].title, 'A & B');
  assert.equal(r[0].summary, 'Text & more');
});
test('cluster: bir voqea birlashadi, boshqasi yo‘q', () => {
  const a = parseFeed(item('Japan earthquake triggers tsunami warning', 'https://a.test/1'), 'A', 'world');
  const b = parseFeed(item('Tsunami warning after powerful Japan earthquake', 'https://b.test/1') + item('Central bank holds interest rates', 'https://b.test/2'), 'B', 'world');
  assert.deepEqual(cluster([...a, ...b]).map((c) => c.sources.length), [2, 1]);
});
test('search: davlat va so‘z', () => {
  const a = [{ title: 'US announces plan', summary: '', source: 'A', category: 'world' }, { title: 'Tell us more', summary: '', source: 'B', category: 'health' }];
  assert.equal(search(a, 'united states', () => []).length, 1);
  assert.equal(search(a, 'health', () => []).length, 1);
});
