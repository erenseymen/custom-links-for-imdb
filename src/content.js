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
    /* The photo of the person whose link is hovered. As a popover it is above everything on the
       page; it has no display of its own, so that it stays hidden while closed. */
    .imdb-top-info-photo {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 12px;
      overflow: hidden;
      pointer-events: none;
      background: #2a2a2a;
      box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 16px 48px rgba(0, 0, 0, 0.65);
    }
    .imdb-top-info-photo:popover-open { animation: imdb-top-info-photo 0.16s ease-out; }
    .imdb-top-info-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
    @keyframes imdb-top-info-photo {
      from { opacity: 0; transform: translateY(var(--from, -6px)) scale(0.97); }
    }
    @media (prefers-reduced-motion: reduce) {
      .imdb-top-info-photo:popover-open { animation: none; }
    }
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
      const edges = pageData()?.aboveTheFoldData?.keywords?.edges || [];
      const items = edges.map(({ node: { text } }) => [
        { text, url: `/search/title/?keywords=${encodeURIComponent(text.replace(/ /g, '-'))}` },
      ]);
      return items.length && { label: 'Keywords', href: `/title/${imdbId}/keywords/`, items };
    },
    metascore: () => {
      const score = pageData()?.aboveTheFoldData?.metacritic?.metascore?.score;
      return score != null && { label: 'Metascore', href: `/title/${imdbId}/criticreviews/`, items: [[{ text: String(score) }]] };
    },
  };
  const imdbId = location.pathname.match(/tt\d+/)[0];
  let pageDataCache;
  function pageData() {
    if (pageDataCache === undefined) {
      try {
        pageDataCache = JSON.parse(document.getElementById('__NEXT_DATA__').textContent).props.pageProps;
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
    addPhotos(panel);
    return panel;
  }

  // Photos of the people in the credits, shown while their link is hovered.
  const PHOTO = { width: 320, height: 440, gap: 10, margin: 12 };
  const personId = (a) => a?.pathname.match(/\/name\/(nm\d+)/)?.[1];
  const photos = new Map(); // person's id -> promise of { width, height, img }, or null without a photo

  // The largest size that fits the box, never enlarged.
  function fitPhoto({ width, height }, maxWidth, maxHeight) {
    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
  }

  async function findPhoto(id) {
    // The page's data has the cast's photos. The others come from the service behind IMDb's search box.
    const cast = (pageData()?.mainColumnData?.castV2 || []).flatMap((group) => group.credits || []);
    const image = cast.find(({ name }) => name?.id === id)?.name.primaryImage;
    if (image) return image;
    const response = await fetch(`https://v3.sg.media-imdb.com/suggestion/x/${id}.json`, { credentials: 'omit' });
    const found = (await response.json()).d?.find((person) => person.id === id)?.i;
    return found && { url: found.imageUrl, width: found.width, height: found.height };
  }

  async function loadPhoto(id) {
    try {
      const photo = await findPhoto(id);
      if (!photo?.url || !photo.width || !photo.height) return null;
      // IMDb's image server resizes: "…_V1_.jpg" is the original, "…_V1_QL85_UX640_.jpg" is 640 pixels wide.
      // Some photos come cropped, "…_V1_CR304,0,2365,3547_.jpg"; steps apply in order, so the crop stays, before the resize.
      const pixels = Math.min(photo.width, Math.ceil(fitPhoto(photo, PHOTO.width, PHOTO.height).width * Math.max(devicePixelRatio, 1)));
      const img = new Image();
      img.alt = '';
      img.fetchPriority = 'low';
      img.src = photo.url.replace(/_?(\.\w+)$/, `_QL85_UX${pixels}_$1`);
      await img.decode();
      return { width: photo.width, height: photo.height, img };
    } catch {
      return null;
    }
  }

  function getPhoto(id) {
    if (!photos.has(id)) photos.set(id, loadPhoto(id));
    return photos.get(id);
  }

  function addPhotos(panel) {
    const links = [...panel.querySelectorAll('dd a')].filter(personId);
    if (!links.length || !panel.showPopover) return;

    // Load them ahead, once the page (and with it the page's data) is parsed.
    const preload = () => links.forEach((a) => getPhoto(personId(a)));
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preload, { once: true });
    else preload();

    const popup = document.createElement('div');
    popup.className = 'imdb-top-info-photo';
    popup.popover = 'manual';
    panel.append(popup);

    let hovered = null;
    const hide = () => {
      hovered = null;
      if (popup.matches(':popover-open')) popup.hidePopover();
    };
    const show = async (link) => {
      hide();
      hovered = link;
      if (document.readyState === 'loading') await new Promise((done) => document.addEventListener('DOMContentLoaded', done, { once: true }));
      const photo = await getPhoto(personId(link));
      if (!photo || hovered !== link || !link.isConnected) return;

      // Below the link, or above it if there is more room and the photo does not fit below.
      const { gap, margin } = PHOTO;
      const rect = link.getBoundingClientRect();
      const viewWidth = document.documentElement.clientWidth;
      const below = innerHeight - rect.bottom - gap - margin;
      const above = rect.top - gap - margin;
      const full = fitPhoto(photo, PHOTO.width, PHOTO.height);
      const isBelow = below >= full.height || below >= above;
      const { width, height } = fitPhoto(photo, Math.min(PHOTO.width, viewWidth - 2 * margin), Math.min(PHOTO.height, isBelow ? below : above));
      if (width < 40 || height < 40) return;
      const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, viewWidth - margin - width));
      popup.style.width = `${width}px`;
      popup.style.height = `${height}px`;
      popup.style.left = `${left}px`;
      popup.style.top = `${isBelow ? rect.bottom + gap : rect.top - gap - height}px`;
      popup.style.setProperty('--from', isBelow ? '-6px' : '6px');
      popup.replaceChildren(photo.img);
      popup.showPopover();
    };
    for (const link of links) {
      link.addEventListener('pointerenter', (event) => event.pointerType !== 'touch' && show(link));
      link.addEventListener('pointerleave', hide);
    }
    // Scrolling moves the link away from the photo.
    window.addEventListener('scroll', hide, { passive: true });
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
