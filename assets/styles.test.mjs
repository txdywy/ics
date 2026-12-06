import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('./styles.css', import.meta.url), 'utf8');
const token = name => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1] ?? '';

test('Chinese text uses one sans family on every platform, never a Japanese or serif face', () => {
  const cjk = token('cjk-font');
  for (const face of ['PingFang SC', 'HarmonyOS Sans SC', 'MiSans', 'Microsoft YaHei UI', 'Noto Sans CJK SC']) assert.ok(cjk.includes(`"${face}"`), face);
  for (const name of ['body-font', 'display-font']) {
    const stack = token(name);
    assert.ok(stack.includes('var(--cjk-font)'), name);
    assert.doesNotMatch(stack, /Mincho|Songti|Serif|Maru|Georgia|(?<!sans-)\bserif\b/, name);
    // system-ui after the Chinese list, so a Japanese-locale system font never draws Chinese
    assert.ok(stack.indexOf('var(--cjk-font)') < stack.indexOf('system-ui'), name);
  }
});

test('weights stop at bold and come from the weight tokens', () => {
  assert.doesNotMatch(css, /font-weight:\s*[89]00/);
  const raw = [...css.matchAll(/font-weight:\s*([^;]+);/g)].map(m => m[1].trim()).filter(v => !v.startsWith('var(--fw-'));
  assert.deepEqual(raw, []);
});

test('no web font downloads', () => {
  assert.doesNotMatch(css, /@font-face|@import/);
});
