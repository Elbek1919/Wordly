import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useState } from 'react';
import './styles.css';
import { api, load, store, supabase } from './lib.js';
import { CATEGORIES, LANGS, translator } from './i18n.js';
import { Ctx, Link } from './ui.jsx';
import * as P from './pages.jsx';

const here = () => location.pathname + location.search;

function App() {
  const [path, setPath] = useState(here);
  const [news, setNews] = useState(null);
  const [error, setError] = useState('');
  const [config, setConfig] = useState(null);
  const [lang, setLang] = useState(() => load('lang', 'en'));
  const [theme, setTheme] = useState(() => load('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [size, setSize] = useState(() => load('size', 18));
  const [saved, setSaved] = useState(() => load('saved', []));
  const [interests, setInterestsState] = useState(() => load('interests', []));
  const [counts, setCounts] = useState(() => load('views', {}));
  const [globalCounts, setGlobal] = useState(null);
  const [user, setUser] = useState(null);
  const [recovery, setRecovery] = useState(false);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState('');
  const t = translator(lang);
  const sb = useMemo(() => (config?.supabaseUrl && config.supabaseKey ? supabase(config.supabaseUrl, config.supabaseKey) : null), [config]);

  const go = (to) => { history.pushState(null, '', to); setPath(here()); setMenu(false); scrollTo(0, 0); };
  const loadNews = () => { setError(''); return api('/api/news').then(setNews, (e) => setError(e.message)); };

  useEffect(() => {
    const pop = () => setPath(here());
    addEventListener('popstate', pop);
    api('/api/config').then(setConfig, () => setConfig({}));
    loadNews();
    const timer = setInterval(loadNews, 5 * 60e3);
    return () => { removeEventListener('popstate', pop); clearInterval(timer); };
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; store('theme', theme); }, [theme]);
  useEffect(() => { document.documentElement.lang = lang; store('lang', lang); }, [lang]);
  useEffect(() => store('size', size), [size]);

  // Kirganda: mehmon sifatida saqlanganlar akkauntga qo'shiladi. Chiqqanda shaxsiy ma'lumot tozalanadi.
  const refreshUser = async () => {
    if (!sb) return;
    try {
      const u = await sb.user();
      if (!u) {
        if (load('owner', null)) { for (const [k, set, v] of [['saved', setSaved, []], ['interests', setInterestsState, []], ['views', setCounts, {}]]) { set(v); store(k, v); } store('owner', null); }
        return setUser(null);
      }
      const owner = load('owner', null);
      const guest = !owner ? load('saved', []) : [];
      if (guest.length) await sb.db('saved', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: guest.map((a) => ({ user_id: u.id, article_id: a.id, data: a })) });
      const [rows, [profile]] = await Promise.all([sb.db('saved?select=data&order=created_at.desc'), sb.db('profiles?select=*')]);
      const list = rows.map((r) => r.data);
      setSaved(list); store('saved', list); store('owner', u.id);
      if (profile?.interests?.length) { setInterestsState(profile.interests); store('interests', profile.interests); }
      setUser({ id: u.id, email: u.email, name: profile?.name || u.user_metadata?.name || '' });
    } catch (e) { setNotice(e.message); if (!sb.session()) setUser(null); }
  };
  useEffect(() => {
    if (!sb) return;
    if (sb.fromHash() === 'recovery') { setRecovery(true); go('/account'); }
    refreshUser();
    sb.db('views?select=*&order=count.desc&limit=50').then((r) => setGlobal(Object.fromEntries(r.map((x) => [x.article_id, x.count]))), () => {});
  }, [sb]);

  const toggleSave = async (a) => {
    const on = saved.some((s) => s.id === a.id);
    const next = on ? saved.filter((s) => s.id !== a.id) : [a, ...saved];
    setSaved(next); store('saved', next);
    if (!sb || !user) return;
    try {
      if (on) await sb.db('saved?article_id=eq.' + a.id, { method: 'DELETE' });
      else await sb.db('saved', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: { user_id: user.id, article_id: a.id, data: a } });
    } catch (e) { setSaved(saved); store('saved', saved); setNotice(e.message); }
  };
  const setInterests = (v) => {
    setInterestsState(v); store('interests', v);
    if (sb && user) sb.db('profiles', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: { user_id: user.id, interests: v } }).catch((e) => setNotice(e.message));
  };
  const views = {
    global: !!globalCounts && Object.keys(globalCounts).length > 0,
    counts: globalCounts && Object.keys(globalCounts).length ? globalCounts : counts,
    add(id) {
      setCounts((c) => { const n = { ...c, [id]: (c[id] || 0) + 1 }; store('views', n); return n; });
      sb?.db('rpc/add_view', { method: 'POST', body: { aid: id } }).catch(() => {});
    },
  };

  const [pathname, query] = path.split('?');
  const [, section, arg] = pathname.split('/');
  const pages = {
    '': () => <P.Home />, category: () => CATEGORIES.includes(arg) && <P.Category name={arg} />, article: () => <P.Article key={arg} id={arg} />,
    search: () => <P.Search q={new URLSearchParams(query).get('q') || ''} />, saved: () => <P.Saved />, 'for-you': () => <P.ForYou />,
    timeline: () => <P.Timeline />, briefing: () => <P.Briefing />, account: () => <P.Account />,
  };
  const ctx = { api, go, t, lang, config: config || {}, news, sb, user, refreshUser, recovery, setRecovery, saved, toggleSave, interests, setInterests, views, size, setSize };
  const tools = [['/for-you', 'forYou'], ['/timeline', 'timeline'], ['/briefing', 'briefing'], ['/saved', 'saved']];

  let body;
  if (section === 'account') body = config ? <P.Account /> : null;
  else if (news?.articles.length) body = pages[section || '']?.() || <p className="note">404</p>;
  else if (error) body = <p className="note error" role="alert">{error} <button className="btn" onClick={loadNews}>{t('retry')}</button></p>;
  else body = <div className="grid" role="status" aria-label={t('loading')}>{[...Array(6)].map((_, i) => <div key={i} className="skeleton" />)}</div>;

  return (
    <Ctx.Provider value={ctx}>
      <header>
        <div className="bar">
          <button className="icon burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>
          <Link to="/" className="logo">WORLD<span>LY</span></Link>
          <div className="actions">
            <Link to="/search" className="icon" aria-label={t('search')}>⌕</Link>
            <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}</select>
            <button className="icon" aria-label={t('theme')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀' : '☾'}</button>
            <Link to="/account" className="chip">{user ? user.name || t('profile') : t('signin')}</Link>
          </div>
        </div>
        <nav className={menu ? 'open' : ''}>
          {CATEGORIES.map((c) => <Link key={c} to={'/category/' + c} aria-current={arg === c ? 'page' : undefined}>{t(c)}</Link>)}
          {tools.map(([to, k]) => <Link key={to} to={to} className="tool" aria-current={pathname === to ? 'page' : undefined}>{t(k)}</Link>)}
        </nav>
      </header>
      {news?.articles.length > 0 && <div className="breaking"><strong>{t('breaking')}</strong><Link to={'/article/' + news.articles[0].id}>{news.articles[0].title}</Link></div>}
      <main key={pathname}>
        {notice && <p className="note error" role="alert">{notice} <button className="chip" onClick={() => setNotice('')}>×</button></p>}
        {body}
        {news?.failed?.length > 0 && <p className="meta">{t('failed')}: {news.failed.join(', ')}</p>}
      </main>
      <footer>
        <Link to="/" className="logo">WORLD<span>LY</span></Link>
        <p>{t('tagline')}</p>
        <p>{CATEGORIES.map((c) => <Link key={c} to={'/category/' + c}>{t(c)}</Link>)}</p>
        <small>Headlines, excerpts and images belong to their publishers. © {new Date().getFullYear()} WORLDLY</small>
      </footer>
    </Ctx.Provider>
  );
}

createRoot(document.getElementById('root')).render(<App />);
