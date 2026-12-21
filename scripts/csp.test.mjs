import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

// The page's CSP allows inline scripts only by hash, so any edit to the inline
// Google Analytics bootstrap (even whitespace) must update the hash too.
test('every inline script in index.html is allowed by the CSP hash', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];
  assert.ok(csp, 'index.html has a CSP meta tag');
  const scriptSrc = csp.split(';').map(part => part.trim()).find(part => part.startsWith('script-src')) ?? '';
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  assert.ok(inline.length > 0);
  for (const body of inline) {
    const hash = createHash('sha256').update(body, 'utf8').digest('base64');
    assert.ok(scriptSrc.includes(`'sha256-${hash}'`), `CSP script-src is missing 'sha256-${hash}'`);
  }
});
