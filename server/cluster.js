// Bir voqea haqidagi turli manbalar xabarlarini sarlavha so'zlari bo'yicha guruhlash.
const STOP = new Set('the a an and or of to in on for with at by from as is are was were be been it its this that after over new says say said will how why what who has have had not but more than into out up about amid could would can may his her their they you news live video first latest day year years'.split(' '));
export const words = (s) => new Set(s.toLowerCase().replace(/['’]s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !STOP.has(w)));

export function similar(a, b) {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n >= 3 && n / Math.min(a.size, b.size) >= 0.4;
}

export function cluster(articles) {
  const groups = [];
  for (const a of articles) {
    const w = words(a.title);
    const t = Date.parse(a.published);
    // Faqat birinchi (asosiy) sarlavha bilan solishtiramiz: guruh "yoyilib" ketmasligi uchun
    const g = groups.find((g) => Math.abs(g.time - t) < 48 * 3600e3 && similar(w, g.words));
    if (g) g.items.push(a);
    else groups.push({ words: w, time: t, items: [a] });
  }
  return groups.map((g) => ({ id: g.items[0].id, ids: g.items.map((i) => i.id), sources: [...new Set(g.items.map((i) => i.source))] }));
}
