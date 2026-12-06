import ICAL from 'ical.js';

const EVENT_LIMIT = 50_000;
const cancelled = (component) => String(component.getFirstPropertyValue('status') ?? '').toUpperCase() === 'CANCELLED';
const keyOf = (time) => time.toString().slice(0, 10);
const sortEvents = (a,b) => a.date.localeCompare(b.date) || a.summary.localeCompare(b.summary);

export function parseCalendar(source) {
  const calendar = new ICAL.Component(ICAL.parse(source.replace(/^\uFEFF/, '')));
  if (calendar.name !== 'vcalendar') throw new Error('应包含一个 VCALENDAR');
  return calendar;
}

export function editableCopy(source) {
  const calendar = parseCalendar(source);
  // A snapshot is a data import, not a scheduling message or a web feed.
  // Leave the event UIDs, recurrence, reminders and time zones unchanged.
  for (const name of ['method','source','refresh-interval','x-published-ttl','x-wr-relcalid','x-apple-calendar-order','x-apple-calendar-color']) {
    calendar.removeAllProperties(name);
  }
  const unfolded = calendar.toString().replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  return unfolded.map(line => {
    let result = '';
    let bytes = 0;
    for (const char of line) {
      const length = Buffer.byteLength(char);
      if (bytes + length > 75) { result += '\r\n '; bytes = 1; }
      result += char; bytes += length;
    }
    return result;
  }).join('\r\n') + '\r\n';
}

export function previewEvents(calendar, fromYear, toYear = fromYear, {includeOneOff = true} = {}) {
  const from = String(fromYear) + '-01-01';
  const until = String(toYear + 1) + '-01-01';
  const components = calendar.getAllSubcomponents('vevent');
  const exceptions = new Map();
  const masters = [];
  for (const c of components) {
    const id = c.getFirstPropertyValue('uid');
    if (c.hasProperty('recurrence-id')) {
      if (!id) throw new Error('循环例外缺少 UID');
      if (!exceptions.has(id)) exceptions.set(id, []);
      exceptions.get(id).push(c);
    } else masters.push(c);
  }
  const result = [];
  const seenIds = new Set();
  let steps = 0;
  for (const c of masters) {
    if (cancelled(c)) continue;
    const uid = c.getFirstPropertyValue('uid');
    if (uid && seenIds.has(uid)) throw new Error('同一日历存在重复事件 UID');
    if (uid) seenIds.add(uid);
    const start = c.getFirstPropertyValue('dtstart');
    if (!start) throw new Error('事件缺少 DTSTART');
    const calendarEvent = new ICAL.Event(c, { exceptions: exceptions.get(uid) ?? [] });
    const summary = calendarEvent.summary?.trim() || '未命名事件';
    if (!calendarEvent.isRecurring()) {
      const date = keyOf(start);
      if (includeOneOff || (date >= from && date < until)) result.push({summary,date});
      continue;
    }
    // ICAL.js can roll a bare Feb 29 yearly recurrence into March on
    // non-leap years. Make the implied date explicit for the preview only.
    if (start.month === 2 && start.day === 29) {
      for (const property of c.getAllProperties('rrule')) {
        const rule = property.getFirstValue();
        if (rule.freq === 'YEARLY' && !Object.keys(rule.parts).length) {
          rule.setComponent('BYMONTH',[2]);
          rule.setComponent('BYMONTHDAY',[29]);
          property.setValue(rule);
        }
      }
    }
    const recurrence = calendarEvent.iterator();
    const seen = new Set();
    const overridden = exceptions.get(uid) ?? [];
    const visited = new Set();
    for (let next; (next = recurrence.next());) {
      if (++steps > EVENT_LIMIT) throw new Error('循环展开超出预览上限');
      if (keyOf(next) >= until) break;
      const occurrence = calendarEvent.getOccurrenceDetails(next);
      const event = occurrence.item;
      visited.add(event.component);
      if (cancelled(event.component)) continue;
      const date = keyOf(occurrence.startDate);
      const key = next.toString();
      if (date >= from && date < until && !seen.has(key)) {
        result.push({summary:event.summary?.trim() || summary,date}); seen.add(key);
      }
    }
    // A moved exception can start in the window even when its original
    // recurrence lies beyond the window. Cancelled exceptions never render.
    for (const c of overridden) {
      if (visited.has(c) || cancelled(c)) continue;
      const start = c.getFirstPropertyValue('dtstart');
      if (!start) continue;
      const date = keyOf(start);
      if (date >= from && date < until) result.push({summary:c.getFirstPropertyValue('summary') || summary,date});
    }
  }
  return result.sort(sortEvents);
}
