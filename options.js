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
hint.append(
  '. One link per line: the label, a space, then the URL template. ',
  'A line starting with # names the group (a row on the page) for the links below it.',
);

// One link per line: the label, then the URL template after the last space.
// "# Name" starts a group; links before the first one have no group.
function formatLinks(links) {
  const lines = [];
  let group = '';
  for (const link of links) {
    if ((link.group || '') !== group) {
      group = link.group || '';
      if (lines.length) lines.push('');
      lines.push(`# ${group}`);
    }
    lines.push(link.name ? `${link.name} ${link.template}` : link.template);
  }
  return lines.join('\n');
}

function parseLinks(text) {
  const links = [];
  let group = '';
  for (const line of text.split('\n').map((l) => l.trim())) {
    if (line.startsWith('#')) {
      group = line.slice(1).trim();
      continue;
    }
    const match = line.match(/^(?:(.*\S)\s+)?(\S+)$/);
    if (match) links.push({ group, name: match[1] || '', template: match[2] });
  }
  return links;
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
