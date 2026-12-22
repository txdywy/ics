// Reading and merging .ics text. The build cuts and bundles feeds with it, and
// the page loads it on demand to pack a visitor's favourites into one file, so
// it uses nothing but the language itself.
const encoder = new TextEncoder();

export function escapeText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

// RFC 5545 §3.1: lines are at most 75 octets; never split a UTF-8 character.
export function foldLine(line) {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const {length} = encoder.encode(char);
    if (bytes + length > 75) { result += '\r\n '; bytes = 1; }
    result += char;
    bytes += length;
  }
  return result;
}

const BLOCK = /BEGIN:VEVENT\r\n[\s\S]*?END:VEVENT\r\n/g;
export const unfold = text => text.replace(/\r\n[ \t]/g, '');
export const unescapeText = text => text.replace(/\\([\\;,nN])/g, (_, char) => (/n/i.test(char) ? '\n' : char));

// The value of a property on the event itself, not on an alarm inside it.
export function property(block, name) {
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

// Several calendars as one. Side by side with other calendars' events, a title
// that doesn't say what it belongs to gets its calendar's subject after it.
// UIDs stay, so an event is the same one in either file. A one-time import
// (feed: false) leaves out the refresh hints of a subscription.
export function bundleFeed({name, description, feed = true}, members) {
  const head = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ics.hackx64.eu.org//Category Bundle//ZH', 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(name)}`, `NAME:${escapeText(name)}`,
    `X-WR-CALDESC:${escapeText(description)}`, `DESCRIPTION:${escapeText(description)}`,
    'X-WR-TIMEZONE:Asia/Shanghai', ...(feed ? ['REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'] : [])];
  const events = members.flatMap(({title, source}) => {
    const subject = calendarSubject(title);
    return eventBlocks(source).map(block => {
      const own = unescapeText(property(block, 'SUMMARY')).trim();
      const plain = block.replace(/BEGIN:VALARM\r\n[\s\S]*?END:VALARM\r\n/g, '');
      return names(own, subject) ? plain : withTitle(plain, `${own} · ${subject}`);
    });
  });
  return `${head.map(foldLine).join('\r\n')}\r\n${events.join('')}END:VCALENDAR\r\n`;
}
