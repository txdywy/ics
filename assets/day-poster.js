// ---------- Day poster ----------
// One shareable image for a single day: every calendar's anniversaries on it,
// drawn as a tear-off calendar page. Unlike the per-calendar posters it is
// painted in the browser, because "today" changes every day and the viewer's
// favourites decide the order. It loads only when someone opens the sheet.
//
// The module has no DOM or app.js imports: the caller hands in the events,
// the mascot artwork and a canvas factory, so it also runs under Node for
// tests and previews.

// ---------- QR code ----------
// A small byte-mode encoder (error correction M, versions 1–10), enough for
// the day link. Follows ISO/IEC 18004; mask picked by the standard penalty.
const QR_ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const QR_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

function rawModules(ver) {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const align = Math.floor(ver / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (ver >= 7) result -= 36;
  }
  return result;
}

const dataCodewords = ver => Math.floor(rawModules(ver) / 8) - QR_ECC[ver] * QR_BLOCKS[ver];

function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 2);
  }
  return result;
}

function rsRemainder(data, divisor) {
  const result = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => { result[i] ^= gfMul(coef, factor); });
  }
  return result;
}

function alignmentPositions(ver) {
  if (ver === 1) return [];
  const count = Math.floor(ver / 7) + 2;
  const size = ver * 4 + 17;
  const step = Math.ceil((ver * 4 + 4) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
  return result;
}

export function qrMatrix(text, forcedMask = -1) {
  const bytes = [...new TextEncoder().encode(String(text))];
  let ver = 1;
  while (ver <= 10 && 4 + 8 * (ver <= 9 ? 1 : 2) + bytes.length * 8 > dataCodewords(ver) * 8) ver += 1;
  if (ver > 10) throw new Error('QR text too long');
  const size = ver * 4 + 17;

  // Data bits, terminator and padding.
  const bits = [];
  const push = (value, length) => { for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1); };
  push(4, 4);
  push(bytes.length, ver <= 9 ? 8 : 16);
  for (const byte of bytes) push(byte, 8);
  const capacity = dataCodewords(ver) * 8;
  push(0, Math.min(4, capacity - bits.length));
  push(0, (8 - bits.length % 8) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  // Error correction blocks, interleaved.
  const blockCount = QR_BLOCKS[ver];
  const eccLength = QR_ECC[ver];
  const raw = Math.floor(rawModules(ver) / 8);
  const shortBlocks = blockCount - raw % blockCount;
  const shortLength = Math.floor(raw / blockCount);
  const divisor = rsDivisor(eccLength);
  const blocks = [];
  for (let i = 0, k = 0; i < blockCount; i += 1) {
    const chunk = data.slice(k, k + shortLength - eccLength + (i < shortBlocks ? 0 : 1));
    k += chunk.length;
    const ecc = rsRemainder(chunk, divisor);
    if (i < shortBlocks) chunk.push(0);
    blocks.push(chunk.concat(ecc));
  }
  const codewords = [];
  for (let i = 0; i < blocks[0].length; i += 1) {
    blocks.forEach((block, j) => {
      if (i !== shortLength - eccLength || j >= shortBlocks) codewords.push(block[i]);
    });
  }

  const modules = Array.from({length: size}, () => new Array(size).fill(false));
  const fixed = Array.from({length: size}, () => new Array(size).fill(false));
  const set = (x, y, dark) => { modules[y][x] = dark; fixed[y][x] = true; };
  for (let i = 0; i < size; i += 1) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx; const y = cy + dy;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dist !== 2 && dist !== 4);
      }
    }
  }
  const align = alignmentPositions(ver);
  align.forEach((ay, i) => align.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }));
  const drawFormat = mask => {
    const value = mask; // level M has format bits 00
    let rem = value;
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const word = ((value << 10) | rem) ^ 0x5412;
    const bit = i => ((word >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const word = (ver << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((word >>> i) & 1) === 1;
      const a = size - 11 + i % 3; const b = Math.floor(i / 3);
      set(a, b, dark); set(b, a, dark);
    }
  }

  // Zigzag placement.
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fixed[y][x] && index < codewords.length * 8) {
          modules[y][x] = ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) === 1;
          index += 1;
        }
      }
    }
  }

  const MASKS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0,
  ];
  const applyMask = mask => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) if (!fixed[y][x] && MASKS[mask](x, y)) modules[y][x] = !modules[y][x];
    }
  };

  let best = forcedMask;
  if (best < 0) {
    let lowest = Infinity;
    for (let mask = 0; mask < 8; mask += 1) {
      applyMask(mask); drawFormat(mask);
      const score = qrPenalty(modules);
      if (score < lowest) { lowest = score; best = mask; }
      applyMask(mask);
    }
  }
  applyMask(best);
  drawFormat(best);
  return modules;
}

function qrPenalty(m) {
  const size = m.length;
  let result = 0;
  const addHistory = (length, history) => {
    if (history[0] === 0) length += size;
    history.pop();
    history.unshift(length);
  };
  const countPatterns = h => {
    const n = h[1];
    const core = n > 0 && h[2] === n && h[3] === n * 3 && h[4] === n && h[5] === n;
    return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
  };
  const scanLine = get => {
    let color = false; let run = 0; const history = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < size; i += 1) {
      if (get(i) === color) {
        run += 1;
        if (run === 5) result += 3;
        else if (run > 5) result += 1;
      } else {
        addHistory(run, history);
        if (!color) result += countPatterns(history) * 40;
        color = get(i);
        run = 1;
      }
    }
    if (color) { addHistory(run, history); run = 0; }
    run += size;
    addHistory(run, history);
    result += countPatterns(history) * 40;
  };
  for (let y = 0; y < size; y += 1) scanLine(x => m[y][x]);
  for (let x = 0; x < size; x += 1) scanLine(y => m[y][x]);
  let dark = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (m[y][x]) dark += 1;
      if (y < size - 1 && x < size - 1) {
        const c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) result += 3;
      }
    }
  }
  const total = size * size;
  result += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return result;
}

// ---------- Planning (pure) ----------
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const CN_MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const EN_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

const DAY_MS = 86400000;
const utcDay = key => Date.UTC(...key.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)));

// The official Chinese calendar, one number per lunar year: bits 15–4 say
// whether months 1–12 have 30 days, the low four bits name the leap month and
// bit 16 gives that leap month 30 days. Browsers' own Chinese calendars are
// astronomical models that start some months a day off (正月 2027 and 2030 in
// ICU 78) and are missing from older in-app browsers, so they only serve
// dates outside this table. Checked against the Hong Kong Observatory tables.
const LUNAR_START = {year: 2024, day: utcDay('2024-02-10')};
const LUNAR_YEARS = [0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, 0x05aa0,
  0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250];
const LUNAR_MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];

function tableLunar(dateKey) {
  let left = Math.round((utcDay(dateKey) - LUNAR_START.day) / DAY_MS);
  if (!(left >= 0)) return '';
  for (const info of LUNAR_YEARS) {
    const leap = info & 0xf;
    for (let month = 1; month <= 12; month += 1) {
      const lengths = [info & (0x10000 >> month) ? 30 : 29, ...(month === leap ? [info & 0x10000 ? 30 : 29] : [])];
      for (const [index, length] of lengths.entries()) {
        if (left < length) return `农历${index ? '闰' : ''}${LUNAR_MONTHS[month - 1]}${LUNAR_DAYS[left]}`;
        left -= length;
      }
    }
  }
  return '';
}

export function lunarLabel(dateKey) {
  const known = tableLunar(dateKey);
  if (known) return known;
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {month: 'long', day: 'numeric'})
      .formatToParts(new Date(y, m - 1, d, 12));
    const month = parts.find(part => part.type === 'month')?.value ?? '';
    const day = Number(parts.find(part => part.type === 'day')?.value);
    if (!/月$/.test(month) || !(day >= 1 && day <= 30)) return '';
    return `农历${month.replace(/十一月$/, '冬月').replace(/十二月$/, '腊月')}${LUNAR_DAYS[day - 1]}`;
  } catch {
    return '';
  }
}

// Festivals worth a small tag on the page, solar and lunar.
const SOLAR_FESTIVALS = {
  '01-01': '🎉 元旦', '02-14': '💝 情人节', '03-08': '🌷 妇女节', '04-01': '🤡 愚人节', '05-01': '🛠️ 劳动节',
  '05-04': '🌱 青年节', '06-01': '🎈 儿童节', '09-10': '🍎 教师节', '10-01': '🇨🇳 国庆节', '10-31': '🎃 万圣夜',
  '12-24': '🍎 平安夜', '12-25': '🎄 圣诞节',
};
const LUNAR_FESTIVALS = {
  '正月初一': '🧧 春节', '正月十五': '🏮 元宵节', '五月初五': '🐉 端午节', '七月初七': '💞 七夕',
  '八月十五': '🥮 中秋节', '九月初九': '🍂 重阳节', '腊月初八': '🥣 腊八节',
};
// 除夕 is the last day of 腊月, which may be 廿九 or 三十, so look at tomorrow.
function isNewYearsEve(dateKey) {
  if (!/^\d{4}-(01|02)-/.test(dateKey)) return false;
  const next = new Date(utcDay(dateKey) + DAY_MS).toISOString().slice(0, 10);
  return lunarLabel(next) === '农历正月初一';
}
// 清明 and 冬至 follow the sun; the usual century formula gives their day in
// Beijing for 2022–2099 (冬至 2021 is its one exception).
function solarTermOf(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const short = year % 100;
  if (year < 2022 || year > 2099) return '';
  if (month === 4 && day === Math.floor(short * 0.2422 + 4.81) - Math.floor(short / 4)) return '🌿 清明';
  if (month === 12 && day === Math.floor(short * 0.2422 + 21.94) - Math.floor(short / 4)) return '🥟 冬至';
  return '';
}
export function festivalOf(dateKey, lunar = lunarLabel(dateKey)) {
  const lunarFestival = LUNAR_FESTIVALS[lunar.replace(/^农历/, '')];
  if (lunarFestival) return lunarFestival;
  if (isNewYearsEve(dateKey)) return '🧨 除夕';
  const term = solarTermOf(dateKey);
  if (term) return term;
  return SOLAR_FESTIVALS[dateKey.slice(5)] ?? '';
}

const LEAD_EMOJI = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*)️?\s*/u;
export function splitEmoji(summary = '') {
  const text = String(summary).trim();
  const match = LEAD_EMOJI.exec(text);
  return match ? {emoji: match[1], title: text.slice(match[0].length).trim() || text} : {emoji: '', title: text};
}

// What the day is "good for", in the spirit of an almanac's 宜 / 忌.
const GOOD_FOR = {
  cute: '抱抱玩偶', fantasy: '重温电影', music: '单曲循环', kpop: '打 call 应援', anime: '重温动画',
  tech: '更新系统', game: '开一局游戏', birthday: '唱生日歌', other: '撒花庆祝',
};
const AVOID = ['忘记纪念日', '错过首发', '剧透', '把奶茶放凉', '熬夜追更', '已读不回', '跳过片头曲'];

function hashKey(text) {
  let h = 2166136261;
  for (const char of String(text)) h = Math.imul(h ^ char.codePointAt(0), 16777619);
  return h >>> 0;
}

export function almanac(events, dateKey) {
  if (!events.length) return {good: ['发呆', '喝奶茶', '订阅新日历'], avoid: '内耗'};
  const good = [];
  if (events.some(event => /生日/.test(event.summary ?? ''))) good.push('唱生日歌');
  for (const event of events) {
    const verb = GOOD_FOR[event.category?.id] ?? GOOD_FOR.other;
    if (!good.includes(verb)) good.push(verb);
  }
  for (const extra of ['撒花庆祝', '订阅日历']) if (good.length < 3 && !good.includes(extra)) good.push(extra);
  return {good: good.slice(0, 3), avoid: AVOID[hashKey(dateKey) % AVOID.length]};
}

function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function dayFacts(dateKey) {
  const date = keyToDate(dateKey);
  const year = date.getFullYear();
  const start = new Date(year, 0, 1, 12);
  const end = new Date(year, 11, 31, 12);
  const dayOfYear = Math.round((date - start) / 86400000) + 1;
  const lunar = lunarLabel(dateKey);
  return {
    year, month: date.getMonth() + 1, day: date.getDate(),
    weekday: WEEKDAYS[date.getDay()], cnMonth: CN_MONTHS[date.getMonth()], enMonth: EN_MONTHS[date.getMonth()],
    dayOfYear, daysLeft: Math.round((end - date) / 86400000), lunar,
    festival: festivalOf(dateKey, lunar),
  };
}

export const MAX_ROWS = 6;

// Everything the poster shows, decided before any drawing.
export function planDayPoster({dateKey, todayKey = dateKey, events = [], upcoming = [], favorites = new Set(), siteUrl = '', anniversary = () => null, bubble = ''}) {
  const fav = event => favorites.has(event.calendarId);
  const ordered = [...events].sort((a, b) => Number(fav(b)) - Number(fav(a)));
  const rows = ordered.slice(0, MAX_ROWS).map(event => {
    const {emoji, title} = splitEmoji(event.summary ?? '');
    const years = anniversary(event);
    return {
      emoji: emoji || event.visual?.emoji || '✨',
      title: title || '未命名事件',
      calendar: event.calendarTitle ?? '',
      favorite: fav(event),
      mascot: event.mascot ?? 'pagey',
      colors: event.visual?.colors?.length ? event.visual.colors : ['#ffe3ec', '#fff3c9'],
      accent: event.visual?.accent ?? '#c7486c',
      badge: years ? {text: years.milestone ? `🎉 ${years.label}` : years.label, milestone: !!years.milestone}
        : /生日/.test(title) ? {text: '🎂 生日', birthday: true} : null,
    };
  });
  const rest = ordered.slice(MAX_ROWS);
  const isToday = dateKey === todayKey;
  const facts = dayFacts(dateKey);
  const lead = rows[0];
  const base = String(siteUrl || '').replace(/[#?].*$/, '');
  const mascots = [...new Set(rows.map(row => row.mascot))];
  return {
    dateKey, isToday, facts, rows,
    more: rest.length ? {count: rest.length, names: [...new Set(rest.map(event => event.calendarTitle ?? ''))].filter(Boolean)} : null,
    count: events.length,
    favoriteCount: rows.filter(row => row.favorite).length,
    mascots: mascots.length ? mascots : ['pagey'],
    bubble: String(bubble || (events.length ? `${isToday ? '今天' : '这天'}值得纪念！` : '今天就好好休息吧')),
    palette: lead ? {colors: lead.colors, accent: lead.accent} : {colors: ['#fff1c9', '#ffe1ea'], accent: '#c7486c'},
    almanac: almanac(events, dateKey),
    upcoming: events.length ? [] : upcoming.slice(0, 3).map(event => ({
      ...splitEmoji(event.summary ?? ''), calendar: event.calendarTitle ?? '', daysAway: event.daysAway ?? 0,
      accent: event.visual?.accent ?? '#c7486c', colors: event.visual?.colors ?? ['#ffe3ec'],
    })),
    url: base ? `${base}#d=${dateKey}` : '',
    label: isToday ? '今天' : `${facts.month}月${facts.day}日`,
  };
}

// ---------- Drawing ----------
export const POSTER_WIDTH = 1080;
const W = POSTER_WIDTH;
const INK = '#3a261c';
const INK_SOFT = '#6b5242';
const INK_MUTED = '#8c7262';
const PAPER = '#fffdf7';
const SEAL_RED = '#e5484d';
const GOLD = '#ffcf4a';
const FAMILY = '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "OPPO Sans", "vivo Sans", "HONOR Sans CN", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", "Hiragino Sans GB", "WenQuanYi Micro Hei", -apple-system, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const font = (size, weight = 400) => `${weight} ${size}px ${FAMILY}`;

// The shelf's own icon, for the brand line and the middle of the QR code.
export const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><rect width="64" height="64" rx="18" fill="#fff2d4"/><path d="M15 20c0-5 4-9 9-9h16c5 0 9 4 9 9v27c0 5-4 9-9 9H24c-5 0-9-4-9-9V20Z" fill="#fffdf7" stroke="#7b4b2f" stroke-width="3"/><path d="M15 22c0-6 4-11 9-11h16c5 0 9 5 9 11v6H15v-6Z" fill="#ffd9e4" stroke="#7b4b2f" stroke-width="3"/><path d="M25 8v9M39 8v9" stroke="#7b4b2f" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="37" r="3.4" fill="#ffcda8"/><circle cx="33" cy="37" r="3.4" fill="#ffe890"/><circle cx="42" cy="37" r="3.4" fill="#caecd8"/><circle cx="24" cy="47" r="3.4" fill="#bfe5ff"/><path d="M44.7 42.8c1.6-3.4 6.7-1.9 6.7 1.8 0 3.8-5.4 6.3-6.7 8.1-1.4-1.8-6.7-4.3-6.7-8.1 0-3.7 5-5.2 6.7-1.8Z" fill="#c7486c" stroke="#7b4b2f" stroke-width="2" stroke-linejoin="round"/></svg>';

function hexRgb(hex) {
  const value = /^#([0-9a-f]{6})$/i.exec(String(hex ?? ''))?.[1] ?? 'c7486c';
  return [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16));
}
export function mix(a, b, t) {
  const x = hexRgb(a); const y = hexRgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
function alpha(hex, a) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
// Accents are tuned for chips; on paper big type needs a deeper shade.
function deepen(hex, min = 0.32) {
  const [r, g, b] = hexRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.55 ? mix(hex, INK, Math.min(0.6, lum - min)) : hex;
}

function rounded(ctx, x, y, w, h, r) {
  const radius = typeof r === 'number' ? [r, r, r, r] : r;
  const [tl, tr, br, bl] = radius.map(v => Math.min(v, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function sparkle(ctx, x, y, s, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fillStyle = fill;
  ctx.fill();
}

const graphemes = text => (typeof Intl !== 'undefined' && Intl.Segmenter
  ? [...new Intl.Segmenter('zh', {granularity: 'grapheme'}).segment(text)].map(part => part.segment)
  : Array.from(text));

// Wraps by grapheme (CJK has no spaces), keeps latin words together where it
// can, and ends the last line with an ellipsis when the text runs over.
export function wrapText(measure, text, maxWidth, maxLines) {
  const tokens = [];
  for (const g of graphemes(String(text))) {
    const last = tokens[tokens.length - 1];
    if (last && /^[A-Za-z0-9.'’&-]+$/.test(last) && /^[A-Za-z0-9.'’&-]$/.test(g)) tokens[tokens.length - 1] += g;
    else tokens.push(g);
  }
  const lines = [];
  let line = '';
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const next = line + token;
    if (measure(next) <= maxWidth || !line) {
      line = next;
      continue;
    }
    if (lines.length === maxLines - 1) {
      const rest = line + tokens.slice(i).join('');
      let cut = graphemes(rest);
      while (cut.length && measure(`${cut.join('')}…`) > maxWidth) cut.pop();
      lines.push(`${cut.join('').trimEnd()}…`);
      return lines;
    }
    lines.push(line.trimEnd());
    line = token.trimStart();
  }
  if (line) lines.push(line);
  return lines;
}

function pill(ctx, x, y, text, {size = 26, fill, ink = INK, weight = 700, padX = 18, height = size + 20, align = 'left'}) {
  ctx.font = font(size, weight);
  const width = ctx.measureText(text).width + padX * 2;
  const left = align === 'right' ? x - width : x;
  rounded(ctx, left, y, width, height, height / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, left + padX, y + height / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return width;
}

function withShadow(ctx, color, blur, dy, draw) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = dy;
  draw();
  ctx.restore();
}

function seededRandom(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function drawQr(ctx, modules, x, y, size, logo) {
  const count = modules.length;
  const cell = size / count;
  ctx.fillStyle = INK;
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (!modules[row][col]) continue;
      const finder = (row < 7 && col < 7) || (row < 7 && col >= count - 7) || (row >= count - 7 && col < 7);
      if (finder) continue;
      ctx.beginPath();
      ctx.arc(x + (col + 0.5) * cell, y + (row + 0.5) * cell, cell * 0.47, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rounded finder eyes read as friendlier and still scan everywhere.
  for (const [col, row] of [[0, 0], [count - 7, 0], [0, count - 7]]) {
    const fx = x + col * cell; const fy = y + row * cell;
    rounded(ctx, fx, fy, cell * 7, cell * 7, cell * 2);
    ctx.fillStyle = INK; ctx.fill();
    rounded(ctx, fx + cell, fy + cell, cell * 5, cell * 5, cell * 1.4);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    rounded(ctx, fx + cell * 2, fy + cell * 2, cell * 3, cell * 3, cell);
    ctx.fillStyle = INK; ctx.fill();
  }
  if (logo) {
    const box = cell * 9;
    const lx = x + (size - box) / 2; const ly = y + (size - box) / 2;
    rounded(ctx, lx, ly, box, box, box * 0.28);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.drawImage(logo, lx + cell * 1.2, ly + cell * 1.2, box - cell * 2.4, box - cell * 2.4);
  }
}

// A round postmark: "今日份 · N 件 · 纪念日", stamped at an angle.
function drawStamp(ctx, cx, cy, plan) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.24);
  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = SEAL_RED;
  ctx.fillStyle = SEAL_RED;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.stroke();
  for (const side of [-1, 1]) sparkle(ctx, side * 58, 6, 7, SEAL_RED);
  ctx.textAlign = 'center';
  ctx.font = font(22, 700);
  ctx.fillText(plan.isToday ? '今日份' : '这一天', 0, -34);
  if (plan.count) {
    ctx.font = font(60, 900);
    const n = String(plan.count);
    const nw = ctx.measureText(n).width;
    ctx.font = font(24, 700);
    const uw = ctx.measureText('件').width;
    const left = -(nw + uw + 4) / 2;
    ctx.textAlign = 'left';
    ctx.font = font(60, 900);
    ctx.fillText(n, left, 26);
    ctx.font = font(24, 700);
    ctx.fillText('件', left + nw + 4, 24);
    ctx.textAlign = 'center';
  } else {
    ctx.font = font(40, 900);
    ctx.fillText('放空', 0, 20);
  }
  ctx.font = font(20, 700);
  ctx.fillText(plan.count ? '纪念日' : '日', 0, 54);
  ctx.restore();
}

function drawMascot(ctx, image, emoji, cx, cy, size, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  // A soft ground shadow so the characters stand on the page.
  ctx.fillStyle = 'rgba(58,38,28,0.10)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.46, size * 0.36, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  if (image) ctx.drawImage(image, -size / 2, -size / 2, size, size);
  else {
    ctx.fillStyle = '#000000';
    ctx.font = font(size * 0.62);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji || '🗓️', 0, 0);
  }
  if (emoji && image) {
    const r = size * 0.17;
    ctx.fillStyle = '#000000';
    const bx = size * 0.34; const by = size * 0.3;
    withShadow(ctx, 'rgba(58,38,28,0.18)', 10, 4, () => {
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
    });
    ctx.font = font(r * 1.15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, bx, by + r * 0.06);
  }
  ctx.restore();
}

/**
 * Draws the poster and returns the canvas.
 * env.createCanvas(w, h) makes a canvas; env.loadSvg(markup) resolves to an
 * image (or null); env.mascotSvg(id) gives a mascot's standalone SVG markup.
 */
export async function drawDayPoster(plan, env) {
  const load = async markup => {
    if (!markup || !env.loadSvg) return null;
    try { return await env.loadSvg(markup); } catch { return null; }
  };
  const [logo, ...mascots] = await Promise.all([load(LOGO_SVG), ...plan.mascots.map(id => load(env.mascotSvg?.(id)))]);
  const qr = plan.url ? qrMatrix(plan.url) : null;

  // ---- Measure the variable part first ----
  const probe = env.createCanvas(10, 10).getContext('2d');
  const titleWidth = row => 980 - 236 - (row.badgeWidth ? row.badgeWidth + 18 : 0) - 24;
  for (const row of plan.rows) {
    probe.font = font(26, 700);
    row.badgeWidth = row.badge ? probe.measureText(row.badge.text).width + 36 : 0;
    probe.font = font(36, 700);
    row.lines = wrapText(text => probe.measureText(text).width, `${row.emoji} ${row.title}`, titleWidth(row), 2);
    row.height = 52 + row.lines.length * 48 + 34;
  }
  const listTop = 936;
  let listHeight;
  if (plan.rows.length) {
    listHeight = plan.rows.reduce((sum, row) => sum + row.height + 18, 0) + (plan.more ? 76 : 0);
  } else {
    listHeight = 130 + (plan.upcoming.length ? 50 + plan.upcoming.length * 96 : 0);
  }
  const footerH = 286;
  let cardBottom = listTop + listHeight + 30 + footerH + 40;
  const H = Math.max(1440, cardBottom + 96);
  cardBottom = H - 96;
  const footerTop = cardBottom - 40 - footerH;

  const canvas = env.createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const {colors, accent: rawAccent} = plan.palette;
  const accent = deepen(rawAccent);
  const tintA = mix(colors[0], '#ffffff', 0.25);
  const tintB = mix(colors[1] ?? colors[0], '#ffffff', 0.35);
  const random = seededRandom(hashKey(plan.dateKey));

  // ---- Background: soft gradient, dot grid and confetti ----
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, tintA);
  bg.addColorStop(1, tintB);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.78, 120, 20, W * 0.78, 120, 520);
  glow.addColorStop(0, 'rgba(255,255,255,0.75)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(INK, 0.06);
  for (let y = 18; y < H; y += 34) for (let x = 18; x < W; x += 34) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  const confetti = ['#ff8fb0', '#ffd75e', '#7fe0c9', '#8fb4ff', '#c9a7ff', '#ff9f7a'];
  for (let i = 0; i < 26; i += 1) {
    const side = i % 2 === 0;
    const x = side ? 8 + random() * 44 : W - 52 + random() * 44;
    const y = 120 + random() * (H - 200);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * Math.PI);
    ctx.fillStyle = confetti[i % confetti.length];
    if (i % 3 === 0) sparkle(ctx, 0, 0, 9 + random() * 6, '#ffffff');
    else rounded(ctx, -7, -3, 14, 6, 3), ctx.fill();
    ctx.restore();
  }

  // ---- Brand line ----
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(34, 700);
  const brand = 'ICS Calendar Shelf';
  ctx.font = font(26, 400);
  const sub = plan.isToday ? '每日纪念日' : '纪念日海报';
  const subW = ctx.measureText(sub).width;
  ctx.font = font(34, 700);
  const brandW = ctx.measureText(brand).width;
  const total = 50 + 14 + brandW + 30 + subW;
  let bx = (W - total) / 2;
  if (logo) ctx.drawImage(logo, bx, 50, 50, 50);
  bx += 64;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(brand, bx, 88);
  bx += brandW + 14;
  ctx.fillStyle = alpha(INK, 0.25);
  ctx.fillRect(bx, 60, 2, 32);
  bx += 16;
  ctx.font = font(26, 400);
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(sub, bx, 86);

  // ---- The page ----
  const X0 = 56; const X1 = W - 56; const CARD_TOP = 140;
  withShadow(ctx, 'rgba(58,38,28,0.20)', 50, 22, () => {
    rounded(ctx, X0, CARD_TOP, X1 - X0, cardBottom - CARD_TOP, 46);
    ctx.fillStyle = PAPER;
    ctx.fill();
  });

  // Header band in the lead calendar's colour.
  const BAND = 124;
  ctx.save();
  rounded(ctx, X0, CARD_TOP, X1 - X0, BAND, [46, 46, 0, 0]);
  const band = ctx.createLinearGradient(X0, 0, X1, 0);
  band.addColorStop(0, accent);
  band.addColorStop(1, mix(accent, colors[1] ?? colors[0], 0.35));
  ctx.fillStyle = band;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let x = X0 - 40; x < X1; x += 46) { ctx.beginPath(); ctx.moveTo(x, CARD_TOP + BAND); ctx.lineTo(x + 24, CARD_TOP + BAND); ctx.lineTo(x + 84, CARD_TOP); ctx.lineTo(x + 60, CARD_TOP); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(44, 700);
  ctx.textAlign = 'left';
  ctx.fillText(`${plan.facts.year} · ${plan.facts.cnMonth}`, X0 + 50, CARD_TOP + 80);
  ctx.textAlign = 'right';
  ctx.font = font(30, 700);
  ctx.fillText(plan.facts.enMonth, X1 - 50, CARD_TOP + 62);
  ctx.font = font(22, 400);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(`今年第 ${plan.facts.dayOfYear} 天 · 还剩 ${plan.facts.daysLeft} 天`, X1 - 50, CARD_TOP + 96);

  // Binding rings over the top edge.
  for (const rx of [W / 2 - 150, W / 2 + 150]) {
    ctx.fillStyle = alpha(INK, 0.55);
    ctx.beginPath(); ctx.ellipse(rx, CARD_TOP + 30, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#b9a99b';
    ctx.beginPath(); ctx.moveTo(rx, CARD_TOP + 30); ctx.lineTo(rx, CARD_TOP - 26); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#efe7de';
    ctx.beginPath(); ctx.moveTo(rx - 2, CARD_TOP + 24); ctx.lineTo(rx - 2, CARD_TOP - 22); ctx.stroke();
  }

  // Perforation where the page tears off.
  const perfY = CARD_TOP + BAND;
  ctx.fillStyle = PAPER;
  for (let x = X0 + 30; x < X1 - 20; x += 26) { ctx.beginPath(); ctx.arc(x, perfY, 5, 0, Math.PI * 2); ctx.fill(); }

  // ---- Date block ----
  const numX = 278;
  const day = String(plan.facts.day);
  ctx.textAlign = 'center';
  ctx.font = font(300, 900);
  ctx.fillStyle = mix(accent, '#ffffff', 0.72);
  ctx.fillText(day, numX + 9, 572 + 9);
  ctx.fillStyle = accent;
  ctx.fillText(day, numX, 572);
  ctx.font = font(44, 700);
  ctx.fillStyle = INK;
  ctx.fillText(plan.facts.weekday, numX, 640);
  if (plan.facts.lunar) {
    ctx.font = font(28, 400);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(plan.facts.lunar, numX, 684);
  }

  if (plan.facts.festival) pill(ctx, 104, 288, plan.facts.festival, {size: 28, fill: alpha(SEAL_RED, 0.12), ink: SEAL_RED, height: 50, padX: 20});

  // Mascots gather on the right, the lead one biggest.
  const spots = [[748, 486, 226, 0], [916, 552, 150, 0.12], [598, 566, 134, -0.12]];
  const order = [1, 2, 0].filter(i => i < plan.mascots.length);
  for (const i of order) {
    const [cx, cy, size, angle] = spots[i];
    const emoji = plan.rows.find(row => row.mascot === plan.mascots[i])?.emoji ?? '';
    drawMascot(ctx, mascots[i], emoji, cx, cy, size, angle);
  }
  // A speech bubble from the lead character.
  ctx.font = font(28, 700);
  const said = wrapText(text => ctx.measureText(text).width, plan.bubble, 352, 1)[0] ?? '';
  const bw = ctx.measureText(said).width + 44;
  const bubbleRight = Math.min(820, 748 + 40);
  const bubbleLeft = Math.max(446, bubbleRight - bw);
  withShadow(ctx, 'rgba(58,38,28,0.12)', 12, 4, () => {
    rounded(ctx, bubbleLeft, 298, bubbleRight - bubbleLeft, 58, 29);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bubbleRight - 92, 352); ctx.lineTo(bubbleRight - 66, 382); ctx.lineTo(bubbleRight - 62, 352);
    ctx.fill();
  });
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(said, (bubbleLeft + bubbleRight) / 2, 337);
  if (!plan.rows.length) {
    ctx.fillStyle = INK_MUTED;
    ctx.font = font(34, 700);
    ctx.textAlign = 'left';
    ctx.fillText('z', 624, 470); ctx.font = font(26, 700); ctx.fillText('z', 598, 444); ctx.font = font(20, 700); ctx.fillText('z', 578, 424);
  }
  drawStamp(ctx, 912, 350, plan);

  // ---- 宜 / 忌 ----
  const almanacTop = 716;
  rounded(ctx, 92, almanacTop, W - 184, 132, 26);
  ctx.fillStyle = mix(colors[0], '#ffffff', 0.5);
  ctx.fill();
  const seal = (y, char, fill) => {
    rounded(ctx, 120, y, 52, 52, 12);
    ctx.fillStyle = fill; ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = font(32, 700);
    ctx.textAlign = 'center';
    ctx.fillText(char, 146, y + 38);
  };
  seal(almanacTop + 12, '宜', SEAL_RED);
  seal(almanacTop + 70, '忌', INK);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(32, 700);
  ctx.fillText(plan.almanac.good.join(' · '), 192, almanacTop + 50);
  ctx.font = font(32, 400);
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(plan.almanac.avoid, 192, almanacTop + 108);

  // ---- Events ----
  const heading = plan.rows.length ? `${plan.isToday ? '今日' : '这天的'}纪念日` : `${plan.label}没有纪念日`;
  ctx.textAlign = 'left';
  if (plan.rows.length) {
    sparkle(ctx, 112, listTop - 20, 15, accent);
    ctx.font = font(38, 700);
    ctx.fillStyle = INK;
    ctx.fillText(heading, 140, listTop - 6);
    const hw = ctx.measureText(heading).width;
    ctx.font = font(28, 400);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(`共 ${plan.count} 件`, 140 + hw + 16, listTop - 6);
    if (plan.favoriteCount) pill(ctx, 988, listTop - 44, '★ 收藏优先', {size: 22, fill: alpha(GOLD, 0.45), align: 'right', padX: 14, height: 40});
  }

  let y = listTop + 22;
  for (const row of plan.rows) {
    const h = row.height;
    const fill = mix(row.colors[0], '#ffffff', 0.45);
    withShadow(ctx, 'rgba(58,38,28,0.10)', 16, 6, () => {
      rounded(ctx, 92, y, W - 184, h, 26);
      ctx.fillStyle = fill;
      ctx.fill();
    });
    // Ticket notches and a tear line before the stub.
    ctx.fillStyle = PAPER;
    for (const nx of [92, W - 92]) { ctx.beginPath(); ctx.arc(nx, y + h / 2, 13, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = alpha(row.accent, 0.35);
    ctx.lineWidth = 3;
    ctx.setLineDash([2, 10]);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(212, y + 18); ctx.lineTo(212, y + h - 18); ctx.stroke();
    ctx.setLineDash([]);
    // Avatar.
    const ay = y + h / 2;
    ctx.beginPath(); ctx.arc(152, ay, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    const index = plan.mascots.indexOf(row.mascot);
    const image = index >= 0 ? mascots[index] : null;
    if (image) ctx.drawImage(image, 152 - 44, ay - 44, 88, 88);
    else { ctx.font = font(44); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText(row.emoji, 152, ay + 2); ctx.textBaseline = 'alphabetic'; }
    // Title, calendar, badge.
    ctx.textAlign = 'left';
    ctx.font = font(36, 700);
    ctx.fillStyle = INK;
    row.lines.forEach((line, i) => ctx.fillText(line, 236, y + 62 + i * 48));
    const metaY = y + 62 + row.lines.length * 48;
    ctx.fillStyle = deepen(row.accent, 0.4);
    ctx.beginPath(); ctx.arc(244, metaY - 9, 7, 0, Math.PI * 2); ctx.fill();
    ctx.font = font(26, 400);
    ctx.fillStyle = INK_SOFT;
    const calendar = `${row.favorite ? '★ ' : ''}${row.calendar}`;
    ctx.fillText(wrapText(text => ctx.measureText(text).width, calendar, 980 - 262 - 24, 1)[0] ?? '', 262, metaY);
    if (row.badge) {
      const fillBadge = row.badge.milestone ? GOLD : row.badge.birthday ? '#ffd1dd' : alpha(GOLD, 0.55);
      pill(ctx, 960, y + 24, row.badge.text, {size: 26, fill: fillBadge, align: 'right', padX: 18, height: 46});
    }
    y += h + 18;
  }
  if (plan.more) {
    const names = plan.more.names.join('、');
    ctx.font = font(26, 400);
    const text = wrapText(t => ctx.measureText(t).width, `还有 ${plan.more.count} 件：${names}`, W - 184 - 60, 1)[0];
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = alpha(INK, 0.3);
    ctx.lineWidth = 2;
    rounded(ctx, 92, y, W - 184, 58, 29);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = INK_SOFT;
    ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, y + 38);
    y += 76;
  }

  if (!plan.rows.length) {
    ctx.textAlign = 'center';
    ctx.font = font(46, 700);
    ctx.fillStyle = INK;
    ctx.fillText(heading, W / 2, listTop + 20);
    ctx.font = font(30, 400);
    ctx.fillStyle = INK_SOFT;
    ctx.fillText('平凡的一天，也值得好好过。', W / 2, listTop + 72);
    let uy = listTop + 150;
    if (plan.upcoming.length) {
      sparkle(ctx, 112, uy - 14, 13, accent);
      ctx.textAlign = 'left';
      ctx.font = font(32, 700);
      ctx.fillStyle = INK;
      ctx.fillText('接下来', 138, uy);
      uy += 30;
      for (const event of plan.upcoming) {
        rounded(ctx, 92, uy, W - 184, 80, 22);
        ctx.fillStyle = mix(event.colors[0] ?? '#ffe3ec', '#ffffff', 0.5);
        ctx.fill();
        const when = event.daysAway === 1 ? '明天' : `${event.daysAway} 天后`;
        const pw = pill(ctx, 112, uy + 18, when, {size: 24, fill: '#ffffff', ink: deepen(event.accent, 0.4), height: 44, padX: 16});
        ctx.font = font(30, 700);
        ctx.fillStyle = INK;
        ctx.textAlign = 'left';
        const label = `${event.emoji ? `${event.emoji} ` : ''}${event.title}`;
        const line = wrapText(t => ctx.measureText(t).width, label, W - 184 - pw - 70 - 200, 1)[0];
        ctx.fillText(line, 112 + pw + 20, uy + 50);
        ctx.font = font(22, 400);
        ctx.fillStyle = INK_MUTED;
        ctx.textAlign = 'right';
        ctx.fillText(wrapText(t => ctx.measureText(t).width, event.calendar, 190, 1)[0] ?? '', W - 116, uy + 49);
        uy += 96;
      }
    }
  }

  // ---- Footer: QR and how to use it ----
  rounded(ctx, 92, footerTop, W - 184, footerH, 34);
  ctx.fillStyle = mix(colors[1] ?? colors[0], '#ffffff', 0.45);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = font(44, 700);
  ctx.fillText('长按识别二维码', 132, footerTop + 86);
  ctx.font = font(30, 400);
  ctx.fillStyle = INK_SOFT;
  ctx.fillText(`看${plan.isToday ? '今天' : '这一天'}的全部纪念日`, 132, footerTop + 140);
  ctx.font = font(26, 400);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText('一键订阅进 iPhone · 安卓 · 华为日历', 132, footerTop + 190);
  ctx.font = font(24, 700);
  ctx.fillStyle = accent;
  ctx.fillText('ics.hackx64.eu.org', 132, footerTop + 240);
  if (qr) {
    const qs = 226;
    const qx = W - 92 - 30 - qs; const qy = footerTop + (footerH - qs) / 2;
    withShadow(ctx, 'rgba(58,38,28,0.12)', 14, 4, () => {
      rounded(ctx, qx - 14, qy - 14, qs + 28, qs + 28, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    });
    drawQr(ctx, qr, qx, qy, qs, logo);
  }

  // ---- Sign-off under the page ----
  ctx.textAlign = 'center';
  ctx.font = font(24, 400);
  ctx.fillStyle = alpha(INK, 0.55);
  ctx.fillText(`每一天都值得纪念 · ${plan.facts.year}.${String(plan.facts.month).padStart(2, '0')}.${String(plan.facts.day).padStart(2, '0')}`, W / 2, H - 38);
  return canvas;
}
