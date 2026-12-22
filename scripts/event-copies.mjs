// Smaller cuts of a published feed, all made from its own text so UIDs,
// dates and wording stay byte for byte the same:
//   - notes/<slug>.json      what the day panel shows about each event
//   - event/<slug>-<id>.ics  one event to add on its own
//   - remind/<feed>.ics      the whole feed with a reminder on every event
import { createHash } from 'node:crypto';
import { foldLine } from './build-sources.mjs';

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
