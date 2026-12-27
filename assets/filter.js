(() => {
  const controls = document.querySelector('[data-archive-controls]');
  if (!controls) return;
  const search = document.querySelector('#project-search');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const tiles = [...controls.querySelectorAll('[data-topic-tile]')];
  const topicReset = controls.querySelector('[data-topic-reset]');
  const rows = [...document.querySelectorAll('[data-project]')];
  const count = document.querySelector('#results-count');
  const empty = document.querySelector('#no-results');
  let category = '*';
  function update() {
    const query = search.value.toLocaleLowerCase().trim();
    const selected = tiles.filter((tile) => tile.getAttribute('aria-pressed') === 'true');
    let visible = 0;
    for (const row of rows) {
      const topics = (row.dataset.topics || row.dataset.category).split('|');
      const matches =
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
    if (topicReset) topicReset.setAttribute('aria-pressed', String(selected.length === 0));
    empty.hidden = visible !== 0;
  }
  for (const button of buttons)
    button.addEventListener('click', () => {
      category = button.dataset.filter;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      update();
    });
  for (const tile of tiles)
    tile.addEventListener('click', () => {
      tile.setAttribute('aria-pressed', String(tile.getAttribute('aria-pressed') !== 'true'));
      update();
    });
  if (topicReset)
    topicReset.addEventListener('click', () => {
      for (const tile of tiles) tile.setAttribute('aria-pressed', 'false');
      update();
    });
  search.addEventListener('input', update);
  document.querySelector('#reset-filters').addEventListener('click', () => {
    search.value = '';
    category = '*';
    for (const tile of tiles) tile.setAttribute('aria-pressed', 'false');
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

(() => {
  const controls = document.querySelector('[data-topic-controls]');
  if (!controls) return;
  const buttons = [...controls.querySelectorAll('[data-map-topic]')];
  const rows = [...document.querySelectorAll('[data-map-project]')];
  const count = controls.querySelector('[data-map-count]');
  function update() {
    const selected = buttons
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.dataset.mapTopic);
    let visible = 0;
    for (const row of rows) {
      const tags = row.dataset.mapTags.split('|');
      row.hidden = !selected.every((topic) => tags.includes(topic));
      if (!row.hidden) visible++;
    }
    count.textContent = visible + ' of ' + rows.length + ' projects';
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      update();
    });
  }
  controls.querySelector('[data-map-reset]').addEventListener('click', () => {
    for (const button of buttons) button.setAttribute('aria-pressed', 'false');
    update();
  });
  controls.hidden = false;
  update();
})();
