// Renders the data-driven calendars in data/*.json into the published .ics
// feeds at the project root. Each data file keeps its sources next to the
// events, so a calendar can be re-checked and re-generated the same way.
//
//   node scripts/build-sources.mjs          write the .ics files
//   node scripts/build-sources.mjs --check  fail if any .ics is out of date
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const UTC_STAMP = /^\d{8}T\d{6}Z$/;
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)([+-])((?:0\d|1[0-4])):([0-5]\d)$/;
const DAY_MS = 86400_000;
const UID_DOMAIN = 'ics.hackx64.eu.org';

export function escapeText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

// RFC 5545 §3.1: lines are at most 75 octets; never split a UTF-8 character.
export function foldLine(line) {
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const length = Buffer.byteLength(char);
    if (bytes + length > 75) { result += '\r\n '; bytes = 1; }
    result += char;
    bytes += length;
  }
  return result;
}

function parseDate(value, where) {
  const match = DATE.exec(String(value ?? ''));
  if (!match) throw new Error(`${where}: 日期须为 YYYY-MM-DD`);
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new Error(`${where}: 无效日期 ${value}`);
  }
  return date;
}

function validStamp(value) {
  if (!UTC_STAMP.test(value ?? '')) return false;
  const iso = value.replace(/^(....)(..)(..)T(..)(..)(..)Z$/, '$1-$2-$3T$4:$5:$6Z');
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && new Date(ts).toISOString() === iso.replace('Z','.000Z');
}

export function httpsSource(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || /[\s\x00-\x1f\x7f]/u.test(value)) return false;
  try { const u = new URL(value); return Boolean(u.hostname && !u.username && !u.password); } catch { return false; }
}

function parseClock(day, value, where) {
  const parts = CLOCK.exec(value ?? '');
  if (!parts || (+parts[4] === 14 && +parts[5] !== 0)) throw new Error(`${where}: 时间须为 HH:mm±HH:mm（场地当地时间和已确认的 UTC 偏移）`);
  return new Date(Date.parse(`${day}T${value}`));
}

const stamp = date => date.toISOString().replace(/[-:]|\.000/g, '');
const compact = (date) => date.toISOString().slice(0, 10).replaceAll('-', '');

export function validateSource(source, file = 'data') {
  const where = (detail) => `${file}: ${detail}`;
  if (!source || typeof source !== 'object') throw new Error(where('不是对象'));
  const {slug, file: icsFile, calendar, dtstamp, events, sources} = source;
  if (!SLUG.test(slug ?? '')) throw new Error(where('slug 只能用小写字母、数字和连字符'));
  if (!/^[a-z0-9_-]+\.ics$/i.test(icsFile ?? '')) throw new Error(where('file 须是根目录下的 .ics 文件名'));
  if (!calendar?.name || !calendar?.description || !calendar?.prodid) throw new Error(where('calendar 须有 name、description 和 prodid'));
  if (!validStamp(dtstamp)) throw new Error(where('dtstamp 须为 UTC 时间，例如 20261206T000000Z'));
  if (!Array.isArray(sources) || !sources.length || sources.some((s) => !httpsSource(s?.url))) {
    throw new Error(where('sources 须列出至少一个 https 资料来源'));
  }
  if (!Array.isArray(events) || !events.length) throw new Error(where('events 不能为空'));
  const ids = new Set();
  for (const event of events) {
    const label = `${event?.id ?? '?'}`;
    if (!SLUG.test(event?.id ?? '')) throw new Error(where(`事件 ${label} 的 id 无效`));
    if (ids.has(event.id)) throw new Error(where(`事件 id 重复：${event.id}`));
    ids.add(event.id);
    const date = parseDate(event.date, where(label));
    if (!Array.isArray(event.sources) || !event.sources.length || event.sources.some(link => !httpsSource(link))) {
      throw new Error(where(`事件 ${label} 的 sources 须列出至少一个有效 HTTPS 资料链接`));
    }
    const endDate = event.endDate === undefined ? date : parseDate(event.endDate, where(label));
    const days = (endDate - date) / DAY_MS;
    if (days < 0 || days > 365) throw new Error(where(`事件 ${label} 的 endDate 须在开始日起 365 天内`));
    if (!event.once && [event.start, event.end, event.endDate].some(v => v !== undefined)) {
      throw new Error(where(`事件 ${label} 只有一次性日程才支持具体时段或跨日`));
    }
    if ((event.end !== undefined || (event.start !== undefined && event.endDate !== undefined)) &&
        (event.start === undefined || event.end === undefined)) throw new Error(where(`事件 ${label} 缺少开始或结束时间`));
    if (event.start !== undefined) {
      const timedStart = parseClock(event.date,event.start,where(label));
      if (event.end !== undefined && parseClock(event.endDate ?? event.date,event.end,where(label)) <= timedStart)
        throw new Error(where(`事件 ${label} 的结束时间必须晚于开始时间`));
    }
    if (event.status !== undefined && !['CONFIRMED','TENTATIVE','CANCELLED'].includes(event.status)) throw new Error(where(`事件 ${label} 的 status 无效`));
    if (event.sequence !== undefined && (!Number.isInteger(event.sequence) || event.sequence < 1 || event.sequence > 2147483647 ||
        !validStamp(event.modifiedAt))) throw new Error(where(`事件 ${label} 的 sequence 须为正整数并配有 UTC modifiedAt`));
    if (event.modifiedAt !== undefined && event.sequence === undefined) throw new Error(where(`事件 ${label} 的 modifiedAt 须配有 sequence`));
    if (event.status === 'CANCELLED' && (!event.once || !event.sequence)) throw new Error(where(`取消一次性日程须保存原 id 并增加 sequence`));
    if (!String(event.summary ?? '').trim()) throw new Error(where(`事件 ${label} 缺少标题`));
    if (event.rrule !== undefined && !/^FREQ=YEARLY(;[A-Z]+=[-0-9A-Z,]+)*$/.test(event.rrule)) {
      throw new Error(where(`事件 ${label} 的 rrule 只支持每年循环`));
    }
    if (event.once !== undefined && typeof event.once !== 'boolean') throw new Error(where(`事件 ${label} 的 once 须为 true 或 false`));
    if (event.once && event.rrule !== undefined) throw new Error(where(`事件 ${label} 是一次性日程，不能再写 rrule`));
  }
  return source;
}

export function renderSource(source) {
  const {slug, calendar, dtstamp, events} = validateSource(source);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${calendar.prodid}`,
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(calendar.name)}`,
    `NAME:${escapeText(calendar.name)}`,
    `X-WR-CALDESC:${escapeText(calendar.description)}`,
    `DESCRIPTION:${escapeText(calendar.description)}`,
    `X-WR-TIMEZONE:${calendar.timezone ?? 'Asia/Shanghai'}`,
    ...(calendar.color ? [`X-APPLE-CALENDAR-COLOR:${calendar.color}`] : []),
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
  ];
  const sorted = [...events].sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)) || a.id.localeCompare(b.id));
  for (const event of sorted) {
    const start = parseDate(event.date, event.id);
    const end = new Date(parseDate(event.endDate ?? event.date, event.id).getTime() + DAY_MS);
    const revised = event.modifiedAt ?? dtstamp;
    const timings = event.start ? [
      `DTSTART:${stamp(parseClock(event.date,event.start,event.id))}`,
      ...(event.end ? [`DTEND:${stamp(parseClock(event.endDate ?? event.date,event.end,event.id))}`] : []),
      `X-ICS-LOCAL-START:${event.date}T${event.start}`,
      ...(event.end ? [`X-ICS-LOCAL-END:${event.endDate ?? event.date}T${event.end}`] : []),
    ] : [`DTSTART;VALUE=DATE:${compact(start)}`,`DTEND;VALUE=DATE:${compact(end)}`];
    lines.push(
      'BEGIN:VEVENT',
      `UID:${slug}-${event.id}@${UID_DOMAIN}`,
      `DTSTAMP:${revised}`,
      ...(event.sequence ? [`SEQUENCE:${event.sequence}`,`LAST-MODIFIED:${revised}`] : []),
      ...timings,
      // One-off dates (an announced concert, an award show) happen once;
      // everything else is a yearly anniversary.
      ...(event.once ? [] : [`RRULE:${event.rrule ?? 'FREQ=YEARLY'}`]),
      `SUMMARY:${escapeText(event.summary.trim())}`,
      ...(event.description ? [`DESCRIPTION:${escapeText(event.description.trim())}`] : []),
      ...(event.categories?.length ? [`CATEGORIES:${event.categories.map(escapeText).join(',')}`] : []),
      'CLASS:PUBLIC',
      `STATUS:${event.status ?? 'CONFIRMED'}`,
      `URL:${new URL(event.sources[0]).href}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

export async function loadSources(rootDir = process.cwd()) {
  const dir = path.join(rootDir, 'data');
  let names = [];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const loaded = await Promise.all(names.map(async (name) => {
    const source = JSON.parse(await readFile(path.join(dir, name), 'utf8'));
    validateSource(source, `data/${name}`);
    return {name, source};
  }));
  for (const key of ['slug','file']) {
    if (new Set(loaded.map(({source}) => source[key].toLowerCase())).size !== loaded.length)
      throw new Error(`data/ 内存在重复的 ${key}`);
  }
  return loaded;
}

export async function buildSources(rootDir = process.cwd(), {check = false} = {}) {
  const stale = [];
  for (const {source} of await loadSources(rootDir)) {
    const target = path.join(rootDir, source.file);
    const expected = renderSource(source);
    let current = null;
    try { current = await readFile(target, 'utf8'); } catch {}
    if (current === expected) continue;
    if (check) stale.push(source.file);
    else await writeFile(target, expected, 'utf8');
  }
  if (stale.length) throw new Error(`这些日历与 data/ 不一致，请运行 npm run sources：${stale.join('、')}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  buildSources(process.cwd(), {check: process.argv.includes('--check')}).catch((error) => {
    console.error(error.message ?? error);
    process.exitCode = 1;
  });
}
