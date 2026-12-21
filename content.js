(async () => {
  // Main title page only: /title/tt123/ or /tr/title/tt123/
  if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/tt\d+\/?$/i.test(location.pathname)) return;

  const { fields, links } = await loadSettings();
  if (!fields.length && !links.length) return;

  const CSS = `
    dl {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      gap: 4px 16px;
      margin: 10px 0 12px;
      font-size: 0.95rem;
      line-height: 1.45;
    }
    dt { font-weight: 700; }
    dd { margin: 0; overflow-wrap: anywhere; }
    a { color: inherit; text-decoration: none; }
    a:hover { text-decoration: underline; }
    /* IMDb's link color on the dark header. */
    dd a { color: var(--ipt-on-baseAlt-accent2-color, rgb(87, 153, 239)); }
  `;

  const byTestId = (id) => document.querySelector(`[data-testid="${id}"]`);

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

  function readRow({ id }) {
    const row = byTestId(id);
    const label = row?.querySelector('.ipc-metadata-list-item__label');
    if (!label) return null;
    // A value linking to the same page as its label (Release date) is shown as plain text.
    const samePage = (url) => label.href && url.split(/[?#]/)[0] === label.href.split(/[?#]/)[0];
    const items = [...row.querySelectorAll('ul li')]
      .map((li) => readPieces(li).map((piece) => (piece.url && samePage(piece.url) ? { text: piece.text } : piece)))
      .filter((pieces) => pieces.length);
    return items.length && { label: label.textContent.trim(), href: label.getAttribute('href'), items };
  }

  // Everything here is in the page head or the title, so links cost no waiting.
  function readLinks() {
    if (!links.length) return null;
    const h1 = byTestId('hero__pageTitle');
    const ogType = document.querySelector('meta[property="og:type"]')?.content || '';
    const values = {
      imdb_id: location.pathname.match(/tt\d+/)[0],
      title: (byTestId('hero__primary-text') || h1).textContent.trim(),
      // "Name (1994) - IMDb" or "Name (TV Series 2008–2013) - IMDb": the first year in the last parentheses.
      year: document.title.match(/\(([^()]*)\)[^()]*$/)?.[1].match(/\d{4}/)?.[0] || '',
      url: location.href,
      stremio_type: /tv_show|episode/i.test(ogType) ? 'series' : 'movie',
    };
    const fill = (template) =>
      template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? encodeURIComponent(values[key]) : match));
    const items = links.map(({ name, template }) => {
      const url = fill(template);
      return [{ text: name || url, url, target: '_blank' }];
    });
    return { label: 'Links', items };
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

  function createPanel(rows) {
    const panel = document.createElement('dl');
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
      panel.append(dt, dd);
    }
    return panel;
  }

  function render() {
    const host = byTestId('hero__pageTitle')?.parentElement;
    if (!host || host.shadowRoot) return;
    const rows = [...fields.map(readRow), readLinks()].filter(Boolean);
    if (!rows.length) return;
    // A shadow root is invisible to React. Adding a normal child before hydration
    // would make React throw away the server HTML and re-render the whole page.
    const style = document.createElement('style');
    style.textContent = CSS;
    host.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'), createPanel(rows));
  }

  // The selected fields are fully parsed once something follows the last section they are in.
  // Links only need the title, which is parsed once something follows it.
  const sections = Object.keys(SECTIONS);
  const lastSection = Math.max(...fields.map((f) => sections.indexOf(f.section)));
  const fieldsParsed = () =>
    byTestId(sections[lastSection])?.nextElementSibling || sections.slice(lastSection + 1).some(byTestId);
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
