(() => {
  const controls = document.querySelector('[data-archive-controls]');
  if (!controls) return;
  const search = document.querySelector('#project-search');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const rows = [...document.querySelectorAll('[data-project]')];
  const count = document.querySelector('#results-count');
  const empty = document.querySelector('#no-results');
  let category = '*';
  function update() {
    const query = search.value.toLocaleLowerCase().trim();
    let visible = 0;
    for (const row of rows) {
      const matches =
        (category === '*' || row.dataset.category === category) &&
        row.dataset.search.includes(query);
      row.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent =
      count.dataset.countTemplate.replace('{visible}', visible).replace('{total}', rows.length) +
      (category !== '*' ? ' · ' + category : '');
    empty.hidden = visible !== 0;
  }
  for (const button of buttons)
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      update();
    });
  search.addEventListener('input', update);
  document.querySelector('#reset-filters').addEventListener('click', () => {
    search.value = '';
    category = '*';
    for (const item of buttons)
      item.setAttribute('aria-pressed', String(item.dataset.filter === '*'));
    update();
    search.focus();
  });
  controls.hidden = false;
  update();
})();

(() => {
  const controls = document.querySelector('[data-engagement-controls]');
  if (!controls) return;
  const search = document.querySelector('#engagement-search');
  const rows = [...document.querySelectorAll('[data-engagement]')];
  const count = document.querySelector('#engagement-count');
  function update() {
    const query = search.value.toLocaleLowerCase().trim();
    let visible = 0;
    for (const row of rows) {
      row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
      if (!row.hidden) visible++;
    }
    count.textContent = count.dataset.countTemplate
      .replace('{visible}', visible)
      .replace('{total}', rows.length);
  }
  search.addEventListener('input', update);
  controls.hidden = false;
  update();
})();
