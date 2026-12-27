const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { JSDOM } = require('jsdom');

const html = readFileSync('public/index.html', 'utf8');
const script = readFileSync('scripts/archive.js', 'utf8');
const hasTiles = html.includes('data-topic-tile');
const hasExplorer = html.includes('data-show-all');
function allControl(document) {
  return (
    document.querySelector('[data-show-all]') ||
    document.querySelector('[data-topic-reset], [data-filter="*"]')
  );
}
function firstFocus(document) {
  return document.querySelector('[data-topic-tile], [data-filter]:not([data-filter="*"])');
}
function matchesFocus(row, button) {
  return button.hasAttribute('data-topic-tile')
    ? row.dataset.topics.split('|').includes(button.dataset.topicTile)
    : row.dataset.category === button.dataset.filter;
}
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

test('the initial view waits for topics in explorer mode', (t) => {
  const page = fixture(t);
  assert.ok(page.rows.length > 0);
  assert.equal(page.visible().length, hasExplorer ? 0 : page.rows.length);
  assert.equal(page.document.querySelector('[data-archive-controls]').hidden, false);
  if (hasExplorer) {
    assert.equal(page.document.querySelector('[data-archive-start]').hidden, false);
    assert.equal(page.document.querySelector('#archive-results').hidden, true);
    assert.equal(page.search.disabled, true);
    assert.equal(allControl(page.document).getAttribute('aria-pressed'), 'false');
  }
});

test('selecting a focus limits visible projects and updates the selected control', (t) => {
  const page = fixture(t);
  const button = firstFocus(page.document);
  button.click();
  assert.ok(page.visible().length > 0);
  assert.ok(page.visible().every((row) => matchesFocus(row, button)));
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(allControl(page.document).getAttribute('aria-pressed'), 'false');
});

test('search is case-insensitive and can find a project by its full title', (t) => {
  const page = fixture(t);
  const first = page.rows[0];
  if (hasExplorer) allControl(page.document).click();
  page.query('  ' + first.querySelector('.archive-title').textContent.toUpperCase() + '  ');
  assert.ok(page.visible().includes(first));
  assert.ok(page.visible().length < page.rows.length);
});

test('search and focus selection work together', (t) => {
  const page = fixture(t);
  const button = firstFocus(page.document);
  button.click();
  const title = page.visible()[0].querySelector('.archive-title').textContent;
  page.query(title);
  assert.ok(page.visible().length > 0);
  assert.ok(page.visible().every((row) => matchesFocus(row, button)));
});

test('empty results reset the view and restore keyboard focus', (t) => {
  const page = fixture(t);
  if (hasExplorer) allControl(page.document).click();
  page.query('__no_project_has_this_phrase__');
  assert.equal(page.visible().length, 0);
  assert.equal(page.document.querySelector('#no-results').hidden, false);
  page.document.querySelector('#reset-filters').click();
  assert.equal(page.visible().length, hasExplorer ? 0 : page.rows.length);
  assert.equal(page.search.value, '');
  assert.equal(page.document.activeElement, hasExplorer ? firstFocus(page.document) : page.search);
  assert.equal(page.document.querySelector('#no-results').hidden, true);
  assert.equal(page.document.querySelectorAll('[style]').length, 0);
});

test('topic tiles combine subjects in the one shared archive', { skip: !hasTiles }, (t) => {
  const page = fixture(t);
  const housing = page.document.querySelector('[data-topic-tile="Housing"]');
  const workforce = page.document.querySelector('[data-topic-tile="Workforce development"]');
  housing.click();
  const housingCount = page.visible().length;
  workforce.click();
  assert.ok(page.visible().length > 0);
  assert.ok(page.visible().length < housingCount);
  assert.ok(
    page
      .visible()
      .every(
        (row) =>
          row.dataset.topics.includes('Housing') &&
          row.dataset.topics.includes('Workforce development'),
      ),
  );
  assert.equal(housing.getAttribute('aria-pressed'), 'true');
  assert.equal(workforce.getAttribute('aria-pressed'), 'true');
  assert.match(page.document.querySelector('#results-count').textContent, /Housing \+ Workforce/);
  assert.equal(page.document.querySelector('[data-map-project]'), null);
  assert.equal(page.document.querySelector('.topic-index'), null);
  housing.click();
  assert.ok(page.visible().every((row) => row.dataset.topics.includes('Workforce development')));
  assert.equal(housing.getAttribute('aria-pressed'), 'false');
});

test(
  'all topics clears topic selection and preserves the search',
  { skip: !hasTiles || hasExplorer },
  (t) => {
    const page = fixture(t);
    page.document.querySelector('[data-topic-tile="Housing"]').click();
    page.query('construction');
    page.document.querySelector('[data-topic-reset]').click();
    assert.equal(page.search.value, 'construction');
    assert.ok(page.visible().length > 0);
    assert.ok(page.visible().every((row) => row.dataset.search.includes('construction')));
    assert.equal(
      page.document.querySelectorAll('[data-topic-tile][aria-pressed="true"]').length,
      0,
    );
    assert.equal(
      allControl(page.document).getAttribute('aria-pressed'),
      hasExplorer ? 'false' : 'true',
    );
  },
);

test('empty-state reset clears topic selections and search together', { skip: !hasTiles }, (t) => {
  const page = fixture(t);
  page.document.querySelector('[data-topic-tile="Housing"]').click();
  page.document.querySelector('[data-topic-tile="Workforce development"]').click();
  page.query('__no_project_has_this_phrase__');
  assert.equal(page.visible().length, 0);
  page.document.querySelector('#reset-filters').click();
  assert.equal(page.visible().length, hasExplorer ? 0 : page.rows.length);
  assert.equal(page.document.querySelectorAll('[data-topic-tile][aria-pressed="true"]').length, 0);
  assert.equal(
    allControl(page.document).getAttribute('aria-pressed'),
    hasExplorer ? 'false' : 'true',
  );
  assert.equal(page.document.activeElement, hasExplorer ? firstFocus(page.document) : page.search);
});

test(
  'regional planning finds coordination work and combines with housing',
  { skip: !hasTiles },
  (t) => {
    const page = fixture(t);
    page.document.querySelector('[data-topic-tile="Regional planning"]').click();
    assert.ok(
      page
        .visible()
        .some((row) =>
          row.querySelector('a').getAttribute('href').includes('south-shore-coalition'),
        ),
    );
    assert.ok(
      page
        .visible()
        .some((row) => row.querySelector('a').getAttribute('href').includes('metrocommon-2050')),
    );
    page.document.querySelector('[data-topic-tile="Housing"]').click();
    assert.ok(page.visible().length > 0);
    assert.ok(
      page
        .visible()
        .every(
          (row) =>
            row.dataset.topics.includes('Regional planning') &&
            row.dataset.topics.includes('Housing'),
        ),
    );
  },
);

test(
  'show all explicitly reveals every project and clears previous filters',
  { skip: !hasExplorer },
  (t) => {
    const page = fixture(t);
    page.document.querySelector('[data-topic-tile="Housing"]').click();
    page.query('construction');
    allControl(page.document).click();
    assert.equal(page.visible().length, page.rows.length);
    assert.equal(page.search.value, '');
    assert.equal(page.search.disabled, false);
    assert.equal(page.document.querySelector('[data-archive-start]').hidden, true);
    assert.equal(
      page.document.querySelectorAll('[data-topic-tile][aria-pressed="true"]').length,
      0,
    );
    assert.equal(allControl(page.document).getAttribute('aria-pressed'), 'true');
  },
);

test(
  'clear topics returns both filtered and show-all views to the initial prompt',
  { skip: !hasExplorer },
  (t) => {
    const page = fixture(t);
    for (const scope of [firstFocus(page.document), allControl(page.document)]) {
      scope.click();
      page.query('construction');
      page.document.querySelector('[data-topic-reset]').click();
      assert.equal(page.visible().length, 0);
      assert.equal(page.search.value, '');
      assert.equal(page.search.disabled, true);
      assert.equal(page.document.querySelector('[data-archive-start]').hidden, false);
      assert.equal(page.document.querySelector('#no-results').hidden, true);
      assert.equal(allControl(page.document).getAttribute('aria-pressed'), 'false');
    }
  },
);

test(
  'removing the final topic returns to the prompt without showing all projects',
  { skip: !hasExplorer },
  (t) => {
    const page = fixture(t);
    const housing = page.document.querySelector('[data-topic-tile="Housing"]');
    allControl(page.document).click();
    housing.click();
    assert.ok(page.visible().length > 0);
    assert.ok(page.visible().length < page.rows.length);
    assert.equal(allControl(page.document).getAttribute('aria-pressed'), 'false');
    housing.click();
    assert.equal(page.visible().length, 0);
    assert.equal(page.document.querySelector('[data-archive-start]').hidden, false);
  },
);
