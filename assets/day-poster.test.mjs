import test from 'node:test';
import assert from 'node:assert/strict';
import {qrMatrix, lunarLabel, festivalOf, splitEmoji, almanac, planDayPoster, wrapText, dayFacts, MAX_ROWS, mix} from './day-poster.js';

// Matrices made by the Python qrcode library (error correction M) with the
// same mask, so the encoder is checked bit for bit against a reference.
const REFERENCE = {"https://ics.hackx64.eu.org/#d=2026-12-07|3": ["11111110101110100111001111111", "10000010110101101010001000001", "10111010000111001001101011101", "10111010101011011100101011101", "10111010000111110001001011101", "10000010000111100111101000001", "11111110101010101010101111111", "00000000110100001110000000000", "10110111001000011111001001011", "01001101100100100001111110001", "10100011011000100000101110110", "01010001111101010000101110001", "11001110110011011101000001100", "00100101000110010101101100111", "00100110011000101111001110111", "10111000001010100000100010010", "00110011110110101000010011010", "01011001111100011100000101110", "10010010000011110100010100100", "00010000101111100111011100100", "01011011100011100101111111100", "00000000101010000011100011111", "11111110110110100001101011010", "10000010110001111011100011001", "10111010000110011100111110111", "10111010110010010100110111001", "10111010100011100011100100101", "10000010010010011011111111010", "11111110101001011001111110010"], "hello|5": ["111111100011001111111", "100000101001101000001", "101110101011101011101", "101110101100101011101", "101110100010101011101", "100000100101001000001", "111111101010101111111", "000000001110000000000", "100000101011011001110", "110100011101110111100", "011010100000101101110", "000111010101111101100", "001111100111111111010", "000000001010100001001", "111111100101010010110", "100000100100001001111", "101110100101010010010", "101110100001111001000", "101110100011110111111", "100000100001111111100", "111111101000100010010"], "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx|6": ["11111110110011110100000000000000001111111", "10000010101000001011100011100011101000001", "10111010111100100001011011011011001011101", "10111010011100011011010101010101001011101", "10111010110010111001001001001001001011101", "10000010001100000110001110001110001000001", "11111110101010101010101010101010101111111", "00000000011101111011100011100011100000000", "10011111101100100100100100100100110010111", "11000101110010011101010101010101010110010", "00010111100001010110110110110110111110100", "01110101101100110110001110001110001101001", "11001010010010001000100000000000001000010", "10001000111111100101011100011100011111011", "10110110001110110010011011011011010011001", "10010101001000001011001010101010101001101", "00000011011001000001001001001001000001011", "00111000000100001001110001110001110010110", "10101011101010001001111111111111110111101", "01111001101111010111100011100011100000100", "01110111100001111000111100100100101100110", "00001001011000001111011101010101010110010", "11100010010010000110110110110110111110100", "00010101101010111110001110001110001101001", "01010011000101010000000000000000001000001", "01000000100110001100011100011100011111011", "10100010111001111011011011011011010011001", "00001100110100001010101010101010101001101", "00011010011001110001001001001001000001011", "11100101000111110000010001110001110010110", "11000110011001001111011111111111110111101", "11000101111011010011100011100011100000100", "11111011110110000101100100100100111110110", "00000000100101011001010101010101100010010", "11111110110110101110101110110111101010100", "10000010100100110100011110001111100011001", "10111010111111100110010000000001111110010", "10111010101100010100010100011101110101001", "10111010010011100001011011011011100111001", "10000010001001010010101010101011000011101", "11111110101111001101001001001001110101000"]};

test('QR encoder matches a reference encoder bit for bit', () => {
  for (const [key, rows] of Object.entries(REFERENCE)) {
    const cut = key.lastIndexOf('|');
    const matrix = qrMatrix(key.slice(0, cut), Number(key.slice(cut + 1)));
    assert.deepEqual(matrix.map(row => row.map(Number).join('')), rows, key.slice(0, 30));
  }
});

test('QR encoder picks a mask itself and keeps the finder patterns', () => {
  const matrix = qrMatrix('https://ics.hackx64.eu.org/#d=2026-03-14');
  assert.equal(matrix.length, 29);
  const finder = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
  assert.deepEqual(matrix.slice(0, 7).map(row => row.slice(0, 7).map(Number).join('')), finder);
  assert.throws(() => qrMatrix('x'.repeat(400)));
});

test('lunar dates and festivals', () => {
  assert.equal(lunarLabel('2026-12-07'), '农历十月廿九');
  assert.equal(lunarLabel('2026-09-25'), '农历八月十五');
  assert.equal(lunarLabel('2026-12-14'), '农历冬月初六');
  assert.equal(festivalOf('2026-09-25'), '🥮 中秋节');
  assert.equal(festivalOf('2026-02-17'), '🧧 春节');
  assert.equal(festivalOf('2026-12-25'), '🎄 圣诞节');
  assert.equal(festivalOf('2026-12-07'), '');
  // ICU starts 2027's 正月 a day late; the official 春节 is 2027-02-06.
  assert.equal(lunarLabel('2027-02-06'), '农历正月初一');
  assert.equal(lunarLabel('2027-02-20'), '农历正月十五');
  assert.equal(lunarLabel('2027-03-07'), '农历正月三十');
  assert.equal(lunarLabel('2027-03-08'), '农历二月初一');
  assert.equal(festivalOf('2027-02-06'), '🧧 春节');
  assert.equal(festivalOf('2027-02-20'), '🏮 元宵节');
  assert.equal(festivalOf('2027-02-05'), '🧨 除夕');
  assert.equal(festivalOf('2026-02-16'), '🧨 除夕');
  assert.equal(festivalOf('2027-02-07'), '');
  // Month starts from the Hong Kong Observatory tables, leap month included.
  for (const [date, month] of [['2028-01-26', '正月'], ['2028-05-24', '五月'], ['2028-06-23', '闰五月'], ['2028-07-22', '六月'],
    ['2028-12-16', '冬月'], ['2030-01-04', '腊月'], ['2030-02-03', '正月'], ['2030-03-04', '二月'], ['2030-12-25', '腊月']]) {
    assert.equal(lunarLabel(date), `农历${month}初一`, date);
  }
  assert.equal(festivalOf('2030-02-02'), '🧨 除夕');
  assert.equal(festivalOf('2026-12-22'), '🥟 冬至');
  assert.equal(festivalOf('2027-04-05'), '🌿 清明');
  assert.equal(festivalOf('2028-04-04'), '🌿 清明');
});

test('day facts count the days of the year', () => {
  const facts = dayFacts('2026-12-07');
  assert.equal(facts.weekday, '星期一');
  assert.equal(facts.dayOfYear, 341);
  assert.equal(facts.daysLeft, 24);
  assert.equal(facts.enMonth, 'DEC');
});

test('a leading emoji is split from the title', () => {
  assert.deepEqual(splitEmoji('🎬 《鲁邦三世VS名侦探柯南》上映'), {emoji: '🎬', title: '《鲁邦三世VS名侦探柯南》上映'});
  assert.deepEqual(splitEmoji('👩‍🚀 首次太空行走'), {emoji: '👩‍🚀', title: '首次太空行走'});
  assert.deepEqual(splitEmoji('没有表情'), {emoji: '', title: '没有表情'});
});

test('the almanac follows the day\'s calendars', () => {
  const result = almanac([{summary: '🎂 琴生日', category: {id: 'game'}}, {summary: '新歌', category: {id: 'music'}}], '2026-03-14');
  assert.deepEqual(result.good, ['唱生日歌', '开一局游戏', '单曲循环']);
  assert.ok(result.avoid);
  assert.equal(almanac([], '2026-12-14').avoid, '内耗');
});

const event = (calendarId, summary, extra = {}) => ({calendarId, calendarTitle: `${calendarId} 纪念日`, summary, visual: {colors: ['#ffe3ec'], accent: '#c7486c'}, ...extra});

test('the plan puts favourites first, caps the rows and links to the day', () => {
  const events = Array.from({length: 9}, (_, i) => event(`c${i}`, `✨ 事件 ${i}`));
  const plan = planDayPoster({dateKey: '2026-03-14', todayKey: '2026-03-14', events, favorites: new Set(['c7']), siteUrl: 'https://ics.hackx64.eu.org/#c=x',
    anniversary: e => e.calendarId === 'c0' ? {label: '10 周年', milestone: true} : null});
  assert.equal(plan.rows.length, MAX_ROWS);
  assert.equal(plan.rows[0].calendar, 'c7 纪念日');
  assert.equal(plan.rows[0].favorite, true);
  assert.equal(plan.favoriteCount, 1);
  assert.deepEqual(plan.more, {count: 3, names: ['c5 纪念日', 'c6 纪念日', 'c8 纪念日']});
  assert.equal(plan.rows[1].badge.text, '🎉 10 周年');
  assert.equal(plan.url, 'https://ics.hackx64.eu.org/#d=2026-03-14');
  assert.equal(plan.label, '今天');
  assert.equal(plan.count, 9);
});

test('an empty day shows what comes next', () => {
  const plan = planDayPoster({dateKey: '2026-12-14', todayKey: '2026-12-07', events: [],
    upcoming: [event('a', '🎬 上映', {daysAway: 1}), event('b', '🎂 生日', {daysAway: 3})], siteUrl: 'https://x.test/'});
  assert.equal(plan.rows.length, 0);
  assert.equal(plan.label, '12月14日');
  assert.deepEqual(plan.upcoming.map(item => [item.emoji, item.daysAway]), [['🎬', 1], ['🎂', 3]]);
  assert.deepEqual(plan.mascots, ['pagey']);
});

test('text wraps by character and ends with an ellipsis', () => {
  const measure = text => [...text].length * 10;
  assert.deepEqual(wrapText(measure, '一二三四五六七八九十', 50, 3), ['一二三四五', '六七八九十']);
  assert.deepEqual(wrapText(measure, '一二三四五六七八九十十一', 50, 2), ['一二三四五', '六七八九…']);
  assert.deepEqual(wrapText(measure, 'ab Model', 60, 2), ['ab', 'Model']);
});

test('colour mixing', () => {
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
});
