(() => {
  function inspectLayout(document) {
    const viewport = document.documentElement.clientWidth;
    const problems = [];
    const width = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    if (width > viewport + 1) {
      problems.push({ type: 'horizontal-scroll', width, viewport });
    }
    for (const element of document.querySelectorAll('body *')) {
      if (element.closest('[aria-hidden="true"], [hidden], svg, script, style')) continue;
      const style = document.defaultView.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      if (rect.left < -1 || rect.right > viewport + 1) {
        problems.push({
          type: 'outside-viewport',
          element: element.id || element.className || element.tagName,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          viewport,
        });
      }
      if (element.children.length === 0 && element.textContent.trim()) {
        if (
          ['hidden', 'clip'].includes(style.overflowX) &&
          element.scrollWidth > element.clientWidth + 1
        ) {
          problems.push({ type: 'clipped-text', element: element.id || element.tagName });
        }
      }
    }
    for (const image of document.querySelectorAll('img')) {
      if (!image.hasAttribute('alt')) problems.push({ type: 'missing-image-alt', src: image.src });
      if (!image.complete || image.naturalWidth === 0)
        problems.push({ type: 'unloaded-image', src: image.src });
    }
    for (const control of document.querySelectorAll('button, input, .button, .nav a')) {
      if (control.closest('[hidden]')) continue;
      const rect = control.getBoundingClientRect();
      if (rect.height && rect.height < 43) {
        problems.push({
          type: 'small-control',
          element: control.id || control.textContent.trim(),
          height: rect.height,
        });
      }
    }
    return problems;
  }
  async function audit(window, profile = 'normal') {
    const document = window.document;
    document.documentElement.removeAttribute('data-a11y-text-size');
    document.documentElement.removeAttribute('data-a11y-text-spacing');
    if (profile === 'text-200') document.documentElement.setAttribute('data-a11y-text-size', '200');
    if (profile === 'text-spacing')
      document.documentElement.setAttribute('data-a11y-text-spacing', '');
    await new Promise((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)),
    );
    const layout = inspectLayout(document);
    let violations = [];
    let incomplete = [];
    if (profile === 'normal') {
      const results = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
        },
      });
      violations = results.violations.map((rule) => ({
        id: rule.id,
        impact: rule.impact,
        help: rule.help,
        nodes: rule.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
      }));
      incomplete = results.incomplete.map((rule) => ({ id: rule.id, count: rule.nodes.length }));
    }
    return { layout, violations, incomplete };
  }
  window.PortfolioA11y = { inspectLayout, audit };
})();
