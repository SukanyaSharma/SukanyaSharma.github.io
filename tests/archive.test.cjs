const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');

const html = readFileSync('public/index.html', 'utf8');
const script = readFileSync('scripts/archive.js', 'utf8');
function fixture(t) {
  const dom = new JSDOM(html, {
    runScripts: 'outside-only',
    url: 'https://portfolio.example/',
  });
  t.after(() => dom.window.close());
  dom.window.eval(script);
  const document = dom.window.document;
  return {
    dom,
    document,
    rows: [...document.querySelectorAll('[data-project]')],
    search: document.querySelector('#project-search'),
    visible: () => [...document.querySelectorAll('[data-project]')].filter((row) => !row.hidden),
    query(value) {
      this.search.value = value;
      this.search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    },
  };
}

test('all generated projects are visible when filtering initializes', (t) => {
  const page = fixture(t);
  assert.ok(page.rows.length > 0);
  assert.equal(page.visible().length, page.rows.length);
  assert.equal(page.document.querySelector('[data-archive-controls]').hidden, false);
});

test('selecting a category limits visible projects and updates the selected control', (t) => {
  const page = fixture(t);
  const button = page.document.querySelector('[data-filter]:not([data-filter="*"])');
  button.click();
  assert.ok(page.visible().length > 0);
  assert.ok(page.visible().every((row) => row.dataset.category === button.dataset.filter));
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(
    page.document.querySelector('[data-filter="*"]').getAttribute('aria-pressed'),
    'false',
  );
});

test('search is case-insensitive and can find a project by its full title', (t) => {
  const page = fixture(t);
  const first = page.rows[0];
  page.query('  ' + first.querySelector('.archive-title').textContent.toUpperCase() + '  ');
  assert.ok(page.visible().includes(first));
  assert.ok(page.visible().length < page.rows.length);
});

test('search and category selection work together', (t) => {
  const page = fixture(t);
  const button = page.document.querySelector('[data-filter]:not([data-filter="*"])');
  button.click();
  const title = page.visible()[0].querySelector('.archive-title').textContent;
  page.query(title);
  assert.ok(page.visible().length > 0);
  assert.ok(page.visible().every((row) => row.dataset.category === button.dataset.filter));
});

test('empty results and reset restore the archive and keyboard focus', (t) => {
  const page = fixture(t);
  page.query('__no_project_has_this_phrase__');
  assert.equal(page.visible().length, 0);
  assert.equal(page.document.querySelector('#no-results').hidden, false);
  page.document.querySelector('#reset-filters').click();
  assert.equal(page.visible().length, page.rows.length);
  assert.equal(page.search.value, '');
  assert.equal(page.document.activeElement, page.search);
  assert.equal(page.document.querySelector('#no-results').hidden, true);
  assert.equal(page.document.querySelectorAll('[style]').length, 0);
});
