(() => {
  const original = document.querySelector('#frmSearch');
  if (!original?.elements.searchClassification || !original.elements._csrfToken) return;
  const full = '/Indexes/viewMoreOpenTenders';
  const main = '/Indexes/index';
  const fields = original.elements;
  const expanded = !!fields.searchKeyword;
  if (!expanded && !fields.searchAgencyName) return;

  const host = document.createElement('div');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `
    <style>
      :host {display:block; text-align:left; color:#143659; font:15px/1.45 system-ui,sans-serif}
      * {box-sizing:border-box}
      section {background:white; border:1px solid #cddce9; border-top:4px solid #075395;
        border-radius:8px; margin:12px 0; padding:clamp(12px,2vw,24px)}
      header, nav, .line, footer {display:flex; align-items:center; flex-wrap:wrap; gap:8px}
      header,footer {justify-content:space-between}
      h2 {font-size:clamp(21px,2.3vw,29px); letter-spacing:-.7px; color:#073e78; margin:0}
      button,input,select {border:1px solid #a3b8cb; border-radius:6px; padding:9px 11px;
        font:inherit; color:inherit; background:white; min-width:0; max-width:100%}
      button {cursor:pointer; font-weight:600; color:#075395}
      nav button,footer button {border-color:transparent; padding:7px}
      button:hover, [aria-pressed=true] {background:#e3f1ff}
      :focus-visible {outline:3px solid #2584c8; outline-offset:2px}
      form {margin:18px 0 0}
      .line {align-items:end}
      label {display:grid; gap:5px; font-size:13px; font-weight:600; min-width:0}
      input,select {font-size:15px; font-weight:400; width:100%; height:43px}
      .line label {flex:1 1 240px}
      .line button {height:43px; padding-inline:20px}
      button[type=submit] {background:#075395; color:white; border-color:#075395}
      button[type=submit]:hover {background:#003d75}
      .grid {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:12px; margin:12px 0}
      [hidden],.grid:empty {display:none}
      footer {border-top:1px solid #dae4ee; padding-top:12px; margin-top:16px; font-size:13px}
      footer input {height:36px; font-size:14px; width:245px}
      output {color:#455f76}
      [role=alert] {color:#a12e14; margin-top:8px}
    </style>
    <section>
      <header><h2>Open Opportunities</h2>
        <nav aria-label="Search options">
          <button data-view="quick">Search</button>
          <button data-view="detail">Detailed Search</button>
          <button data-view="category">By Category</button>
          <button data-view="agency">By Agency</button>
        </nav>
      </header>
      <form method="post" autocomplete="off">
        <div class="grid" id="filters"></div>
        <div class="line">
          <label id="query"><span></span><input type="search" maxlength="50"></label>
          <button type="submit">Search</button>
          <button type="button" id="clear">Clear</button>
        </div>
        <div role="alert"></div>
      </form>
      <footer>
        <div class="line" id="local">
          <input type="search" aria-label="Filter this page" placeholder="Filter this page by any word">
          <output></output>
        </div>
        <button id="toggle">Show original search</button>
      </footer>
    </section>`;
  const get = s => root.querySelector(s);
  const form = get('form');
  const query = get('#query input');
  const filters = get('#filters');
  const error = get('[role=alert]');
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  let view;
  let categories = fields.searchBussCat;
  const has = key => !!fields['search'+key]?.value;
  const days = ['PublishDateFrom','PublishDateTo','ClosingDateFrom','ClosingDateTo'];

  function add(key, label, type = 'text') {
    const name = 'search'+key;
    const source = key === 'BussCat' ? categories : fields[name];
    const wrapper = document.createElement('label');
    wrapper.textContent = label;
    const control = document.createElement(source?.options ? 'select' : 'input');
    control.name = name;
    if (source?.options) {
      for (const option of source.options) {
        control.add(new Option(option.value ? option.text : 'All', option.value));
      }
    } else {
      control.type = type;
      control.maxLength = 50;
      if (type === 'number') control.min = '0';
    }
    let value = fields[name]?.value || '';
    if (type === 'date' && value) {
      const [day, month, year] = value.split('-');
      value = [year, String(months.indexOf(month)+1).padStart(2,'0'), day].join('-');
    }
    control.value = value;
    wrapper.append(control);
    filters.append(wrapper);
    return control;
  }

  async function show(next, focus = true) {
    const previous = query.name;
    view = next;
    for (const button of root.querySelectorAll('nav button')) {
      button.setAttribute('aria-pressed', button.dataset.view === view);
    }
    error.textContent = '';
    filters.replaceChildren();
    const byCategory = view === 'category';
    const byAgency = view === 'agency';
    const broad = byCategory || view === 'quick';
    form.action = broad ? full : main;
    query.name = broad ? 'searchKeyword' : byAgency ? 'searchAgencyName' : 'searchNoticeTitle';
    if (previous !== query.name) query.value = fields[query.name]?.value || '';
    get('#query span').textContent = broad ? 'Keyword' : byAgency ? 'Agency name' : 'Notice title';
    query.placeholder = byAgency ? 'Try Department of Education' : 'Try laptop or office supplies';
    if (focus) query.focus();
    if (view === 'quick') return;
    if (byCategory && !categories) {
      error.textContent = 'Loading categories…';
      try {
        const response = await fetch(full);
        if (!response.ok) throw Error();
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        categories = doc.querySelector('#searchBussCat');
        if (!categories?.options.length) throw Error();
      } catch {
        if (view === next) error.textContent = 'Could not load categories. Select By Category to retry.';
        return;
      }
      if (view !== next) return;
      error.textContent = '';
      filters.replaceChildren();
    }
    if (byCategory) {
      const category = add('BussCat','Business category');
      if (focus) category.focus();
    } else {
      add(byAgency ? 'NoticeTitle' : 'AgencyName', byAgency ? 'Notice title' : 'Agency name');
      add('RefNo','Reference number');
    }
    add('Classification','Classification');
    add('ModeProc','Mode of procurement');
    add('PublishDateFrom','Published from','date');
    add('PublishDateTo','Published to','date');
    if (byCategory) {
      add('BudgetFrom','Budget from (₱)','number');
      add('BudgetTo','Budget to (₱)','number');
    } else {
      add('ClosingDateFrom','Closing from','date');
      add('ClosingDateTo','Closing to','date');
    }
  }

  form.onsubmit = event => {
    event.preventDefault();
    if (view === 'category' && !form.elements.searchBussCat) return;
    const data = new FormData(form);
    for (const [key,value] of data) data.set(key,value.trim());
    if (![...data.values()].some(Boolean)) {
      error.textContent = 'Enter a search term or choose a filter.';
      return;
    }
    for (const [key,label] of [['PublishDate','publication dates'],['ClosingDate','closing dates'],['Budget','budget amounts']]) {
      const from = data.get('search'+key+'From');
      const to = data.get('search'+key+'To');
      if (!from && !to) continue;
      const invalid = key === 'Budget' ? +from > +to : from > to || (view !== 'category' && from === to);
      if (!from || !to || invalid) {
        error.textContent = 'Enter both '+label+' in ascending order.';
        return;
      }
    }
    for (const key of days) {
      const value = data.get('search'+key);
      if (!value) continue;
      const [year,month,day] = value.split('-');
      data.set('search'+key, [day,months[Number(month)-1],year].join('-'));
    }
    // Match the portal's two different POST forms, including empty search fields.
    if (view === 'quick' || view === 'category') {
      for (const key of ['Classification','ModeProc','BussCat','ApplicableProcRule','SourceFund',
        'AreaDel','PublishDateFrom','PublishDateTo','BudgetFrom','BudgetTo']) {
        if (!data.has('search'+key)) data.set('search'+key,'');
      }
    }
    data.set('_csrfToken',fields._csrfToken.value);
    submitSearch(form.action, data);
  };

  function submitSearch(url, data) {
    const post = document.createElement('form');
    post.method = 'post';
    post.action = url;
    for (const [name,value] of data) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      post.append(input);
    }
    root.append(post);
    post.submit();
    post.remove();
  }

  const board = original.closest('.new-home');
  if (!board) return;
  // Ordinary page links drop POST filters. Reuse the applied search, ignoring unsaved edits.
  if (expanded) {
    const applied = new FormData(original);
    if ([...applied].some(([name,value]) => name.startsWith('search') && value)) {
      for (const link of board.querySelectorAll('.responsive-card-table a[href*="page="]')) {
        const url = new URL(link.href);
        if (url.origin !== location.origin || ![full,'/indexes/view-more-open-tenders'].includes(url.pathname)) continue;
        link.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          submitSearch(url.href, applied);
        });
      }
    }
  }

  const rows = [...board.querySelectorAll('tbody tr')].filter(row => row.cells.length === 7);
  const rowText = new Map(rows.map(row => [row, row.textContent.toLowerCase()]));

  // Both list pages use the same reference ID, sometimes followed by /OPEN_MORE.
  const notices = new Map();
  for (const row of rows) {
    const link = row.cells[0].querySelector('a[href]');
    const id = link?.pathname.match(/^\/Indexes\/viewLiveTenderDetails\/(\d+)(?:\/|$)/)?.[1];
    if (!id || link.origin !== location.origin) continue;
    const key = 'viewed:' + id;
    notices.set(key, row);
    link.addEventListener('click', () => {
      markViewed(key);
      chrome.storage.local.set({[key]: true});
    });
  }

  function markViewed(key) {
    const row = notices.get(key);
    if (!row || row.classList.contains('philgeps-viewed')) return;
    row.classList.add('philgeps-viewed');
    const badge = document.createElement('span');
    badge.className = 'philgeps-badge';
    badge.textContent = '✓ Viewed';
    row.cells[0].append(badge);
  }

  function restoreViewed() {
    chrome.storage.local.get([...notices.keys()]).then(saved => {
      Object.keys(saved).forEach(markViewed);
    });
  }

  restoreViewed();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreViewed();
  });
  chrome.storage.local.onChanged.addListener(changes => {
    Object.keys(changes).forEach(markViewed);
  });

  const local = get('#local input');
  get('#local').hidden = !rows.length;
  local.oninput = () => {
    const words = local.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const row of rows) {
      const text = rowText.get(row);
      const match = words.every(word => text.includes(word));
      row.style.display = match ? '' : 'none';
      if (match) count++;
    }
    get('output').textContent = count+' of '+rows.length+' on this page';
  };
  local.oninput();
  get('#clear').onclick = () => location.assign(main);
  get('#toggle').onclick = event => {
    original.hidden = !original.hidden;
    original.style.display = original.hidden ? 'none' : '';
    event.target.textContent = original.hidden ? 'Show original search' : 'Hide original search';
  };
  for (const button of root.querySelectorAll('nav button')) button.onclick = () => show(button.dataset.view);
  const active = expanded ? ['BussCat','ModeProc','Classification','PublishDateFrom','BudgetFrom'].some(has)
    ? 'category' : 'quick' : has('AgencyName') ? 'agency' : [...days,'NoticeTitle','RefNo','ModeProc','Classification'].some(has) ? 'detail' : 'quick';
  original.before(host);
  original.hidden = true;
  original.style.display = 'none';
  show(active,false);
})();
