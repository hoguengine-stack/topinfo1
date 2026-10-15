import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

const script = readFileSync(new URL('../public/legacy-browser.js', import.meta.url), 'utf8');

test('IE modes reach the static support page; modern browsers retain their route', () => {
  for (const mode of [undefined, 9, 10, 11]) {
    const destinations = [];
    runInNewContext(script, {
      document: { documentMode: mode },
      window: { location: { replace: (url) => destinations.push(url) } },
    });
    assert.deepEqual(destinations, mode ? ['/legacy.html'] : []);
  }
  const page = readFileSync(new URL('../public/legacy.html', import.meta.url), 'utf8');
  assert.ok(page.includes('https://wonremote-a7fd3.web.app/download/agent'));
  assert.ok(page.includes('href="tel:0314874401"'));
  const entry = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(entry.includes('<script src="/legacy-browser.js"></script>'));
});
