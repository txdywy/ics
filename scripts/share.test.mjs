import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { SHARE_CONFIG, shareSlug, pickHighlights, renderSharePage, shareSpecs, checkShareImages, calendarShareSpec, siteShareSpec } from './share.mjs';
import { generateCalendarIndex, DEFAULT_BASE_URL } from './generate-calendars.mjs';

const root = new URL('../', import.meta.url);
const rootPath = root.pathname;

test('every published calendar has a unique, URL-safe share page', async () => {
  const files = (await readdir(root)).filter(f => f.endsWith('.ics'));
  const slugs = files.map(shareSlug);
  assert.ok(slugs.every(Boolean), `missing share slug: ${files.filter(f => !shareSlug(f)).join(', ')}`);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.ok(Object.keys(SHARE_CONFIG).every(f => files.includes(f)), 'share config names a missing calendar');
  assert.equal(shareSlug('unknown.ics'), '');
});

test('highlights keep the configured events, in calendar order, and top up when names change', () => {
  const events = [
    {summary: '🎂 生日', date: '2027-01-18'}, {summary: '🎂 生日', date: '2028-01-18'},
    {summary: '💿 专辑', date: '2027-09-14'}, {summary: '🎬 电影', date: '2027-06-23'},
    {summary: '🎤 首场', date: '2027-05-17'},
  ];
  assert.deepEqual(pickHighlights(events, ['专辑', '生日'], 2), [
    {date: '1月18日', summary: '🎂 生日'}, {date: '9月14日', summary: '💿 专辑'}]);
  assert.equal(pickHighlights(events, ['不存在'], 3).length, 3);
  assert.equal(new Set(pickHighlights(events, [], 4).map(e => e.summary)).size, 4);
});

test('share pages describe their calendar for link previews and escape the text', () => {
  const html = '<title>站点</title><meta name="description" content="d"><meta property="og:title" content="t">' +
    '<meta property="og:description" content="d"><meta property="og:url" content="u"><meta property="og:image" content="i">' +
    '<link rel="canonical" href="c"><body>';
  const page = renderSharePage(html, {title: 'A "<b>" & B', eventCount: 3, visual: {emoji: '⭐'},
    share: {slug: 'demo', url: 'https://ics.hackx64.eu.org/demo.html'}}, 'https://ics.hackx64.eu.org/');
  assert.match(page, /<title>⭐ A "&lt;b&gt;" &amp; B · 一键订阅进手机日历<\/title>/);
  assert.match(page, /og:title" content="⭐ A &quot;&lt;b&gt;&quot; &amp; B/);
  assert.match(page, /og:url" content="https:\/\/ics\.hackx64\.eu\.org\/demo\.html"/);
  assert.match(page, /og:image" content="https:\/\/ics\.hackx64\.eu\.org\/assets\/share\/demo-og\.jpg"/);
  assert.match(page, /<link rel="canonical" href="https:\/\/ics\.hackx64\.eu\.org\/demo\.html">/);
  assert.match(page, /<body data-calendar="demo">/);
  assert.throws(() => renderSharePage('<p>', {title: 'x', share: {slug: 'x', url: 'u'}}, 'b'), /title/);
});

test('the real index page has every tag a share page replaces', async () => {
  const html = await readFile(new URL('index.html', root), 'utf8');
  const index = await generateCalendarIndex(rootPath, DEFAULT_BASE_URL, '2026-12-06T00:00:00Z');
  for (const calendar of index.calendars) assert.ok(renderSharePage(html, calendar, DEFAULT_BASE_URL).includes(calendar.share.url));
});

test('posters and preview images are committed for the site and every calendar', async () => {
  const index = await generateCalendarIndex(rootPath, DEFAULT_BASE_URL, '2026-12-06T00:00:00Z');
  const specs = shareSpecs(index, DEFAULT_BASE_URL);
  assert.equal(specs.length, index.calendars.length + 1);
  const {missing, stale} = await checkShareImages(rootPath, specs);
  assert.deepEqual(missing, []);
  if (stale.length) console.warn(`share images out of date: ${stale.join(', ')}`);
  const genshin = calendarShareSpec(index.calendars.find(c => c.share.slug === 'genshin'));
  assert.equal(genshin.highlights.length, 5);
  assert.ok(genshin.highlights.some(h => h.summary.includes('派蒙')));
  // Highlights and hashes do not depend on the year the index is built in.
  const later = await generateCalendarIndex(rootPath, DEFAULT_BASE_URL, '2027-03-01T00:00:00Z');
  assert.deepEqual(shareSpecs(later, DEFAULT_BASE_URL).map(s => s.hash), specs.map(s => s.hash));
});

test('posters carry each calendar’s own mascot drawing and a speech line', async () => {
  const index = await generateCalendarIndex(rootPath, DEFAULT_BASE_URL, '2026-12-06T00:00:00Z');
  for (const spec of shareSpecs(index, DEFAULT_BASE_URL)) {
    assert.ok(spec.mascots[spec.mascot]?.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), spec.slug);
    assert.ok(spec.mascotLine.length > 0 && spec.mascotLine.length <= 14, spec.slug);
    assert.equal(typeof spec.design, 'number');
  }
  const site = shareSpecs(index, DEFAULT_BASE_URL)[0];
  for (const row of site.highlights) assert.ok(site.mascots[row.mascot], row.summary);
});

test('the site poster counts every calendar and folds the rest into one row', () => {
  const calendars = Array.from({length: 9}, (_, i) => ({title: `日历${i}`, eventCount: i + 1, visual: {emoji: '⭐', mascot: 'star'}}));
  const spec = siteShareSpec({calendars, totalEvents: 45}, 'https://example.com/');
  assert.equal(spec.calendarCount, 9);
  assert.equal(spec.highlights.length, 6);
  assert.deepEqual(spec.highlights.slice(0, 5).map(row => row.summary), calendars.slice(0, 5).map(c => `⭐ ${c.title}`));
  assert.equal(spec.highlights[5].date, '+4 份');
  const few = siteShareSpec({calendars: calendars.slice(0, 3), totalEvents: 6}, 'https://example.com/');
  assert.equal(few.highlights.length, 3);
});

test('share description distinguishes one-off dates from repeating anniversaries', async () => {
  const {shareDescription} = await import('./share.mjs');
  assert.match(shareDescription({title:'示例',eventCount:38,oneOffCount:21}), /含 21 个一次性日程/);
  assert.doesNotMatch(shareDescription({title:'示例',eventCount:38,oneOffCount:21}), /每年自动循环/);
});

test('every configured poster highlight still names an event in its calendar', async () => {
  const index = await generateCalendarIndex(rootPath);
  const missing = index.calendars.flatMap(c => (SHARE_CONFIG[c.fileName]?.highlights ?? [])
    .filter(name => !c.events.some(e => e.summary.includes(name))).map(name => `${c.fileName}: ${name}`));
  assert.deepEqual(missing, []);
});
