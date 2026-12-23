import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createTranslator} from 'next-intl';

async function readMessages(locale) {
  return JSON.parse((await readFile(`src/i18n/${locale}.json`, 'utf8')).replace(/^\uFEFF/, ''));
}

test('Portuguese and English provide the same content fields', async () => {
  function fields(value, prefix = '') {
    return Object.entries(value).flatMap(([key, item]) => {
      const path = `${prefix}.${key}`;
      return typeof item === 'object' ? fields(item, path) : [path];
    }).sort();
  }
  const [pt, en] = await Promise.all(['pt', 'en'].map(readMessages));
  assert.deepEqual(fields(pt), fields(en));
});

for (const locale of ['pt', 'en']) {
  test(`${locale}: every message used by the original page and navbar resolves`, async () => {
    const messages = await readMessages(locale);
    const errors = [];
    for (const [file, namespace] of [
      ['src/app/[locale]/page.tsx', 'home'],
      ['src/components/Navbar/navbar.component.tsx', 'nav'],
    ]) {
      const source = await readFile(file, 'utf8');
      const t = createTranslator({locale, messages, namespace, onError: error => errors.push(error)});
      const keys = [...source.matchAll(/\bt\('([^']+)'\)/g)].map(match => match[1]);
      assert.ok(keys.length > 0);
      for (const key of keys) assert.notEqual(t(key).trim(), '', `Empty message: ${namespace}.${key}`);
    }
    assert.deepEqual(errors, []);
  });
}
