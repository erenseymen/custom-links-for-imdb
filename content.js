(() => {
  // Main title page only: /title/tt123/ or /tr/title/tt123/
  if (!/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/tt\d+\/?$/i.test(location.pathname)) return;

  // Rows to show, in display order.
  const ROW_IDS = ['title-details-releasedate', 'title-details-akas'];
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
      .map((li) => li.textContent.trim())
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
    const rows = ROW_IDS.map(readRow).filter(Boolean);
    if (!rows.length) return;
    // A shadow root is invisible to React. Adding a normal child before hydration
    // would make React throw away the server HTML and re-render the whole page.
    const style = document.createElement('style');
    style.textContent = CSS;
    host.attachShadow({ mode: 'open' }).append(style, document.createElement('slot'), createPanel(rows));
  }

  // Draw as soon as the Details section is fully parsed, without waiting for the rest.
  const observer = new MutationObserver(() => {
    if (!byTestId('Details')?.nextElementSibling) return;
    observer.disconnect();
    render();
  });
  observer.observe(document, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', () => {
    observer.disconnect();
    render();
  }, { once: true });

  // Safety net: draw again if the page replaced its header while loading.
  window.addEventListener('load', () => setTimeout(render), { once: true });
})();
