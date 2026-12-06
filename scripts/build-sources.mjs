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

const compact = (date) => date.toISOString().slice(0, 10).replaceAll('-', '');

export function validateSource(source, file = 'data') {
  const where = (detail) => `${file}: ${detail}`;
  if (!source || typeof source !== 'object') throw new Error(where('不是对象'));
  const {slug, file: icsFile, calendar, dtstamp, events, sources} = source;
  if (!SLUG.test(slug ?? '')) throw new Error(where('slug 只能用小写字母、数字和连字符'));
  if (!/^[a-z0-9_-]+\.ics$/i.test(icsFile ?? '')) throw new Error(where('file 须是根目录下的 .ics 文件名'));
  if (!calendar?.name || !calendar?.description || !calendar?.prodid) throw new Error(where('calendar 须有 name、description 和 prodid'));
  if (!/^\d{8}T\d{6}Z$/.test(dtstamp ?? '')) throw new Error(where('dtstamp 须为 UTC 时间，例如 20261206T000000Z'));
  if (!Array.isArray(sources) || !sources.length || sources.some((s) => !/^https:\/\//.test(s?.url ?? ''))) {
    throw new Error(where('sources 须列出至少一个 https 资料来源'));
  }
  if (!Array.isArray(events) || !events.length) throw new Error(where('events 不能为空'));
  const ids = new Set();
  for (const event of events) {
    const label = `${event?.id ?? '?'}`;
    if (!SLUG.test(event?.id ?? '')) throw new Error(where(`事件 ${label} 的 id 无效`));
    if (ids.has(event.id)) throw new Error(where(`事件 id 重复：${event.id}`));
    ids.add(event.id);
    parseDate(event.date, where(label));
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
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${slug}-${event.id}@${UID_DOMAIN}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(end)}`,
      // One-off dates (an announced concert, an award show) happen once;
      // everything else is a yearly anniversary.
      ...(event.once ? [] : [`RRULE:${event.rrule ?? 'FREQ=YEARLY'}`]),
      `SUMMARY:${escapeText(event.summary.trim())}`,
      ...(event.description ? [`DESCRIPTION:${escapeText(event.description.trim())}`] : []),
      ...(event.categories?.length ? [`CATEGORIES:${event.categories.map(escapeText).join(',')}`] : []),
      'CLASS:PUBLIC',
      'STATUS:CONFIRMED',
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
  return Promise.all(names.map(async (name) => {
    const source = JSON.parse(await readFile(path.join(dir, name), 'utf8'));
    validateSource(source, `data/${name}`);
    return {name, source};
  }));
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
