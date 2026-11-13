import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const projectUrls = [
  'https://breastimplantsbymentor.net/pt-br/about',
  'https://autoscar.com.br/',
  'https://www.camaraconquista.mg.gov.br/',
];

test('Portuguese and English provide the same content fields', async () => {
  function fields(value, prefix = '') {
    return Object.entries(value).flatMap(([key, item]) => {
      const path = `${prefix}.${key}`;
      return typeof item === 'object' ? fields(item, path) : [path];
    }).sort();
  }
  const messages = await Promise.all(['pt', 'en'].map(async locale =>
    JSON.parse((await readFile(`src/i18n/${locale}.json`, 'utf8')).replace(/^\uFEFF/, '')),
  ));
  assert.deepEqual(fields(messages[0]), fields(messages[1]));
});

for (const [file, language] of [['index', 'pt-BR'], ['pt', 'pt-BR'], ['en', 'en']]) {
  test(`${file}: exported portfolio has correct language, navigation and project links`, async () => {
    const html = await readFile(`out/${file}.html`, 'utf8');
    assert.match(html, new RegExp(`<html[^>]*lang="${language}"`));
    const languageLinks = [...html.matchAll(/<a\b([^>]*\bclass="locale-link[^>]*|[^>]*\bhref="\/(?:pt|en)"[^>]*)>(Português|English)<\/a>/g)];
    assert.equal(languageLinks.length, 2, 'Both language choices must be visible');
    for (const [code, label] of [['pt', 'Português'], ['en', 'English']]) {
      const link = languageLinks.find(([, , text]) => text === label);
      assert.ok(link, `Missing language: ${label}`);
      assert.match(link[1], new RegExp(`href="/${code}"`));
      assert.equal(link[1].includes('aria-current="page"'), code === language.slice(0, 2));
    }
    assert.ok(html.includes(language === 'en' ? 'Code with purpose.' : 'Código com propósito.'));
    assert.doesNotMatch(html, /\/images\/author\.jpg|class="portrait/);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'IDs must be unique');
    for (const id of ['main', 'home', 'portfolio', 'about', 'experience', 'contact']) {
      assert.ok(ids.includes(id), `Missing section: ${id}`);
    }
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(ids.includes(target), `Broken navigation: #${target}`);
    }
    for (const url of projectUrls) assert.ok(html.includes(`href="${url}"`));
    assert.ok(html.includes('href="mailto:ers.morganna@gmail.com"'));
    assert.ok(html.includes('href="/Curriculo_Ellen_Morganna_TI.pdf" download='));
    assert.doesNotMatch(html, /MISSING_MESSAGE|Estudio de|I WANT A SYSTEM|<input\b/);
    for (const [, tag] of html.matchAll(/(<a\b[^>]*target="_blank"[^>]*>)/g)) {
      assert.match(tag, /rel="noopener noreferrer"/);
    }
  });
}

test('downloaded résumé is an actual PDF in the static export', async () => {
  const pdf = await readFile('out/Curriculo_Ellen_Morganna_TI.pdf');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});
