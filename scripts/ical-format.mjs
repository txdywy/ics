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

export function countCalendarAlarms(calendar) {
  return calendar.getAllSubcomponents('vevent').reduce((n, event) => n + event.getAllSubcomponents('valarm').length, 0);
}

function validateDateLines(source) {
  for (const line of source.replace(/\r\n[ \t]/g, '').split('\r\n')) {
    const content = /^((?:DTSTART|DTEND|DTSTAMP))(?=[:;])/i.exec(line);
    if (!content) continue;
    const property = content[1].toUpperCase();
    const value = line.slice(line.lastIndexOf(':')+1);
    const parts = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);
    if (!parts) throw new Error(`${property} 不是合法的日期或时间`);
    const [,year,month,day,hour,minute,second,utc] = parts;
    const civil = new Date(0);
    civil.setUTCFullYear(+year,+month-1,+day);
    if (civil.getUTCFullYear()!==+year || civil.getUTCMonth()!==+month-1 || civil.getUTCDate()!==+day ||
        (hour && (+hour>23 || +minute>59 || +second>60))) throw new Error(`${property} 含有无效日期或时间`);
    if (property === 'DTSTAMP' && !utc) throw new Error('事件必须有 UTC DTSTAMP');
  }
}

// The site serves plain calendar data, not iTIP scheduling messages.
export function validatePublishedCalendar(source) {
  if (source.startsWith('\uFEFF') || source.includes('\uFFFD') || !source.endsWith('\r\n') ||
      source.split('\r\n').some(line => /[\r\n]/.test(line) || Buffer.byteLength(line) > 75)) {
    throw new Error('发布文件须使用 UTF-8（无 BOM）、CRLF，且折行不超过 75 字节');
  }
  validateDateLines(source);
  const calendar = parseCalendar(source);
  const one = (c, field) => c.getAllProperties(field).length === 1 && c.getFirstPropertyValue(field);
  if (one(calendar,'version') !== '2.0' || !one(calendar,'prodid') || calendar.hasProperty('method')) {
    throw new Error('订阅必须是无 METHOD 的 iCalendar 2.0 数据，且备有 PRODID');
  }
  const identities = new Set();
  for (const event of calendar.getAllSubcomponents('vevent')) {
    const uid = one(event,'uid');
    const stamp = one(event,'dtstamp');
    const start = one(event,'dtstart');
    if (!uid || !stamp || stamp.isDate || stamp.zone !== ICAL.Timezone.utcTimezone || !start) {
      throw new Error('事件必须有唯一身份 UID、UTC DTSTAMP 和 DTSTART');
    }
    const recurrenceId = event.getFirstPropertyValue('recurrence-id');
    const key = JSON.stringify([uid, recurrenceId?.toString() ?? null]);
    if (identities.has(key)) throw new Error('事件 UID 和 RECURRENCE-ID 组合重复');
    identities.add(key);
    const end = event.getFirstPropertyValue('dtend');
    if (end && (end.isDate !== start.isDate || end.compare(start) <= 0 || event.hasProperty('duration'))) {
      throw new Error('DTEND 须晚于 DTSTART 且类型一致；不能同时使用 DURATION');
    }
    for (const alarm of event.getAllSubcomponents('valarm')) {
      const action = one(alarm,'action');
      if (!action || !one(alarm,'trigger') || (action === 'DISPLAY' && !one(alarm,'description')) ||
          alarm.hasProperty('repeat') !== alarm.hasProperty('duration')) {
        throw new Error('提醒缺少有效的 ACTION/TRIGGER、显示文字或配对的重复设置');
      }
    }
  }
  return calendar;
}

export function editableCopy(source, {quiet = false} = {}) {
  const calendar = parseCalendar(source);
  // A snapshot is a data import, not a scheduling message or a web feed.
  // Leave the event UIDs, recurrence, reminders and time zones unchanged.
  for (const name of ['method','source','refresh-interval','x-published-ttl','x-wr-relcalid','x-apple-calendar-order','x-apple-calendar-color']) {
    calendar.removeAllProperties(name);
  }
  if (quiet) {
    for (const event of calendar.getAllSubcomponents('vevent')) event.removeAllSubcomponents('valarm');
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

function eventInfo(event) {
  const sourceUrl = event.getFirstPropertyValue('url');
  const localStart = event.getFirstPropertyValue('x-ics-local-start');
  const localEnd = event.getFirstPropertyValue('x-ics-local-end');
  const tentative = String(event.getFirstPropertyValue('status')).toUpperCase() === 'TENTATIVE';
  return {
    ...(typeof sourceUrl === 'string' ? {sourceUrl} : {}),
    ...(typeof localStart === 'string' ? {localStart} : {}),
    ...(typeof localEnd === 'string' ? {localEnd} : {}),
    ...(tentative ? {tentative} : {}),
  };
}

// A yearly anniversary counts its years only when the event itself says
// where it began: a DTSTART in the original year and a description that
// opens with that same year ("2007 年：…"). Birthdays are left out, since a
// character's "age" is rarely meaningful and a person's is private enough.
export function anniversarySince(component) {
  const start = component.getFirstPropertyValue('dtstart');
  const rule = component.getFirstPropertyValue('rrule');
  if (!start || rule?.freq !== 'YEARLY' || rule.interval > 1) return null;
  const summary = String(component.getFirstPropertyValue('summary') ?? '');
  if (/生日|birthday/i.test(summary)) return null;
  const opening = /^\s*(\d{4}) ?年/.exec(String(component.getFirstPropertyValue('description') ?? ''));
  return opening && Number(opening[1]) === start.year ? start.year : null;
}

export function previewEvents(calendar, fromYear, toYear = fromYear, {includeOneOff = true, markOneOff = false} = {}) {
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
      const info = {...eventInfo(c), ...(markOneOff ? {oneOff:true} : {})};
      const date = info.localStart?.slice(0,10) ?? keyOf(start);
      const end = c.getFirstPropertyValue('dtend');
      const last = new Date(`${info.localEnd?.slice(0,10) ?? (start.isDate && end?.isDate ? keyOf(end) : date)}T00:00:00Z`);
      if (start.isDate && end?.isDate || (info.localEnd?.slice(11,16) === '00:00' && date !== info.localEnd.slice(0,10)))
        last.setUTCDate(last.getUTCDate() - 1);
      const finalDate = Number.isNaN(last.getTime()) ? date : last.toISOString().slice(0,10);
      const range = finalDate > date ? {rangeStart:date,rangeEnd:finalDate} : {};
      const first = new Date(`${date}T00:00:00Z`);
      // One schedule appears on each local calendar day that it spans.
      for (let current = date; current <= finalDate;) {
        if (++steps > EVENT_LIMIT) throw new Error('日程展开超出预览上限');
        if (includeOneOff || (current >= from && current < until)) result.push({summary,date:current,...info,...range});
        first.setUTCDate(first.getUTCDate() + 1);
        current = first.toISOString().slice(0,10);
      }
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
    const since = anniversarySince(c);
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
        result.push({summary:event.summary?.trim() || summary,date,...eventInfo(c),...eventInfo(event.component),...(since ? {since} : {})}); seen.add(key);
      }
    }
    // A moved exception can start in the window even when its original
    // recurrence lies beyond the window. Cancelled exceptions never render.
    for (const c of overridden) {
      if (visited.has(c) || cancelled(c)) continue;
      const start = c.getFirstPropertyValue('dtstart');
      if (!start) continue;
      const date = keyOf(start);
      if (date >= from && date < until) result.push({summary:c.getFirstPropertyValue('summary') || summary,date,...eventInfo(c)});
    }
  }
  return result.sort(sortEvents);
}
