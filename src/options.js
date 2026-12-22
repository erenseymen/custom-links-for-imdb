const form = document.getElementById('fields');
const linkList = document.getElementById('links');

for (const [section, { title }] of Object.entries(SECTIONS)) {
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
hint.append('. One link per line: the label, a space, then the URL template.');

// How to lay out the panel, one line each.
const syntax = document.getElementById('syntax');
for (const [code, description] of [
  ['# Name', 'starts a row of links labeled Name'],
  ['---', 'starts a new column'],
  ['@fields', 'places the fields chosen above (without it, they get the last column)'],
]) {
  const item = document.createElement('li');
  const el = document.createElement('code');
  el.textContent = code;
  item.append(el, ` ${description}`);
  syntax.append(item);
}

async function refresh() {
  const { fields, layout } = await loadSettings();
  const selected = new Set(fields.map((f) => f.id));
  for (const checkbox of checkboxes) checkbox.checked = selected.has(checkbox.value);
  linkList.value = layout;
  updateAddTorrents();
}

form.addEventListener('change', () => {
  const selectedIds = checkboxes.filter((c) => c.checked).map((c) => c.value);
  chrome.storage.local.set({ selectedIds });
});

linkList.addEventListener('input', () => chrome.storage.local.set({ layout: linkList.value }));

// Puts the torrent group before the Subtitles row, or else at the start of the second column.
const addTorrents = document.getElementById('add-torrents');
const hasTorrents = () => linkList.value.includes(TORRENT_LINKS.split('\n')[1]);
const updateAddTorrents = () => (addTorrents.disabled = hasTorrents());
addTorrents.addEventListener('click', () => {
  if (hasTorrents()) return;
  const lines = linkList.value.split('\n');
  let at = lines.findIndex((l) => /^#\s*subtitles\s*$/i.test(l.trim()));
  if (at < 0) at = lines.findIndex((l) => /^-{3,}$/.test(l.trim())) + 1 || lines.length;
  lines.splice(at, 0, ...TORRENT_LINKS.split('\n'), '');
  linkList.value = lines.join('\n');
  chrome.storage.local.set({ layout: linkList.value });
  updateAddTorrents();
});
linkList.addEventListener('input', updateAddTorrents);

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
  await chrome.storage.local.remove(['selectedIds', 'layout', 'links']);
  refresh();
});

refresh();
