const form = document.getElementById('fields');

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

async function refresh() {
  const selected = new Set((await loadSelectedFields()).map((f) => f.id));
  for (const checkbox of checkboxes) checkbox.checked = selected.has(checkbox.value);
}

form.addEventListener('change', () => {
  const selectedIds = checkboxes.filter((c) => c.checked).map((c) => c.value);
  chrome.storage.local.set({ selectedIds });
});

document.getElementById('reset').addEventListener('click', async () => {
  await chrome.storage.local.remove('selectedIds');
  refresh();
});

refresh();
