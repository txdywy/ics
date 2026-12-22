// Opens the built site (dist/) in a real Chrome and walks through what a
// visitor does, at phone, tablet and desktop widths. It talks to Chrome over
// the DevTools protocol with Node's own fetch and WebSocket, so it needs no
// packages: CI runners already ship Chrome.
//
//   npm run build && npm run check:browser
//
// CHROME_PATH picks another Chrome or Chromium. Screenshots go to
// browser-shots/ (ignored by git).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const DIST = path.resolve('dist');
const SHOTS = path.resolve('browser-shots');
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ics': 'text/calendar', '.webmanifest': 'application/manifest+json'};
const VIEWPORTS = [
  {name: 'phone', width: 390, height: 844, mobile: true},
  {name: 'small-phone', width: 360, height: 740, mobile: true},
  {name: 'tablet', width: 820, height: 1180, mobile: true},
  {name: 'desktop', width: 1440, height: 900, mobile: false},
];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function serve() {
  const server = createServer(async (request, response) => {
    try {
      const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/\/$/, '/index.html');
      const file = path.join(DIST, name);
      if (!file.startsWith(DIST + path.sep)) throw new Error('outside dist');
      const body = await readFile(file);
      response.writeHead(200, {'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream'});
      response.end(body);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launchChrome() {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'ics-chrome-'));
  const child = spawn(process.env.CHROME_PATH || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu',
    '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'});
  const failed = new Promise((_, reject) => child.once('error', reject));
  const port = (async () => {
    for (let i = 0; i < 150; i += 1) {
      try { return (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch { await sleep(100); }
    }
    throw new Error('Chrome 没有启动');
  })();
  return {
    port: await Promise.race([port, failed]),
    async close() {
      const gone = new Promise(resolve => child.once('exit', resolve));
      child.kill();
      await gone;
      await rm(profile, {recursive: true, force: true, maxRetries: 5});
    },
  };
}

const connect = async url => {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  return socket;
};

// Each page is its own visitor: a separate context, so the stars and choices
// one width stores never show up in another.
async function openPage(port) {
  const browser = await connect((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl);
  const ask = (id, method, params) => new Promise((resolve, reject) => {
    browser.addEventListener('message', function answer({data}) {
      const message = JSON.parse(data);
      if (message.id !== id) return;
      browser.removeEventListener('message', answer);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    });
    browser.send(JSON.stringify({id, method, params}));
  });
  const {browserContextId} = await ask(1, 'Target.createBrowserContext', {});
  const {targetId} = await ask(2, 'Target.createTarget', {url: 'about:blank', browserContextId});
  const socket = await connect(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
  const waiting = new Map();
  const problems = [];
  let id = 0;
  socket.onmessage = ({data}) => {
    const message = JSON.parse(data);
    if (message.id) {
      const {resolve, reject} = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(message.error.message)); else resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const {exceptionDetails: detail} = message.params;
      problems.push(detail.exception?.description ?? detail.text);
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      problems.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, {resolve, reject});
    socket.send(JSON.stringify({id, method, params}));
  });
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable'), send('Network.enable')]);
  const evaluate = async expression => {
    const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
    if (exceptionDetails) throw new Error(`${exceptionDetails.exception?.description ?? exceptionDetails.text}\n  in ${expression}`);
    return result.value;
  };
  const until = async (expression, what = expression) => {
    for (let i = 0; i < 100; i += 1) {
      if (await evaluate(`Boolean(${expression})`)) return;
      await sleep(50);
    }
    throw new Error(`等不到：${what}`);
  };
  return {
    problems, send, evaluate, until,
    async view({width, height, mobile}, {dark = false} = {}) {
      await send('Emulation.setDeviceMetricsOverride', {width, height, mobile, deviceScaleFactor: 1});
      await send('Emulation.setTouchEmulationEnabled', {enabled: mobile});
      // Reduced motion keeps screenshots still and layout checks repeatable.
      await send('Emulation.setEmulatedMedia', {features: [
        {name: 'prefers-color-scheme', value: dark ? 'dark' : 'light'}, {name: 'prefers-reduced-motion', value: 'reduce'}]});
    },
    async goto(url) {
      await send('Page.navigate', {url: 'about:blank'});
      await send('Page.navigate', {url});
      await until("document.querySelector('.calendar-card')", `${url} 的日历卡片`);
      await sleep(150);
    },
    async shot(name, selector = '') {
      if (selector) await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block: 'start', behavior: 'instant'})`);
      await sleep(120);
      const {data} = await send('Page.captureScreenshot', {format: 'jpeg', quality: 72});
      await writeFile(path.join(SHOTS, `${name}.jpg`), Buffer.from(data, 'base64'));
    },
    close: () => { socket.close(); browser.close(); },
  };
}

const noOverflow = async (page, where) => {
  const {width, inner, culprits} = await page.evaluate(`(() => {
    const inner = document.documentElement.clientWidth;
    const width = document.documentElement.scrollWidth;
    const culprits = width > inner ? [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > inner + 1)
      .slice(0, 5).map(el => el.tagName + '.' + (el.getAttribute('class') ?? '')) : [];
    return {width, inner, culprits};
  })()`);
  assert.ok(width <= inner, `${where} 横向溢出 ${width - inner}px：${culprits.join('、')}`);
};

// Runs inside the page. Text contrast (WCAG AA) against every colour that can
// lie behind it: solid layers, and both ends of gradients. Plus controls
// without a name, repeated ids and touch targets under 24px.
function auditPage(where) {
  const pixel = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
  const parsed = new Map();
  const rgba = value => {
    if (!parsed.has(value)) {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = '#000';
      pixel.fillStyle = value;
      pixel.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
      parsed.set(value, [r, g, b, a / 255]);
    }
    return parsed.get(value);
  };
  const over = ([r, g, b, a], under) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a));
  const light = color => color.slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const extremes = colors => { const sorted = [...colors].sort((a, b) => light(a) - light(b)); return sorted.length > 2 ? [sorted[0], sorted.at(-1)] : sorted; };
  const COLOR = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\((?:[^()]|\([^()]*\))*\)/g;
  const behind = new Map();
  const backgrounds = el => {
    if (!el) return [[255, 255, 255]];
    if (behind.has(el)) return behind.get(el);
    const style = getComputedStyle(el);
    // A badge drawn by ::before under its text counts as the background.
    const under = getComputedStyle(el, '::before');
    const plate = under.position === 'absolute' && Number(under.zIndex) < 0 ? rgba(under.backgroundColor) : null;
    const base = plate?.[3] === 1 ? plate : rgba(style.backgroundColor);
    let colors = base[3] === 1 ? [base.slice(0, 3)] : backgrounds(el.parentElement).map(under => over(base, under));
    // Layers paint from the last to the first; each one's stops (a glow has a
    // transparent one) tint whatever is below.
    const layers = [];
    let depth = 0;
    let start = 0;
    [...`${style.backgroundImage},`].forEach((char, i, all) => {
      if (char === '(') depth += 1;
      else if (char === ')') depth -= 1;
      else if (char === ',' && !depth) { layers.push(all.slice(start, i).join('')); start = i + 1; }
    });
    for (const layer of layers.reverse().filter(text => text.includes('gradient'))) {
      const stops = [...new Set(layer.match(COLOR) ?? [])].map(rgba);
      if (stops.length) colors = extremes(stops.flatMap(stop => colors.map(below => over(stop, below))));
    }
    colors = extremes(colors);
    behind.set(el, colors);
    return colors;
  };
  const name = el => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : el.id ? `#${el.id}` : '');
  const faint = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.data.trim();
    const el = walker.currentNode.parentElement;
    if (!/[\p{L}\p{N}★☆→↓＋−]/u.test(text) || el.closest('script, style, option, noscript, .mascot-sprite, [disabled]')) continue;
    if (!el.checkVisibility({checkOpacity: true, checkVisibilityCSS: true}) || !el.getClientRects().length) continue;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    if (parseFloat(style.fontSize) < 2 || box.width <= 2 || box.height <= 2) continue;
    let opacity = 1;
    for (let up = el; up; up = up.parentElement) opacity *= Number(getComputedStyle(up).opacity);
    const ink = rgba(style.webkitTextFillColor || style.color);
    const color = [...ink.slice(0, 3), ink[3] * opacity];
    const size = parseFloat(style.fontSize);
    const need = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) || /^[★☆→↓＋−›‹]$/.test(text) ? 3 : 4.5;
    const got = Math.min(...backgrounds(el).map(under => ratio(over(color, under), under)));
    if (got + 0.005 < need) {
      const key = name(el);
      if (!faint.has(key) || faint.get(key).got > got) faint.set(key, {got, need, text: text.slice(0, 16)});
    }
  }
  const found = [...faint].map(([key, {got, need, text}]) => `对比度 ${got.toFixed(2)} < ${need}：${key}「${text}」`);
  const ids = [...document.querySelectorAll('body [id]')].map(el => el.id);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) found.push(`重复的 id：${id}`);
  for (const el of document.querySelectorAll('button, a[href], input, select, summary')) {
    if (!el.checkVisibility({checkVisibilityCSS: true}) || !el.getClientRects().length) continue;
    const label = el.getAttribute('aria-label') || el.textContent.trim() || el.title || [...(el.labels ?? [])].map(l => l.textContent.trim()).join('') || document.getElementById(el.getAttribute('aria-labelledby'))?.textContent;
    if (!label) found.push(`没有名字的控件：${name(el)}`);
    const {width, height} = el.getBoundingClientRect();
    // Links inside a sentence are exempt, as in WCAG 2.5.8.
    if ((width < 24 || height < 24) && !(el.tagName === 'A' && getComputedStyle(el).display === 'inline') && !el.closest('label')) found.push(`点击区域太小 ${Math.round(width)}×${Math.round(height)}：${name(el)}`);
  }
  return [...new Set(found)].map(line => `${where} ${line}`);
}

const checks = {
  async 'the page opens with every calendar and no sideways scrolling'(page, site, view) {
    await page.goto(site);
    const total = await page.evaluate("Number(document.getElementById('stat-calendars').textContent)");
    assert.ok(total > 0);
    assert.equal(await page.evaluate("document.querySelectorAll('#calendar-grid .calendar-card').length"), total);
    await noOverflow(page, '首页');
    if (!view.mobile) {
      assert.ok(await page.evaluate("(row => row.scrollWidth <= row.clientWidth + 1)(document.getElementById('category-filters'))"),
        '桌面端有分类藏在看不见的横向滚动里');
    }
    await page.shot(`${view.name}-1-top`);
    await page.shot(`${view.name}-2-month`, '#month-overview');
    await page.shot(`${view.name}-3-cards`, '#calendar-grid');
  },
  async 'an open add menu survives sorting, starring and searching'(page, site, view) {
    await page.evaluate("document.querySelector('#calendar-grid .calendar-add').open = true");
    const id = await page.evaluate("document.querySelector('#calendar-grid .calendar-card').id");
    await noOverflow(page, '展开添加菜单');
    await page.shot(`${view.name}-4-add`, '#calendar-grid');
    const open = `document.getElementById(${JSON.stringify(id)}).querySelector('.calendar-add').open`;
    await page.evaluate("(s => { s.value = 'name'; s.dispatchEvent(new Event('change', {bubbles: true})); })(document.getElementById('sort-select'))");
    assert.equal(await page.evaluate(open), true, '排序后菜单收起了');
    await page.evaluate(`document.getElementById(${JSON.stringify(id)}).querySelector('.card__fav').click()`);
    assert.equal(await page.evaluate(open), true, '收藏后菜单收起了');
    assert.equal(await page.evaluate("document.querySelector('#calendar-grid .calendar-card').id"), id, '收藏的日历没有排到最前');
    await page.evaluate(`document.getElementById(${JSON.stringify(id)}).querySelector('.card__fav').click()`);
  },
  async 'a calendar unstarred inside 我的收藏 shows an empty star again under 全部'(page) {
    const stars = "[...document.querySelectorAll('#calendar-grid .card__fav')]";
    const pressed = `${stars}.filter(star => star.getAttribute('aria-pressed') === 'true').length`;
    await page.evaluate(`${stars}.slice(0, 2).map(star => star.dataset.favorite).forEach(id => document.querySelector('#calendar-grid [data-favorite="' + CSS.escape(id) + '"]').click())`);
    assert.equal(await page.evaluate(pressed), 2);
    await page.evaluate("document.querySelector('[data-category=\"favorites\"]').click()");
    await page.evaluate(`${stars}[0].click()`);
    await page.evaluate("document.querySelector('[data-category=\"all\"]').click()");
    assert.equal(await page.evaluate(pressed), 1);
    await page.evaluate(`${stars}[0].click()`);
  },
  async 'search narrows the shelf and clears again'(page) {
    const type = text => page.evaluate(`(i => { i.value = ${JSON.stringify(text)}; i.dispatchEvent(new InputEvent('input', {bubbles: true})); })(document.getElementById('search-input'))`);
    const count = "document.querySelectorAll('#calendar-grid .calendar-card').length";
    const all = await page.evaluate(count);
    await type('宝可梦');
    await page.until(`${count} > 0 && ${count} < ${all}`, '搜索结果');
    await noOverflow(page, '搜索结果');
    await type('');
    await page.until(`${count} === ${all}`, '清空搜索');
  },
  async 'a category offers all its calendars as one feed'(page, site, view) {
    await page.evaluate("document.querySelector('[data-category=\"kpop\"]').click()");
    await page.until("!document.getElementById('category-bundle').hidden", '分类合集');
    await page.evaluate("document.querySelector('#category-bundle .calendar-add').open = true");
    const feed = await page.evaluate("document.querySelector('#category-bundle a[href^=\"webcal:\"]').href");
    assert.match(feed, /\/bundle\/kpop\.ics$/);
    const body = await page.evaluate("fetch('bundle/kpop.ics').then(r => r.ok ? r.text() : '')");
    assert.ok(body.match(/BEGIN:VEVENT/g).length > 200);
    await noOverflow(page, '分类合集');
    await page.shot(`${view.name}-11-bundle`, '#category-bundle');
    await page.evaluate("document.querySelector('[data-category=\"all\"]').click()");
    assert.equal(await page.evaluate("document.getElementById('category-bundle').hidden"), true);
  },
  async 'searching an event leads to its day, its story and a single-event file'(page, site, view) {
    await page.goto(site);
    await page.evaluate("(i => { i.value = '初代发售'; i.dispatchEvent(new InputEvent('input', {bubbles: true})); })(document.getElementById('search-input'))");
    await page.until("document.querySelector('.quick-finder__event')", '事件搜索结果');
    await page.shot(`${view.name}-9-search`, '.quick-finder');
    await page.evaluate("document.querySelector('.quick-finder__event').click()");
    assert.match(await page.evaluate("document.querySelector('#day-detail h3').textContent"), /^2月21日/);
    await page.until("document.querySelector('.day-detail__story:not([hidden])')", '事件说明');
    await page.evaluate("document.querySelector('#day-detail .calendar-add').open = true");
    await page.until("document.querySelector('.calendar-add__single:not([hidden])')", '只加这一条');
    const {status, type, body} = await page.evaluate("fetch(document.querySelector('.calendar-add__single a').href).then(async r => ({status: r.status, type: r.headers.get('content-type'), body: await r.text()}))");
    assert.equal(status, 200);
    assert.equal(type, 'text/calendar');
    assert.equal(body.match(/BEGIN:VEVENT/g).length, 1);
    const subscription = "document.querySelector('#day-detail a[href^=\"webcal:\"]').href";
    assert.doesNotMatch(await page.evaluate(subscription), /\/remind\//);
    await page.evaluate("document.querySelector('#day-detail .calendar-add__remind input').click()");
    assert.match(await page.evaluate(subscription), /\/remind\/.*\.ics$/);
    await noOverflow(page, '单条添加');
    await page.shot(`${view.name}-10-single`, '#day-detail');
  },
  async 'a day link opens that day'(page, site, view) {
    await page.goto(`${site}#d=2026-12-31`);
    await page.until("document.querySelectorAll('#day-detail .day-detail__event').length >= 5", '12 月 31 日的事件');
    await noOverflow(page, '当天详情');
    await page.shot(`${view.name}-5-day`, '#day-detail');
  },
  async 'the agenda lists announced dates and leads to one'(page, site, view) {
    await page.goto(site);
    const rows = "document.querySelectorAll('#agenda-list .upcoming__item').length";
    const first = await page.evaluate(rows);
    assert.ok(first > 0 && first <= 8);
    await page.evaluate("document.querySelector('#agenda-filters [data-scope=\"kpop\"]').click()");
    await page.evaluate("document.getElementById('agenda-more').click()");
    assert.ok(await page.evaluate(rows) > 8);
    await noOverflow(page, '演出时间表');
    assert.deepEqual(await page.evaluate("[...document.querySelectorAll('.upcoming__when')].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.textContent)"),
      [], '时间表的日期一行放不下');
    await page.shot(`${view.name}-12-agenda`, '#agenda');
    const summary = await page.evaluate("(b => { b.click(); return b.dataset.summary; })(document.querySelector('#agenda-list .upcoming__item'))");
    assert.ok(await page.evaluate(`[...document.querySelectorAll('#day-detail .day-detail__event')].some(el => el.dataset.summary === ${JSON.stringify(summary)})`));
  },
  async 'favourites travel by link and pack into one file'(page, site, view) {
    await page.goto(`${site}#f=ive,jay-chou`);
    await page.until("document.getElementById('shared-favorites')", '收藏链接');
    await noOverflow(page, '收藏链接');
    await page.shot(`${view.name}-13-shared-favorites`);
    await page.evaluate("document.querySelector('#shared-favorites .button--primary').click()");
    assert.equal(await page.evaluate("document.querySelectorAll('#calendar-grid .calendar-card').length"), 2);
    assert.equal(await page.evaluate("document.getElementById('category-bundle').hidden"), false);
    await noOverflow(page, '收藏合集');
    await page.shot(`${view.name}-14-favorites`, '#category-bundle');
    // Catch the file where the browser would save it.
    await page.evaluate(`(() => {
      const make = URL.createObjectURL;
      URL.createObjectURL = blob => { window.packed = blob; return make.call(URL, blob); };
      HTMLAnchorElement.prototype.click = function () { window.packedName = this.download; };
      document.querySelector('#category-bundle input').click();
      document.querySelector('#category-bundle .button--primary').click();
    })()`);
    await page.until('window.packedName', '收藏合集文件');
    const text = await page.evaluate('window.packed.text()');
    const events = text.match(/BEGIN:VEVENT/g).length;
    assert.ok(events > 60);
    assert.equal(text.match(/BEGIN:VALARM/g).length, events);
    await page.evaluate("localStorage.clear()");
  },
  async 'a mascot speaks when its skin is picked'(page, site) {
    await page.goto(site);
    await page.evaluate("document.querySelector('#theme-options [data-theme=star]').click()");
    assert.equal(await page.evaluate("document.documentElement.dataset.theme"), 'star');
    assert.match(await page.evaluate("(b => b.checkVisibility() ? b.textContent : '')(document.querySelector('.mascot-bubble'))"), /星星仔：/);
    await page.evaluate("localStorage.clear()");
  },
  async 'the light and dark switch overrides the device and is remembered'(page, site) {
    await page.goto(site);
    const scheme = "getComputedStyle(document.documentElement).colorScheme";
    const before = await page.evaluate(scheme);
    assert.equal(before, 'light');
    await page.evaluate("document.querySelector('[data-scheme=dark]').click()");
    assert.equal(await page.evaluate(scheme), 'dark');
    await page.goto(site);
    assert.equal(await page.evaluate(scheme), 'dark');
    assert.equal(await page.evaluate("document.querySelector('[data-scheme=dark]').getAttribute('aria-pressed')"), 'true');
    await page.evaluate("document.querySelector('[data-scheme=\"\"]').click()");
    assert.equal(await page.evaluate(scheme), 'light');
    await page.evaluate("localStorage.clear()");
  },
  async 'text stays readable and controls stay usable, light and dark'(page, site, view) {
    const found = [];
    for (const dark of [false, true]) {
      await page.view(view, {dark});
      await page.goto(`${site}#d=2026-12-31`);
      await page.evaluate("document.querySelector('.card__fav').click(); document.querySelector('#calendar-grid .calendar-add').open = true; document.querySelector('#day-detail .calendar-add').open = true; document.getElementById('legend-toggle').click()");
      await sleep(150);
      found.push(...await page.evaluate(`(${auditPage})(${JSON.stringify(dark ? '深色' : '浅色')})`));
      // Every skin has its own colours in both modes; one width covers them.
      if (view.name === 'desktop') {
        const skins = await page.evaluate("[...document.querySelectorAll('#theme-options button')].map(b => b.dataset.theme)");
        for (const skin of skins.slice(1)) {
          await page.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(skin)}`);
          found.push(...await page.evaluate(`(${auditPage})(${JSON.stringify(`${dark ? '深色' : '浅色'} ${skin}`)})`));
        }
      }
      await page.evaluate("localStorage.clear()");
    }
    await page.view(view);
    assert.equal(found.length, 0, found.join('\n'));
  },
  async 'the day poster is drawn'(page, site, view) {
    await page.goto(`${site}#d=2026-12-31`);
    await page.evaluate("document.querySelector('.day-detail__share').click()");
    await page.until("document.querySelector('.share-sheet__poster img')?.naturalWidth >= 1080", '画好的海报');
    await page.shot(`${view.name}-6-poster`);
    await page.evaluate("document.querySelector('.share-sheet__close').click()");
  },
};

const problems = [];
await rm(SHOTS, {recursive: true, force: true});
await mkdir(SHOTS, {recursive: true});
const server = await serve();
const site = `http://127.0.0.1:${server.address().port}/`;
const chrome = await launchChrome();
try {
  // Each width gets its own page, so all of them run side by side.
  await Promise.all(VIEWPORTS.map(async view => {
    const page = await openPage(chrome.port);
    await page.view(view);
    for (const [name, check] of Object.entries(checks)) {
      try {
        await check(page, site, view);
        console.log(`ok   ${view.name}: ${name}`);
      } catch (error) {
        problems.push(`${view.name}: ${name}\n  ${error.message}`);
        await page.shot(`${view.name}-FAILED`).catch(() => {});
      }
    }
    await page.view(view, {dark: true});
    await page.goto(site);
    await page.shot(`${view.name}-7-dark`);
    await page.shot(`${view.name}-8-dark-month`, '#month-overview');
    problems.push(...page.problems.map(text => `${view.name}: 页面报错 ${text}`));
    page.close();
  }));
} finally {
  await chrome.close();
  server.close();
}
if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  // On GitHub each problem also shows as an annotation on the run.
  if (process.env.GITHUB_ACTIONS) {
    for (const problem of problems) console.log(`::error title=浏览器检查::${problem.slice(0, 30000).replaceAll('%', '%25').replaceAll('\n', '%0A')}`);
  }
  process.exitCode = 1;
}
