import { readdir, readFile, writeFile, mkdir, copyFile, mkdtemp, rename, rm, chmod } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCalendar, previewEvents, editableCopy, countCalendarAlarms, validatePublishedCalendar } from './ical-format.mjs';
import { bundleFeed, eventBlocks, eventId, eventNotes, reminderFeed, singleEvent } from './event-copies.mjs';
import { lastModified, renderDirectory, renderRobots, renderSitemap, renderStructuredData } from './site-pages.mjs';
import { SHARE_DIR, shareInfo, siteShareInfo, renderSharePage, shareSpecs, checkShareImages } from './share.mjs';

export const DEFAULT_BASE_URL = 'https://ics.hackx64.eu.org/';

export const CATEGORIES = {
  cute: { id: 'cute', label: '角色 / 萌系', emoji: '🌸', colors: ['#ffd6e7', '#fff0b8'] },
  fantasy: { id: 'fantasy', label: '欧美影视', emoji: '🎬', colors: ['#d9ccff', '#b8e6ff'] },
  music: { id: 'music', label: '音乐 / 演出', emoji: '🎵', colors: ['#ffd1ba', '#ffe680'] },
  kpop: { id: 'kpop', label: 'K-pop 女团', emoji: '💖', colors: ['#ffd6ea', '#e2dcff'] },
  anime: { id: 'anime', label: '动漫 / 特摄', emoji: '📺', colors: ['#ffe0d2', '#dfe8ff'] },
  tech: { id: 'tech', label: '科技 / 数码', emoji: '💻', colors: ['#dce9fb', '#eef1f6'] },
  game: { id: 'game', label: '游戏 / 二次元', emoji: '🎮', colors: ['#c9f0e6', '#d9e4ff'] },
  birthday: { id: 'birthday', label: '生日 / 纪念日', emoji: '🎂', colors: ['#ffe2f2', '#d8f8e1'] },
  other: { id: 'other', label: '其他', emoji: '🗓️', colors: ['#dce8ff', '#f4e4ff'] },
};

// Per-calendar look: each feed gets its own emoji and colours so that two
// calendars in the same category stay apart in the month view. The accent is
// the strong colour used for month-view dots and pills; the mascot names the
// original character drawn for it in assets/app.js (MASCOTS).
export const CALENDAR_VISUALS = {
  'Chiikawa小可爱主题日历_中文版_Apple兼容.ics': { emoji: '🐹', colors: ['#ffd6e7', '#fff0b8'], accent: '#e0719a', mascot: 'dango' },
  'hp_birthdays_cn_ios_strict.ics': { emoji: '🪄', colors: ['#d9ccff', '#b8e6ff'], accent: '#7a5cc9', mascot: 'owl' },
  'mayday_ios_icloud_named_calendar.ics': { emoji: '🎸', colors: ['#cfe0ff', '#ffe680'], accent: '#2f6bff', mascot: 'guitar' },
  'sanrio_birthdays_cn.ics': { emoji: '🎀', colors: ['#ffd0d6', '#ffe9f3'], accent: '#e0464f', mascot: 'bunny' },
  'jay_chou_cn.ics': { emoji: '🎹', colors: ['#ffe3b3', '#e8d9c9'], accent: '#c27a12', mascot: 'boba' },
  'genshin_birthdays_cn.ics': { emoji: '⭐', colors: ['#c9f0e6', '#d9e4ff'], accent: '#17917f', mascot: 'star' },
  'blackpink_cn.ics': { emoji: '🖤', colors: ['#ffc8dc', '#e9e2ea'], accent: '#d63c74', mascot: 'heartpop' },
  'ive_cn.ics': { emoji: '🦢', colors: ['#ffe0ec', '#dcefff'], accent: '#d4507f', mascot: 'swan' },
  'aespa_cn.ics': { emoji: '🛸', colors: ['#e2dcff', '#d8f2ff'], accent: '#6a4fd8', mascot: 'chip' },
  'le_sserafim_cn.ics': { emoji: '🔥', colors: ['#ffd9c2', '#fff0c4'], accent: '#d4561f', mascot: 'flame' },
  'illit_cn.ics': { emoji: '🧲', colors: ['#ffd6ea', '#fff3c4'], accent: '#e0559a', mascot: 'magnet' },
  'rescene_cn.ics': { emoji: '🌸', colors: ['#cff0e4', '#ffe2ec'], accent: '#2e957a', mascot: 'perfume' },
  'pokemon_cn.ics': { emoji: '⚡', colors: ['#fff1a8', '#d6f0ff'], accent: '#b07800', mascot: 'capsule' },
  'zelda_cn.ics': { emoji: '🗡️', colors: ['#d6f0d6', '#f5ecc4'], accent: '#2e8b57', mascot: 'sprout' },
  'doraemon_cn.ics': { emoji: '🔔', colors: ['#d6ecff', '#fff1b8'], accent: '#1e7fd6', mascot: 'bell' },
  'chibi_maruko_cn.ics': { emoji: '🍒', colors: ['#ffe0e3', '#fff3c4'], accent: '#d9434f', mascot: 'cherry' },
  'crayon_shinchan_cn.ics': { emoji: '🖍️', colors: ['#fff1c2', '#ffe0d0'], accent: '#c46f00', mascot: 'crayon' },
  'conan_cn.ics': { emoji: '🔍', colors: ['#dbe5ff', '#f3e8d6'], accent: '#2c4f9e', mascot: 'sleuth' },
  'saint_seiya_cn.ics': { emoji: '🌌', colors: ['#fff0c2', '#dcdcff'], accent: '#9c7a0c', mascot: 'cosmo' },
  'transformers_cn.ics': { emoji: '🤖', colors: ['#ffd6d6', '#dfe6ef'], accent: '#b71c1c', mascot: 'gearbot' },
  'avengers_cn.ics': { emoji: '🦸', colors: ['#ffd9d9', '#dde3ff'], accent: '#8e1b1b', mascot: 'cape' },
  'star_wars_cn.ics': { emoji: '🪐', colors: ['#dfe2ff', '#fff3c4'], accent: '#3a3f8f', mascot: 'planet' },
  'ultraman_cn.ics': { emoji: '🌟', colors: ['#ffd9dc', '#e4e9f2'], accent: '#d7263d', mascot: 'hero' },
  'slam_dunk_cn.ics': { emoji: '🏀', colors: ['#ffdcc4', '#ffe9a8'], accent: '#d0451b', mascot: 'hoop' },
  'twice_cn.ics': { emoji: '🍭', colors: ['#ffe2cc', '#ffd8ec'], accent: '#d83f87', mascot: 'candy' },
  'babymonster_cn.ics': { emoji: '👾', colors: ['#ffd9d9', '#ebe5f0'], accent: '#d7333f', mascot: 'monster' },
  'itzy_cn.ics': { emoji: '⚡', colors: ['#fff1b8', '#dbe8ff'], accent: '#2f6fd6', mascot: 'bolt' },
  'i_dle_cn.ics': { emoji: '🃏', colors: ['#ffd9e1', '#e7ddff'], accent: '#d6334f', mascot: 'card' },
  'loona_cn.ics': { emoji: '🌙', colors: ['#fff0c4', '#dfe3ff'], accent: '#4b5bc8', mascot: 'moon' },
  'apple_cn.ics': { emoji: '📱', colors: ['#d8e7fb', '#eef1f6'], accent: '#0a62cf', mascot: 'gizmo' },
  'labubu_cn.ics': { emoji: '🎁', colors: ['#f6e2cc', '#ffd9e2'], accent: '#b8865a', mascot: 'boxie' },
  'duffy_friends_cn.ics': { emoji: '🧸', colors: ['#fbe0e7', '#dcefff'], accent: '#d86f8c', mascot: 'stitchbear' },
  'mickey_friends_cn.ics': { emoji: '🎬', colors: ['#ffe1e1', '#fff3c9'], accent: '#d7263d', mascot: 'popcorn' },
  'openai_cn.ics': { emoji: '💬', colors: ['#cdf0e2', '#eef4f1'], accent: '#0d8a6a', mascot: 'bubble' },
  'anthropic_cn.ics': { emoji: '📚', colors: ['#fbdcca', '#fbf1e4'], accent: '#b5532f', mascot: 'lantern' },
  'google_cn.ics': { emoji: '🔍', colors: ['#dde6ff', '#fff3cf'], accent: '#3b5bdb', mascot: 'lens' },
  'microsoft_cn.ics': { emoji: '☁️', colors: ['#d6ecfa', '#eef7ff'], accent: '#0b74a3', mascot: 'cloud' },
  'tesla_cn.ics': { emoji: '⚡', colors: ['#fbd6d6', '#eef0f3'], accent: '#c4161c', mascot: 'battery' },
  'spacex_cn.ics': { emoji: '🚀', colors: ['#dbe1ee', '#fff0dc'], accent: '#33415c', mascot: 'rocket' },
};

function getGeneratedYear(generatedAt) {
  const parsed = new Date(generatedAt);
  if (Number.isNaN(parsed.getTime())) throw new Error('无效的生成时间');
  return parsed.getUTCFullYear();
}

function normalizeBaseUrl(baseUrl) {
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

function encodeCalendarFileName(fileName) {
  return encodeURIComponent(fileName);
}

function createCalendarId(fileName) {
  const baseName = path.basename(fileName, path.extname(fileName));
  const id = baseName
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

  return id || 'calendar';
}

function deriveTitleFromFileName(fileName) {
  return path.basename(fileName, path.extname(fileName))
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectKeywords(fileName, title, events, category) {
  const baseName = path.basename(fileName, path.extname(fileName));
  const filenameKeywords = [
    baseName,
    baseName.replace(/[_-]+/g, ' '),
    ...(baseName.match(/[A-Za-z0-9]+/g) ?? []),
  ];
  const words = [
    ...filenameKeywords,
    title,
    category.label,
    ...events.slice(0, 10).map((event) => event.summary),
  ]
    .join(' ')
    .split(/[\s,，、|｜/\\]+/u)
    .map((word) => word.trim())
    .filter(Boolean);

  return [...new Set(words)].slice(0, 24);
}

export function extractCalendarTitle(fileName, icsContent) {
  const title = parseCalendar(icsContent).getFirstPropertyValue('x-wr-calname');
  if (typeof title === 'string' && title.trim()) return title.trim();

  return deriveTitleFromFileName(fileName);
}

export function extractCalendarDescription(icsContent) {
  const calendar = parseCalendar(icsContent);
  const value = calendar.getFirstPropertyValue('x-wr-caldesc') ?? calendar.getFirstPropertyValue('description');
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

// Company calendars mention products like Apple Music or Google Play, so
// they are matched by file name before any keyword.
const TECH_FILES = new Set(['apple_cn.ics', 'openai_cn.ics', 'anthropic_cn.ics', 'google_cn.ics', 'microsoft_cn.ics', 'tesla_cn.ics', 'spacex_cn.ics']);
// Franchise calendars whose event text (films, birthdays, music) would
// otherwise pull them onto the wrong shelf.
const ANIME_FILES = new Set(['ultraman_cn.ics', 'slam_dunk_cn.ics', 'doraemon_cn.ics', 'chibi_maruko_cn.ics', 'crayon_shinchan_cn.ics', 'conan_cn.ics', 'saint_seiya_cn.ics']);
const FILM_FILES = new Set(['transformers_cn.ics', 'avengers_cn.ics', 'star_wars_cn.ics']);

export function inferCategory(fileName, icsContent) {
  const title = extractCalendarTitle(fileName, icsContent);
  const haystack = `${fileName} ${title} ${icsContent}`.toLowerCase();

  if (TECH_FILES.has(fileName)) {
    return CATEGORIES.tech;
  }

  if (ANIME_FILES.has(fileName)) {
    return CATEGORIES.anime;
  }

  if (FILM_FILES.has(fileName)) {
    return CATEGORIES.fantasy;
  }

  // Named franchises first: their event text mentions music, birthdays and
  // films, which would otherwise pull them into the wrong shelf.
  if (haystack.includes('ultraman') || haystack.includes('奥特曼') || haystack.includes('slam dunk') || haystack.includes('灌篮高手')) {
    return CATEGORIES.anime;
  }

  if (haystack.includes('pokemon') || haystack.includes('宝可梦') || haystack.includes('zelda') || haystack.includes('塞尔达')) {
    return CATEGORIES.game;
  }

  if (haystack.includes('genshin') || haystack.includes('原神') || haystack.includes('hoyoverse')) {
    return CATEGORIES.game;
  }

  if (haystack.includes('k-pop') || haystack.includes('kpop') || haystack.includes('女团')) {
    return CATEGORIES.kpop;
  }

  if (haystack.includes('chiikawa') || haystack.includes('小可爱') || haystack.includes('sanrio') || haystack.includes('三丽鸥')
    || haystack.includes('labubu') || haystack.includes('the monsters') || haystack.includes('达菲') || haystack.includes('duffy') || haystack.includes('米奇和朋友们')) {
    return CATEGORIES.cute;
  }

  if (/(^|[^a-z0-9])hp([^a-z0-9]|$)/i.test(haystack) || haystack.includes('harry') || haystack.includes('potter') || haystack.includes('hogwarts') || haystack.includes('魔法')) {
    return CATEGORIES.fantasy;
  }

  if (haystack.includes('mayday') || haystack.includes('五月天') || haystack.includes('周杰伦') || haystack.includes('jay chou') || haystack.includes('concert') || haystack.includes('演唱') || haystack.includes('music') || haystack.includes('音乐')) {
    return CATEGORIES.music;
  }

  if (haystack.includes('birthday') || haystack.includes('生日') || haystack.includes('anniversary') || haystack.includes('纪念')) {
    return CATEGORIES.birthday;
  }

  return CATEGORIES.other;
}

export function parseIcsEvents(icsContent, generatedAt = new Date().toISOString()) {
  return previewEvents(parseCalendar(icsContent), getGeneratedYear(generatedAt));
}

export function buildCalendarRecord(fileName, icsContent, baseUrl = DEFAULT_BASE_URL, generatedAt = new Date().toISOString(), range = null) {
  const title = extractCalendarTitle(fileName, icsContent);
  const category = inferCategory(fileName, icsContent);
  const calendar = parseCalendar(icsContent);
  const events = previewEvents(calendar, getGeneratedYear(generatedAt));
  const dates = events.map((event) => event.date);
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const url = encodeCalendarFileName(fileName);
  const downloadUrl = `${normalizedBaseUrl}${url}`;
  const id = createCalendarId(fileName);
  const visual = {
    emoji: category.emoji,
    colors: category.colors,
    ...CALENDAR_VISUALS[fileName],
  };
  const description = extractCalendarDescription(icsContent);
  const monthEvents = range ? previewEvents(calendar, range.start, range.end, {markOneOff:true}) : events;
  const active = calendar.getAllSubcomponents('vevent').filter(c =>
    !c.hasProperty('recurrence-id') && String(c.getFirstPropertyValue('status')).toUpperCase() !== 'CANCELLED');
  const eventCount = active.length;
  const oneOffCount = active.filter(c => !c.hasProperty('rrule') && !c.hasProperty('rdate')).length;
  const share = shareInfo(fileName, normalizedBaseUrl);

  return {
    id,
    fileName,
    title,
    ...(description ? {description} : {}),
    category,
    url,
    downloadUrl,
    webcalUrl: downloadUrl.replace(/^https?:\/\//, 'webcal://'),
    importUrl: `./import/${url}`,
    ...(countCalendarAlarms(calendar) ? {quietUrl:`./import-quiet/${url}`} : {remindUrl:`${normalizedBaseUrl}remind/${url}`}),
    eventCount,
    oneOffCount,
    dateRange: {
      start: dates[0] ?? null,
      end: dates.at(-1) ?? null,
    },
    previewEvents: events.slice(0, 5),
    events: monthEvents,
    keywords: collectKeywords(fileName, title, events, category),
    visual,
    ...(share ? {share} : {}),
    generatedAt,
  };
}

function buildCalendarErrorRecord(fileName, baseUrl, generatedAt, error) {
  const title = deriveTitleFromFileName(fileName);
  const category = CATEGORIES.other;
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const url = encodeCalendarFileName(fileName);
  const downloadUrl = `${normalizedBaseUrl}${url}`;

  return {
    id: createCalendarId(fileName),
    fileName,
    title,
    category,
    url,
    downloadUrl,
    webcalUrl: downloadUrl.replace(/^https?:\/\//, 'webcal://'),
    eventCount: 0,
    dateRange: {
      start: null,
      end: null,
    },
    previewEvents: [],
    events: [],
    keywords: [],
    visual: {
      emoji: category.emoji,
      colors: category.colors,
    },
    parseWarning: error instanceof Error ? error.message : String(error),
    generatedAt,
  };
}

export async function generateCalendarIndex(rootDir = process.cwd(), baseUrl = DEFAULT_BASE_URL, generatedAt = new Date().toISOString()) {
  const year = getGeneratedYear(generatedAt);
  const previewYears = {start:year - 1,end:year + 3};
  const entries = await readdir(rootDir, { withFileTypes: true });
  const fileNames = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.ics'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const calendars = [];
  for (const fileName of fileNames) {
    try {
      const icsContent = await readFile(path.join(rootDir, fileName), 'utf8');
      calendars.push(buildCalendarRecord(fileName, icsContent, baseUrl, generatedAt, previewYears));
    } catch (error) {
      calendars.push(buildCalendarErrorRecord(fileName, baseUrl, generatedAt, error));
    }
  }

  if (new Set(calendars.map(c=>c.id)).size !== calendars.length) {
    throw new Error('源文件名规范化后有重复日历标识，请改名后重建');
  }
  const slugs = calendars.map(c=>c.share?.slug).filter(Boolean);
  if (new Set(slugs).size !== slugs.length) throw new Error('分享短名重复，请在 scripts/share.mjs 里改名');
  return {
    generatedAt, previewYears,
    share: siteShareInfo(normalizeBaseUrl(baseUrl)),
    totalCalendars: calendars.length,
    totalEvents: calendars.reduce((total, calendar) => total + calendar.eventCount, 0),
    categories: Object.values(CATEGORIES),
    calendars,
  };
}

// The page ships this index, so it holds only what the first screen needs:
// event stories and source links wait in notes/, and keywords that merely
// repeat the title or an event name are already found by the search.
export function serializeIndex(index) {
  return JSON.stringify({...index, calendars:index.calendars.map(({events, previewEvents, dateRange, generatedAt, keywords, ...calendar}) => {
    const dates = new Map();
    const searchable = [calendar.title, calendar.description, calendar.category.label, ...events.map(e=>e.summary)].join('\n').toLowerCase();
    const extra = keywords.filter(word => !searchable.includes(word.toLowerCase()));
    for (const {summary, date, sourceUrl, ...details} of events) {
      const key = JSON.stringify([summary,details]);
      if (!dates.has(key)) dates.set(key, {summary,details,keys:[]});
      dates.get(key).keys.push(date.replaceAll('-', ''));
    }
    return {...calendar, ...(extra.length ? {keywords:extra} : {}), eventSeries:[...dates.values()].map(({summary,keys,details})=>
      [summary,keys.join(''),...(Object.keys(details).length ? [details] : [])])};
  })})+'\n';
}

const HASHED_ASSETS = ['assets/app.js','assets/styles.css'];
// Modules that app.js loads on demand. The build stamps each with its own
// content hash inside app.js, so app.js's hash changes with them too.
const LAZY_MODULES = ['day-poster.js','calendar-merge.js'].map(name => ({file:`assets/${name}`, importer:'assets/app.js', specifier:`./${name}`}));

export function stampLazyModule(importerSource, specifier, content) {
  const pattern = new RegExp(`(["'])${specifier.replace(/[.]/g, '\\.')}\\1`, 'g');
  const matches = importerSource.match(pattern) ?? [];
  if (matches.length !== 1) throw new Error(`应该正好引用一次 ${specifier}，实际 ${matches.length} 次`);
  return importerSource.replace(pattern, (_, quote) => `${quote}${specifier}?v=${contentVersion(content)}${quote}`);
}

function contentVersion(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 10);
}

// JSON inside <script type="application/json"> must never be able to close
// the element or start a comment, whatever text the calendars contain.
export function inlineJson(json) {
  return json.trim().replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

// Ship the calendar index inside the page so the first render does not wait
// for a second request, and give every asset a content hash so a deploy is
// never hidden behind an old cached copy (GitHub Pages caches for 10 minutes,
// in-app browsers often longer).
const DIRECTORY_MARK = '<!-- calendar-directory -->';
export function renderIndexHtml(html, {assets = {}, dataJson = '', directory = '', structuredData = null} = {}) {
  let output = html;
  if (directory) {
    if (!output.includes(DIRECTORY_MARK)) throw new Error('index.html 缺少日历目录的位置');
    output = output.replace(DIRECTORY_MARK, () => directory);
  }
  if (structuredData) {
    output = output.replace('</head>', () => `  <script type="application/ld+json">${inlineJson(JSON.stringify(structuredData))}</script>\n</head>`);
  }
  for (const [file, content] of Object.entries(assets)) {
    const pattern = new RegExp(`(["'])${file.replace(/[.]/g, '\\.')}(?:\\?[^"']*)?\\1`, 'g');
    if (!pattern.test(output)) throw new Error(`index.html 没有引用 ${file}`);
    output = output.replace(pattern, (_, quote) => `${quote}${file}?v=${contentVersion(content)}${quote}`);
  }
  if (dataJson) {
    const marker = '<script type="module"';
    if (!output.includes(marker)) throw new Error('index.html 缺少模块脚本，无法内嵌日历数据');
    output = output.replace(marker, () => `<script id="calendar-data" type="application/json">${inlineJson(dataJson)}</script>\n  ${marker}`);
  }
  return output;
}

export async function buildSite(rootDir, outputDir, baseUrl = DEFAULT_BASE_URL) {
  const out = path.resolve(outputDir);
  const root = path.resolve(rootDir);
  if (out !== path.join(root,'dist')) throw new Error('构建目录必须是项目内的独立目录');
  const index = await generateCalendarIndex(root, baseUrl);
  const broken = index.calendars.filter(c=>c.parseWarning);
  if (broken.length) throw new Error(broken.map(c=>`${c.fileName}: ${c.parseWarning}`).join('\n'));
  const stage = await mkdtemp(path.join(root, '.calendar-build-'));
  try {
    await mkdir(path.join(stage, 'assets', 'icons'), {recursive: true});
    await mkdir(path.join(stage, 'import'));
    await mkdir(path.join(stage, 'import-quiet'));
    await mkdir(path.join(stage, SHARE_DIR));
    for (const dir of ['notes','event','remind','bundle']) await mkdir(path.join(stage, dir));
    // mkdtemp creates a private 0700 directory; the published site must be world-readable.
    await chmod(stage, 0o755);
    const icons = (await readdir(path.join(root,'assets','icons'))).filter(f=>f.endsWith('.png')).map(f=>`assets/icons/${f}`);
    const siteFiles = ['favicon.svg','CNAME','404.html','manifest.webmanifest',...icons,...LAZY_MODULES.map(m=>m.file)];
    for (const file of siteFiles) await copyFile(path.join(root,file),path.join(stage,file));
    const assets = Object.fromEntries(await Promise.all(HASHED_ASSETS.map(async (file) => [file, await readFile(path.join(root,file),'utf8')])));
    for (const {file, importer, specifier} of LAZY_MODULES) {
      assets[importer] = stampLazyModule(assets[importer], specifier, await readFile(path.join(root,file)));
    }
    for (const file of HASHED_ASSETS) await writeFile(path.join(stage,file),assets[file],'utf8');
    const modified = {};
    const sources = {};
    for (const calendar of index.calendars) {
      const {fileName, quietUrl, remindUrl} = calendar;
      const source = await readFile(path.join(root,fileName),'utf8');
      modified[fileName] = lastModified(source);
      sources[fileName] = source;
      validatePublishedCalendar(source);
      await writeFile(path.join(stage,fileName),source,'utf8');
      await writeFile(path.join(stage,'import',fileName),editableCopy(source),'utf8');
      if (quietUrl) await writeFile(path.join(stage,'import-quiet',fileName),editableCopy(source,{quiet:true}),'utf8');
      if (remindUrl) {
        const reminding = reminderFeed(source);
        validatePublishedCalendar(reminding);
        await writeFile(path.join(stage,'remind',fileName),reminding,'utf8');
      }
      const name = calendar.share?.slug ?? contentVersion(fileName);
      for (const block of eventBlocks(source)) await writeFile(path.join(stage,'event',`${name}-${eventId(block)}.ics`),singleEvent(block),'utf8');
      const notes = JSON.stringify(eventNotes(source));
      await writeFile(path.join(stage,'notes',`${name}.json`),notes,'utf8');
      calendar.notesUrl = `notes/${name}.json?v=${contentVersion(notes)}`;
    }
    index.categories = await Promise.all(index.categories.map(async category => {
      const members = index.calendars.filter(c=>c.category.id === category.id);
      if (members.length < 2) return category;
      const feed = bundleFeed({name:`${category.label}合集`,description:`${members.map(c=>c.title).join('、')}，合成一份订阅。`},
        members.map(c=>({title:c.title,source:sources[c.fileName]})));
      const reminding = reminderFeed(feed);
      validatePublishedCalendar(feed);
      validatePublishedCalendar(reminding);
      await writeFile(path.join(stage,'bundle',`${category.id}.ics`),feed,'utf8');
      await writeFile(path.join(stage,'remind',`bundle-${category.id}.ics`),reminding,'utf8');
      const site = normalizeBaseUrl(baseUrl);
      return {...category,bundleUrl:`${site}bundle/${category.id}.ics`,remindUrl:`${site}remind/bundle-${category.id}.ics`};
    }));
    const specs = shareSpecs(index, normalizeBaseUrl(baseUrl));
    const images = await checkShareImages(root, specs);
    if (images.missing.length) throw new Error(`缺少分享图，请运行 python3 scripts/render-share-images.py：${images.missing.join('、')}`);
    if (images.stale.length) console.warn(`提示：分享图内容已过期（${images.stale.join('、')}），可运行 python3 scripts/render-share-images.py 重新生成。`);
    for (const file of (await readdir(path.join(root, SHARE_DIR))).filter(f=>f.endsWith('.jpg'))) {
      await copyFile(path.join(root, SHARE_DIR, file), path.join(stage, SHARE_DIR, file));
    }
    const ready = new Set(specs.filter(spec => !images.stale.includes(spec.slug)).map(spec => spec.slug));
    for (const calendar of index.calendars.filter(c => ready.has(c.share?.slug))) {
      calendar.share.posterVersion = contentVersion(await readFile(path.join(root,calendar.share.poster)));
    }
    const json = serializeIndex(index);
    await writeFile(path.join(stage,'calendars.json'),json,'utf8');
    const html = await readFile(path.join(root,'index.html'),'utf8');
    const site = normalizeBaseUrl(baseUrl);
    const parts = {assets,dataJson:json,directory:renderDirectory(index)};
    await writeFile(path.join(stage,'index.html'),renderIndexHtml(html,{...parts,structuredData:renderStructuredData(index,site)}),'utf8');
    await writeFile(path.join(stage,'sitemap.xml'),renderSitemap(index,site,modified),'utf8');
    await writeFile(path.join(stage,'robots.txt'),renderRobots(site),'utf8');
    const page = renderIndexHtml(html,parts);
    for (const calendar of index.calendars.filter(c=>c.share)) {
      await writeFile(path.join(stage,calendar.share.page),renderSharePage(page,calendar,site),'utf8');
    }
    // Never reuse artifacts for a deleted or renamed source calendar.
    await rm(out,{recursive:true,force:true});
    await rename(stage,out);
  } finally {
    await rm(stage,{recursive:true,force:true});
  }
  return index;
}

async function runCli() {
  const rootDir = process.cwd();
  const baseUrl = process.env.SITE_BASE_URL || DEFAULT_BASE_URL;
  if (process.argv.includes('--site')) await buildSite(rootDir, path.join(rootDir,'dist'), baseUrl);
  else await writeFile(path.join(rootDir,'calendars.json'), serializeIndex(await generateCalendarIndex(rootDir,baseUrl)),'utf8');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
