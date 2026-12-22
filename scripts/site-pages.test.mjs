import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {generateCalendarIndex} from './generate-calendars.mjs';
import {lastModified, renderDirectory, renderRobots, renderSitemap, renderStructuredData} from './site-pages.mjs';

const base = 'https://ics.hackx64.eu.org/';

test('directory, sitemap and structured data list every calendar page once', async () => {
  const index = await generateCalendarIndex(process.cwd(), base);
  const directory = renderDirectory(index);
  const sitemap = renderSitemap(index, base, {'zelda_cn.ics': '2026-12-21'});
  const data = renderStructuredData(index, base);
  assert.equal(directory.match(/<li>/g).length, index.totalCalendars);
  assert.equal(sitemap.match(/<url>/g).length, index.totalCalendars + 1);
  assert.equal(data.mainEntity.itemListElement.length, index.totalCalendars);
  assert.match(sitemap, /<loc>https:\/\/ics\.hackx64\.eu\.org\/<\/loc><lastmod>2026-12-21</);
  assert.match(sitemap, /zelda\.html<\/loc><lastmod>2026-12-21</);
  for (const {share} of index.calendars) {
    assert.ok(directory.includes(`href="${share.page}"`));
    assert.ok(sitemap.includes(`<loc>${share.url}</loc>`));
  }
  assert.match(renderRobots(base), /Sitemap: https:\/\/ics\.hackx64\.eu\.org\/sitemap\.xml/);
});

test('titles are escaped and lastmod is the newest stamp in the feed', () => {
  const calendar = {title: 'A & <B>', category: {id: 'x'}, share: {page: 'a.html', url: `${base}a.html`}};
  const html = renderDirectory({categories: [{id: 'x', emoji: '🎵', label: 'X'}, {id: 'empty', emoji: '', label: '空'}], calendars: [calendar]});
  assert.match(html, /A &amp; &lt;B&gt;/);
  assert.doesNotMatch(html, /空/);
  assert.equal(lastModified('DTSTAMP:20261206T000000Z\r\nLAST-MODIFIED:20261221T010000Z\r\nDTSTART:20300101T000000Z'), '2026-12-21');
});

test('the manifest offers PNG icons at the sizes Android asks for', async () => {
  const {icons} = JSON.parse(await readFile('manifest.webmanifest', 'utf8'));
  const png = icons.filter(icon => icon.type === 'image/png');
  assert.deepEqual(png.map(icon => `${icon.sizes} ${icon.purpose}`), ['192x192 any', '512x512 any', '512x512 maskable']);
  for (const {src, sizes} of png) {
    const file = await readFile(src);
    assert.equal(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, sizes);
  }
});
