import { createContext, useContext, useEffect, useState } from 'react';
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function Link({ to, children, ...p }) {
  const { go } = useApp();
  return <a href={to} {...p} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>;
}
export const date = (iso, lang) => new Date(iso).toLocaleString({ en: 'en-GB', uz: 'uz-UZ', ru: 'ru-RU' }[lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const minutes = (a) => Math.max(1, Math.ceil(`${a.title} ${a.summary}`.split(/\s+/).length / 200));

export function Img({ src }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return <div className="img">{src && !bad ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} /> : <span>WORLDLY</span>}</div>;
}
export function SaveButton({ a }) {
  const { saved, toggleSave, t } = useApp();
  const on = saved.some((s) => s.id === a.id);
  return <button className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggleSave(a)}>{on ? t('unsave') : t('save')}</button>;
}
export function Card({ a, variant = '' }) {
  const { t, lang } = useApp();
  return (
    <article className={'card ' + variant}>
      {variant !== 'row' && <Link to={'/article/' + a.id} tabIndex={-1} aria-hidden="true"><Img src={a.image} /></Link>}
      <div className="body">
        <p className="kicker">{t(a.category)}</p>
        <h3><Link to={'/article/' + a.id}>{a.title}</Link></h3>
        {variant === 'hero' && <p>{a.summary.slice(0, 220)}</p>}
        <p className="meta">{a.source} · <time dateTime={a.published}>{date(a.published, lang)}</time></p>
        <SaveButton a={a} />
      </div>
    </article>
  );
}
export function Grid({ items, page = 18 }) {
  const { t } = useApp();
  const [n, setN] = useState(page);
  if (!items.length) return <p className="note">{t('empty')}</p>;
  return (<>
    <div className="grid">{items.slice(0, n).map((a) => <Card key={a.id} a={a} />)}</div>
    {n < items.length && <button className="btn" onClick={() => setN(n + page)}>+ {Math.min(page, items.length - n)}</button>}
  </>);
}
export function Numbered({ title, items }) {
  if (!items.length) return null;
  return <section><h2>{title}</h2><ol className="numbered">{items.map((a) => <li key={a.id}><Card a={a} variant="row" /></li>)}</ol></section>;
}
// AI natijasi: yuklash, xato va "AI" belgisi bir joyda
export function AiBox({ path, onText }) {
  const { t, api } = useApp();
  const [s, setS] = useState({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setS({ loading: true });
    api(path).then((d) => live && setS(d), (e) => live && setS({ error: e.message }));
    return () => { live = false; };
  }, [path, n]);
  if (s.loading) return <p className="note" role="status">{t('loading')}</p>;
  if (s.error) return <p className="note error" role="alert">{s.error} <button className="chip" onClick={() => setN(n + 1)}>{t('retry')}</button></p>;
  return <div className="ai"><p className="aitag">AI · {t('aiLabel')}</p><div className="pre">{s.text}</div></div>;
}
