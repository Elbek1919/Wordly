export const api = async (path) => {
  const r = await fetch(path);
  const d = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
};
export const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem('w:' + k)) ?? fallback; } catch { return fallback; } };
export const store = (k, v) => { try { localStorage.setItem('w:' + k, JSON.stringify(v)); } catch { /* private mode */ } };

// Supabase REST (GoTrue + PostgREST) - qo'shimcha kutubxonasiz
export function supabase(url, key) {
  let session = load('session', null);
  const call = async (path, { method = 'GET', body, headers, token } = {}) => {
    const r = await fetch(url + path, { method, headers: { apikey: key, Authorization: `Bearer ${token || key}`, 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) });
    const t = await r.text();
    const d = t ? JSON.parse(t) : null;
    if (!r.ok) throw Object.assign(new Error(d?.msg || d?.message || d?.error_description || `HTTP ${r.status}`), { status: r.status });
    return d;
  };
  const set = (s) => { session = s && { ...s, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + Number(s.expires_in || 3600) }; store('session', session); return session; };
  let refreshing = null;
  const token = async () => {
    if (!session) return null;
    if (session.expires_at - 60 < Date.now() / 1000) {
      refreshing ??= call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } })
        .then(set).catch((e) => { if (e.status >= 400 && e.status < 500) set(null); throw e; }).finally(() => (refreshing = null));
      await refreshing;
    }
    return session?.access_token;
  };
  const db = async (path, opt = {}) => call('/rest/v1/' + path, { ...opt, token: await token() });
  return {
    db,
    session: () => session,
    async user() { const t = await token(); return t ? call('/auth/v1/user', { token: t }) : null; },
    async signIn(email, password) { set(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })); },
    async signUp(email, password, name) {
      const d = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(location.origin + '/account')}`, { method: 'POST', body: { email, password, data: { name } } });
      if (d.access_token) set(d);
      return !!d.access_token;
    },
    recover: (email) => call(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + '/account')}`, { method: 'POST', body: { email } }),
    async setPassword(password) { await call('/auth/v1/user', { method: 'PUT', body: { password }, token: await token() }); },
    async signOut() { try { await call('/auth/v1/logout', { method: 'POST', token: await token() }); } finally { set(null); } },
    fromHash() { // email havolasidan qaytish
      const h = new URLSearchParams(location.hash.slice(1));
      if (!h.get('access_token')) return null;
      set(Object.fromEntries(h));
      history.replaceState(null, '', location.pathname);
      return h.get('type');
    },
  };
}

export const COUNTRY_ALIASES = {
  'united states': ['us', 'u.s.', 'america', 'american'], aqsh: ['us', 'u.s.', 'united states'], сша: ['us', 'u.s.', 'united states'],
  'united kingdom': ['uk', 'britain', 'british'], russia: ['russian'], rossiya: ['russia', 'russian'], россия: ['russia', 'russian'],
  china: ['chinese'], xitoy: ['china', 'chinese'], китай: ['china', 'chinese'], uzbekistan: ['uzbek'], 'o‘zbekiston': ['uzbekistan', 'uzbek'], узбекистан: ['uzbekistan'],
  ukraine: ['ukrainian'], ukraina: ['ukraine'], france: ['french'], germany: ['german'], india: ['indian'], japan: ['japanese'], israel: ['israeli'], iran: ['iranian'], turkey: ['turkish', 'türkiye'],
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function search(articles, query, labels) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (hay, w) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(w)}`, 'u').test(hay);
  return articles.filter((a) => {
    const hay = [a.title, a.summary, a.source, a.category, ...labels(a.category)].join(' ').toLowerCase();
    // davlat: to'liq nom yoki muqobili (qisqa "us" so'zi butun so'z sifatida)
    // "US" katta harf bilan izlanadi, "us" (bizni) olmoshi bilan adashmasligi uchun
    if (COUNTRY_ALIASES[q]?.includes('us') && /\bUS\b/.test(`${a.title} ${a.summary}`)) return true;
    if (COUNTRY_ALIASES[q] && COUNTRY_ALIASES[q].filter((w) => w !== 'us').some((w) => new RegExp(`(^|[^\\p{L}])${esc(w)}($|[^\\p{L}])`, 'u').test(hay))) return true;
    return q.split(/\s+/).every((w) => has(hay, w));
  });
}
