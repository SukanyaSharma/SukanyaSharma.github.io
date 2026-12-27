(() => {
  const controls = document.querySelector('[data-archive-controls]');
  if (!controls) return;
  const search = document.querySelector('#project-search');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const tiles = [...controls.querySelectorAll('[data-topic-tile]')];
  const topicReset = controls.querySelector('[data-topic-reset]');
  const showAll = controls.querySelector('[data-show-all]');
  const start = document.querySelector('[data-archive-start]');
  const results = document.querySelector('#archive-results');
  const refine = controls.querySelector('[data-refine-controls]');
  const startsEmpty = Boolean(showAll && start);
  let showAllProjects = false;
  const rows = [...document.querySelectorAll('[data-project]')];
  const count = document.querySelector('#results-count');
  const empty = document.querySelector('#no-results');
  let category = '*';
  function update() {
    const query = search.value.toLocaleLowerCase().trim();
    const selected = tiles.filter((tile) => tile.getAttribute('aria-pressed') === 'true');
    const ready = !startsEmpty || showAllProjects || selected.length > 0;
    let visible = 0;
    for (const row of rows) {
      const topics = (row.dataset.topics || row.dataset.category).split('|');
      const matches =
        ready &&
        (category === '*' || row.dataset.category === category) &&
        selected.every((tile) => topics.includes(tile.dataset.topicTile)) &&
        row.dataset.search.includes(query);
      row.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent =
      count.dataset.countTemplate.replace('{visible}', visible).replace('{total}', rows.length) +
      (category !== '*' ? ' · ' + category : '') +
      (selected.length ? ' · ' + selected.map((tile) => tile.dataset.topicLabel).join(' + ') : '');
    if (startsEmpty) {
      start.hidden = ready;
      count.hidden = !ready;
      results.hidden = !ready;
      search.disabled = !ready;
      if (refine) refine.hidden = !ready;
      showAll.setAttribute('aria-pressed', String(showAllProjects));
    } else if (topicReset) {
      topicReset.setAttribute('aria-pressed', String(selected.length === 0));
    }
    empty.hidden = !ready || visible !== 0;
  }
  for (const button of buttons)
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      update();
    });
  for (const tile of tiles)
    tile.addEventListener('click', () => {
      showAllProjects = false;
      tile.setAttribute('aria-pressed', String(tile.getAttribute('aria-pressed') !== 'true'));
      if (startsEmpty && !tiles.some((item) => item.getAttribute('aria-pressed') === 'true'))
        search.value = '';
      update();
    });
  if (topicReset)
    topicReset.addEventListener('click', () => {
      if (startsEmpty) {
        showAllProjects = false;
        search.value = '';
      }
      for (const tile of tiles) tile.setAttribute('aria-pressed', 'false');
      update();
    });
  if (showAll)
    showAll.addEventListener('click', () => {
      showAllProjects = true;
      category = '*';
      search.value = '';
      for (const tile of tiles) tile.setAttribute('aria-pressed', 'false');
      update();
    });
  search.addEventListener('input', update);
  document.querySelector('#reset-filters').addEventListener('click', () => {
    search.value = '';
    category = '*';
    showAllProjects = false;
    for (const tile of tiles) tile.setAttribute('aria-pressed', 'false');
    for (const item of buttons)
      item.setAttribute('aria-pressed', String(item.dataset.filter === '*'));
    update();
    if (startsEmpty) tiles[0].focus();
    else search.focus();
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
