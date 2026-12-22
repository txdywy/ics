import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import test from 'node:test';
import {eventBlocks, eventNotes, reminderFeed, singleEvent} from './event-copies.mjs';
import {countCalendarAlarms, parseCalendar, validatePublishedCalendar} from './ical-format.mjs';

const feeds = async () => Promise.all((await readdir('.')).filter(f => f.endsWith('.ics')).map(async f => [f, await readFile(f, 'utf8')]));
const lines = (...all) => all.flat().join('\r\n') + '\r\n';
const event = (uid, extra) => ['BEGIN:VEVENT', `UID:${uid}`, 'DTSTAMP:20261222T000000Z', ...extra, 'END:VEVENT'];

test('every published event can be added on its own, with its identity and rule untouched', async () => {
  for (const [file, source] of await feeds()) {
    const originals = parseCalendar(source).getAllSubcomponents('vevent');
    const blocks = eventBlocks(source);
    assert.equal(blocks.length, originals.length, file);
    blocks.forEach((block, i) => {
      const [copy, ...rest] = validatePublishedCalendar(singleEvent(block)).getAllSubcomponents('vevent');
      assert.equal(rest.length, 0);
      for (const name of ['uid', 'summary', 'description', 'dtstart', 'dtend', 'rrule', 'url', 'x-ics-local-start']) {
        assert.equal(String(copy.getFirstPropertyValue(name)), String(originals[i].getFirstPropertyValue(name)), `${file} ${name}`);
      }
    });
  }
});

test('reminder feeds carry one alarm per event and no other change', async () => {
  for (const [file, source] of await feeds()) {
    const calendar = validatePublishedCalendar(reminderFeed(source));
    const events = calendar.getAllSubcomponents('vevent');
    assert.equal(countCalendarAlarms(calendar), events.length, file);
    const strip = text => text.replace(/BEGIN:VALARM\r\n[\s\S]*?END:VALARM\r\n/g, '');
    assert.equal(strip(reminderFeed(source)), strip(source), file);
  }
});

test('no reminder rings at midnight', async () => {
  const text = reminderFeed(lines('BEGIN:VCALENDAR',
    event('day', ['DTSTART;VALUE=DATE:20270101', 'SUMMARY:全天\\, 事件']),
    event('hour', ['DTSTART:20270101T100000Z', 'SUMMARY:演出']), 'END:VCALENDAR'));
  assert.deepEqual(text.match(/TRIGGER:.*/g), ['TRIGGER:-PT15H', 'TRIGGER:-P1D']);
  assert.match(text, /ACTION:DISPLAY\r\nDESCRIPTION:全天\\, 事件\r\n/);
  for (const [file, source] of await feeds()) {
    for (const block of eventBlocks(source)) {
      if (/^DTSTART;VALUE=DATE:/m.test(block)) assert.doesNotMatch(block, /^TRIGGER:-P\d+D\r$/m, file);
    }
  }
});

test('notes tell each event’s story by title, and titles stay unique within a calendar', async () => {
  for (const [file, source] of await feeds()) {
    const notes = eventNotes(source);
    for (const [title, [story, url, id]] of Object.entries(notes)) {
      assert.ok(story, `${file}「${title}」没有说明`);
      assert.match(id, /^[0-9a-f]{8}$/);
      if (url) assert.match(url, /^https:\/\//);
    }
  }
  const special = lines('BEGIN:VCALENDAR',
    event('leap', ['DTSTART;VALUE=DATE:20240229', 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1', 'SUMMARY:闰日', 'DESCRIPTION:一\\n二']),
    event('off', ['DTSTART;VALUE=DATE:20270101', 'STATUS:CANCELLED', 'SUMMARY:取消']), 'END:VCALENDAR');
  assert.deepEqual(Object.keys(eventNotes(special)), ['闰日']);
  assert.deepEqual([eventNotes(special)['闰日'][0], eventNotes(special)['闰日'][3]], ['一\n二', 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1']);
  const twice = event('a', ['SUMMARY:同名']);
  assert.throws(() => eventNotes(lines(twice, twice)), /同名/);
});
