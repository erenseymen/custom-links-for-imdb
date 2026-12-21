(async () => {
  // Main title page only: /title/tt123/ or /tr/title/tt123/
  if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/tt\d+\/?$/i.test(location.pathname)) return;

  const fields = await loadSelectedFields();
  if (!fields.length) return;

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
  `;

  const byTestId = (id) => document.querySelector(`[data-testid="${id}"]`);

  function readRow(testid) {
    const row = byTestId(testid);
    const label = row?.querySelector('.ipc-metadata-list-item__label');
    if (!label) return null;
    const value = [...row.querySelectorAll('ul li')]
      .map((li) => li.textContent.trim().replace(/(\S)\(/g, '$1 ('))
      .filter(Boolean)
      .join(' · ');
    return value && { label: label.textContent.trim(), href: label.getAttribute('href'), value };
  }

  function createPanel(rows) {
    const panel = document.createElement('dl');
    for (const { label, href, value } of rows) {
      const dt = document.createElement('dt');
      const labelEl = document.createElement(href ? 'a' : 'span');
      labelEl.textContent = label;
      if (href) labelEl.href = href;
      dt.append(labelEl);
      const dd = document.createElement('dd');
      dd.textContent = value;
      panel.append(dt, dd);
    }
    return panel;
  }

  function render() {
    const host = byTestId('hero__pageTitle')?.parentElement;
    if (!host || host.shadowRoot) return;
    const rows = fields.map((f) => readRow(f.id)).filter(Boolean);
    if (!rows.length) return;
    // A shadow root is invisible to React. Adding a normal child before hydration
    // would make React throw away the server HTML and re-render the whole page.
    const style = document.createElement('style');
    style.textContent = CSS;
    host.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'), createPanel(rows));
  }

  // The selected fields are fully parsed once something follows the last section they are in.
  const sections = Object.keys(SECTIONS);
  const lastSection = Math.max(...fields.map((f) => sections.indexOf(f.section)));
  const isParsed = () =>
    document.readyState !== 'loading' ||
    byTestId(sections[lastSection])?.nextElementSibling ||
    sections.slice(lastSection + 1).some(byTestId);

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
