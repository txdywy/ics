import test from 'node:test';
import assert from 'node:assert/strict';
import { agendaEvents, eventTiming, favoritesLink, groupEventsByDate, sharedFavorites, visitorTime } from './app.js';
import { bundleFeed, reminderFeed } from './calendar-merge.js';
import { validatePublishedCalendar, countCalendarAlarms } from '../scripts/ical-format.mjs';

test('a show’s start is given on the visitor’s own clock, across midnight and time zones', () => {
  assert.deepEqual(visitorTime('2027-03-11T19:30-06:00', 'Asia/Shanghai'), {date: '2027-03-12', time: '09:30'});
  assert.deepEqual(visitorTime('2026-12-31T20:50+09:00', 'Asia/Shanghai'), {date: '2026-12-31', time: '19:50'});
  assert.equal(visitorTime('2027-01-08T20:00+08:00', 'Asia/Shanghai'), null);
  assert.equal(visitorTime('nonsense', 'Asia/Shanghai'), null);
  assert.equal(visitorTime(undefined, 'Asia/Shanghai'), null);
  assert.equal(eventTiming({localStart: '2027-01-08T20:00+08:00'}, 'Asia/Shanghai'), '20:00');
  assert.equal(eventTiming({localStart: '2026-12-31T20:50+09:00'}, 'Asia/Shanghai'), '当地\u00a020:50 · 你这里\u00a019:50');
  assert.equal(eventTiming({localStart: '2027-03-11T19:30-06:00', localEnd: '2027-03-11T23:00-06:00'}, 'Asia/Shanghai'), '当地\u00a019:30–23:00 · 你这里\u00a03月12日 09:30');
  assert.equal(eventTiming({rangeStart: '2027-01-14', rangeEnd: '2027-03-31'}), '2027-01-14 至 2027-03-31');
  assert.equal(eventTiming({}), '');
});

test('the agenda lists each announced date once, from today on', () => {
  const grouped = groupEventsByDate([{id: 'a', title: 'A', events: [
    {summary: '过去的场次', date: '2026-12-01', oneOff: true},
    {summary: '展览', date: '2026-12-20', rangeStart: '2026-12-20', rangeEnd: '2026-12-24', oneOff: true},
    {summary: '展览', date: '2026-12-23', rangeStart: '2026-12-20', rangeEnd: '2026-12-24', oneOff: true},
    {summary: '展览', date: '2026-12-24', rangeStart: '2026-12-20', rangeEnd: '2026-12-24', oneOff: true},
    {summary: '生日', date: '2026-12-25'},
    {summary: '演唱会', date: '2027-01-08', oneOff: true},
  ]}]);
  assert.deepEqual(agendaEvents(grouped, '2026-12-23').map(e => [e.date, e.summary]), [['2026-12-23', '展览'], ['2027-01-08', '演唱会']]);
});

test('a favourites link carries stars to another browser and ignores anything unknown', () => {
  const calendars = [{id: 'x', share: {slug: 'jay-chou'}}, {id: 'y', share: {slug: 'ive'}}, {id: 'z'}];
  assert.equal(favoritesLink(calendars, 'https://example.com/#old'), 'https://example.com/#f=jay-chou,ive');
  assert.equal(favoritesLink([{id: 'z'}], 'https://example.com/'), '');
  assert.equal(favoritesLink(calendars, 'javascript:alert(1)'), '');
  assert.deepEqual(sharedFavorites('#f=ive,jay-chou,ive,gone', calendars).map(c => c.id), ['y', 'x']);
  assert.deepEqual(sharedFavorites('#f=ive%2Cjay-chou', calendars).map(c => c.id), ['y', 'x']);
  for (const hash of ['', '#f=', '#f=<b>', '#d=2026-12-31', '#f=ive,,']) assert.deepEqual(sharedFavorites(hash, calendars), []);
});

test('favourites pack into one valid import file without subscription hints', () => {
  const source = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:x', 'BEGIN:VEVENT', 'UID:a', 'DTSTAMP:20261222T000000Z', 'DTSTART;VALUE=DATE:20270101',
    'SUMMARY:🎂 生日', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  const pack = bundleFeed({name: '我的收藏', description: 'IVE 纪念日。', feed: false}, [{title: 'IVE 纪念日', source}]);
  const parsed = validatePublishedCalendar(pack);
  assert.doesNotMatch(pack, /REFRESH-INTERVAL|X-PUBLISHED-TTL/);
  assert.equal(parsed.getFirstSubcomponent('vevent').getFirstPropertyValue('summary'), '🎂 生日 · IVE');
  assert.equal(countCalendarAlarms(parsed), 0);
  assert.equal(countCalendarAlarms(validatePublishedCalendar(reminderFeed(pack))), 1);
});
