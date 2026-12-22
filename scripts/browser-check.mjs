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

async function openPage(port) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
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
    close: () => socket.close(),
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
  async 'the day poster is drawn'(page, site, view) {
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
  // Each width gets its own tab, so all of them run side by side.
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
  process.exitCode = 1;
}
