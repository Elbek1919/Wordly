import { useEffect, useState } from 'react';
import { useApp, Link, Card, Grid, Numbered, Img, SaveButton, AiBox, date, minutes } from './ui.jsx';
import { CATEGORIES, LANGS, label } from './i18n.js';
import { search } from './lib.js';

const byId = (news) => new Map(news.articles.map((a) => [a.id, a]));
const trending = (news) => { const m = byId(news); return news.clusters.filter((c) => c.sources.length > 1).sort((a, b) => b.sources.length - a.sources.length).map((c) => m.get(c.id)); };

export function Home() {
  const { news, t, views } = useApp();
  const a = news.articles;
  const top = trending(news);
  const hero = top.find((x) => x.image) || a.find((x) => x.image) || a[0];
  const m = byId(news);
  const read = Object.entries(views.counts).filter(([id]) => m.has(id)).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([id]) => m.get(id));
  return (<>
    <section className="lead">
      <Card a={hero} variant="hero" />
      <div>
        <Numbered title={t('trending')} items={top.filter((x) => x !== hero).slice(0, 4)} />
      </div>
    </section>
    <div className="cols">
      <section><h2>{t('latest')}</h2><Grid items={a.filter((x) => x !== hero)} page={8} /></section>
      <aside>
        <div className="panel"><h2>{t('briefing')}</h2><p>{t('sixty')}</p><Link className="btn" to="/briefing">→ {t('briefing')}</Link></div>
        <Numbered title={t(views.global ? 'mostRead' : 'mostReadLocal')} items={read} />
        <Newsletter />
      </aside>
    </div>
    {CATEGORIES.map((c) => {
      const items = a.filter((x) => x.category === c).slice(0, 4);
      return items.length > 0 && <section key={c}><h2><Link to={'/category/' + c}>{t(c)} →</Link></h2><div className="grid four">{items.map((x) => <Card key={x.id} a={x} />)}</div></section>;
    })}
  </>);
}

export function Newsletter() {
  const { t, sb } = useApp();
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!sb) return setMsg(t('authOff'));
    try {
      await sb.db('subscribers', { method: 'POST', body: { email: new FormData(e.target).get('email').trim().toLowerCase() } });
      setMsg(t('subscribed'));
    } catch (err) { setMsg(err.status === 409 ? t('subscribed') : err.message); }
  };
  return <form className="panel" onSubmit={submit}><h2>{t('newsletter')}</h2><input name="email" type="email" required placeholder={t('email')} aria-label={t('email')} /><button className="btn">{t('subscribe')}</button><p role="status">{msg}</p></form>;
}

export function Category({ name }) {
  const { news, t } = useApp();
  return <section><h1>{t(name)}</h1><Grid key={name} items={news.articles.filter((a) => a.category === name)} /></section>;
}

export function Search({ q }) {
  const { news, t, go } = useApp();
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  const results = search(news.articles, q, label);
  return (<section><h1>{t('search')}</h1>
    <form className="searchform" role="search" onSubmit={(e) => { e.preventDefault(); go('/search?q=' + encodeURIComponent(value)); }}>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t('searchHint')} aria-label={t('searchHint')} autoFocus />
      <button className="btn">{t('search')}</button>
    </form>
    {q && <><p className="note">{results.length} {t('results')}</p><Grid key={q} items={results} /></>}
  </section>);
}

export function Saved() {
  const { saved, t } = useApp();
  return <section><h1>{t('saved')}</h1><Grid items={saved} /></section>;
}

function Interests() {
  const { interests, setInterests, t } = useApp();
  return <fieldset><legend>{t('interests')}</legend>{CATEGORIES.map((c) => {
    const on = interests.includes(c);
    return <button type="button" key={c} className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setInterests(on ? interests.filter((x) => x !== c) : [...interests, c])}>{t(c)}</button>;
  })}</fieldset>;
}

export function ForYou() {
  const { news, interests, saved, views, t } = useApp();
  const m = byId(news);
  const w = {};
  for (const c of interests) w[c] = 3;
  for (const s of saved) w[s.category] = (w[s.category] || 0) + 0.3;
  for (const id in views.counts) { const a = m.get(id); if (a) w[a.category] = (w[a.category] || 0) + 0.2; }
  const now = Date.now();
  const score = (a) => Math.min(w[a.category], 5) - (now - Date.parse(a.published)) / 864e5;
  const items = news.articles.filter((a) => w[a.category]).map((a) => [score(a), a]).sort((x, y) => y[0] - x[0]).map((x) => x[1]);
  return <section><h1>{t('forYou')}</h1><Interests /><Grid items={items} /></section>;
}

export function Timeline() {
  const { news, t, lang } = useApp();
  const [cat, setCat] = useState('');
  const m = byId(news);
  // Muhim voqea = kamida 2 manba yozgan
  const items = news.clusters.filter((c) => c.sources.length > 1).map((c) => ({ ...m.get(c.id), n: c.sources.length }))
    .filter((a) => !cat || a.category === cat).sort((a, b) => b.published.localeCompare(a.published));
  return (<section className="narrow"><h1>{t('timeline')}</h1>
    <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('timeline')}><option value="">—</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
    {!items.length && <p className="note">{t('empty')}</p>}
    <ol className="timeline">{items.map((a) => <li key={a.id}><time dateTime={a.published}>{date(a.published, lang)}</time><h3><Link to={'/article/' + a.id}>{a.title}</Link></h3><p className="meta">{t(a.category)} · {a.source} (+{a.n - 1})</p></li>)}</ol>
  </section>);
}

export function Briefing() {
  const { news, t, lang, config } = useApp();
  const [ai, setAi] = useState(false);
  const m = byId(news);
  const day = Date.now() - 864e5;
  const top = [...news.clusters].filter((c) => Date.parse(m.get(c.id).published) > day).sort((a, b) => b.sources.length - a.sources.length).slice(0, 7);
  return (<section className="narrow"><h1>{t('briefing')}</h1><p className="meta">{date(news.updated, lang)}</p>
    {config.ai ? (ai ? <AiBox path={'/api/ai/briefing?lang=' + lang} /> : <button className="btn" onClick={() => setAi(true)}>{t('generate')} (AI)</button>) : <p className="note">{t('aiOff')}</p>}
    <h2>{t('sixty')}</h2>
    {!top.length && <p className="note">{t('empty')}</p>}
    <ol className="numbered">{top.map((c) => { const a = m.get(c.id); return <li key={a.id}><h3><Link to={'/article/' + a.id}>{a.title}</Link></h3><p>{a.summary.split(/(?<=[.!?])\s/)[0]}</p><p className="meta">{c.sources.join(', ')} · {date(a.published, lang)}</p></li>; })}</ol>
  </section>);
}

function FactChecks({ title }) {
  const { api, t } = useApp();
  const [d, setD] = useState(null);
  useEffect(() => { let live = true; setD(null); api('/api/factcheck?q=' + encodeURIComponent(title)).then((x) => live && setD(x), (e) => live && setD({ error: e.message })); return () => { live = false; }; }, [title]);
  return (<>
    {d?.error && <p className="note error">{d.error}</p>}
    {d?.claims?.length > 0 && <><h3>{t('checks')}</h3><ul>{d.claims.flatMap((c) => (c.claimReview || []).slice(0, 1).map((r) => <li key={r.url}>{c.text} — <a href={/^https?:/.test(r.url) ? r.url : undefined} target="_blank" rel="noreferrer">{r.publisher?.name}: {r.textualRating}</a></li>))}</ul></>}
    <p><a href={'https://toolbox.google.com/factcheck/explorer/search/' + encodeURIComponent(title)} target="_blank" rel="noreferrer">{t('checkSearch')} ↗</a></p>
  </>);
}

export function Article({ id }) {
  const { news, saved, t, lang, config, size, setSize, views, api } = useApp();
  const live = news.articles.find((x) => x.id === id);
  const a = live || saved.find((x) => x.id === id);
  const [length, setLength] = useState('');
  const [tr, setTr] = useState(null);
  useEffect(() => { if (a) views.add(a.id); }, [a?.id]);
  useEffect(() => { setLength(''); }, [id]);
  useEffect(() => { setTr(null); }, [id, lang]);
  if (!a) return <p className="note">{t('notFound')}</p>;
  const m = byId(news);
  const cl = news.clusters.find((c) => c.ids.includes(id));
  const others = cl ? cl.ids.map((i) => m.get(i)) : [a];
  const related = news.articles.filter((x) => x.category === a.category && !others.some((o) => o.id === x.id) && x.id !== id).slice(0, 4);
  const translateIt = async () => {
    setTr({ loading: true });
    try { setTr(await api(`/api/ai/translate?id=${id}&lang=${lang}`)); } catch (e) { setTr({ error: e.message }); }
  };
  return (
    <article className="narrow">
      <p className="kicker"><Link to={'/category/' + a.category}>{t(a.category)}</Link></p>
      <h1>{tr?.title || a.title}</h1>
      <p className="meta">{a.source} · <time dateTime={a.published}>{date(a.published, lang)}</time> · {minutes(a)} {t('minRead')}</p>
      <div className="tools">
        <SaveButton a={a} />
        <span role="group" aria-label={t('text')}><button className="chip" onClick={() => setSize(Math.max(14, size - 2))} disabled={size <= 14}>A−</button><button className="chip" onClick={() => setSize(Math.min(28, size + 2))} disabled={size >= 28}>A+</button></span>
        {config.ai && live && (tr?.title ? <button className="chip" onClick={() => setTr(null)}>{t('showOriginal')}</button> : <button className="chip" onClick={translateIt} disabled={tr?.loading}>{tr?.loading ? t('loading') : `${t('translate')} (${lang.toUpperCase()})`}</button>)}
      </div>
      {tr?.error && <p className="note error" role="alert">{tr.error}</p>}
      <Img src={a.image} />
      <p className="aitag">{tr?.title ? 'AI · ' + t('aiLabel') : t('excerpt')}</p>
      <p className="reading" style={{ fontSize: size }}>{tr?.summary || a.summary}</p>
      <p><a className="btn" href={a.url} target="_blank" rel="noreferrer">{t('original')} {a.source} ↗</a></p>

      <h2>{t('aiSummary')}</h2>
      {!config.ai ? <p className="note">{t('aiOff')}</p> : !live ? <p className="note">{t('notFound')}</p> : (<>
        <div className="tools">{['short', 'medium', 'detailed'].map((l) => <button key={l} className={'chip' + (length === l ? ' on' : '')} aria-pressed={length === l} onClick={() => setLength(l)}>{t(l)}</button>)}</div>
        {length && <AiBox path={`/api/ai/summary?id=${id}&length=${length}&lang=${lang}`} />}
      </>)}

      <h2>{t('factCheck')}</h2>
      <p className={'status ' + (cl?.sources.length > 1 ? 'multi' : 'single')}>{t(cl?.sources.length > 1 ? 'multi' : 'single')}</p>
      <FactChecks title={a.title} />

      <h2>{t('perspectives')}</h2>
      <ul className="sources">{others.map((o) => <li key={o.id}><strong>{o.source}</strong> · {date(o.published, lang)}<br /><a href={o.url} target="_blank" rel="noreferrer">{o.title} ↗</a></li>)}</ul>

      {related.length > 0 && <><h2>{t('related')}</h2><div className="grid two">{related.map((x) => <Card key={x.id} a={x} />)}</div></>}
    </article>
  );
}

export function Account() {
  const { t, sb, user, refreshUser, recovery, setRecovery, interests } = useApp();
  const [mode, setMode] = useState('signin');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!sb) return <section className="narrow"><h1>{t('profile')}</h1><p className="note">{t('authOff')}</p></section>;
  const run = (fn) => async (e) => {
    e?.preventDefault();
    const f = e?.target instanceof HTMLFormElement ? Object.fromEntries(new FormData(e.target)) : {};
    setBusy(true); setMsg('');
    try { await fn(f); } catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  const input = (name, type, key, extra) => <label>{t(key)}<input name={name} type={type} required {...extra} /></label>;
  if (user && recovery) return <form className="auth" onSubmit={run(async (f) => { await sb.setPassword(f.password); setRecovery(false); setMsg(t('done')); })}><h1>{t('newPass')}</h1>{input('password', 'password', 'password', { minLength: 8, autoComplete: 'new-password' })}<button className="btn" disabled={busy}>{t('newPass')}</button><p role="status">{msg}</p></form>;
  if (user) return (
    <section className="narrow"><h1>{t('profile')}</h1><p className="meta">{user.email}</p>
      <form className="auth" key={user.id} onSubmit={run(async (f) => { await sb.db('profiles', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: { user_id: user.id, name: f.name, interests } }); setMsg(t('done')); await refreshUser(); })}>
        {input('name', 'text', 'name', { defaultValue: user.name, maxLength: 80, required: false })}<button className="btn" disabled={busy}>{t('save')}</button>
      </form>
      <Interests /><p role="status">{msg}</p>
      <p><Link to="/saved">{t('saved')} →</Link></p>
      <button className="btn" onClick={run(async () => { await sb.signOut(); await refreshUser(); })}>{t('logout')}</button>
    </section>);
  const submit = run(async (f) => {
    if (mode === 'recover') { await sb.recover(f.email); return setMsg(t('checkMail')); }
    if (mode === 'signup') { if (!(await sb.signUp(f.email, f.password, f.name))) return setMsg(t('checkMail')); }
    else await sb.signIn(f.email, f.password);
    await refreshUser();
  });
  return (
    <form className="auth" onSubmit={submit} key={mode}>
      <h1>{t(mode)}</h1>
      {mode === 'signup' && input('name', 'text', 'name', { maxLength: 80 })}
      {input('email', 'email', 'email', { autoComplete: 'email' })}
      {mode !== 'recover' && input('password', 'password', 'password', { minLength: mode === 'signup' ? 8 : 1 })}
      <button className="btn" disabled={busy}>{busy ? t('loading') : t(mode)}</button>
      <p role="status">{msg}</p>
      {[['signin', 'signin'], ['signup', 'signup'], ['recover', 'forgot']].filter(([x]) => x !== mode).map(([x, k]) => <button type="button" className="linklike" key={x} onClick={() => { setMode(x); setMsg(''); }}>{t(k)}</button>)}
    </form>
  );
}
