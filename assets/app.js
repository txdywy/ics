const hasDocument = typeof document !== 'undefined';
const today = new Date();
const state = {
  calendars: [],
  categories: [],
  selectedCategory: 'all',
  query: '',
  sortMode: 'eventCount',
  viewMode: 'grid',
  showPreview: true,
  monthYear: today.getFullYear(),
  month: today.getMonth() + 1,
  selectedDate: toDateKey(today),
  todayKey: toDateKey(today),
  monthEvents: new Map(),
};

const searchIndex = new WeakMap();
function toSearchText(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase();
}

function appendText(parent, tagName, text, className) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function setStatus(message) {
  const status = document.getElementById('status');
  if (status) {
    status.textContent = message;
  }
}

export function filterCalendars(calendars, { category = 'all', query = '' } = {}) {
  const normalizedQuery = toSearchText(query).trim();

  return calendars.filter((calendar) => {
    const categoryId = calendar.category?.id ?? 'other';
    if (category && category !== 'all' && categoryId !== category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    if (!searchIndex.has(calendar)) {
      searchIndex.set(calendar, [...new Set([
        calendar.title, calendar.category?.label, ...(calendar.keywords ?? []),
        ...(calendar.eventSeries ? calendar.eventSeries.map(([summary])=>summary)
          : (calendar.events ?? calendar.previewEvents ?? []).map(event => event.summary)),
      ].map(toSearchText))]);
    }
    return searchIndex.get(calendar).some(value => value.includes(normalizedQuery));

  });
}

export function sortCalendars(calendars, sortMode = 'eventCount') {
  const sorted = [...calendars];

  if (sortMode === 'name') {
    return sorted.sort((a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN'));
  }

  if (sortMode === 'theme') {
    return sorted.sort((a, b) => {
      const categoryCompare = String(a.category?.label ?? '').localeCompare(String(b.category?.label ?? ''), 'zh-CN');
      return categoryCompare || String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN');
    });
  }

  return sorted.sort((a, b) => {
    const countCompare = (b.eventCount ?? 0) - (a.eventCount ?? 0);
    return countCompare || String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN');
  });
}

export function formatDateRange(dateRange) {
  if (!dateRange?.start && !dateRange?.end) {
    return '日期待整理';
  }

  if (dateRange.start && dateRange.end) {
    return `${dateRange.start} → ${dateRange.end}`;
  }

  return dateRange.start ?? dateRange.end;
}

export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateKey(value) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function buildMonthGrid(year, month) {
  const firstOfMonth = new Date(year, month - 1, 1);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(year, month - 1, 1 - mondayOffset);
  const todayKey = toDateKey(new Date());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return {
      date: toDateKey(date),
      day: date.getDate(),
      weekday: (date.getDay() + 6) % 7,
      isCurrentMonth: date.getMonth() === month - 1,
      isToday: toDateKey(date) === todayKey,
    };
  });
}

function* calendarEvents(calendar) {
  if (Array.isArray(calendar.eventSeries)) {
    for (const [summary, dates] of calendar.eventSeries) {
      for (let i = 0; i + 8 <= dates.length; i += 8) {
        yield {summary, date:`${dates.slice(i,i+4)}-${dates.slice(i+4,i+6)}-${dates.slice(i+6,i+8)}`};
      }
    }
    return;
  }
  yield* calendar.events ?? calendar.previewEvents ?? [];
}

const compareEvents = (a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')) ||
  String(a.summary ?? '').localeCompare(String(b.summary ?? ''), 'zh-CN');

// Cards preview what is coming next for the visitor, not the first events of
// the year the index happened to be built in.
export function upcomingEvents(calendar, fromKey = toDateKey(new Date()), limit = 5) {
  const upcoming = [];
  for (const event of calendarEvents(calendar)) {
    if (String(event.date ?? '') >= fromKey) upcoming.push(event);
  }
  if (!upcoming.length) return {events: (calendar.previewEvents ?? []).slice(0, limit), upcoming: false};
  return {events: upcoming.sort(compareEvents).slice(0, limit), upcoming: true};
}

// WeChat, QQ and similar in-app browsers block webcal: links and file
// downloads, so both ways of adding a calendar silently fail there.
export function isInAppBrowser(userAgent = '') {
  return /MicroMessenger|\bQQ\/|Weibo|DingTalk|AlipayClient/i.test(userAgent);
}

export function groupEventsByDate(calendars) {
  const grouped = new Map();

  for (const calendar of calendars) {
    for (const event of calendarEvents(calendar)) {
      const date = String(event.date ?? '');
      if (!isValidDateKey(date)) {
        continue;
      }

      const enrichedEvent = {
        ...event,
        calendarId: event.calendarId ?? calendar.id,
        calendarTitle: event.calendarTitle ?? calendar.title,
        category: event.category ?? calendar.category,
        visual: event.visual ?? calendar.visual,
        downloadUrl: calendar.downloadUrl,
        importUrl: calendar.importUrl,
        quietUrl: calendar.quietUrl,
        webcalUrl: calendar.webcalUrl,
      };
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      grouped.get(date).push(enrichedEvent);
    }
  }

  for (const events of grouped.values()) {
    events.sort((a, b) => String(a.calendarTitle ?? '').localeCompare(String(b.calendarTitle ?? ''), 'zh-CN') || String(a.summary ?? '').localeCompare(String(b.summary ?? ''), 'zh-CN'));
  }

  return grouped;
}

export function getYearOptions(calendars, currentYear = new Date().getFullYear(), grouped = groupEventsByDate(calendars)) {
  const years = new Set([...grouped.keys()].map(date => Number(date.slice(0,4))));

  if (years.size === 0) {
    return [currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2];
  }

  const min = Math.min(...years, currentYear);
  const max = Math.max(...years, currentYear);
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const ABSOLUTE_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const SAFE_DOWNLOAD_PROTOCOLS = new Set(['http:', 'https:']);
const SAFE_COPY_PROTOCOLS = new Set(['http:', 'https:', 'webcal:']);

function normalizeCalendarUrl(value) {
  if (typeof value !== 'string') {
    return '';
  }

  if (CONTROL_CHARACTER_PATTERN.test(value)) {
    return '';
  }

  return value.trim();
}

function splitPath(url) {
  return url.split(/[?#]/, 1)[0];
}

function hasUnsafePathSegment(path) {
  return path.split('/').some((segment) => {
    if (!segment) {
      return false;
    }

    try {
      const decodedSegment = decodeURIComponent(segment);
      return decodedSegment === '.' || decodedSegment === '..' || decodedSegment.includes('/') || decodedSegment.includes('\\');
    } catch {
      return true;
    }
  });
}

function isSafeRelativeIcsPath(url) {
  if (!url || url.startsWith('//') || url.startsWith('?') || url.startsWith('#') || url.includes('\\') || ABSOLUTE_SCHEME_PATTERN.test(url)) {
    return false;
  }

  const path = splitPath(url);
  if (!path || !path.toLocaleLowerCase().endsWith('.ics')) {
    return false;
  }

  if (path.startsWith('./')) {
    const sameDirectoryPath = path.slice(2);
    return Boolean(sameDirectoryPath) && !sameDirectoryPath.includes('/') && !hasUnsafePathSegment(sameDirectoryPath);
  }

  if (!path.startsWith('/') && path.includes('/')) {
    return false;
  }

  return !hasUnsafePathSegment(path);
}

function sanitizeAbsoluteUrl(value, allowedProtocols) {
  try {
    const url = new URL(value);
    if (!allowedProtocols.has(url.protocol)) {
      return '';
    }
    if (url.protocol === 'webcal:' && !value.toLocaleLowerCase().startsWith('webcal://')) {
      return '';
    }
    return url.href;
  } catch {
    return '';
  }
}

export function sanitizeDownloadUrl(value) {
  const url = normalizeCalendarUrl(value);
  if (!url) {
    return '';
  }

  if (isSafeRelativeIcsPath(url)) {
    return url;
  }

  return sanitizeAbsoluteUrl(url, SAFE_DOWNLOAD_PROTOCOLS);
}

export function sanitizeCopyUrl(value) {
  const url = normalizeCalendarUrl(value);
  if (!url) {
    return '';
  }

  if (isSafeRelativeIcsPath(url)) {
    return url;
  }

  return sanitizeAbsoluteUrl(url, SAFE_COPY_PROTOCOLS);
}

function isSafeHttpUrl(value) {
  return Boolean(sanitizeAbsoluteUrl(value, SAFE_DOWNLOAD_PROTOCOLS));
}

export function createSubscriptionUrl(downloadUrl) {
  const safeDownloadUrl = sanitizeDownloadUrl(downloadUrl);
  if (!safeDownloadUrl || !isSafeHttpUrl(safeDownloadUrl)) {
    return '';
  }

  return safeDownloadUrl.replace(/^https?:\/\//i, 'webcal://');
}

export function sanitizeSubscriptionUrl(webcalUrl, downloadUrl) {
  const safeWebcalUrl = sanitizeCopyUrl(webcalUrl);
  if (safeWebcalUrl && safeWebcalUrl.toLocaleLowerCase().startsWith('webcal://')) {
    return safeWebcalUrl;
  }

  return createSubscriptionUrl(downloadUrl);
}

function createButton(label, type = 'button') {
  const button = document.createElement('button');
  button.type = type;
  button.textContent = label;
  return button;
}

function renderStats(index) {
  const statCalendars = document.getElementById('stat-calendars');
  const statEvents = document.getElementById('stat-events');
  const statUpdated = document.getElementById('stat-updated');

  if (statCalendars) {
    statCalendars.textContent = String(index.totalCalendars ?? state.calendars.length);
  }
  if (statEvents) {
    statEvents.textContent = String(index.totalEvents ?? state.calendars.reduce((sum, calendar) => sum + (calendar.eventCount ?? 0), 0));
  }
  if (statUpdated) {
    statUpdated.textContent = index.generatedAt ? new Date(index.generatedAt).toLocaleDateString('zh-CN') : '未知';
  }
}

function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) {
    return;
  }

  const chips = [];
  const allButton = createButton(`全部 (${state.calendars.length})`);
  allButton.dataset.category = 'all';
  allButton.className = state.selectedCategory === 'all' ? 'chip is-active' : 'chip';
  allButton.setAttribute('aria-pressed', String(state.selectedCategory === 'all'));
  chips.push(allButton);

  for (const category of state.categories) {
    const count = state.calendars.filter((calendar) => calendar.category?.id === category.id).length;
    if (!count && state.selectedCategory !== category.id) continue;
    const button = createButton(`${category.emoji ?? ''} ${category.label} (${count})`.trim());
    button.dataset.category = category.id;
    button.className = state.selectedCategory === category.id ? 'chip is-active' : 'chip';
    button.setAttribute('aria-pressed', String(state.selectedCategory === category.id));
    chips.push(button);
  }

  container.replaceChildren(...chips);
}

function createCover(calendar) {
  const cover = document.createElement('div');
  cover.className = 'card__cover';

  if (calendar.visual?.image) {
    const image = document.createElement('img');
    image.src = calendar.visual.image;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    cover.append(image);
  }

  appendText(cover, 'span', calendar.visual?.emoji ?? '🗓️', 'card__emoji');
  return cover;
}

function createDetail(term, description) {
  const fragment = document.createDocumentFragment();
  appendText(fragment, 'dt', term);
  appendText(fragment, 'dd', description);
  return fragment;
}

export function sanitizeImportUrl(value, quiet = false) {
  const url = normalizeCalendarUrl(value);
  const prefix = quiet ? './import-quiet/' : './import/';
  const file = url.startsWith(prefix) ? url.slice(prefix.length) : '';
  return file && !file.includes('/') && !/[?#]/.test(file) && isSafeRelativeIcsPath(file) ? url : '';
}

function makeCalendarLink(url, label, description, download = false) {
  if (!url) return null;
  const link = document.createElement('a');
  link.href = url;
  link.textContent = label;
  link.setAttribute('aria-describedby', 'calendar-mode-help');
  link.title = description;
  if (download) link.download = '';
  return link;
}

function appendCalendarLinks(actions, calendar) {
  const subscriptionSource = sanitizeDownloadUrl(calendar.downloadUrl) || sanitizeDownloadUrl(calendar.url);
  const subscription = makeCalendarLink(
    sanitizeSubscriptionUrl(calendar.webcalUrl, subscriptionSource), '订阅（只读）', '自动同步，不能逐条删除；可取消订阅');
  const editable = makeCalendarLink(
    sanitizeImportUrl(calendar.importUrl), '下载可编辑版 .ics', '下载整份，导入自己新建的日历；可逐条删除，不会随源文件更新', true);
  if (subscription) actions.append(subscription);
  if (editable) actions.append(editable);
  const quiet = makeCalendarLink(
    sanitizeImportUrl(calendar.quietUrl,true), '下载无提醒版 .ics', '同一份可编辑日历，只移除文件自带提醒', true);
  if (quiet) {
    quiet.download = decodeURIComponent(quiet.getAttribute('href').split('/').at(-1)).replace(/\.ics$/i,'-无提醒.ics');
    actions.append(quiet);
  }
  return {subscriptionSource};
}

function createMonthEventActions(event) {
  const actions = document.createElement('div');
  actions.className = 'day-detail__actions';
  appendCalendarLinks(actions,event);
  return actions;
}

function shiftMonth(offset) {
  const date = new Date(state.monthYear, state.month - 1 + offset, 1);
  state.monthYear = date.getFullYear();
  state.month = date.getMonth() + 1;
  state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
  syncMonthSelects();
  renderMonthCalendar();
}

function syncMonthSelects() {
  const yearSelect = document.getElementById('month-year');
  const monthSelect = document.getElementById('month-select');

  if (yearSelect) {
    const years = getYearOptions(state.calendars, state.monthYear, state.monthEvents);
    const yearsKey = years.join(',');
    if (yearSelect.dataset.years !== yearsKey) {
      yearSelect.dataset.years = yearsKey;
      yearSelect.replaceChildren(...years.map((year) => {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = `${year}年`;
      return option;
      }));
    }
    yearSelect.value = String(state.monthYear);
  }

  if (monthSelect) {
    monthSelect.value = String(state.month);
  }
}

function renderMonthEventPill(event) {
  const pill = document.createElement('span');
  const eventColor = event.visual?.colors?.[0] ?? event.category?.colors?.[0] ?? '#c7486c';
  pill.className = 'month-event-pill';
  pill.style.setProperty('--event-color', eventColor);
  appendText(pill, 'span', `${event.visual?.emoji ?? event.category?.emoji ?? '•'} `, 'month-event-pill__emoji');
  pill.append(event.summary ?? '未命名事件');
  return pill;
}

function renderMonthDayCell(day) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'month-day';
  button.dataset.date = day.date;
  button.tabIndex = day.date === state.selectedDate ? 0 : -1;
  button.setAttribute('aria-pressed', String(day.date === state.selectedDate));

  if (!day.isCurrentMonth) {
    button.classList.add('is-outside-month');
  }
  if (day.isToday) {
    button.classList.add('is-today');
  }
  if (day.date === state.selectedDate) {
    button.classList.add('is-selected');
  }

  const events = state.monthEvents.get(day.date) ?? [];
  button.setAttribute('aria-label', `${day.date}，${events.length} 个事件`);
  appendText(button, 'span', String(day.day), 'month-day__number');

  for (const event of events.slice(0, 3)) {
    button.append(renderMonthEventPill(event));
  }

  if (events.length > 3) {
    appendText(button, 'span', `+${events.length - 3} 更多`, 'month-day__more');
  }


  return button;
}

function selectDate(key, keyboard = false) {
  const previous = state.selectedDate;
  const selected = new Date(`${key}T12:00:00`);
  const changedMonth = selected.getFullYear() !== state.monthYear || selected.getMonth() + 1 !== state.month;
  state.selectedDate = key;
  state.monthYear = selected.getFullYear();
  state.month = selected.getMonth() + 1;
  if (changedMonth) {
    const restoreFocus = keyboard || document.activeElement?.matches('#month-grid button');
    syncMonthSelects();
    renderMonthCalendar();
    if (restoreFocus) document.querySelector(`#month-grid [data-date="${key}"]`)?.focus({preventScroll:true});
  } else if (previous !== key) {
    for (const [date, active] of [[previous, false],[key, true]]) {
      const cell = document.querySelector(`#month-grid [data-date="${date}"]`);
      if (!cell) continue;
      cell.tabIndex = active ? 0 : -1;
      cell.classList.toggle('is-selected', active);
      cell.setAttribute('aria-pressed', String(active));
      if (active && keyboard) cell.focus({preventScroll:true});
    }
    updateDayDetail();
  }
}

function renderDayDetailEvent(event) {
  const item = document.createElement('article');
  item.className = 'day-detail__event';
  appendText(item, 'h4', event.summary ?? '未命名事件');
  appendText(item, 'p', event.calendarTitle ?? '未知日历', 'day-detail__calendar');
  item.append(createMonthEventActions(event));
  return item;
}

function renderSelectedDayDetail() {
  const detail = document.getElementById('day-detail');
  if (!detail) {
    return;
  }

  const events = state.monthEvents.get(state.selectedDate) ?? [];
  appendText(detail, 'h3', `${state.selectedDate} · ${events.length} 个事件`);

  if (events.length === 0) {
    appendText(detail, 'p', '这一天还没有事件，适合发呆和喝奶茶。', 'day-detail__empty');
    return;
  }

  const list = document.createElement('div');
  list.className = 'day-detail__list';
  for (const event of events) {
    list.append(renderDayDetailEvent(event));
  }
  detail.append(list);
}

function updateDayDetail() {
  document.getElementById('day-detail')?.replaceChildren();
  renderSelectedDayDetail();
}

function renderMonthCalendar() {
  const heading = document.getElementById('month-heading');
  const grid = document.getElementById('month-grid');
  if (!grid) {
    updateDayDetail();
    return;
  }

  if (heading) {
    heading.textContent = `${state.monthYear}年${state.month}月`;
  }

  const cells = buildMonthGrid(state.monthYear, state.month).map(renderMonthDayCell);
  grid.replaceChildren(...cells);

  updateDayDetail();
}

// Arrow keys move by day or week, Home/End to the week's ends and
// PageUp/PageDown by month (clamped to the month's last day).
export function nextKeyboardDate(key, pressed) {
  const current = new Date(`${key}T12:00:00`);
  const weekday = (current.getDay() + 6) % 7;
  const step = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday}[pressed];
  if (step !== undefined) {
    current.setDate(current.getDate() + step);
    return toDateKey(current);
  }
  const months = {PageUp:-1,PageDown:1}[pressed];
  if (!months) return '';
  const target = new Date(current.getFullYear(), current.getMonth() + months, 1, 12);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(current.getDate(), lastDay));
  return toDateKey(target);
}

function initializeMonthControls() {
  const prevButton = document.getElementById('month-prev');
  const nextButton = document.getElementById('month-next');
  const todayButton = document.getElementById('month-today');
  const yearSelect = document.getElementById('month-year');
  const monthSelect = document.getElementById('month-select');

  const grid = document.getElementById('month-grid');
  grid?.addEventListener('click', event => {
    const key = event.target.closest('button[data-date]')?.dataset.date;
    if (key) selectDate(key);
  });
  grid?.addEventListener('keydown', event => {
    const key = event.target.closest('button[data-date]')?.dataset.date;
    const next = key && nextKeyboardDate(key, event.key);
    if (!next) return;
    event.preventDefault();
    selectDate(next,true);
  });

  syncMonthSelects();

  prevButton?.addEventListener('click', () => shiftMonth(-1));
  nextButton?.addEventListener('click', () => shiftMonth(1));
  todayButton?.addEventListener('click', () => {
    const now = new Date();
    state.monthYear = now.getFullYear();
    state.month = now.getMonth() + 1;
    state.selectedDate = toDateKey(now);
    syncMonthSelects();
    renderMonthCalendar();
  });
  yearSelect?.addEventListener('change', (event) => {
    state.monthYear = Number(event.currentTarget.value);
    state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
    renderMonthCalendar();
  });
  monthSelect?.addEventListener('change', (event) => {
    state.month = Number(event.currentTarget.value);
    state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
    renderMonthCalendar();
  });
}

function createActions(calendar) {
  const actions = document.createElement('div');
  actions.className = 'card__actions';

  const {subscriptionSource} = appendCalendarLinks(actions,calendar);
  const copyUrl = sanitizeCopyUrl(subscriptionSource);

  const copyButton = createButton(copyUrl ? '复制订阅地址' : '订阅地址不可用');
  copyButton.disabled = !copyUrl;
  copyButton.addEventListener('click', async () => {
    if (!copyUrl) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(copyUrl);
      copyButton.textContent = '已复制';
      clearTimeout(copyButton.resetTimer);
      copyButton.resetTimer = setTimeout(() => { copyButton.textContent = '复制订阅地址'; }, 2000);
    } catch {
      let field = actions.querySelector('input');
      if (!field) {
        field = document.createElement('input');
        field.readOnly = true;
        field.setAttribute('aria-label','订阅地址，手动复制');
        actions.append(field);
      }
      field.value = copyUrl;
      field.focus();
      field.select();
    }
  });
  actions.append(copyButton);

  return actions;
}

const previewCache = new WeakMap();
function cardPreview(calendar) {
  if (!previewCache.has(calendar)) previewCache.set(calendar, upcomingEvents(calendar, state.todayKey));
  return previewCache.get(calendar);
}

function createCard(calendar) {
  const card = document.createElement('article');
  card.className = 'calendar-card';
  const colors = calendar.visual?.colors ?? calendar.category?.colors ?? [];
  if (colors[0]) {
    card.style.setProperty('--card-a', colors[0]);
  }
  if (colors[1]) {
    card.style.setProperty('--card-b', colors[1]);
  }

  card.append(createCover(calendar));

  const body = document.createElement('div');
  body.className = 'card__body';

  const header = document.createElement('div');
  header.className = 'card__header';
  appendText(header, 'h2', calendar.title ?? calendar.fileName ?? '未命名日历');
  appendText(header, 'p', calendar.category?.label ?? '其他', 'card__tag');
  body.append(header);

  appendText(body, 'p', `${calendar.eventCount ?? 0} 个事件 · ${formatDateRange(calendar.dateRange)}`, 'card__meta');

  if (calendar.parseWarning) {
    appendText(body, 'p', `解析提示：${calendar.parseWarning}`, 'card__warning');
  }

  const preview = state.showPreview ? cardPreview(calendar) : null;
  if (preview?.events.length) {
    appendText(body, 'p', preview.upcoming ? '接下来' : '事件预览', 'card__events-title');
    const list = document.createElement('ul');
    list.className = 'card__events';
    for (const event of preview.events) {
      const item = document.createElement('li');
      appendText(item, 'time', event.date ?? '日期待整理');
      appendText(item, 'span', event.summary ?? '未命名事件');
      list.append(item);
    }
    body.append(list);
  }

  const details = document.createElement('dl');
  details.className = 'card__details';
  details.append(createDetail('文件', calendar.fileName ?? '未知文件'));

  body.append(details);

  body.append(createActions(calendar));
  card.append(body);
  return card;
}

function renderCalendars() {
  const grid = document.getElementById('calendar-grid');
  if (!grid) {
    return;
  }

  const calendars = sortCalendars(filterCalendars(state.calendars, {
    category: state.selectedCategory,
    query: state.query,
  }), state.sortMode);

  document.body?.classList.toggle('is-compact-view', state.viewMode === 'compact');

  if (calendars.length === 0) {
    const empty = document.createElement('article');
    empty.className = 'empty-card';
    appendText(empty, 'h2', '没有找到匹配的日历');
    appendText(empty, 'p', '请尝试清空搜索词或切换分类。');
    grid.replaceChildren(empty);
    setStatus('没有找到匹配的日历。');
    return;
  }

  grid.replaceChildren(...calendars.map(createCard));
  setStatus(`已显示 ${calendars.length} 个日历。`);
}

function bindControls() {
  const searchInput = document.getElementById('search-input');
  const categoryFilters = document.getElementById('category-filters');
  const sortSelect = document.getElementById('sort-select');
  const viewSelect = document.getElementById('view-select');
  const previewToggle = document.getElementById('preview-toggle');

  searchInput?.addEventListener('input', (event) => {
    state.query = event.currentTarget.value;
    renderCalendars();
  });

  categoryFilters?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-category]');
    if (!button) {
      return;
    }
    state.selectedCategory = button.dataset.category ?? 'all';
    renderCategoryFilters();
    [...categoryFilters.querySelectorAll('button[data-category]')].find(el => el.dataset.category === state.selectedCategory)?.focus({preventScroll:true});
    renderCalendars();
  });

  sortSelect?.addEventListener('change', (event) => {
    state.sortMode = event.currentTarget.value;
    renderCalendars();
  });

  viewSelect?.addEventListener('change', (event) => {
    state.viewMode = event.currentTarget.value;
    renderCalendars();
  });

  previewToggle?.addEventListener('change', (event) => {
    state.showPreview = event.currentTarget.checked;
    renderCalendars();
  });
}

function renderLoadError(error) {
  setStatus('暂时无法加载 calendars.json，请稍后刷新页面。');
  const grid = document.getElementById('calendar-grid');
  if (!grid) {
    return;
  }

  const empty = document.createElement('article');
  empty.className = 'empty-card';
  appendText(empty, 'h2', '日历数据加载失败');
  appendText(empty, 'p', '请检查网络连接，或直接下载仓库中的 .ics 文件。');
  if (error) {
    appendText(empty, 'p', `错误信息：${error.message ?? error}`, 'card__warning');
  }
  grid.replaceChildren(empty);
}

function renderInAppNotice() {
  if (!isInAppBrowser(navigator.userAgent)) return;
  const notice = document.createElement('p');
  notice.className = 'in-app-notice';
  notice.setAttribute('role', 'note');
  notice.textContent = '你正在 App 内置浏览器里浏览，这里通常无法订阅或下载日历。请点右上角「···」，选择「在浏览器打开」后再添加。';
  document.querySelector('main')?.prepend(notice);
}

// The production build embeds the index in the page; calendars.json stays
// as the fallback for local previews and older cached pages.
export function readEmbeddedIndex(element) {
  if (!element?.textContent) return null;
  try {
    const index = JSON.parse(element.textContent);
    return index && typeof index === 'object' && Array.isArray(index.calendars) ? index : null;
  } catch {
    return null;
  }
}

async function loadIndex() {
  const embedded = readEmbeddedIndex(document.getElementById('calendar-data'));
  if (embedded) return embedded;
  const response = await fetch('calendars.json', { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function init() {
  bindControls();
  initializeMonthControls();
  renderInAppNotice();

  let index;
  try {
    index = await loadIndex();
  } catch (error) {
    renderMonthCalendar();
    renderStats({ totalCalendars: 0, totalEvents: 0 });
    renderCategoryFilters();
    renderLoadError(error);
    return;
  }

  state.calendars = Array.isArray(index.calendars) ? index.calendars : [];
  state.categories = Array.isArray(index.categories) ? index.categories : [];
  state.monthEvents = groupEventsByDate(state.calendars);
  const range = document.getElementById('preview-range');
  if (range && index.previewYears) range.textContent =
    `循环事件预览：${index.previewYears.start}–${index.previewYears.end} 年。下载和订阅不受此范围限制。`;
  syncMonthSelects();
  renderMonthCalendar();
  renderStats(index);
  renderCategoryFilters();
  renderCalendars();
}

if (hasDocument) {
  init();
}
