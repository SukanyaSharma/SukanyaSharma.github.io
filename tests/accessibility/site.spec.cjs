const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const manifest = JSON.parse(readFileSync('public/__qa/manifest.json', 'utf8'));
const axePath = require.resolve('axe-core/axe.min.js');
const checksPath = path.resolve('tests/accessibility/checks.js');
const home = manifest.prefix + '/';
const academic = manifest.pages.includes(home + 'background/') ? home + 'background/' : home;
const speaking = manifest.pages.includes(home + 'speaking/') ? home + 'speaking/' : home;

async function audit(page, profile = 'normal') {
  await page.addScriptTag({ path: axePath });
  await page.addScriptTag({ path: checksPath });
  return page.evaluate((mode) => window.PortfolioA11y.audit(window, mode), profile);
}

async function expandEducationWork(page) {
  for (const group of await page.locator('#research details, .career-record').all()) {
    if ((await group.getAttribute('open')) === null)
      await group.locator(':scope > summary').click();
  }
}

for (const url of manifest.pages) {
  test(`WCAG AA, reflow, enlarged text, and spacing: ${url}`, async ({ page }) => {
    for (const width of manifest.widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url);
      if (url === academic) await expandEducationWork(page);
      const result = await audit(page);
      expect(result.layout, `Layout at ${width}px: ${url}`).toEqual([]);
      expect(result.violations, `axe violations at ${width}px: ${url}`).toEqual([]);
    }
    for (const profile of ['text-200', 'text-spacing']) {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(url);
      if (url === academic) await expandEducationWork(page);
      const result = await audit(page, profile);
      expect(result.layout, `${profile} at 320px: ${url}`).toEqual([]);
    }
  });
}

test('skip link and filter controls work with the keyboard', async ({ page }) => {
  await page.goto(home);
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  const filter = page.locator('[data-topic-tile], [data-filter]:not([data-filter="*"])').first();
  await filter.focus();
  await page.keyboard.press('Enter');
  await expect(filter).toBeFocused();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  const visual = await filter.evaluate((element) => {
    const style = getComputedStyle(element);
    return { underline: style.textDecorationLine, weight: style.fontWeight };
  });
  expect(visual.underline).toContain('underline');
  expect(Number(visual.weight)).toBeGreaterThanOrEqual(700);
});

test('all projects remain available with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 900 },
  });
  const page = await context.newPage();
  try {
    await page.goto('http://127.0.0.1:4175' + home);
    const fallback = page.locator('[data-archive-fallback]');
    if ((await fallback.count()) > 0) await fallback.click();
    const projects = page.locator('[data-project]');
    expect(await projects.count()).toBeGreaterThan(0);
    for (const project of await projects.all()) await expect(project).toBeVisible();
    await expect(page.locator('[data-archive-controls]')).toBeHidden();
  } finally {
    await context.close();
  }
});

test('education work expands and collapses with the keyboard without JavaScript', async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 900 },
  });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4175' + academic);
    const records = page.locator('#research .education-record');
    const groups =
      (await records.count()) > 0 ? records : page.locator('#research .education-disclosure');
    test.skip((await groups.count()) === 0, 'Education work groups are not configured.');
    async function openGroup(group) {
      const summary = group.locator(':scope > summary');
      const body = group.locator(
        ':scope > .education-record-content, :scope > .education-work-content',
      );
      await expect(body).toBeHidden();
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(body).toBeVisible();
      await expect(summary).toBeFocused();
      const layout = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      expect(layout.width).toBeLessThanOrEqual(layout.viewport + 1);
    }
    async function closeGroup(group) {
      await group.locator(':scope > summary').focus();
      await page.keyboard.press('Space');
      await expect(
        group.locator(':scope > .education-record-content, :scope > .education-work-content'),
      ).toBeHidden();
    }
    for (const group of await groups.all()) {
      await openGroup(group);
      for (const child of await group.locator('.education-disclosure').all()) {
        await openGroup(child);
        await closeGroup(child);
      }
      await closeGroup(group);
    }
  } finally {
    await context.close();
  }
});

test('long tokens, tables, code, and large images do not create horizontal scrolling', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(manifest.pages.find((url) => url.includes('airbnb-thesis')));
  await page.locator('.project-body article').evaluate((article) => {
    const token = 'LongUnbrokenContent'.repeat(40);
    const paragraph = document.createElement('p');
    paragraph.textContent = token;
    const table = document.createElement('table');
    const row = table.insertRow();
    row.insertCell().textContent = token;
    row.insertCell().textContent = token;
    const code = document.createElement('pre');
    code.textContent = token;
    const image = document.createElement('img');
    image.alt = 'Responsive image test fixture';
    image.width = 4000;
    image.height = 2000;
    image.src =
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="2000"><rect width="4000" height="2000" fill="black"/></svg>',
      );
    article.append(paragraph, table, code, image);
  });
  await page.locator('.project-body article img').evaluate((image) => image.decode());
  const result = await audit(page, 'text-spacing');
  expect(result.layout).toEqual([]);
});

test('reduced motion preference is honored', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(home);
  expect(await page.locator('html').evaluate((node) => getComputedStyle(node).scrollBehavior)).toBe(
    'auto',
  );
  expect(
    await page
      .locator('.card-image svg, .card-image img')
      .first()
      .evaluate((node) => getComputedStyle(node).transitionDuration),
  ).toBe('0s');
});

test('forced colors retain a visible selected-filter cue', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Forced-color emulation is checked in Chromium.');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(home);
  const filter = page.locator('[data-topic-tile], [data-filter]:not([data-filter="*"])').first();
  await filter.click();
  expect(await filter.evaluate((node) => getComputedStyle(node).textDecorationLine)).toContain(
    'underline',
  );
  expect(
    await filter.evaluate((node) => parseFloat(getComputedStyle(node).outlineWidth)),
  ).toBeGreaterThanOrEqual(2);
});

test('color-vision simulations preserve non-color filter cues', async ({
  page,
  browserName,
}, testInfo) => {
  test.skip(browserName !== 'chromium', 'Chromium CDP provides color-vision emulation.');
  const session = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const type of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']) {
    await session.send('Emulation.setEmulatedVisionDeficiency', { type });
    await page.goto(home);
    const filter = page.locator('[data-topic-tile], [data-filter]:not([data-filter="*"])').first();
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    expect(await filter.evaluate((node) => getComputedStyle(node).textDecorationLine)).toContain(
      'underline',
    );
    await filter.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`${type}.png`) });
  }
  await session.detach();
});

test('topic tiles support keyboard intersection and reset on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(home);
  const housing = page.locator('[data-topic-tile="Housing"]');
  test.skip((await housing.count()) === 0, 'Topic tiles are not configured.');
  const workforce = page.locator('[data-topic-tile="Workforce development"]');
  await housing.focus();
  await page.keyboard.press('Enter');
  await workforce.focus();
  await page.keyboard.press('Space');
  await expect(housing).toHaveAttribute('aria-pressed', 'true');
  await expect(workforce).toHaveAttribute('aria-pressed', 'true');
  const rows = page.locator('[data-project]:visible');
  expect(await rows.count()).toBeGreaterThan(0);
  for (const row of await rows.all()) {
    const topics = (await row.getAttribute('data-topics')).split('|');
    expect(topics).toContain('Housing');
    expect(topics).toContain('Workforce development');
  }
  const result = await audit(page);
  expect(result.layout).toEqual([]);
  expect(result.violations).toEqual([]);
  const reset = page.locator('[data-topic-reset]');
  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-topic-tile][aria-pressed="true"]')).toHaveCount(0);
  const showAll = page.locator('[data-show-all]');
  if ((await showAll.count()) > 0) {
    await expect(page.locator('[data-project]:visible')).toHaveCount(0);
    await expect(page.locator('[data-archive-start]')).toBeVisible();
    await showAll.focus();
    await page.keyboard.press('Enter');
    await expect(showAll).toHaveAttribute('aria-pressed', 'true');
  } else {
    await expect(reset).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.locator('[data-project]:visible')).toHaveCount(
    await page.locator('[data-project]').count(),
  );
});

test('explorer starts empty with controls left and projects right on desktop', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(home);
  const explorer = page.locator('.archive-explorer');
  test.skip((await explorer.count()) === 0, 'The sidebar explorer is not configured.');
  await expect(page.locator('[data-project]:visible')).toHaveCount(0);
  await expect(page.locator('[data-archive-start]')).toBeVisible();
  const controls = await page.locator('.archive-explorer-controls').boundingBox();
  const results = await page.locator('.archive-explorer-results').boundingBox();
  expect(controls.x + controls.width).toBeLessThanOrEqual(results.x);
  await explorer.screenshot({ path: testInfo.outputPath('explorer-desktop-initial.png') });
  await page.locator('[data-topic-tile="Housing"]').click();
  expect(await page.locator('[data-project]:visible').count()).toBeGreaterThan(0);
  await explorer.screenshot({ path: testInfo.outputPath('explorer-desktop-selected.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-topic-reset]').click();
  await expect(page.locator('[data-project]:visible')).toHaveCount(0);
  const phoneControls = await page.locator('.archive-explorer-controls').boundingBox();
  const phoneResults = await page.locator('.archive-explorer-results').boundingBox();
  expect(phoneControls.y + phoneControls.height).toBeLessThanOrEqual(phoneResults.y + 1);
  const auditResult = await audit(page);
  expect(auditResult.layout).toEqual([]);
  expect(auditResult.violations).toEqual([]);
  await explorer.screenshot({ path: testInfo.outputPath('explorer-phone-initial.png') });
});

test('engagements have static tags and media is prominent across desktop and phone', async ({
  page,
  browser,
}, testInfo) => {
  await page.goto(speaking);
  const media = page.locator('#media');
  test.skip((await media.count()) === 0, 'Structured media coverage is not configured.');
  await expect(page.locator('#speaking input, #speaking select, #speaking button')).toHaveCount(0);
  const engagements = page.locator('[data-engagement]');
  expect(await engagements.count()).toBeGreaterThan(0);
  for (const entry of await engagements.all()) {
    await expect(entry).toBeVisible();
    const tag = entry.locator('.engagement-tag');
    expect(['Conference', 'Public meeting', 'Other']).toContain(await tag.innerText());
    expect(await tag.evaluate((node) => node.tagName)).toBe('SPAN');
  }
  const original = page.locator('[data-media-coverage] :is(h3, h4) a');
  await expect(original).toHaveAttribute('href', /masslive\.com/);
  await expect(page.locator('[data-media-coverage]')).toContainText('MassLive');
  await expect(page.locator('[data-media-coverage]')).toContainText('Scott Kirsner');
  await expect(page.locator('[data-media-coverage]')).toContainText('April 28, 2026');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const coverage = await media.boundingBox();
    const section = await page.locator('#speaking').boundingBox();
    const events = await page.locator('.talk-list').boundingBox();
    expect(coverage.width).toBeGreaterThanOrEqual(section.width * 0.95);
    expect(coverage.y + coverage.height).toBeLessThanOrEqual(events.y + 1);
    const result = await audit(page);
    expect(result.layout).toEqual([]);
    expect(result.violations).toEqual([]);
    await page
      .locator('#speaking')
      .screenshot({ path: testInfo.outputPath(`engagements-media-${width}.png`) });
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const noScript = await context.newPage();
    await noScript.goto('http://127.0.0.1:4175' + speaking);
    await expect(noScript.locator('#media')).toBeVisible();
    for (const entry of await noScript.locator('[data-engagement]').all())
      await expect(entry).toBeVisible();
  } finally {
    await context.close();
  }
});

test('folder navigation keeps projects on home and opens the five dedicated pages', async ({
  page,
}) => {
  test.skip(academic === home, 'Dedicated folder pages are not configured.');
  await page.goto(home);
  const folders = page.locator('.folder-navigation');
  await expect(folders.getByRole('link', { name: 'Projects', exact: true })).toHaveAttribute(
    'href',
    '#archive',
  );
  await expect(page.locator('#archive .archive-explorer')).toBeVisible();
  for (const [label, route] of [
    ['About Me', 'about/'],
    ['Background', 'background/'],
    ['Speaking & Media', 'speaking/'],
    ['Field Notes', 'notes/'],
    ['Reading', 'reading/'],
  ]) {
    await folders.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(home + route);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(folders.getByRole('link')).toHaveCount(6);
    await expect(folders.locator('svg')).toHaveCount(6);
    await expect(folders.getByRole('link', { name: label, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(folders.getByRole('link', { name: 'Projects', exact: true })).toHaveAttribute(
      'href',
      /\/#archive$/,
    );
    await expect(page.locator('.site-header .brand-mark')).toBeVisible();
  }
});

test('professional experience disclosures work with keyboard and no JavaScript', async ({
  browser,
}) => {
  test.skip(academic === home, 'Background page is not configured.');
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 900 },
  });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4175' + academic);
    const records = page.locator('.career-record');
    test.skip((await records.count()) === 0, 'Employer responsibilities are not configured.');
    await expect(records).toHaveCount(3);
    for (const record of await records.all()) {
      const summary = record.locator('summary');
      const duties = record.locator('.career-duties');
      await expect(duties).toBeHidden();
      await summary.focus();
      await page.keyboard.press('Enter');
      await expect(duties).toBeVisible();
      expect(await duties.locator('li').count()).toBeGreaterThan(0);
      await page.keyboard.press('Enter');
      await expect(duties).toBeHidden();
    }
  } finally {
    await context.close();
  }
});

test('Background groups experience, education, and credentials without duplicating the About page', async ({
  page,
}) => {
  await page.goto(academic);
  await expect(page.locator('main h1')).toHaveText('Background');
  await expect(page.locator('#experience .career-record')).toHaveCount(3);
  await expect(page.locator('#research .education-degree')).toHaveCount(2);
  await expect(page.locator('#credentials')).toContainText(
    'American Institute of Certified Planners',
  );
  await expect(page.locator('.background-jump')).toHaveCount(0);
  await expect(page.locator('main h1 + p')).toHaveText(
    /I['’]ve spent the past seven years working in urban and regional planning\. Here['’]s a little more about my professional journey, education and credentials\./,
  );
  for (const [section, heading] of [
    ['experience', 'Professional Experience'],
    ['research', 'Education'],
    ['credentials', 'Professional Credentials'],
  ]) {
    await expect(page.locator(`#${section}`).getByRole('heading', { level: 2 })).toHaveText(
      heading,
    );
  }
  await page.goto(home + 'about/');
  await expect(page.locator('.career-record, .education-degree')).toHaveCount(0);
  await page.goto(home + 'academic-profile/');
  await page.getByRole('link', { name: 'View Education' }).click();
  await expect(page).toHaveURL(academic + '#research');
});

test('contact links are consistent on home, About Me, and Background', async ({ page }) => {
  for (const route of [home, home + 'about/', academic]) {
    await page.goto(route);
    const contact = page.locator('main #contact');
    await expect(contact).toHaveCount(1);
    await expect(contact.getByRole('heading', { level: 2 })).toHaveText('Let’s connect.');
    const link = contact.getByRole('link', { name: 'Connect on LinkedIn' });
    await expect(link).toHaveAttribute('href', 'https://www.linkedin.com/in/sharma-sukanya/');
    await link.focus();
    await expect(link).toBeFocused();
  }
});

test('About profile preserves reading order and accessible emphasis', async ({ page }) => {
  const about = home + 'about/';
  test.skip(!manifest.pages.includes(about), 'About page is not configured.');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(about);
  const copy = page.locator('.about-editorial');
  const paragraphs = copy.locator(':scope > p');
  const art = copy.locator('.about-art');
  const link = copy.getByRole('link', {
    name: 'Greater Boston Regional Offsite Construction Strategy',
  });
  await expect(page.getByRole('heading', { level: 1, name: 'About Me' })).toBeVisible();
  await expect(paragraphs).toHaveCount(5);
  await expect(paragraphs.first()).toContainText(
    'I’m an urban planner and a mother of two wonderful kids.',
  );
  await expect(paragraphs.last()).toContainText(
    'Today, my family and I call Somerville home, and I get to live, work, and raise my children in the very region I help plan for.',
  );
  await expect(art).toHaveAttribute('aria-hidden', 'true');
  await link.focus();
  await expect(link).toBeFocused();
  expect(await link.evaluate((node) => getComputedStyle(node).textDecorationLine)).toContain(
    'underline',
  );
  const first = await paragraphs.nth(1).boundingBox();
  const second = await paragraphs.nth(2).boundingBox();
  expect(first.x + first.width).toBeLessThanOrEqual(second.x + 1);
  await page.setViewportSize({ width: 320, height: 900 });
  const mobileFirst = await paragraphs.nth(1).boundingBox();
  const mobileSecond = await paragraphs.nth(2).boundingBox();
  expect(mobileFirst.y + mobileFirst.height).toBeLessThanOrEqual(mobileSecond.y + 1);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(art).toBeHidden();
  await expect(link).toBeVisible();
  await expect(paragraphs.last()).toBeVisible();
});

test('homepage artwork is independent of the industrial land project map', async ({ page }) => {
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(home);
    const art = page.locator('.hero-editorial-art');
    await expect(art).toBeVisible();
    const image = art.locator('img');
    await expect(image).toHaveAttribute('src', /urban-printmaking\.webp$/);
    await expect(image).toHaveAttribute('alt', /Abstract printmaking illustration/);
    await expect(art.locator('figcaption')).toContainText('AI-generated editorial illustration.');
    expect(await image.evaluate((node) => node.complete && node.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.hero img[src*="industrial-parcels"]')).toHaveCount(0);
    await expect(page.locator('#work img[src*="industrial-parcels"]')).toHaveCount(1);
  }
});
