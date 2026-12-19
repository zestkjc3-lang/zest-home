// data/articles.json(관리자 화면의 「글」)으로 sitemap.xml 과 rss.xml 을 다시 만든다.
// GitHub Actions(.github/workflows/feeds.yml)가 글이 바뀔 때마다 돌린다. 손으로 돌릴 때: node .github/scripts/build-feeds.mjs
// 같은 글이면 언제 돌려도 똑같은 파일이 나와야 한다(바뀐 게 없으면 커밋하지 않도록) — 그래서 「지금 시각」은 쓰지 않는다.
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const SITE = 'https://zestedu.co.kr';
const {items = []} = JSON.parse(readFileSync('data/articles.json', 'utf8'));

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const url = id => `${SITE}/post.html?id=${encodeURIComponent(id)}`;

// 제목: 저장된 제목, 없으면 본문 첫 큰 제목(h1) — 관리자 화면 articleTitle 과 같은 규칙
function title(a) {
  let t = a.title;
  if (!t) {
    const m = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(a.html || '');
    t = m ? m[1].replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '';
  }
  return String(t || '').replace(/\s+/g, ' ').trim() || '공지 · 블로그';
}

// 올린 날짜: 글의 date(YYYY-MM-DD). 없으면 그 글이 data/articles.json 에 처음 들어간 커밋 날짜.
function date(a) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) return a.date;
  try {
    const out = execFileSync('git', ['log', '--reverse', '--format=%cs', '-S', `"id": "${a.id}"`, '--', 'data/articles.json'], {encoding: 'utf8'});
    const first = out.split('\n')[0].trim();
    if (first) return first;
  } catch (_) {}
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);  // 기록도 없으면 오늘(한국 시간)
}

// RSS 날짜 형식: Sat, 19 Dec 2026 00:00:00 +0900 (한국 시간 자정)
function rfc822(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${DAYS[day.getUTCDay()]}, ${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${y} 00:00:00 +0900`;
}

// 본문: 상대 주소(images/…, post.html?id=…)를 https://zestedu.co.kr/… 로 — 네이버는 RSS 안의 주소가 모두 같은 도메인이길 바란다
function body(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\s(src|href)="(?![a-z][a-z0-9+.-]*:|\/\/|#)([^"]*)"/gi, (_, attr, path) => ` ${attr}="${SITE}/${path.replace(/^\.?\/+/, '')}"`)
    .replace(/]]>/g, ']]]]><![CDATA[>');
}

const list = items.filter(a => a && a.id).map((a, i) => ({a, i, date: date(a)}));

// sitemap.xml — 홈 + 글(관리자 화면 순서)
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  `  <url><loc>${SITE}/</loc></url>\n` +
  list.map(({a}) => `  <url><loc>${esc(url(a.id))}</loc></url>\n`).join('') +
  '</urlset>\n';

// rss.xml — 최근 글 20개, 최근 것부터(같은 날이면 관리자 화면 순서). 본문 전체를 넣으므로 너무 커지지 않게 자른다
// (네이버는 RSS 가 크면 제출을 막을 수 있다고 한다. 예전 글은 sitemap.xml 로 충분하다).
const feed = [...list].sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : x.i - y.i)).slice(0, 20);
const rss = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
  '<channel>\n' +
  '  <title>제스트에듀 ZESTEDU — 공지 · 블로그</title>\n' +
  `  <link>${SITE}/</link>\n` +
  '  <description>최상위권의 클래스, 제스트에듀. 부천 상동역 7번출구 중·고등 영어 전문학원의 공지와 글.</description>\n' +
  '  <language>ko</language>\n' +
  (feed.length ? `  <lastBuildDate>${rfc822(feed[0].date)}</lastBuildDate>\n` : '') +
  `  <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />\n` +
  feed.map(({a, date: d}) =>
    '  <item>\n' +
    `    <title>${esc(title(a))}</title>\n` +
    `    <link>${esc(url(a.id))}</link>\n` +
    `    <guid isPermaLink="true">${esc(url(a.id))}</guid>\n` +
    `    <pubDate>${rfc822(d)}</pubDate>\n` +
    `    <description><![CDATA[${body(a.html)}]]></description>\n` +
    '  </item>\n').join('') +
  '</channel>\n' +
  '</rss>\n';

writeFileSync('sitemap.xml', sitemap);
writeFileSync('rss.xml', rss);
console.log(`sitemap.xml: 주소 ${list.length + 1}개 · rss.xml: 글 ${feed.length}개`);
