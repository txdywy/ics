// The parts of the site meant for crawlers, link lists and visitors without
// JavaScript: a plain directory of every calendar page, sitemap, robots.txt
// and structured data. All of them follow the calendar index.
import { shareDescription } from './share.mjs';

const escapeHtml = value => String(value).replace(/[&<>"]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[char]);

const withPages = index => index.calendars.filter(calendar => calendar.share);

// Grouped by category, in the order the filters use.
export function renderDirectory(index) {
  const pages = withPages(index);
  const groups = index.categories
    .map(category => ({category, calendars: pages.filter(calendar => calendar.category.id === category.id)}))
    .filter(({calendars}) => calendars.length);
  return `<details class="site-directory">
      <summary>日历目录 · 共 ${pages.length} 份</summary>
      ${groups.map(({category, calendars}) => `<section>
        <h2>${escapeHtml(`${category.emoji} ${category.label}`)}</h2>
        <ul>${calendars.map(calendar => `<li><a href="${escapeHtml(calendar.share.page)}">${escapeHtml(calendar.title)}</a></li>`).join('')}</ul>
      </section>`).join('\n      ')}
    </details>`;
}

export function renderStructuredData(index, baseUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'ICS Calendar Shelf',
    alternateName: '日历收藏架',
    url: baseUrl,
    inLanguage: 'zh-CN',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: withPages(index).length,
      itemListElement: withPages(index).map((calendar, i) => ({
        '@type': 'ListItem', position: i + 1, name: calendar.title, url: calendar.share.url, description: shareDescription(calendar),
      })),
    },
  };
}

// lastmod is the newest DTSTAMP in a feed: the day its content last changed,
// not the day of a build.
export function lastModified(source) {
  const stamps = [...source.matchAll(/^(?:DTSTAMP|LAST-MODIFIED):(\d{4})(\d{2})(\d{2})T/gm)].map(([, y, m, d]) => `${y}-${m}-${d}`);
  return stamps.sort().at(-1) ?? '';
}

export function renderSitemap(index, baseUrl, modified = {}) {
  const newest = Object.values(modified).sort().at(-1) ?? '';
  const entries = [[baseUrl, newest], ...withPages(index).map(calendar => [calendar.share.url, modified[calendar.fileName] ?? ''])];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(([url, day]) => `  <url><loc>${escapeHtml(url)}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

export function renderRobots(baseUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}sitemap.xml\n`;
}
