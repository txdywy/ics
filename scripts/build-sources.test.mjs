import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {escapeText, foldLine, validateSource, renderSource, loadSources, buildSources} from './build-sources.mjs';
import {parseCalendar, previewEvents, validatePublishedCalendar} from './ical-format.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = () => ({
  slug: 'demo',
  file: 'demo.ics',
  calendar: {name: '示例；日历', description: '说明, 含逗号', prodid: '-//ICS//Demo//ZH'},
  dtstamp: '20261206T000000Z',
  sources: [{url: 'https://example.com/source'}],
  events: [
    {id: 'leap', date: '2000-02-29', summary: '闰日生日', rrule: 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'},
    {id: 'jan', date: '2000-01-05', summary: '一月\n第二行', description: '长描述'.repeat(30), categories: ['A', 'B']},
  ],
});

test('text escaping and folding follow RFC 5545 without splitting characters', () => {
  assert.equal(escapeText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
  const folded = foldLine('DESCRIPTION:' + '喵'.repeat(60));
  for (const line of folded.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.equal(folded.replaceAll('\r\n ', ''), 'DESCRIPTION:' + '喵'.repeat(60));
});

test('source validation names the problem', () => {
  validateSource(base());
  const broken = (change, pattern) => { const s = base(); change(s); assert.throws(() => validateSource(s), pattern); };
  broken((s) => { s.slug = 'Bad Slug'; }, /slug/);
  broken((s) => { s.file = '../x.ics'; }, /file/);
  broken((s) => { s.sources = []; }, /sources/);
  broken((s) => { s.sources = [{url: 'http://example.com'}]; }, /sources/);
  broken((s) => { s.dtstamp = '2026-12-06'; }, /dtstamp/);
  broken((s) => { s.events[1].id = 'leap'; }, /重复/);
  broken((s) => { s.events[0].date = '2001-02-29'; }, /无效日期/);
  broken((s) => { s.events[0].rrule = 'FREQ=DAILY'; }, /每年/);
  broken((s) => { s.events[0].summary = ' '; }, /标题/);
  broken((s) => { s.events[1].once = 'yes'; }, /once/);
  broken((s) => { s.events[0].once = true; }, /一次性/);
});

test('one-off dates render without a yearly rule and show only in their own year', () => {
  const source = base();
  source.events.push({id: 'concert', date: '2027-01-29', summary: '演唱会', once: true});
  const ics = renderSource(source);
  validatePublishedCalendar(ics);
  const block = ics.slice(ics.indexOf('UID:demo-concert@'), ics.indexOf('END:VEVENT', ics.indexOf('UID:demo-concert@')));
  assert.doesNotMatch(block, /RRULE/);
  const dates = previewEvents(parseCalendar(ics), 2026, 2029).filter((e) => e.summary === '演唱会').map((e) => e.date);
  assert.deepEqual(dates, ['2027-01-29']);
});

test('rendered feeds pass publish validation, sort by day and keep leap birthdays every year', () => {
  const ics = renderSource(base());
  validatePublishedCalendar(ics);
  assert.match(ics, /X-WR-CALNAME:示例\\；日历|X-WR-CALNAME:示例；日历/);
  assert.match(ics, /X-WR-CALDESC:说明\\, 含逗号/);
  assert.ok(ics.indexOf('UID:demo-jan@') < ics.indexOf('UID:demo-leap@'));
  const dates = previewEvents(parseCalendar(ics), 2027, 2028).filter((e) => e.summary === '闰日生日').map((e) => e.date);
  assert.deepEqual(dates, ['2027-02-28', '2028-02-29']);
});

test('check mode reports stale feeds and the real data matches the committed feeds', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ics-sources-'));
  try {
    await mkdir(path.join(dir, 'data'));
    await writeFile(path.join(dir, 'data', 'demo.json'), JSON.stringify(base()));
    await assert.rejects(buildSources(dir, {check: true}), /demo\.ics/);
    await buildSources(dir);
    await buildSources(dir, {check: true});
    assert.equal(await readFile(path.join(dir, 'demo.ics'), 'utf8'), renderSource(base()));
  } finally { await rm(dir, {recursive: true, force: true}); }
  assert.ok((await loadSources(root)).length >= 3);
  await buildSources(root, {check: true});
});
