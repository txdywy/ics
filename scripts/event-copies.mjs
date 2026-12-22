// Smaller cuts of a published feed, all made from its own text so UIDs,
// dates and wording stay byte for byte the same:
//   - notes/<slug>.json      what the day panel shows about each event
//   - event/<slug>-<id>.ics  one event to add on its own
//   - remind/<feed>.ics      the whole feed with a reminder on every event
//   - bundle/<category>.ics  every calendar of a category in one feed
import { createHash } from 'node:crypto';
import { escapeText, foldLine } from './build-sources.mjs';

const BLOCK = /BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT\r\n/g;
const unfold = text => text.replace(/\r\n[ \t]/g, '');
const unescape = text => text.replace(/\\([\\;,nN])/g, (_, char) => (/n/i.test(char) ? '\n' : char));

// The value of a property on the event itself, not on an alarm inside it.
function property(block, name) {
  const body = unfold(block).replace(/BEGIN:VALARM\r\n[\s\S]*?END:VALARM\r\n/g, '');
  return new RegExp(`^${name}(?:;[^:\\r\\n]*)?:(.*)$`, 'm').exec(body)?.[1].replace(/\r$/, '') ?? '';
}

export function eventBlocks(source) {
  return source.match(BLOCK) ?? [];
}

// 9 a.m. the day before an all-day event, or a day ahead of a timed one. An
// all-day event starts at midnight, so "-P1D" would ring in the night.
export function withReminder(block) {
  const allDay = /^DTSTART;VALUE=DATE:/m.test(block);
  const alarm = ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${property(block, 'SUMMARY')}`,
    `TRIGGER:${allDay ? '-PT15H' : '-P1D'}`, 'END:VALARM'].map(foldLine).join('\r\n');
  return block.replace(/BEGIN:VALARM\r\n[\s\S]*?END:VALARM\r\n/g, '').replace(/END:VEVENT\r\n$/, `${alarm}\r\nEND:VEVENT\r\n`);
}

export function reminderFeed(source) {
  return source.replace(BLOCK, withReminder);
}

export function eventId(block) {
  return createHash('sha256').update(property(block, 'UID')).digest('hex').slice(0, 8);
}

export function singleEvent(block) {
  if (/^DT(?:START|END)[^:\r\n]*TZID=/m.test(unfold(block))) throw new Error('单条事件暂不支持带 TZID 的时间');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ics.hackx64.eu.org//Single Event//ZH\r\nCALSCALE:GREGORIAN\r\n${withReminder(block)}END:VCALENDAR\r\n`;
}

// {title: [description, source link, id, rule when it isn't plain yearly]}.
// Changed or cancelled occurrences belong to their series and are left out,
// and so is anything cancelled as a whole.
export function eventNotes(source) {
  const notes = {};
  for (const block of eventBlocks(source)) {
    if (property(block, 'RECURRENCE-ID') || /^CANCELLED$/i.test(property(block, 'STATUS'))) continue;
    const title = unescape(property(block, 'SUMMARY')).trim();
    if (Object.hasOwn(notes, title)) throw new Error(`同一日历里有两条「${title}」，请让标题能区分开`);
    const rule = property(block, 'RRULE');
    notes[title] = [unescape(property(block, 'DESCRIPTION')).trim(), property(block, 'URL'), eventId(block),
      ...(rule && rule !== 'FREQ=YEARLY' ? [rule] : [])];
  }
  return notes;
}

// 「宝可梦纪念日」 → 「宝可梦」: what a calendar is about, in a word or two.
export function calendarSubject(title) {
  return title.split(/ · | 与 |｜/)[0].replace(/(?:角色生日|产品纪念日|纪念日|日历|生日)$/, '').trim() || title;
}

// Other names in titles that already make the subject clear.
const ALSO_KNOWN = {'名侦探柯南': ['柯南'], '圣斗士星矢': ['星矢'], '塞尔达传说': ['塞尔达'], '星球大战': ['星战'], '本月少女 LOONA': ['LOONA'],
  '苹果': ['Apple'], '微软': ['Microsoft'], '特斯拉': ['Tesla'], '迪士尼七宝': ['达菲', '迪士尼']};
const names = (title, subject) => [subject, ...(ALSO_KNOWN[subject] ?? [])].some(name => title.toLowerCase().includes(name.toLowerCase()));

function withTitle(block, title) {
  return block.replace(/^SUMMARY:.*\r\n(?:[ \t].*\r\n)*/m, () => `${foldLine(`SUMMARY:${escapeText(title)}`)}\r\n`);
}

// One feed for a whole category. Side by side with other calendars' events,
// a title that doesn't say what it belongs to gets its calendar's subject
// after it. UIDs stay, so an event is the same one in either feed.
export function bundleFeed({name, description}, members) {
  const head = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ics.hackx64.eu.org//Category Bundle//ZH', 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(name)}`, `NAME:${escapeText(name)}`,
    `X-WR-CALDESC:${escapeText(description)}`, `DESCRIPTION:${escapeText(description)}`,
    'X-WR-TIMEZONE:Asia/Shanghai', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'];
  const events = members.flatMap(({title, source}) => {
    const subject = calendarSubject(title);
    return eventBlocks(source).map(block => {
      const own = unescape(property(block, 'SUMMARY')).trim();
      const plain = block.replace(/BEGIN:VALARM\r\n[\s\S]*?END:VALARM\r\n/g, '');
      return names(own, subject) ? plain : withTitle(plain, `${own} · ${subject}`);
    });
  });
  return `${head.map(foldLine).join('\r\n')}\r\n${events.join('')}END:VCALENDAR\r\n`;
}
