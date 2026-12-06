import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir, writeFile, mkdtemp, rm, cp} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {editableCopy, parseCalendar, previewEvents, validatePublishedCalendar, countCalendarAlarms} from './ical-format.mjs';
import {buildSite, generateCalendarIndex} from './generate-calendars.mjs';

const root = new URL('../',import.meta.url);
const fixture = (...events) => ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ICS//TEST//EN',...events.flatMap(lines=>['BEGIN:VEVENT',...lines,'END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
const dated = (uid,date,extra=[]) => ['UID:'+uid,'DTSTAMP:20261206T000000Z','DTSTART;VALUE=DATE:'+date,'SUMMARY:'+uid,...extra];
const eventsOf = (s) => parseCalendar(s).getAllSubcomponents('vevent').map(x=>x.toJSON());

test('all three editable copies preserve event identities, alarms, dates and recurrence', async () => {
  const files = (await readdir(root)).filter(f=>f.endsWith('.ics'));
  assert.equal(files.length,3);
  let count = 0;
  for (const file of files) {
    const raw = await readFile(new URL(encodeURIComponent(file),root),'utf8');
    const copy = editableCopy(raw);
    validatePublishedCalendar(raw);
    validatePublishedCalendar(copy);
    assert.deepEqual(eventsOf(copy),eventsOf(raw));
    count += eventsOf(copy).length;
    assert.ok(copy.endsWith('END:VCALENDAR\r\n'));
    assert.ok(copy.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
    assert.doesNotMatch(copy,/^METHOD:|^X-WR-RELCALID:|^X-PUBLISHED-TTL:/m);
  }
  assert.equal(count,79);
});

test('recurrence respects start year, leap day, exclusions, cancellations, count and moved dates', () => {
  const calendar = parseCalendar(fixture(
    dated('annual','20260228',['RRULE:FREQ=YEARLY;COUNT=5','EXDATE;VALUE=DATE:20270228']),
    dated('leap','20240229',['RRULE:FREQ=YEARLY','RDATE;VALUE=DATE:20270301']),
    dated('moved','20260202',['RRULE:FREQ=YEARLY']),
    dated('moved','20270305',['RECURRENCE-ID;VALUE=DATE:20270202']),
    dated('moved','20280202',['RECURRENCE-ID;VALUE=DATE:20280202','STATUS:CANCELLED']),
    dated('cancelled','20270101',['STATUS:CANCELLED']),
  ));
  const get = (from,to) => previewEvents(calendar,from,to).map(x=>x.summary+' '+x.date);
  assert.deepEqual(get(2025,2025),[]);
  assert.deepEqual(get(2027,2028),['leap 2027-03-01','moved 2027-03-05','annual 2028-02-28','leap 2028-02-29']);
  assert.ok(!get(2031,2032).some(x=>x.startsWith('annual')));
});

test('one-time events remain at original dates and future recurrence previews roll across New Year', async () => {
  const data = await generateCalendarIndex(fileURLToPath(root),undefined,'2027-01-01T00:00:00Z');
  assert.deepEqual(data.previewYears,{start:2026,end:2030});
  assert.equal(data.totalEvents,79);
  assert.ok(data.calendars.every(c=>c.events.some(e=>e.date.startsWith('2027-'))));
  const once = parseCalendar(fixture(dated('once','20230101')));
  assert.deepEqual(previewEvents(once,2027,2028),[{summary:'once',date:'2023-01-01'}]);
});

test('build publishes unchanged feeds and cleanly prunes obsolete downloads on rebuild', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(),'ics-build-'));
  try {
    for (const name of ['index.html','favicon.svg','CNAME','assets']) await cp(new URL(name,root),path.join(dir,name),{recursive:true});
    const file = path.join(dir,'example.ics');
    const raw = fixture(dated('original','20270101',['RRULE:FREQ=YEARLY']));
    await writeFile(file,raw);
    const dist = path.join(dir,'dist');
    await buildSite(dir,dist);
    assert.equal(await readFile(path.join(dist,'example.ics'),'utf8'),raw);
    assert.ok((await readdir(path.join(dist,'import'))).includes('example.ics'));
    assert.deepEqual(await readdir(path.join(dist,'import-quiet')),[]);
    await rm(file);
    await buildSite(dir,dist);
    assert.deepEqual(await readdir(path.join(dist,'import')),[]);
    assert.ok(!(await readdir(dist)).includes('example.ics'));
    assert.ok(!(await readdir(path.join(dist,'assets'))).includes('app.test.mjs'));
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('quiet import removes only the 24 Chiikawa alarms; all identifiers and recurrence are stable', async () => {
  const files = (await readdir(root)).filter(f=>f.endsWith('.ics'));
  const feed = files.find(f=>f.startsWith('Chiikawa'));
  const raw = await readFile(new URL(encodeURIComponent(feed),root),'utf8');
  const normal = validatePublishedCalendar(editableCopy(raw));
  const quiet = validatePublishedCalendar(editableCopy(raw,{quiet:true}));
  assert.equal(countCalendarAlarms(normal),24);
  assert.equal(countCalendarAlarms(quiet),0);
  for (const event of normal.getAllSubcomponents('vevent')) event.removeAllSubcomponents('valarm');
  assert.deepEqual(quiet.toJSON(),normal.toJSON());
});

test('publish validation rejects scheduling methods, bad timestamps, duplicate IDs, reversed days and incomplete reminders', () => {
  const good = fixture(dated('demo','20270110',['DTEND;VALUE=DATE:20270111']));
  validatePublishedCalendar(good);
  assert.throws(()=>validatePublishedCalendar(good.replace('VERSION:2.0','VERSION:2.0\r\nMETHOD:PUBLISH')),/METHOD/);
  assert.throws(()=>validatePublishedCalendar(good.replace('T000000Z','T000000')),/UTC DTSTAMP/);
  assert.throws(()=>validatePublishedCalendar(fixture(dated('demo','20270110'),dated('demo','20270111'))),/重复/);
  assert.throws(()=>validatePublishedCalendar(good.replace('DTEND;VALUE=DATE:20270111','DTEND;VALUE=DATE:20270109')),/DTEND/);
  assert.throws(()=>validatePublishedCalendar(fixture(dated('demo','20270110',['BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-P1D','END:VALARM']))),/提醒/);
  assert.throws(()=>validatePublishedCalendar(good.replace('DTSTART;VALUE=DATE:20270110','DTSTART;VALUE=DATE:20270230')),/无效日期/);
  assert.throws(()=>validatePublishedCalendar(good.replaceAll('\r\n','\n')),/CRLF/);
  assert.throws(()=>validatePublishedCalendar('\uFEFF'+good),/BOM/);
  assert.throws(()=>validatePublishedCalendar(good.replace('SUMMARY:demo','SUMMARY:'+('喵'.repeat(80)))),/折行/);
});
