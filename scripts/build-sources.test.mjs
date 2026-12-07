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
    {id: 'leap', date: '2000-02-29', summary: '闰日生日', sources: ['https://example.com/leap'], rrule: 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'},
    {id: 'jan', date: '2000-01-05', summary: '一月\n第二行', description: '长描述'.repeat(30), categories: ['A', 'B'], sources: ['https://example.com/jan']},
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
  source.events.push({id: 'concert', date: '2027-01-29', summary: '演唱会', once: true, sources: ['https://example.com/concert']});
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

test('timed schedule uses UTC while the site retains the venue date, source and revision', () => {
  const source = base();
  const event = {id:'show', date:'2027-03-11', summary:'开演',
    once:true, start:'19:30-06:00', end:'23:00-06:00', sequence:2,
    modifiedAt:'20261207T002915Z', sources:['https://example.com/show']};
  source.events = [event];
  const live = renderSource(source);
  const block = validatePublishedCalendar(live).getFirstSubcomponent('vevent');
  assert.equal(block.getFirstPropertyValue('dtstart').toString(),'2027-03-12T01:30:00Z');
  assert.equal(block.getFirstPropertyValue('dtend').toString(),'2027-03-12T05:00:00Z');
  assert.equal(block.getFirstPropertyValue('last-modified').toString(),'2026-12-07T00:29:15Z');
  assert.equal(block.getFirstPropertyValue('sequence'),2);
  assert.deepEqual(previewEvents(parseCalendar(live),2027), [{
    summary:'开演', date:'2027-03-11', sourceUrl:'https://example.com/show',
    localStart:'2027-03-11T19:30-06:00',localEnd:'2027-03-11T23:00-06:00',
  }]);
  const oldUid=block.getFirstPropertyValue('uid');
  Object.assign(event,{date:'2027-03-12',status:'CANCELLED',sequence:3,modifiedAt:'20261208T002915Z'});
  const cancelled = validatePublishedCalendar(renderSource(source));
  const revision = cancelled.getFirstSubcomponent('vevent');
  assert.equal(revision.getFirstPropertyValue('uid'),oldUid);
  assert.equal(revision.getFirstPropertyValue('status'),'CANCELLED');
  assert.deepEqual(previewEvents(cancelled,2027),[]);
});
test('all-day ranges use an exclusive ICS end and appear on every covered date', () => {
  const source=base();
  source.events=[{id:'festival',date:'2027-12-30',endDate:'2028-01-02',summary:'庆典',
    once:true,sources:['https://example.com/festival']}];
  const text = renderSource(source);
  assert.match(text,/DTEND;VALUE=DATE:20280103/);
  const events=previewEvents(validatePublishedCalendar(text),2028,2028,{includeOneOff:false});
  assert.deepEqual(events.map(v=>v.date),['2028-01-01','2028-01-02']);
  assert.ok(events.every(e=>e.rangeEnd==='2028-01-02'));
});
test('blocks missing sources and malformed schedule changes', () => {
  function reject(change,regex) {
    const source=base();
    source.events=[{id:'show',date:'2027-01-01',summary:'开演',once:true,sources:['https://example.com/show']}];
    change(source.events[0]);
    assert.throws(()=>renderSource(source),regex);
  }
  reject(e=>{delete e.sources},/sources/);
  reject(e=>{e.sources=['https://example.com/坏 链接']},/sources/);
  reject(e=>{e.sources=['https://account@example.com/']},/sources/);
  reject(e=>{e.start='19:00+14:30'},/时间须为/);
  reject(e=>{e.start='19:00+09:00'; e.end='18:00+09:00'},/晚于开始/);
  reject(e=>{e.endDate='2026-12-31'},/endDate/);
  reject(e=>{e.status='CANCELLED'},/取消/);
  reject(e=>{e.sequence=1;e.modifiedAt='20260230T002915Z'},/modifiedAt/);
});
