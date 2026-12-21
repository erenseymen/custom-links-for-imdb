const form = document.getElementById('fields');
const linkList = document.getElementById('links');

for (const [section, title] of Object.entries(SECTIONS)) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = title;
  group.append(legend);
  for (const field of FIELDS.filter((f) => f.section === section)) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = field.id;
    label.append(checkbox, field.label);
    group.append(label);
  }
  form.append(group);
}

const checkboxes = [...form.querySelectorAll('input')];

const hint = document.getElementById('placeholders');
hint.append('Placeholders: ');
Object.entries(PLACEHOLDERS).forEach(([key, description], i) => {
  const code = document.createElement('code');
  code.textContent = `{${key}}`;
  hint.append(...(i ? [', '] : []), code, ` ${description}`);
});
hint.append('. One link per line: the label, a space, then the URL template. Example: ');
const example = document.createElement('code');
example.textContent = 'Stremio stremio:///detail/{type}/{imdb_id}';
hint.append(example);

// One link per line: the label, then the URL template after the last space.
const formatLinks = (links) => links.map(({ name, template }) => (name ? `${name} ${template}` : template)).join('\n');

function parseLinks(text) {
  return text
    .split('\n')
    .map((line) => line.trim().match(/^(?:(.*\S)\s+)?(\S+)$/))
    .filter(Boolean)
    .map(([, name = '', template]) => ({ name, template }));
}

async function refresh() {
  const { fields, links } = await loadSettings();
  const selected = new Set(fields.map((f) => f.id));
  for (const checkbox of checkboxes) checkbox.checked = selected.has(checkbox.value);
  linkList.value = formatLinks(links);
}

form.addEventListener('change', () => {
  const selectedIds = checkboxes.filter((c) => c.checked).map((c) => c.value);
  chrome.storage.local.set({ selectedIds });
});

linkList.addEventListener('input', () => chrome.storage.local.set({ links: parseLinks(linkList.value) }));

// Resetting also replaces the links, so it takes a second click to confirm.
// (A confirm() dialog is not reliable in the embedded options page.)
const reset = document.getElementById('reset');
const resetLabel = reset.textContent;
let resetTimer;
reset.addEventListener('click', async () => {
  if (!resetTimer) {
    reset.textContent = 'Fields and links will be reset. Click again to confirm';
    resetTimer = setTimeout(() => {
      reset.textContent = resetLabel;
      resetTimer = null;
    }, 4000);
    return;
  }
  clearTimeout(resetTimer);
  resetTimer = null;
  reset.textContent = resetLabel;
  await chrome.storage.local.remove(['selectedIds', 'links']);
  refresh();
});

refresh();
