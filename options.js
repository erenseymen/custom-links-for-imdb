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
hint.append('. Example: ');
const example = document.createElement('code');
example.textContent = 'stremio:///detail/{stremio_type}/{imdb_id}/{imdb_id}';
hint.append(example);

function input(placeholder, value) {
  const el = document.createElement('input');
  el.type = 'text';
  el.placeholder = placeholder;
  el.value = value;
  return el;
}

function addLink({ name = '', template = '' } = {}) {
  const row = document.createElement('div');
  row.className = 'link';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    row.remove();
    saveLinks();
  });
  row.append(input('Label', name), input('https://example.com/?q={title}+{year}', template), remove);
  linkList.append(row);
  return row;
}

function saveLinks() {
  const links = [...linkList.children]
    .map((row) => row.querySelectorAll('input'))
    .map(([name, template]) => ({ name: name.value.trim(), template: template.value.trim() }))
    .filter((l) => l.name || l.template);
  chrome.storage.local.set({ links });
}

async function refresh() {
  const { fields, links } = await loadSettings();
  const selected = new Set(fields.map((f) => f.id));
  for (const checkbox of checkboxes) checkbox.checked = selected.has(checkbox.value);
  linkList.replaceChildren();
  links.forEach(addLink);
}

form.addEventListener('change', () => {
  const selectedIds = checkboxes.filter((c) => c.checked).map((c) => c.value);
  chrome.storage.local.set({ selectedIds });
});

linkList.addEventListener('input', saveLinks);
document.getElementById('add-link').addEventListener('click', () => addLink().querySelector('input').focus());

document.getElementById('reset').addEventListener('click', async () => {
  await chrome.storage.local.remove('selectedIds');
  refresh();
});

refresh();
