// Sharing: each calendar gets its own page (`<slug>.html`) with link-preview
// tags, a portrait poster that people can long-press to send or save (the one
// way of sharing that works reliably inside WeChat), and a wide preview image
// for apps that read Open Graph tags.
//
// The images are rendered by scripts/render-share-images.py from the specs this
// module builds, and committed under assets/share/; the deploy redraws the ones
// whose calendar changed since. That keeps the poster a real https image
// (long-press in WeChat works best on those).
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MASCOTS, MASCOT_INK, mascotFor } from '../assets/app.js';

export const SHARE_DIR = 'assets/share';
export const SITE_SLUG = 'site';

// Short ASCII names for the share pages, and the events the poster shows.
// A calendar without an entry still works; it just has no page or poster.
// `highlights` match any part of a title.
export const SHARE_CONFIG = {
  'Chiikawa小可爱主题日历_中文版_Apple兼容.ics': {
    slug: 'chiikawa',
    highlights: ['吉伊卡哇 & 小八双生日', '乌萨奇生日', '飞鼠登场纪念', '动画开播纪念日', '人鱼岛电影上映纪念'],
    posterText: [[/《Chiikawa》/, '']],
  },
  'hp_birthdays_cn_ios_strict.ics': {
    slug: 'harry-potter',
    highlights: ['哈利·波特', '赫敏·格兰杰', '罗恩·韦斯莱', '小天狼星·布莱克', '多比'],
    posterText: [[/生日$/, '']],
  },
  'mayday_ios_icloud_named_calendar.ics': {
    slug: 'mayday',
    highlights: ['五月天成军纪念日', '首登北京鸟巢纪念', '《自传》发行纪念', '《人生海海》发行纪念', '阿信生日'],
    posterText: [[/五月天(?=首登)/, '']],
  },
  'sanrio_birthdays_cn.ics': {
    slug: 'sanrio',
    highlights: ['凯蒂猫', '美乐蒂生日', '库洛米生日', '玉桂狗生日', '布丁狗生日'],
  },
  'jay_chou_cn.ics': {
    slug: 'jay-chou',
    highlights: ['周杰伦生日', '《范特西》发行', '《七里香》发行', '《头文字D》上映', '《Mojito》发行'],
  },
  'genshin_birthdays_cn.ics': {
    slug: 'genshin',
    highlights: ['派蒙生日', '公测', '雷电将军生日', '胡桃生日', '温迪生日'],
  },
  'blackpink_cn.ics': {
    slug: 'blackpink',
    highlights: ['BLACKPINK 出道纪念日', 'JISOO', 'JENNIE', 'ROSÉ', 'LISA'],
  },
  'ive_cn.ics': {
    slug: 'ive',
    highlights: ['IVE 出道纪念日', 'DIVE DAY', '安宥真生日', '张员瑛生日', 'LOVE DIVE'],
  },
  'aespa_cn.ics': {
    slug: 'aespa',
    highlights: ['aespa 出道纪念日', 'Karina', 'Giselle', 'Winter', 'Ningning'],
  },
  'le_sserafim_cn.ics': {
    slug: 'le-sserafim',
    highlights: ['LE SSERAFIM 出道纪念日', 'FEARNOT', 'SAKURA', '金采源生日', 'SPAGHETTI'],
  },
  'illit_cn.ics': {
    slug: 'illit',
    highlights: ['ILLIT 出道纪念日', 'GLLIT', 'YUNAH', 'MINJU', 'WONHEE'],
  },
  'rescene_cn.ics': {
    slug: 'rescene',
    highlights: ['RESCENE 出道纪念日', 'LOVE ATTACK', 'Woni', 'Minami', 'Zena'],
  },
  'pokemon_cn.ics': {
    slug: 'pokemon',
    highlights: ['宝可梦日', '金／银', 'Pokémon GO', '朱／紫', 'TV 动画'],
  },
  'ultraman_cn.ics': {
    slug: 'ultraman',
    highlights: ['奥特曼之日', '《奥特曼》开播', '迪迦', '赛文', '圆谷英二诞辰'],
  },
  'slam_dunk_cn.ics': {
    slug: 'slam-dunk',
    highlights: ['连载开始', 'TV 动画开播', '井上雄彦生日', '新剧场版日本上映', '内地上映'],
    posterText: [[/《灌篮高手》连载/, '《周刊少年Jump》连载'], [/《灌篮高手》(?=TV)|灌篮高手(?=新剧场版)/, '']],
  },
  'zelda_cn.ics': {
    slug: 'zelda',
    highlights: ['初代发售', '时之笛》发售', '旷野之息', '王国之泪', '宫本茂生日'],
  },
  'doraemon_cn.ics': {
    slug: 'doraemon',
    highlights: ['哆啦A梦生日', '大雄生日', '漫画连载开始', '朝日电视台版动画开播', '伴我同行》上映'],
    posterText: [[/《哆啦A梦》(?=漫画|朝日)/, '']],
  },
  'chibi_maruko_cn.ics': {
    slug: 'chibi-maruko',
    highlights: ['小丸子生日', 'TV 动画第一部开播', 'TV 动画第二部开播', '《大家来跳舞》单曲', '作者樱桃子生日'],
    posterText: [[/《樱桃小丸子》/, '']],
  },
  'crayon_shinchan_cn.ics': {
    slug: 'crayon-shinchan',
    highlights: ['TV 动画开播纪念', '单行本第 1 卷', '首部剧场版', '大人帝国', '臼井仪人生日'],
    posterText: [[/《蜡笔小新》/, '']],
  },
  'conan_cn.ics': {
    slug: 'conan',
    highlights: ['连载开始', 'TV 动画开播', '工藤新一', '怪盗基德', '青山刚昌生日'],
    posterText: [[/《名侦探柯南》连载/, '《周刊少年Sunday》连载'], [/《名侦探柯南》/, '']],
  },
  'saint_seiya_cn.ics': {
    slug: 'saint-seiya',
    highlights: ['星矢生日', '《圣斗士星矢》连载开始', 'TV 动画开播', '冥王哈迪斯十二宫篇', '车田正美生日'],
    posterText: [[/《圣斗士星矢》连载/, '《周刊少年Jump》连载'], [/《圣斗士星矢》/, '']],
  },
  'transformers_cn.ics': {
    slug: 'transformers',
    posterText: [[/变形金刚(?=初代)/, '']],
    highlights: ['初代 G1 动画开播', '《变形金刚大电影》', '中国首播', '真人电影《变形金刚》', '《大黄蜂》上映'],
  },
  'avengers_cn.ics': {
    slug: 'avengers',
    highlights: ['漫画第 1 期', '《钢铁侠》上映', '《复仇者联盟》上映', '终局之战', '斯坦·李诞辰'],
  },
  'star_wars_cn.ics': {
    slug: 'star-wars',
    highlights: ['新希望', '星战日', '原力觉醒', '《曼达洛人》开播', '乔治·卢卡斯生日'],
  },
  'twice_cn.ics': {
    slug: 'twice',
    highlights: ['TWICE 出道纪念日', '粉丝名 ONCE', '首个大赏', '首次登顶 Billboard 200', 'NAYEON'],
    posterText: [[/TWICE (?=首)/, '']],
  },
  'babymonster_cn.ics': {
    slug: 'babymonster',
    highlights: ['BABYMONSTER 正式出道纪念日', '〈BATTER UP〉出道纪念日', 'MONSTIEZ', 'RUKA', 'AHYEON'],
  },
  'itzy_cn.ics': {
    slug: 'itzy',
    highlights: ['ITZY 出道纪念日', 'MIDZY', 'YEJI（', 'RYUJIN', 'YUNA（'],
  },
  'i_dle_cn.ics': {
    slug: 'i-dle',
    highlights: ['i-dle 出道纪念日', '正式改名 i-dle', 'Neverland', 'MIYEON', 'YUQI'],
  },
  'loona_cn.ics': {
    slug: 'loona',
    highlights: ['LOONA 出道纪念日', '企划开启', 'HeeJin', 'Chuu', '首次进入 Billboard 200'],
    posterText: [[/LOONA (?=首次)/, '']],
  },
  'labubu_cn.ics': {
    slug: 'labubu',
    highlights: ['首个 LABUBU 迷你盲盒', '前方高能', '108 万元', '迷你 LABUBU', '梅西感恩节'],
  },
  'mickey_friends_cn.ics': {
    slug: 'mickey',
    highlights: ['米奇和米妮生日', '唐老鸭生日', '高飞生日', '布鲁托生日', '迪士尼乐园开园'],
  },
  'duffy_friends_cn.ics': {
    slug: 'duffy',
    highlights: ['玲娜贝儿全球首发', '星黛露登场', '达菲在东京', '雪莉玫登场', '可琦安登场'],
  },
  'apple_cn.ics': {
    slug: 'apple',
    highlights: ['苹果公司创立', 'Macintosh 发布', 'iPod 发布', '📱 iPhone 发布', 'iPad 发布'],
  },
  'openai_cn.ics': {
    slug: 'openai',
    highlights: ['OpenAI 宣布成立', 'ChatGPT 上线', 'GPT-4 发布', 'GPT-5 发布', 'GPT-6'],
  },
  'anthropic_cn.ics': {
    slug: 'anthropic',
    highlights: ['Anthropic 首次公开亮相', 'Claude 发布', 'Claude 3 系列', 'MCP 开源', 'Claude 4 发布'],
  },
  'google_cn.ics': {
    slug: 'google',
    highlights: ['Google 公司成立', 'Gmail 发布', 'Android 亮相', 'Chrome 浏览器发布', 'Gemini 1.0'],
  },
  'microsoft_cn.ics': {
    slug: 'microsoft',
    highlights: ['微软创立', 'Windows 1.0', 'Windows 95', '初代 Xbox', '纳德拉出任微软 CEO'],
    posterText: [[/出任微软 CEO/, '出任 CEO']],
  },
  'tesla_cn.ics': {
    slug: 'tesla',
    highlights: ['Tesla Motors 成立', 'Roadster 亮相', 'Model S 首批交付', 'Model 3 首批交付', 'Cybertruck 亮相'],
    posterText: [[/特斯拉 (?=Roadster)/, '']],
  },
  'spacex_cn.ics': {
    slug: 'spacex',
    highlights: ['SpaceX 成立', 'Falcon 9 首次回收', '载人龙飞船首次载人', '发射塔首次夹住助推器', '星舰首次入轨'],
    posterText: [[/SpaceX (?=载人)|星舰(?=发射塔)/, '']],
  },
};

// Bump when the poster layout changes, so committed images count as stale.
export const POSTER_DESIGN = 2;

// The line each mascot says in its speech bubble on a poster.
const POSTER_LINES = {
  pagey: '每一天都值得纪念',
  dango: '软乎乎地订阅一下？',
  bunny: '生日要一起过呀',
  owl: '咕咕，猫头鹰邮差来送信啦',
  star: '旅行者，生日别错过！',
  boba: '三分糖，七分旋律',
  guitar: '一起跳，一起唱！',
  heartpop: '粉墨就位，BLINK 集合！',
  swan: 'DIVE，一起潜入快乐',
  chip: '信号接入，MY 请就位',
  flame: 'FEARNOT，无所畏惧！',
  magnet: '好日子都被我吸过来啦',
  perfume: '每张专辑都有自己的香气',
  capsule: '训练家，今天也去冒险吧',
  hero: '光之能量充满！',
  hoop: '热血不止，篮下见',
  sprout: '新的冒险就在前方',
  bell: '口袋里装满了好日子',
  cherry: '今天也悠哉悠哉地过吧',
  crayon: '把好日子涂成彩色',
  sleuth: '线索指向：今天是纪念日',
  cosmo: '小宇宙燃烧起来啦',
  gearbot: '变形，出发！',
  cape: '集结！纪念日出动',
  planet: '愿好日子与你同在',
  candy: '甜甜地数着每个纪念日',
  monster: '嗷呜～纪念日到啦',
  bolt: '闪电出发，与众不同',
  card: '翻开看看，是纪念日哦',
  moon: '月亮替你记住纪念日',
  gizmo: 'One more thing',
  boxie: '拆开看看，是纪念日哦',
  stitchbear: '一针一线记好日子',
  popcorn: '掌声响起，经典登场',
  bubble: '你好呀，今天聊点啥？',
  lantern: '今天也替你点亮一盏灯',
  lens: '搜到啦，就是今天',
  cloud: '把好日子都存到云上',
  battery: '电量 100%，出发！',
  rocket: '3、2、1，点火！',
};

// A mascot as a standalone SVG document, for the image renderer.
export function mascotSvg(id) {
  const art = MASCOTS[id]?.art ?? MASCOTS.pagey.art;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><g stroke="${MASCOT_INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
}

function mascotInfo(id) {
  const key = Object.hasOwn(MASCOTS, id) ? id : 'pagey';
  return {mascot: key, mascotName: MASCOTS[key].name, mascotLine: POSTER_LINES[key] ?? MASCOTS[key].lines[0]};
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set(['index', 'calendars', 'import', 'import-quiet', 'assets', SITE_SLUG]);

export function shareSlug(fileName) {
  const slug = SHARE_CONFIG[fileName]?.slug;
  if (!slug) return '';
  if (!SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) throw new Error(`分享短名不合规：${slug}`);
  return slug;
}

export function sharePaths(slug) {
  return {
    page: `${slug}.html`,
    poster: `${SHARE_DIR}/${slug}.jpg`,
    og: `${SHARE_DIR}/${slug}-og.jpg`,
  };
}

// What the page needs to share one calendar (relative paths resolve against
// the site root, where every share page lives).
export function shareInfo(fileName, baseUrl) {
  const slug = shareSlug(fileName);
  if (!slug) return null;
  const paths = sharePaths(slug);
  return {slug, url: `${baseUrl}${paths.page}`, page: paths.page, poster: paths.poster};
}

export function siteShareInfo(baseUrl) {
  return {url: baseUrl, poster: sharePaths(SITE_SLUG).poster};
}

function monthDay(date) {
  const [, month, day] = String(date).split('-');
  return `${Number(month)}月${Number(day)}日`;
}

// Year-agnostic highlights: the configured events in calendar order, topped up
// with events spread across the year when a name no longer matches.
export function pickHighlights(events, wanted = [], limit = 5) {
  const firstOccurrence = new Map();
  for (const event of [...events].sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)))) {
    if (!firstOccurrence.has(event.summary)) firstOccurrence.set(event.summary, event);
  }
  const unique = [...firstOccurrence.values()];
  const chosen = [];
  for (const name of wanted) {
    const match = unique.find(event => event.summary.includes(name) && !chosen.includes(event));
    if (match) chosen.push(match);
  }
  if (chosen.length < limit && unique.length) {
    const step = unique.length / limit;
    for (let i = 0; i < limit && chosen.length < limit; i += 1) {
      const event = unique[Math.floor(i * step)];
      if (!chosen.includes(event)) chosen.push(event);
    }
  }
  return chosen.slice(0, limit)
    .sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)))
    .map(event => ({date: monthDay(event.date), summary: event.summary}));
}

// Event titles name their subject so they stand alone in a phone calendar.
// Under a poster's own heading that would only repeat it, so `posterText`
// may shorten the row: a list of [pattern, replacement] pairs.
function shortenHighlights(highlights, rules = []) {
  return highlights.map(({date, summary}) => ({
    date, summary: rules.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), summary),
  }));
}

function displayUrl(url) {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function specHash(spec) {
  return createHash('sha256').update(JSON.stringify(spec)).digest('hex').slice(0, 16);
}

function withHash(spec) {
  return {...spec, hash: specHash(spec)};
}

// Everything the image renderer draws, so a changed title, count or event
// makes the committed images stale (see checkShareImages).
export function calendarShareSpec(calendar) {
  if (!calendar.share) return null;
  const events = calendar.events ?? calendar.previewEvents ?? [];
  const info = mascotInfo(mascotFor(calendar));
  return withHash({
    design: POSTER_DESIGN,
    slug: calendar.share.slug,
    categoryId: calendar.category?.id ?? 'other',
    ...info,
    mascots: {[info.mascot]: mascotSvg(info.mascot)},
    title: calendar.title,
    description: calendar.description ?? '',
    category: calendar.category?.label ?? '',
    emoji: calendar.visual?.emoji ?? '🗓️',
    colors: calendar.visual?.colors ?? ['#ffd6e7', '#fff0b8'],
    accent: calendar.visual?.accent ?? '#c7486c',
    eventCount: calendar.eventCount ?? 0,
    // Omit zero so annual-only posters keep their current fingerprint.
    ...(calendar.oneOffCount > 0 ? {oneOffCount: calendar.oneOffCount} : {}),
    highlights: shortenHighlights(pickHighlights(events, SHARE_CONFIG[calendar.fileName]?.highlights ?? []), SHARE_CONFIG[calendar.fileName]?.posterText),
    url: calendar.share.url,
    displayUrl: displayUrl(calendar.share.url),
  });
}

// The site poster has room for six rows; past that, five calendars and a
// row that says how many more are on the site.
function siteRows(calendars, room = 6) {
  const rows = calendars.map(calendar => ({
    date: `${calendar.eventCount} 个`,
    summary: `${calendar.visual?.emoji ?? '🗓️'} ${calendar.title}`,
    mascot: mascotFor(calendar),
    accent: calendar.visual?.accent ?? '#c7486c',
  }));
  if (rows.length <= room) return rows;
  return [...rows.slice(0, room - 1), {
    date: `+${rows.length - room + 1} 份`,
    summary: '✨ 更多日历都在网站里',
    mascot: 'pagey',
    accent: '#c7486c',
  }];
}

export function siteShareSpec(index, baseUrl) {
  const info = mascotInfo('pagey');
  const rowMascots = index.calendars.map(calendar => mascotFor(calendar));
  const ids = [...new Set([info.mascot, ...rowMascots])];
  return withHash({
    design: POSTER_DESIGN,
    slug: SITE_SLUG,
    categoryId: 'site',
    ...info,
    mascots: Object.fromEntries(ids.map(id => [id, mascotSvg(id)])),
    title: 'ICS Calendar Shelf',
    description: '把喜欢的角色、乐队和作品的纪念日，订阅进手机日历。',
    category: '可订阅主题日历',
    emoji: '🗓️',
    colors: ['#ffd9e4', '#fff0b9'],
    accent: '#c7486c',
    eventCount: index.totalEvents ?? 0,
    calendarCount: index.calendars.length,
    highlights: siteRows(index.calendars),
    url: baseUrl,
    displayUrl: displayUrl(baseUrl),
  });
}

export function shareSpecs(index, baseUrl) {
  return [siteShareSpec(index, baseUrl), ...index.calendars.map(calendarShareSpec).filter(Boolean)];
}

function escapeAttribute(value) {
  return String(value).replace(/[&"<>]/g, char => ({'&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;'})[char]);
}

function escapeText(value) {
  return String(value).replace(/[&<>]/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[char]);
}

function replaceOnce(html, pattern, replacement, what) {
  if (!pattern.test(html)) throw new Error(`index.html 缺少 ${what}，无法生成分享页`);
  return html.replace(pattern, () => replacement);
}

export function shareTitle(calendar) {
  return `${calendar.visual?.emoji ?? '🗓️'} ${calendar.title} · 一键订阅进手机日历`;
}

export function shareDescription(calendar) {
  const lead = calendar.description || `${calendar.title}的纪念日。`;
  const oneOff = calendar.oneOffCount ?? 0;
  const count = calendar.eventCount ?? 0;
  const cadence = oneOff
    ? (oneOff === count ? '均为一次性日程' : `含 ${oneOff} 个一次性日程，其余为周期事件`)
    : '纪念日按设定重复';
  return `${lead.trim()}共 ${count} 个事件，${cadence}，可加入 iPhone、Mac、安卓、Google、Outlook 和华为日历。`;
}

// A copy of the built index page whose title and preview tags describe one
// calendar. It lives next to index.html, so every relative path still works.
export function renderSharePage(html, calendar, baseUrl) {
  if (!calendar.share) throw new Error('该日历没有分享页');
  const title = shareTitle(calendar);
  const description = shareDescription(calendar);
  const {og} = sharePaths(calendar.share.slug);
  const imageSuffix = calendar.share.posterVersion ? `?v=${calendar.share.posterVersion}` : '';
  let page = html;
  page = replaceOnce(page, /<title>[^<]*<\/title>/, `<title>${escapeText(title)}</title>`, '<title>');
  page = replaceOnce(page, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeAttribute(description)}">`, 'description');
  page = replaceOnce(page, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeAttribute(title)}">`, 'og:title');
  page = replaceOnce(page, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${escapeAttribute(description)}">`, 'og:description');
  page = replaceOnce(page, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${escapeAttribute(calendar.share.url)}">`, 'og:url');
  page = replaceOnce(page, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${escapeAttribute(baseUrl + og + imageSuffix)}">`, 'og:image');
  page = replaceOnce(page, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${escapeAttribute(calendar.share.url)}">`, 'canonical');
  page = replaceOnce(page, /<body>/, `<body data-calendar="${escapeAttribute(calendar.share.slug)}">`, '<body>');
  return page;
}

// Posters are committed files, so a missing one fails the build. A stale one
// (data changed since rendering) only warns: the deploy redraws those itself
// (render-share-images.py --stale), and a local build may lack the fonts.
export async function checkShareImages(root, specs) {
  let manifest = {};
  try {
    manifest = JSON.parse(await readFile(path.join(root, SHARE_DIR, 'manifest.json'), 'utf8'));
  } catch {}
  const missing = [];
  const stale = [];
  for (const spec of specs) {
    const {poster, og} = sharePaths(spec.slug);
    for (const file of [poster, og]) {
      try {
        await readFile(path.join(root, file));
      } catch {
        missing.push(file);
      }
    }
    if (manifest[spec.slug] !== spec.hash) stale.push(spec.slug);
  }
  return {missing, stale};
}

async function runCli() {
  const {generateCalendarIndex, DEFAULT_BASE_URL} = await import('./generate-calendars.mjs');
  const baseUrl = process.env.SITE_BASE_URL || DEFAULT_BASE_URL;
  const index = await generateCalendarIndex(process.cwd(), baseUrl);
  process.stdout.write(`${JSON.stringify(shareSpecs(index, baseUrl), null, 2)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
