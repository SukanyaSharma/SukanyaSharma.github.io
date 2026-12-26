(() => {
  const status = document.querySelector('#audit-status');
  const summary = document.querySelector('#audit-summary');
  const stage = document.querySelector('#audit-stage');
  const reportNode = document.querySelector('#audit-report');
  async function load(frame, url, width) {
    frame.width = width;
    frame.height = 900;
    await new Promise((resolve, reject) => {
      frame.onload = resolve;
      frame.onerror = reject;
      frame.src = url;
    });
    const script = frame.contentDocument.createElement('script');
    script.src = './__qa/axe.min.js';
    script.src = new URL('__qa/axe.min.js', window.location.origin + '/').href;
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      frame.contentDocument.head.append(script);
    });
  }
  async function run(full) {
    const buttons = [...document.querySelectorAll('button')];
    buttons.forEach((button) => {
      button.disabled = true;
    });
    status.textContent = 'Running';
    summary.textContent = '';
    const report = { state: 'running', cases: [], failures: [], manualReview: [] };
    reportNode.textContent = JSON.stringify(report);
    try {
      const manifest = await (await fetch('manifest.json')).json();
      const frame = document.createElement('iframe');
      frame.title = 'Page under accessibility test';
      stage.replaceChildren(frame);
      const pages = full
        ? manifest.pages
        : [manifest.pages[0], manifest.pages.find((path) => path.includes('airbnb-thesis'))];
      const widths = full ? manifest.widths : [320, 1440];
      for (const page of pages) {
        for (const width of widths) {
          await load(frame, page, width);
          const result = await window.PortfolioA11y.audit(frame.contentWindow);
          const entry = { page, width, profile: 'normal', ...result };
          report.cases.push(entry);
          if (result.layout.length || result.violations.length) report.failures.push(entry);
          if (result.incomplete.length)
            report.manualReview.push({ page, width, rules: result.incomplete });
          status.textContent = `Running: ${report.cases.length} scenarios, ${report.failures.length} failures`;
          summary.textContent = JSON.stringify(report.failures, null, 2);
        }
        for (const profile of ['text-200', 'text-spacing']) {
          await load(frame, page, 320);
          const result = await window.PortfolioA11y.audit(frame.contentWindow, profile);
          const entry = { page, width: 320, profile, ...result };
          report.cases.push(entry);
          if (result.layout.length || result.violations.length) report.failures.push(entry);
        }
      }
      report.state = 'complete';
      status.textContent = `Complete: ${report.cases.length} scenarios, ${report.failures.length} failures`;
      summary.textContent = JSON.stringify(
        {
          total: report.cases.length,
          failures: report.failures,
          manualReview: report.manualReview,
        },
        null,
        2,
      );
    } catch (error) {
      report.state = 'error';
      report.error = String(error.stack || error);
      status.textContent = 'Audit error';
      summary.textContent = report.error;
    } finally {
      reportNode.textContent = JSON.stringify(report);
      buttons.forEach((button) => {
        button.disabled = false;
      });
    }
  }
  document.querySelector('#run-quick').addEventListener('click', () => run(false));
  document.querySelector('#run-full').addEventListener('click', () => run(true));
})();
