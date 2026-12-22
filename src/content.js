(async () => {
  // Main title page only: /title/tt123/ or /tr/title/tt123/
  if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/tt\d+\/?$/i.test(location.pathname)) return;

  const { fields, columns } = await loadSettings();
  const hasLinks = columns.flat().some((entry) => entry.links?.length);
  if (!fields.length && !hasLinks) return;

  // One sheet styles the panel both inside the shadow root and, later, in the page.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    /* The panel sits in the header row (title | ratings) on a line of its own, so the row's
       vertical centering keeps the ratings beside the title, and the panel's width does not
       depend on the ratings. A tiny basis keeps a long title from pushing the ratings down; it is
       not zero, or on a narrow page, where the ratings are hidden, the panel would fit on the
       title's line and squeeze the title to nothing. */
    :host { flex-wrap: wrap !important; }
    ::slotted(:first-child) { flex: 1 1 1px !important; min-width: 0 !important; }
    /* Columns side by side, each as wide as its content, with an even gap between them.
       If they do not fit, the long ones share what is left. A narrow page stacks them. */
    .imdb-top-info {
      flex: 0 0 100%;
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, max-content);
      justify-content: start;
      gap: 4px 48px;
      margin: 10px 0 12px;
      font-size: 0.95rem;
      line-height: 1.45;
    }
    @media (max-width: 1000px) {
      .imdb-top-info { grid-auto-flow: row; }
    }
    .imdb-top-info dl {
      min-width: 0;
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      align-content: start;
      gap: 4px 16px;
      margin: 0;
    }
    /* IMDb's own styles for dt and dd reach the panel once it is in the page. */
    .imdb-top-info dt, .imdb-top-info dd { margin: 0; line-height: inherit; }
    /* Labels in IMDb's secondary text color (as the year · rating line), so the links stand out. */
    .imdb-top-info dt { font-weight: 700; color: var(--ipt-on-baseAlt-textSecondary-color, rgba(255, 255, 255, 0.7)); }
    .imdb-top-info dd { overflow-wrap: anywhere; }
    .imdb-top-info a { color: inherit; text-decoration: none; }
    .imdb-top-info a:hover { text-decoration: underline; }
    /* IMDb's link color on the dark header. */
    .imdb-top-info dd a { color: var(--ipt-on-baseAlt-accent2-color, rgb(87, 153, 239)); }
  `);

  const byTestId = (id) => document.querySelector(`[data-testid="${id}"]`);
  // The header row: the title's column, then the ratings.
  const headerRow = () => byTestId('hero__pageTitle')?.parentElement.parentElement;

  // A value's pieces, in order: links keep their address and target, the rest is plain text.
  function readPieces(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent.trim();
      return text ? [{ text }] : [];
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    if (node.matches('a[href]')) {
      const text = node.textContent.trim();
      return text ? [{ text, url: node.href, target: node.target }] : [];
    }
    return [...node.childNodes].flatMap(readPieces);
  }

  function readRow({ id }, row = byTestId(id)) {
    const label = row?.querySelector('.ipc-metadata-list-item__label');
    if (!label) return null;
    // A value linking to the same page as its label (Release date) is shown as plain text.
    const samePage = (url) => label.href && url.split(/[?#]/)[0] === label.href.split(/[?#]/)[0];
    const items = [...row.querySelectorAll('ul li')]
      .map((li) => readPieces(li).map((piece) => (piece.url && samePage(piece.url) ? { text: piece.text } : piece)))
      .filter((pieces) => pieces.length);
    return items.length && { label: label.textContent.trim(), href: label.getAttribute('href'), items };
  }

  // Fields read some other way than readRow, by the field's `read`.
  const readers = {
    // Director, writers and stars share one test id (and appear twice, for two layouts); the label tells them apart.
    credit: ({ match }) => {
      const row = [...document.querySelectorAll('[data-testid="title-pc-principal-credit"]')].find((li) =>
        match.test(li.querySelector('.ipc-metadata-list-item__label')?.textContent.trim()),
      );
      return row && readRow({}, row);
    },
    // "Nominated for 7 Oscars" is the row's label on IMDb, "21 wins & 43 nominations total" its value.
    // Both go in the value; our label links to the awards page, as IMDb's did.
    awards: ({ id }) => {
      const row = byTestId(id);
      const label = row?.querySelector('.ipc-metadata-list-item__label');
      if (!label) return null;
      const rest = row.querySelector('.ipc-metadata-list-item__content-container')?.textContent.trim();
      const items = [[{ text: label.textContent.trim() }], ...(rest ? [[{ text: rest }]] : [])];
      return { label: 'Awards', href: label.getAttribute('href'), items };
    },
    keywords: () => {
      const edges = pageData()?.keywords?.edges || [];
      const items = edges.map(({ node: { text } }) => [
        { text, url: `/search/title/?keywords=${encodeURIComponent(text.replace(/ /g, '-'))}` },
      ]);
      return items.length && { label: 'Keywords', href: `/title/${imdbId}/keywords/`, items };
    },
    metascore: () => {
      const score = pageData()?.metacritic?.metascore?.score;
      return score != null && { label: 'Metascore', href: `/title/${imdbId}/criticreviews/`, items: [[{ text: String(score) }]] };
    },
  };
  const imdbId = location.pathname.match(/tt\d+/)[0];
  let pageDataCache;
  function pageData() {
    if (pageDataCache === undefined) {
      try {
        pageDataCache = JSON.parse(document.getElementById('__NEXT_DATA__').textContent).props.pageProps.aboveTheFoldData;
      } catch {
        pageDataCache = null;
      }
    }
    return pageDataCache;
  }
  const readField = (field) => (field.read ? readers[field.read](field) : readRow(field));

  // Everything here is in the page head or the title, so links cost no waiting.
  function linkFiller() {
    const h1 = byTestId('hero__pageTitle');
    const ogType = document.querySelector('meta[property="og:type"]')?.content || '';
    const values = {
      imdb_id: location.pathname.match(/tt\d+/)[0],
      imdb_num: location.pathname.match(/tt(\d+)/)[1],
      title: (byTestId('hero__primary-text') || h1).textContent.trim(),
      // "Name (1994) - IMDb" or "Name (TV Series 2008–2013) - IMDb": the first year in the last parentheses.
      year: document.title.match(/\(([^()]*)\)[^()]*$/)?.[1].match(/\d{4}/)?.[0] || '',
      url: location.href,
      type: /tv_show|episode/i.test(ogType) ? 'series' : 'movie',
    };
    return (template) =>
      template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? encodeURIComponent(values[key]) : match));
  }

  function createPiece({ text, url, target }) {
    if (!url) return document.createTextNode(text);
    const a = document.createElement('a');
    a.textContent = text;
    a.href = url;
    if (target) {
      a.target = target;
      a.rel = 'noopener noreferrer';
    }
    return a;
  }

  function createList(rows) {
    const list = document.createElement('dl');
    for (const { label, href, items } of rows) {
      const dt = document.createElement('dt');
      const labelEl = document.createElement(href ? 'a' : 'span');
      labelEl.textContent = label;
      if (href) labelEl.href = href;
      dt.append(labelEl);
      const dd = document.createElement('dd');
      items.forEach((pieces, i) => {
        if (i) dd.append(' · ');
        // Pieces sit in separate elements on IMDb, e.g. "2h 28m" and "(148 min)".
        pieces.forEach((piece, j) => dd.append(...(j ? [' '] : []), createPiece(piece)));
      });
      list.append(dt, dd);
    }
    return list;
  }

  function createPanel(...columns) {
    const panel = document.createElement('div');
    panel.className = 'imdb-top-info';
    panel.append(...columns.filter((rows) => rows.length).map(createList));
    return panel;
  }

  function render() {
    const host = headerRow();
    if (!host || host.shadowRoot) return;
    const fieldRows = fields.map(readField).filter(Boolean);
    const fill = linkFiller();
    const linkRow = ({ label, links }) => ({
      label,
      items: links.map(({ name, template }) => {
        const url = fill(template);
        return [{ text: name || url, url, target: '_blank' }];
      }),
    });
    const panelColumns = columns.map((column) =>
      column.flatMap((entry) => (entry.fields ? fieldRows : [linkRow(entry)])).filter((row) => row.items.length),
    );
    if (!panelColumns.some((rows) => rows.length)) return;
    // A shadow root is invisible to React. Adding a normal child before hydration
    // would make React throw away the server HTML and re-render the whole page.
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.adoptedStyleSheets = [sheet];
    shadow.append(document.createElement('slot'), createPanel(...panelColumns));
    if (document.documentElement.hasAttribute(HYDRATED)) moveToPage();
  }

  // After hydration the panel can become a normal child of the header: it shows through
  // the slot in the same place, and tools that read document.links (link selectors) see it.
  const HYDRATED = 'data-imdb-top-info-hydrated';
  function moveToPage() {
    const shadow = headerRow()?.shadowRoot;
    const panel = shadow?.querySelector('.imdb-top-info');
    if (!panel) return;
    if (!document.adoptedStyleSheets.includes(sheet)) {
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    shadow.host.append(panel);
  }
  document.addEventListener(HYDRATED, moveToPage);

  // The selected fields are fully parsed once something follows the last section they are in.
  // Links only need the title, which is parsed once something follows it.
  const sections = Object.values(SECTIONS);
  const lastSection = Math.max(...fields.map((f) => Object.keys(SECTIONS).indexOf(f.section)));
  const find = (selector) => selector && document.querySelector(selector);
  const fieldsParsed = () => {
    const { selector, after } = sections[lastSection];
    return find(after) || find(selector)?.nextElementSibling || sections.slice(lastSection + 1).some((s) => find(s.selector));
  };
  const titleParsed = () => {
    const h1 = byTestId('hero__pageTitle');
    return h1 && (h1.nextElementSibling || h1.parentElement.nextElementSibling);
  };
  const isParsed = () => document.readyState !== 'loading' || (fields.length ? fieldsParsed() : titleParsed());

  if (isParsed()) {
    render();
  } else {
    // Draw as soon as the data is there, without waiting for the rest of the page.
    const drawWhenParsed = () => {
      if (!isParsed()) return;
      observer.disconnect();
      document.removeEventListener('readystatechange', drawWhenParsed);
      render();
    };
    const observer = new MutationObserver(drawWhenParsed);
    observer.observe(document, { childList: true, subtree: true });
    document.addEventListener('readystatechange', drawWhenParsed);
  }

  // Safety net: draw again if the page replaced its header while loading.
  window.addEventListener('load', () => setTimeout(render), { once: true });
})();
