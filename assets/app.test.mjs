import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCalendars, sortCalendars, createSubscriptionUrl, sanitizeDownloadUrl, sanitizeSubscriptionUrl, sanitizeCopyUrl, buildMonthGrid, groupEventsByDate, getYearOptions, toDateKey, createGoogleCalendarUrl, formatDayLabel, upcomingAcrossCalendars, upcomingEvents, formatEventDate, daysBetween, relativeDayLabel, anniversaryOf, dayShareDetails, sharedDayKey, dayPosterEvents, mascotMarkup, todayCardSummary } from './app.js';

const calendars = [
  { title: 'Chiikawa 小可爱主题日历', category: { id: 'cute', label: '角色 / 萌系' }, eventCount: 3, keywords: ['Chiikawa', '生日'], previewEvents: [{ summary: 'Chiikawa 生日', date: '2026-05-01' }], dateRange: { start: '2026-05-01', end: '2026-06-01' }, downloadUrl: 'https://example.com/Chiikawa.ics' },
  { title: 'Mayday Calendar', category: { id: 'music', label: '音乐 / 演出' }, eventCount: 9, keywords: ['五月天', '摇滚乐队'], previewEvents: [{ summary: '蓝色信号纪念日', date: '2026-05-20' }], dateRange: { start: '2026-05-20', end: '2026-12-31' }, downloadUrl: 'https://example.com/mayday.ics' },
];

test('filterCalendars filters by category', () => {
  assert.equal(filterCalendars(calendars, { category: 'music', query: '' })[0].title, 'Mayday Calendar');
});

test('filterCalendars searches titles, keywords, and event summaries', () => {
  assert.equal(filterCalendars(calendars, { category: 'all', query: '小可爱' })[0].title, 'Chiikawa 小可爱主题日历');
  assert.equal(filterCalendars(calendars, { category: 'all', query: '摇滚乐队' })[0].title, 'Mayday Calendar');
  assert.equal(filterCalendars(calendars, { category: 'all', query: '蓝色信号' })[0].title, 'Mayday Calendar');
});

test('sortCalendars sorts by event count descending', () => {
  assert.equal(sortCalendars(calendars, 'eventCount')[0].title, 'Mayday Calendar');
});

test('sanitizeDownloadUrl allows safe .ics download links', () => {
  assert.equal(sanitizeDownloadUrl('https://example.com/mayday.ics'), 'https://example.com/mayday.ics');
  assert.equal(sanitizeDownloadUrl('/calendars/mayday.ics'), '/calendars/mayday.ics');
  assert.equal(sanitizeDownloadUrl('mayday.ics'), 'mayday.ics');
  assert.equal(sanitizeDownloadUrl('./mayday.ics'), './mayday.ics');
});

test('sanitizeDownloadUrl rejects unsafe and malformed links', () => {
  assert.equal(sanitizeDownloadUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeDownloadUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeDownloadUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeDownloadUrl('java\nscript:alert(1)'), '');
  assert.equal(sanitizeDownloadUrl('//example.com/mayday.ics'), '');
  assert.equal(sanitizeDownloadUrl('../mayday.ics'), '');
  assert.equal(sanitizeDownloadUrl('/calendars/../mayday.ics'), '');
});

test('createSubscriptionUrl converts validated http links to webcal links', () => {
  assert.equal(createSubscriptionUrl('https://example.com/mayday.ics'), 'webcal://example.com/mayday.ics');
  assert.equal(createSubscriptionUrl('http://example.com/mayday.ics'), 'webcal://example.com/mayday.ics');
});

test('sanitizeSubscriptionUrl allows webcal and rejects unsafe schemes', () => {
  assert.equal(sanitizeSubscriptionUrl('webcal://example.com/mayday.ics', ''), 'webcal://example.com/mayday.ics');
  assert.equal(sanitizeSubscriptionUrl('javascript:alert(1)', 'https://example.com/mayday.ics'), 'webcal://example.com/mayday.ics');
  assert.equal(sanitizeSubscriptionUrl('data:text/html,<script>alert(1)</script>', 'javascript:alert(1)'), '');
});

test('sanitizeCopyUrl returns only copyable safe URLs', () => {
  assert.equal(sanitizeCopyUrl('webcal://example.com/mayday.ics'), 'webcal://example.com/mayday.ics');
  assert.equal(sanitizeCopyUrl('/calendars/mayday.ics'), '/calendars/mayday.ics');
  assert.equal(sanitizeCopyUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeCopyUrl('data:text/html,<script>alert(1)</script>'), '');
});

test('toDateKey formats local dates as YYYY-MM-DD', () => {
  assert.equal(toDateKey(new Date(2026, 3, 5)), '2026-04-05');
});

test('buildMonthGrid returns 42 cells and starts on Monday', () => {
  const grid = buildMonthGrid(2026, 4);
  assert.equal(grid.length, 42);
  assert.equal(grid[0].date, '2026-03-30');
  assert.equal(grid[0].isCurrentMonth, false);
  assert.equal(grid.find((day) => day.date === '2026-04-01').weekday, 2);
});

test('groupEventsByDate merges events from multiple calendars', () => {
  const grouped = groupEventsByDate([
    { id: 'a', title: 'A', category: { id: 'cute' }, visual: { emoji: 'A' }, downloadUrl: 'a.ics', webcalUrl: 'webcal://example.com/a.ics', events: [{ summary: 'One', date: '2026-04-01' }] },
    { id: 'b', title: 'B', previewEvents: [{ summary: 'Two', date: '2026-04-01' }] },
  ]);
  const events = grouped.get('2026-04-01');
  assert.equal(events.length, 2);
  assert.equal(events[0].calendarId, 'a');
  assert.equal(events[0].calendarTitle, 'A');
  assert.deepEqual(events[0].category, { id: 'cute' });
  assert.deepEqual(events[0].visual, { emoji: 'A' });
  assert.equal(events[0].downloadUrl, 'a.ics');
  assert.equal(events[0].webcalUrl, 'webcal://example.com/a.ics');
  assert.equal(events[1].summary, 'Two');
});

test('a season already underway follows the events of the day itself', () => {
  const season = date => ({date, summary: '季节活动', rangeStart: '2027-01-14', rangeEnd: '2027-03-31'});
  const grouped = groupEventsByDate([
    {id: 'a', title: 'A', events: [season('2027-01-14'), season('2027-02-21')]},
    {id: 'b', title: 'B', events: [{date: '2027-01-14', summary: '生日'}, {date: '2027-02-21', summary: '发售纪念'}]},
  ]);
  assert.deepEqual(grouped.get('2027-02-21').map(event => event.summary), ['发售纪念', '季节活动']);
  assert.deepEqual(grouped.get('2027-01-14').map(event => event.summary), ['季节活动', '生日']);
});

test('groupEventsByDate skips impossible dates', () => {
  const grouped = groupEventsByDate([
    {
      id: 'dates',
      title: 'Dates',
      events: [
        { summary: 'Impossible day', date: '2026-02-31' },
        { summary: 'Impossible month', date: '2026-13-01' },
        { summary: 'Valid', date: '2026-02-28' },
      ],
    },
  ]);

  assert.deepEqual([...grouped.keys()], ['2026-02-28']);
  assert.equal(grouped.get('2026-02-28')[0].summary, 'Valid');
});

test('getYearOptions derives event years and falls back around current year', () => {
  assert.deepEqual(getYearOptions([{ events: [{ date: '2024-01-01' }, { date: '2026-12-31' }] }], 2025), [2024, 2025, 2026]);
  assert.deepEqual(getYearOptions([], 2025), [2023, 2024, 2025, 2026, 2027]);
});

test('editable links stay inside the dedicated local import directory', async () => {
  const {sanitizeImportUrl} = await import('./app.js');
  assert.equal(sanitizeImportUrl('./import/%E6%97%A5%E5%8E%86.ics'),'./import/%E6%97%A5%E5%8E%86.ics');
  for (const link of ['./import/a/b.ics','./import/%2f.ics','//other.test/import/a.ics','a.ics','./import/a.ics?one','./import/a%5Cb.ics']) {
    assert.equal(sanitizeImportUrl(link),'');
  }
});

test('search covers events beyond the preview and normalizes width', () => {
  const calendar = {title:'Public calendar',previewEvents:[{summary:'Other'}],events:[{summary:'ＡＢＣ 纪念日'}]};
  assert.deepEqual(filterCalendars([calendar],{query:'abc'}),[calendar]);
});

test('compressed index expands dates with matching summaries and editable links', () => {
  const c = {id:'a', title:'Example', importUrl:'./import/a.ics',eventSeries:[['生日','202701012028010120280101']]};
  const dates = groupEventsByDate([c]);
  assert.equal(dates.get('2027-01-01')[0].importUrl,'./import/a.ics');
  assert.equal(dates.get('2028-01-01').length,2);
  assert.deepEqual(filterCalendars([c],{query:'生日'}),[c]);
});

test('quiet download can only use its own local directory', async () => {
  const {sanitizeImportUrl} = await import('./app.js');
  assert.equal(sanitizeImportUrl('./import-quiet/%E6%97%A5%E5%8E%86.ics',true),'./import-quiet/%E6%97%A5%E5%8E%86.ics');
  assert.equal(sanitizeImportUrl('./import-quiet/a.ics'),'');
  assert.equal(sanitizeImportUrl('./import/a.ics',true),'');
  assert.equal(sanitizeImportUrl('./import-quiet/%2Fa.ics',true),'');
});

test('card previews show what comes next, falling back to the latest ones', async () => {
  const {upcomingEvents} = await import('./app.js');
  const calendar = {eventSeries:[['B','2026120620270101'],['A','2026120120261206']]};
  assert.deepEqual(upcomingEvents(calendar,'2026-12-02',2),{upcoming:true,events:[
    {summary:'A',date:'2026-12-06'},{summary:'B',date:'2026-12-06'}]});
  assert.deepEqual(upcomingEvents(calendar,'2030-01-01',1),{upcoming:false,events:[{summary:'B',date:'2027-01-01'}]});
});

test('in-app browsers that block calendar links are recognised', async () => {
  const {isInAppBrowser} = await import('./app.js');
  assert.ok(isInAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 MicroMessenger/8.0.50 NetType/WIFI'));
  assert.ok(isInAppBrowser('Mozilla/5.0 (Linux; Android 13) MQQBrowser/6.2 TBS/046 Mobile Safari/537.36 QQ/9.0.0'));
  assert.ok(!isInAppBrowser('Mozilla/5.0 (Linux; Android 13) MQQBrowser/13.6 Mobile Safari/537.36'));
  assert.ok(!isInAppBrowser('Mozilla/5.0 (iPhone) Version/17.0 Mobile/15E148 Safari/604.1'));
});

test('keyboard navigation moves by day, week, week edge and month', async () => {
  const {nextKeyboardDate} = await import('./app.js');
  assert.equal(nextKeyboardDate('2026-12-31','ArrowRight'),'2027-01-01');
  assert.equal(nextKeyboardDate('2026-12-03','ArrowUp'),'2026-11-26');
  assert.equal(nextKeyboardDate('2026-12-03','Home'),'2026-11-30');
  assert.equal(nextKeyboardDate('2026-12-03','End'),'2026-12-06');
  assert.equal(nextKeyboardDate('2027-01-31','PageDown'),'2027-02-28');
  assert.equal(nextKeyboardDate('2027-03-31','PageUp'),'2027-02-28');
  assert.equal(nextKeyboardDate('2027-03-31','Enter'),'');
});

test('embedded index is used only when it is a valid calendar index', async () => {
  const {readEmbeddedIndex} = await import('./app.js');
  assert.deepEqual(readEmbeddedIndex({textContent:'{"calendars":[]}'}),{calendars:[]});
  assert.equal(readEmbeddedIndex({textContent:'{"calendars":'}),null);
  assert.equal(readEmbeddedIndex({textContent:'[]'}),null);
  assert.equal(readEmbeddedIndex(null),null);
});

test('createGoogleCalendarUrl hands Google the webcal feed and rejects unsafe links', () => {
  assert.equal(
    createGoogleCalendarUrl('https://ics.hackx64.eu.org/a b.ics'),
    'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent('webcal://ics.hackx64.eu.org/a%20b.ics'),
  );
  assert.equal(createGoogleCalendarUrl('javascript:alert(1)'), '');
});

test('formatDayLabel names the month, day and weekday', () => {
  assert.equal(formatDayLabel('2026-12-06'), '12月6日 周日');
  assert.equal(formatDayLabel('not-a-date'), 'not-a-date');
});

test('upcomingAcrossCalendars walks forward across months and stops at the limit', () => {
  const grouped = new Map([
    ['2026-12-30', [{ summary: 'a' }]],
    ['2027-01-02', [{ summary: 'b' }, { summary: 'c' }]],
    ['2027-02-01', [{ summary: 'too far' }]],
  ]);
  assert.deepEqual(upcomingAcrossCalendars(grouped, '2026-12-29').map((e) => [e.summary, e.date, e.daysAway]), [['a', '2026-12-30', 1], ['b', '2027-01-02', 4], ['c', '2027-01-02', 4]]);
  assert.equal(upcomingAcrossCalendars(grouped, '2026-12-29', 14, 2).length, 2);
});

test('every calendar gets one of the drawn mascots, with a category fallback', async () => {
  const { MASCOTS, mascotFor } = await import('./app.js');
  const { CALENDAR_VISUALS } = await import('../scripts/generate-calendars.mjs');
  for (const [file, visual] of Object.entries(CALENDAR_VISUALS)) {
    assert.ok(Object.hasOwn(MASCOTS, visual.mascot), `${file} names an undrawn mascot`);
  }
  assert.equal(mascotFor({visual: {mascot: 'owl'}, category: {id: 'cute'}}), 'owl');
  assert.equal(mascotFor({visual: {mascot: 'toString'}, category: {id: 'game'}}), 'star');
  assert.equal(mascotFor({category: {id: 'music'}}), 'guitar');
  assert.equal(mascotFor({}), 'pagey');
});

test('mascot art stays free of inline styles and scripts the CSP would block', async () => {
  const { MASCOTS } = await import('./app.js');
  for (const [id, mascot] of Object.entries(MASCOTS)) {
    assert.doesNotMatch(mascot.art, /style=|<script|on[a-z]+=|href=/i, id);
    assert.ok(mascot.name && mascot.theme && mascot.lines.length >= 2, id);
  }
});

test('themeOptions lists the shelf mascot first and each mascot once', async () => {
  const { themeOptions } = await import('./app.js');
  const list = themeOptions([{visual: {mascot: 'owl'}}, {visual: {mascot: 'owl'}}, {category: {id: 'cute'}}]);
  assert.deepEqual(list, ['pagey', 'owl', 'dango']);
});

test('pickLine never repeats the line just shown', async () => {
  const { pickLine, MASCOTS } = await import('./app.js');
  const first = MASCOTS.boba.lines[0];
  for (const r of [0, 0.3, 0.6, 0.99]) assert.notEqual(pickLine('boba', first, () => r), first);
  assert.ok(MASCOTS.pagey.lines.includes(pickLine('missing', '', () => 0)));
});

test('confettiPieces scatters a fixed number of finite pieces', async () => {
  const { confettiPieces } = await import('./app.js');
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pieces = confettiPieces(20, random);
  assert.equal(pieces.length, 20);
  for (const piece of pieces) {
    assert.ok([piece.x, piece.y, piece.rotate, piece.delay].every(Number.isFinite));
    assert.match(piece.color, /^#[0-9a-f]{6}$/);
  }
  assert.ok(pieces.every(piece => !piece.carrot));
});

test('the 五月天 world brings carrots: in the mascot art and in the confetti', async () => {
  const { confettiPieces, MASCOTS } = await import('./app.js');
  assert.match(MASCOTS.guitar.art, /#ff8a2a/);
  assert.ok(MASCOTS.guitar.lines.some(line => line.includes('胡萝卜')));
  const pieces = confettiPieces(12, () => 0.5, {carrots: true});
  const carrots = pieces.filter(piece => piece.carrot);
  assert.equal(carrots.length, 4);
  assert.ok(carrots.every(piece => piece.color === '#ff8a2a' && !piece.round));
});

test('share details use the calendar page, a local poster and copy-friendly text', async () => {
  const {shareDetails} = await import('./app.js');
  const details = shareDetails({title: '原神角色生日', eventCount: 124, visual: {emoji: '⭐'},
    share: {url: 'https://ics.hackx64.eu.org/genshin.html', poster: 'assets/share/genshin.jpg'}}, 'https://ics.hackx64.eu.org/');
  assert.equal(details.url, 'https://ics.hackx64.eu.org/genshin.html');
  assert.equal(details.poster, 'assets/share/genshin.jpg');
  assert.match(details.text, /^⭐ 原神角色生日：124 个事件/);
  assert.equal(details.fileName, '原神角色生日-日历分享.jpg');
  const unsafe = shareDetails({title: 'x', share: {url: 'javascript:alert(1)', poster: '../secret.jpg'}}, 'https://ics.hackx64.eu.org/');
  assert.equal(unsafe.url, 'https://ics.hackx64.eu.org/');
  assert.equal(unsafe.poster, '');
  assert.equal(shareDetails({title: 'x'}, '').url, '');
});

test('share options follow what the browser can do; WeChat gets long-press only', async () => {
  const {shareCapabilities, isWeChat} = await import('./app.js');
  const wechat = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0.50 NetType/WIFI';
  const safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1';
  const desktop = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36';
  const share = () => {};
  assert.ok(isWeChat(wechat));
  assert.deepEqual(shareCapabilities(wechat, {share}), {inApp: true, wechat: true, mobile: true, nativeShare: false, download: false});
  assert.deepEqual(shareCapabilities(safari, {share}), {inApp: false, wechat: false, mobile: true, nativeShare: true, download: true});
  assert.deepEqual(shareCapabilities(desktop, {}), {inApp: false, wechat: false, mobile: false, nativeShare: false, download: true});
  assert.equal(shareCapabilities(desktop, {maxTouchPoints: 5}).mobile, true, 'iPadOS reports a desktop user agent');
});

test('shared links open on their calendar from the page or a #c= hash', async () => {
  const {sharedSlug, sanitizeSharePoster} = await import('./app.js');
  assert.equal(sharedSlug('genshin', ''), 'genshin');
  assert.equal(sharedSlug('', '#c=jay-chou'), 'jay-chou');
  assert.equal(sharedSlug('', '#c=<img>'), '');
  assert.equal(sharedSlug('', '#calendar-grid'), '');
  assert.equal(sanitizeSharePoster('assets/share/site.jpg'), 'assets/share/site.jpg');
  assert.equal(sanitizeSharePoster('https://evil.example/a.jpg'), '');
});

test('one multi-day event uses one slot in upcoming summaries but stays on each calendar day', () => {
  const calendar = {id: 'test', eventSeries: [
    ['展览','202703202027032120270322',{rangeStart:'2027-03-20',rangeEnd:'2027-03-22',sourceUrl:'https://example.com/exhibit'}],
    ['放映','20270321',{localStart:'2027-03-21T19:30+09:00'}],
  ]};
  const grouped = groupEventsByDate([calendar]);
  assert.equal(grouped.get('2027-03-21').length, 2);
  assert.equal(grouped.get('2027-03-20')[0].sourceUrl,'https://example.com/exhibit');
  assert.deepEqual(upcomingAcrossCalendars(grouped,'2027-03-20').map(e=>e.summary),['展览','放映']);
  assert.deepEqual(upcomingEvents(calendar,'2027-03-20').events.map(e=>e.summary),['展览','放映']);
});

test('favorites filter the shelf and float to the top of any sort', () => {
  const shelf = [
    {id: 'a', title: 'A', eventCount: 9, category: {id: 'music'}},
    {id: 'b', title: 'B', eventCount: 3, category: {id: 'cute'}},
    {id: 'c', title: 'C', eventCount: 5, category: {id: 'cute'}},
  ];
  const favorites = new Set(['b']);
  assert.deepEqual(filterCalendars(shelf, {category: 'favorites', favorites}).map(c => c.id), ['b']);
  assert.deepEqual(filterCalendars(shelf, {category: 'favorites', favorites: new Set()}), []);
  assert.deepEqual(sortCalendars(shelf, 'eventCount', favorites).map(c => c.id), ['b', 'a', 'c']);
  assert.deepEqual(sortCalendars(shelf, 'eventCount').map(c => c.id), ['a', 'c', 'b']);
});

test('friendly dates, day counts and countdown labels', () => {
  assert.equal(formatEventDate('2026-12-10', '2026-12-07'), '12月10日 周四');
  assert.equal(formatEventDate('2027-01-02', '2026-12-07'), '2027年1月2日 周六');
  assert.equal(formatEventDate('', '2026-12-07'), '日期待整理');
  assert.equal(daysBetween('2026-12-29', '2027-01-02'), 4);
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(relativeDayLabel('2026-12-07', '2026-12-07'), '今天');
  assert.equal(relativeDayLabel('2026-12-08', '2026-12-07'), '明天');
  assert.equal(relativeDayLabel('2026-12-09', '2026-12-07'), '后天');
  assert.equal(relativeDayLabel('2026-12-20', '2026-12-07'), '13 天后');
  assert.equal(relativeDayLabel('2026-12-06', '2026-12-07'), '');
  assert.equal(relativeDayLabel('2027-06-01', '2026-12-07'), '');
});

test('anniversary counts only appear with a known first year', () => {
  assert.deepEqual(anniversaryOf({date: '2027-03-29', since: 1997}), {years: 30, milestone: true, label: '30 周年'});
  assert.deepEqual(anniversaryOf({date: '2027-03-29', since: 2026}), {years: 1, milestone: true, label: '1 周年'});
  assert.equal(anniversaryOf({date: '2027-03-29', since: 2004}).milestone, false);
  assert.equal(anniversaryOf({date: '2027-03-29'}), null);
  assert.equal(anniversaryOf({date: '2027-03-29', since: 2027}), null);
});

test('upcomingAcrossCalendars can keep only chosen calendars', () => {
  const grouped = new Map([['2026-12-08', [{summary: 'a', calendarId: 'x'}, {summary: 'b', calendarId: 'y'}]]]);
  assert.deepEqual(upcomingAcrossCalendars(grouped, '2026-12-07', 14, 6, e => e.calendarId === 'y').map(e => e.summary), ['b']);
});

test('day share details link to the day and name its anniversaries', () => {
  const events = [{summary: '🎬 《鲁邦三世VS名侦探柯南》上映'}, {summary: '🎮 《塞尔达传说 大地之汽笛》发售'}];
  const today = dayShareDetails('2026-12-07', events, 'https://ics.hackx64.eu.org/#c=conan', '2026-12-07');
  assert.equal(today.url, 'https://ics.hackx64.eu.org/#d=2026-12-07');
  assert.equal(today.label, '今天');
  assert.match(today.text, /^今天有 2 个纪念日：《鲁邦三世VS名侦探柯南》上映、《塞尔达传说 大地之汽笛》发售。/);
  assert.equal(today.fileName, '12月7日纪念日海报.jpg');
  const other = dayShareDetails('2026-12-14', [], 'https://ics.hackx64.eu.org/', '2026-12-07');
  assert.equal(other.label, '12月14日');
  assert.match(other.text, /没有纪念日/);
  assert.equal(dayShareDetails('2026-12-14', [], 'javascript:alert(1)').url, '');
});

test('shared day links open only real dates', () => {
  assert.equal(sharedDayKey('#d=2026-12-07'), '2026-12-07');
  assert.equal(sharedDayKey('#d=2026-02-30'), '');
  assert.equal(sharedDayKey('#d=2026-12-07x'), '');
  assert.equal(sharedDayKey('#c=conan'), '');
});

test('a multi-day event appears once on a day poster', () => {
  const tour = {calendarId: 'a', summary: '巡演', rangeStart: '2026-12-06', rangeEnd: '2026-12-08'};
  assert.equal(dayPosterEvents([tour, {...tour}, {calendarId: 'b', summary: '生日'}]).length, 2);
});

test('mascot markup is a standalone SVG document', () => {
  const svg = mascotMarkup('boba');
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 120 120"/);
  assert.equal(mascotMarkup('nope'), mascotMarkup('pagey'));
});

test('todayCardSummary names up to two events and counts the rest', () => {
  const empty = todayCardSummary([]);
  assert.equal(empty.title, '今天没有纪念日');
  assert.match(empty.text, /放空日/);

  const events = [
    {summary: '🎬 《电影》上映', since: 2013, date: '2026-12-07'},
    {summary: '🎮 游戏发售'},
    {summary: '🎂 某某生日'},
  ];
  const summary = todayCardSummary(events, anniversaryOf);
  assert.equal(summary.title, '今天有 3 个纪念日');
  assert.equal(summary.text, '《电影》上映（13 周年）、游戏发售 等 3 个');
  assert.equal(todayCardSummary(events.slice(1, 2)).text, '游戏发售');
});

test('event search finds each event at its next date, soonest first, and past ones last', async () => {
  const {searchEvents} = await import('./app.js');
  const calendars = [
    {id: 'p', title: '宝可梦', eventSeries: [['⚡ 皮卡丘上映', '202605102027051020280510'], ['🎂 小智生日', '2027052220280522']]},
    {id: 'q', title: '塞尔达', eventSeries: [['🎻 皮卡丘客串音乐会', '20260101', {oneOff: true}], ['🎮 皮卡丘联动', '2026122520271225']]},
  ];
  const {events, total} = searchEvents(calendars, ' 皮卡丘 ', '2026-12-22', 2);
  assert.equal(total, 3);
  assert.deepEqual(events.map(e => [e.summary, e.date, e.calendarId]), [['🎮 皮卡丘联动', '2026-12-25', 'q'], ['⚡ 皮卡丘上映', '2027-05-10', 'p']]);
  assert.equal(searchEvents(calendars, '皮卡丘', '2026-12-22').events.at(-1).date, '2026-01-01');
  assert.deepEqual(searchEvents(calendars, '  '), {events: [], total: 0});
});

test('Google links for one event keep the date span, the hour and the yearly rule', async () => {
  const {createGoogleEventUrl} = await import('./app.js');
  const params = (...args) => new URL(createGoogleEventUrl(...args)).searchParams;
  const yearly = params({summary: '🎂 A & B 生日', date: '2027-02-28'}, {description: '说明', sourceUrl: 'https://a.example/', rule: 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'});
  assert.equal(yearly.get('dates'), '20270228/20270301');
  assert.equal(yearly.get('text'), '🎂 A & B 生日');
  assert.equal(yearly.get('details'), '说明\nhttps://a.example/');
  assert.equal(yearly.get('recur'), 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
  const show = params({summary: '演出', date: '2027-01-08', oneOff: true, localStart: '2027-01-08T20:00+08:00'});
  assert.equal(show.get('dates'), '20270108T120000Z/20270108T120000Z');
  assert.equal(show.get('recur'), null);
  assert.equal(params({summary: '展', date: '2027-01-15', oneOff: true, rangeStart: '2027-01-14', rangeEnd: '2027-01-31'}).get('dates'), '20270114/20270201');
  assert.equal(createGoogleEventUrl({summary: 'x', date: '2027-13-01'}), '');
});

test('single-event files come only from this site’s own notes', async () => {
  const {singleEventUrl} = await import('./app.js');
  assert.equal(singleEventUrl('notes/zelda.json?v=0123456789', 'a1b2c3d4'), 'event/zelda-a1b2c3d4.ics');
  assert.equal(singleEventUrl('https://evil.example/notes/zelda.json', 'a1b2c3d4'), '');
  assert.equal(singleEventUrl('notes/zelda.json?v=0123456789', '../x'), '');
});
