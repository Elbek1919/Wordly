// Ishonchli nashrlarning ochiq RSS lentalari. Manba qo'shish uchun qator qo'shing.
const bbc = (p) => ['BBC', `https://feeds.bbci.co.uk/${p}/rss.xml`];
const gd = (p) => ['The Guardian', `https://www.theguardian.com/${p}/rss`];
const npr = (n) => ['NPR', `https://feeds.npr.org/${n}/rss.xml`];

export const FEEDS = {
  world: [bbc('news/world'), gd('world'), npr(1004), ['Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml'], ['DW', 'https://rss.dw.com/rdf/rss-en-world']],
  politics: [bbc('news/politics'), gd('politics'), npr(1014)],
  business: [bbc('news/business'), gd('business'), npr(1006)],
  technology: [bbc('news/technology'), gd('technology'), npr(1019)],
  science: [bbc('news/science_and_environment'), bbc('news/education'), gd('science'), npr(1007)],
  sports: [bbc('sport'), gd('sport')],
  health: [bbc('news/health'), gd('society/health'), npr(1128)],
  environment: [gd('environment')],
  entertainment: [bbc('news/entertainment_and_arts'), gd('culture'), npr(1008)],
};
