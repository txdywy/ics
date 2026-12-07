import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  extractCalendarTitle,
  inferCategory,
  parseIcsEvents,
  buildCalendarRecord,
  generateCalendarIndex,
  stampLazyModule,
} from './generate-calendars.mjs';

const chiikawaIcs = `BEGIN:VCALENDAR\nX-WR-CALNAME:Chiikawa 小可爱主题日历\nBEGIN:VEVENT\nSUMMARY:Chiikawa 生日\nDTSTART;VALUE=DATE:20260501\nEND:VEVENT\nEND:VCALENDAR\n`;
const hpIcs = `BEGIN:VCALENDAR\nX-WR-CALNAME:HP Birthdays\nBEGIN:VEVENT\nSUMMARY:Harry Potter Birthday\nDTSTART;VALUE=DATE:20260731\nEND:VEVENT\nEND:VCALENDAR\n`;
const maydayIcs = `BEGIN:VCALENDAR\nX-WR-CALNAME:Mayday Calendar\nBEGIN:VEVENT\nSUMMARY:五月天 演唱会纪念日\nDTSTART;VALUE=DATE:20260520\nEND:VEVENT\nEND:VCALENDAR\n`;

test('extractCalendarTitle prefers X-WR-CALNAME over filename', () => {
  assert.equal(extractCalendarTitle('fallback-name.ics', chiikawaIcs), 'Chiikawa 小可爱主题日历');
});

test('inferCategory classifies cute character calendars', () => {
  assert.deepEqual(inferCategory('Chiikawa小可爱主题日历_中文版_Apple兼容.ics', chiikawaIcs), {
    id: 'cute', label: '角色 / 萌系', emoji: '🌸', colors: ['#ffd6e7', '#fff0b8'],
  });
});

test('inferCategory classifies Harry Potter calendars as fantasy before birthday', () => {
  assert.equal(inferCategory('hp_birthdays_cn_ios_strict.ics', hpIcs).id, 'fantasy');
});

test('inferCategory classifies Mayday calendars as music', () => {
  assert.equal(inferCategory('mayday_ios_icloud_named_calendar.ics', maydayIcs).id, 'music');
});

test('the K-pop and anime calendars get their own categories; the other feeds keep theirs', async () => {
  const { readFile: read } = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  const expected = {
    'blackpink_cn.ics': 'kpop', 'ive_cn.ics': 'kpop', 'aespa_cn.ics': 'kpop', 'le_sserafim_cn.ics': 'kpop', 'illit_cn.ics': 'kpop', 'rescene_cn.ics': 'kpop',
    'apple_cn.ics': 'tech', 'labubu_cn.ics': 'cute', 'duffy_friends_cn.ics': 'cute', 'mickey_friends_cn.ics': 'cute', 'openai_cn.ics': 'tech', 'anthropic_cn.ics': 'tech', 'google_cn.ics': 'tech', 'microsoft_cn.ics': 'tech', 'tesla_cn.ics': 'tech', 'spacex_cn.ics': 'tech',
    'twice_cn.ics': 'kpop', 'babymonster_cn.ics': 'kpop', 'itzy_cn.ics': 'kpop', 'i_dle_cn.ics': 'kpop', 'loona_cn.ics': 'kpop',
    'mayday_ios_icloud_named_calendar.ics': 'music', 'jay_chou_cn.ics': 'music', 'genshin_birthdays_cn.ics': 'game',
    'sanrio_birthdays_cn.ics': 'cute', 'hp_birthdays_cn_ios_strict.ics': 'fantasy', 'Chiikawa小可爱主题日历_中文版_Apple兼容.ics': 'cute',
    'pokemon_cn.ics': 'game', 'zelda_cn.ics': 'game', 'ultraman_cn.ics': 'anime', 'slam_dunk_cn.ics': 'anime',
    'doraemon_cn.ics': 'anime', 'chibi_maruko_cn.ics': 'anime', 'crayon_shinchan_cn.ics': 'anime', 'conan_cn.ics': 'anime', 'saint_seiya_cn.ics': 'anime',
    'transformers_cn.ics': 'fantasy', 'avengers_cn.ics': 'fantasy', 'star_wars_cn.ics': 'fantasy',
  };
  for (const [file, id] of Object.entries(expected)) {
    assert.equal(inferCategory(file, await read(new URL(encodeURIComponent(file), root), 'utf8')).id, id, file);
  }
});

test('parseIcsEvents extracts summary and date from VEVENT blocks', () => {
  assert.deepEqual(parseIcsEvents(maydayIcs), [
    { summary: '五月天 演唱会纪念日', date: '2026-05-20' },
  ]);
});

test('buildCalendarRecord creates stable links and visual data', () => {
  const record = buildCalendarRecord('mayday_ios_icloud_named_calendar.ics', maydayIcs, 'https://example.com/ics/');
  assert.equal(record.fileName, 'mayday_ios_icloud_named_calendar.ics');
  assert.equal(record.url, 'mayday_ios_icloud_named_calendar.ics');
  assert.equal(record.downloadUrl, 'https://example.com/ics/mayday_ios_icloud_named_calendar.ics');
  assert.equal(record.webcalUrl, 'webcal://example.com/ics/mayday_ios_icloud_named_calendar.ics');
  assert.equal(record.eventCount, 1);
  assert.deepEqual(record.dateRange, { start: '2026-05-20', end: '2026-05-20' });
  assert.equal(record.visual.emoji, '🎸');
  assert.equal(record.visual.accent, '#2f6bff');
  assert.equal(record.category.id, 'music');
});

test('calendars without their own look fall back to the category look', () => {
  const ics = 'BEGIN:VCALENDAR\nX-WR-CALNAME:原神角色生日\nX-WR-CALDESC:提瓦特  角色\n 生日\nBEGIN:VEVENT\nSUMMARY:甘雨\nDTSTART;VALUE=DATE:20201202\nEND:VEVENT\nEND:VCALENDAR\n';
  const record = buildCalendarRecord('some_new_game.ics', ics, 'https://example.com/');
  assert.equal(record.category.id, 'game');
  assert.equal(record.visual.emoji, '🎮');
  assert.equal(record.visual.accent, undefined);
  assert.equal(record.description, '提瓦特 角色生日');
});

test('buildCalendarRecord keeps event data compact, with context on the calendar', () => {
  const ics = `BEGIN:VCALENDAR\nX-WR-CALNAME:Test Calendar\nBEGIN:VEVENT\nSUMMARY:First Event\nDTSTART;VALUE=DATE:20260101\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Second Event\nDTSTART;VALUE=DATE:20260102\nEND:VEVENT\nEND:VCALENDAR\n`;
  const record = buildCalendarRecord('test_calendar.ics', ics, 'https://example.com/');
  assert.equal(record.events.length, 2);
  assert.deepEqual(record.events[0], {
    summary: 'First Event',
    date: '2026-01-01',
  });
});

test('buildCalendarRecord projects yearly recurring events into the generated year', () => {
  const ics = `BEGIN:VCALENDAR\nX-WR-CALNAME:Recurring Calendar\nBEGIN:VEVENT\nSUMMARY:Annual Event\nDTSTART;VALUE=DATE:20000425\nRRULE:FREQ=YEARLY\nEND:VEVENT\nEND:VCALENDAR\n`;
  const record = buildCalendarRecord('recurring.ics', ics, 'https://example.com/', '2026-04-30T00:00:00.000Z');
  assert.deepEqual(record.events.map((event) => event.date), ['2026-04-25']);
  assert.equal(record.dateRange.start, '2026-04-25');
  assert.equal(record.previewEvents[0].date, '2026-04-25');
});

test('previewEvents remains capped while events keeps all dated events', () => {
  const events = Array.from({ length: 7 }, (_, index) => `BEGIN:VEVENT\nSUMMARY:Event ${index + 1}\nDTSTART;VALUE=DATE:2026010${index + 1}\nEND:VEVENT`).join('\n');
  const record = buildCalendarRecord('many_events.ics', `BEGIN:VCALENDAR\nX-WR-CALNAME:Many Events\n${events}\nEND:VCALENDAR\n`, 'https://example.com/');
  assert.equal(record.previewEvents.length, 5);
  assert.equal(record.events.length, 7);
  assert.equal(record.events[6].summary, 'Event 7');
});

test('buildCalendarRecord includes raw filename aliases in keywords', () => {
  const chiikawaRecord = buildCalendarRecord('Chiikawa小可爱主题日历_中文版_Apple兼容.ics', chiikawaIcs, 'https://example.com/ics/');
  const hpRecord = buildCalendarRecord('hp_birthdays_cn_ios_strict.ics', hpIcs, 'https://example.com/ics/');

  assert.ok(chiikawaRecord.keywords.includes('Chiikawa'));
  assert.ok(hpRecord.keywords.includes('hp'));
});

test('buildCalendarRecord encodes filenames as URL path segments', () => {
  const record = buildCalendarRecord('concert#1.ics', maydayIcs, 'https://example.com/ics/');
  assert.equal(record.url, 'concert%231.ics');
  assert.equal(record.downloadUrl, 'https://example.com/ics/concert%231.ics');
  assert.equal(record.webcalUrl, 'webcal://example.com/ics/concert%231.ics');
});

test('generateCalendarIndex keeps failed calendar records with parse warnings', async () => {
  // Use unparseable content rather than file permissions: permission tricks
  // do nothing when the tests run as root (as many CI containers do).
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'calendar-index-'));

  try {
    await writeFile(path.join(tempDir, 'valid.ics'), maydayIcs, 'utf8');
    await writeFile(path.join(tempDir, 'broken#1.ics'), 'BEGIN:VCALENDAR\nthis line is broken\nEND:VCALENDAR\n', 'utf8');

    const index = await generateCalendarIndex(tempDir, 'https://example.com/ics/');
    const validRecord = index.calendars.find((calendar) => calendar.fileName === 'valid.ics');
    const brokenRecord = index.calendars.find((calendar) => calendar.fileName === 'broken#1.ics');

    assert.equal(index.totalCalendars, 2);
    assert.equal(validRecord.eventCount, 1);
    assert.equal(brokenRecord.url, 'broken%231.ics');
    assert.equal(brokenRecord.downloadUrl, 'https://example.com/ics/broken%231.ics');
    assert.equal(brokenRecord.webcalUrl, 'webcal://example.com/ics/broken%231.ics');
    assert.equal(brokenRecord.category.id, 'other');
    assert.equal(brokenRecord.eventCount, 0);
    assert.deepEqual(brokenRecord.dateRange, { start: null, end: null });
    assert.deepEqual(brokenRecord.previewEvents, []);
    assert.deepEqual(brokenRecord.keywords, []);
    assert.match(brokenRecord.parseWarning, /invalid line/);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test('lazy modules get a content hash where app.js imports them', () => {
  const source = "// loads ./day-poster.js on demand\nconst DAY_POSTER_MODULE = './day-poster.js';";
  const stamped = stampLazyModule(source, './day-poster.js', 'export const a = 1;');
  assert.match(stamped, /'\.\/day-poster\.js\?v=[0-9a-f]{10}'/);
  assert.notEqual(stamped, stampLazyModule(source, './day-poster.js', 'export const a = 2;'));
  assert.throws(() => stampLazyModule('import x from "./other.js"', './day-poster.js', ''));
});
