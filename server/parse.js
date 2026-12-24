import { createHash } from 'node:crypto';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…' };
export const decode = (s = '') => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n <= 0x10ffff ? String.fromCodePoint(n) : m;
});
const cdata = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
const text = (s) => decode(decode(cdata(s)).replace(/<\/(p|li)>/gi, ' ').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const tag = (x, n) => x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i'))?.[1] ?? '';
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : '');

function image(x) {
  const found = [...x.matchAll(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi)]
    .map(([t]) => ({ url: decode(t.match(/url=["']([^"']+)/i)?.[1] ?? ''), w: Number(t.match(/width=["'](\d+)/i)?.[1] ?? 0), t }))
    .filter((m) => safeUrl(m.url) && !/audio|video\//i.test(m.t))
    .sort((a, b) => b.w - a.w);
  const url = found[0]?.url || safeUrl(decode(cdata(x).match(/<img[^>]+src=["']([^"']+)/i)?.[1] ?? ''));
  // BBC kichik rasm beradi, kattarog'ini so'raymiz
  return url.replace(/(ichef\.bbci\.co\.uk\/(?:ace\/standard|news))\/\d+\//, '$1/976/');
}

export function parseFeed(xml, source, category) {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map(([x]) => {
    const url = safeUrl(decode(cdata(tag(x, 'link'))).trim());
    const date = new Date(cdata(tag(x, 'pubDate') || tag(x, 'dc:date')).trim());
    const title = text(tag(x, 'title'));
    if (!url || !title || Number.isNaN(date.getTime())) return null; // sanasiz xabar ko'rsatilmaydi
    return {
      id: createHash('sha1').update(url).digest('hex').slice(0, 16),
      title, url, source, category, image: image(x),
      summary: text(tag(x, 'description')).slice(0, 700),
      published: date.toISOString(),
    };
  }).filter(Boolean);
}
