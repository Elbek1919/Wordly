import { getNews } from './news.js';
import { summarize, translate, briefing } from './ai.js';

const hits = new Map();
function limited(ip) { // AI xarajatini himoyalash: 20 so'rov / daqiqa
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = (hits.get(ip) || []).filter((t) => now - t < 60e3);
  h.push(now); hits.set(ip, h);
  return h.length > 20;
}
const fail = (status, message) => Object.assign(new Error(message), { status });

async function route(path, q, ip) {
  if (path === '/api/config') return {
    // Publishable kalit brauzerda ochiq bo'lishi uchun mo'ljallangan (ma'lumotni RLS himoyalaydi).
    // Maxfiy (secret) kalitni bu yerga hech qachon yozmang.
    supabaseUrl: (process.env.SUPABASE_URL || 'https://lbufmmaptoqjxprqbnyq.supabase.co').replace(/\/$/, ''),
    supabaseKey: process.env.SUPABASE_ANON_KEY || 'sb_publishable_4fRffmbm_wqrUIAFMpEtPQ_CxFIJqQC',
    ai: !!process.env.ANTHROPIC_API_KEY,
  };
  if (path === '/api/news') { const { at, ...d } = await getNews(); return d; }
  if (path === '/api/factcheck') {
    const key = process.env.GOOGLE_FACTCHECK_API_KEY;
    const query = (q.get('q') || '').slice(0, 200);
    if (!key) return { configured: false, claims: [] };
    if (limited(ip)) throw fail(429, 'Juda ko‘p so‘rov');
    const r = await fetch(`https://factchecktools.googleapis.com/v1alpha1/claims:search?pageSize=6&query=${encodeURIComponent(query)}&key=${key}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw fail(502, 'Fact check xizmati xatosi');
    return { configured: true, claims: (await r.json()).claims || [] };
  }
  if (path.startsWith('/api/ai/')) {
    if (limited(ip)) throw fail(429, 'Juda ko‘p so‘rov, biroz kuting');
    const lang = ['en', 'uz', 'ru'].includes(q.get('lang')) ? q.get('lang') : 'en';
    const { articles, clusters } = await getNews();
    const byId = new Map(articles.map((a) => [a.id, a]));
    if (path === '/api/ai/briefing') {
      const top = [...clusters].sort((a, b) => b.sources.length - a.sources.length).slice(0, 7).map((c) => byId.get(c.id));
      return { text: await briefing(top, lang) };
    }
    const a = byId.get(q.get('id'));
    if (!a) throw fail(404, 'Maqola endi lentada yo‘q');
    if (path === '/api/ai/translate') return translate(a, lang);
    if (path === '/api/ai/summary') {
      const length = ['short', 'medium', 'detailed'].includes(q.get('length')) ? q.get('length') : 'short';
      const c = clusters.find((c) => c.ids.includes(a.id));
      return { text: await summarize(c.ids.map((i) => byId.get(i)).slice(0, 6), length, lang) };
    }
  }
  throw fail(404, 'Topilmadi');
}

export async function handleApi(req, res) {
  const url = new URL(req.url, 'http://x');
  // Vercel'da x-forwarded-for platforma tomonidan qo'yiladi
  const ip = (process.env.VERCEL && req.headers['x-forwarded-for']?.split(',')[0]) || req.socket.remoteAddress;
  let status = 200, body;
  try {
    if (req.method !== 'GET') throw fail(405, 'Faqat GET');
    body = await route(url.searchParams.get('__path') ? '/api/' + url.searchParams.get('__path') : url.pathname, url.searchParams, ip);
  } catch (e) {
    status = e.status || 502;
    body = { error: e.message };
    console.error(url.pathname, e.message);
  }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}
