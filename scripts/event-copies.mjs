// Smaller cuts of a published feed, all made from its own text so UIDs,
// dates and wording stay byte for byte the same:
//   - notes/<slug>.json      what the day panel shows about each event
//   - event/<slug>-<id>.ics  one event to add on its own
//   - remind/<feed>.ics      the whole feed with a reminder on every event
//   - bundle/<category>.ics  every calendar of a category in one feed
import { createHash } from 'node:crypto';
import { eventBlocks, property, unescapeText, unfold, withReminder } from '../assets/calendar-merge.js';

export { bundleFeed, calendarSubject, eventBlocks, reminderFeed, withReminder } from '../assets/calendar-merge.js';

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
    const title = unescapeText(property(block, 'SUMMARY')).trim();
    if (Object.hasOwn(notes, title)) throw new Error(`同一日历里有两条「${title}」，请让标题能区分开`);
    const rule = property(block, 'RRULE');
    notes[title] = [unescapeText(property(block, 'DESCRIPTION')).trim(), property(block, 'URL'), eventId(block),
      ...(rule && rule !== 'FREQ=YEARLY' ? [rule] : [])];
  }
  return notes;
}
