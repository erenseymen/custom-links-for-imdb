// Fields that can be shown, in display order. `id` is IMDb's data-testid.
// Only fields that are part of the initial HTML are listed, so nothing has to be waited for.
const FIELDS = [
  { id: 'title-details-releasedate', section: 'Details', label: 'Release date', default: true },
  { id: 'title-details-origin', section: 'Details', label: 'Countries of origin' },
  { id: 'details-officialsites', section: 'Details', label: 'Official sites' },
  { id: 'title-details-languages', section: 'Details', label: 'Language' },
  { id: 'title-details-akas', section: 'Details', label: 'Also known as', default: true },
  { id: 'title-details-filminglocations', section: 'Details', label: 'Filming locations' },
  { id: 'title-details-companies', section: 'Details', label: 'Production companies' },
  { id: 'title-boxoffice-budget', section: 'BoxOffice', label: 'Budget' },
  { id: 'title-boxoffice-grossdomestic', section: 'BoxOffice', label: 'Gross US & Canada' },
  { id: 'title-boxoffice-openingweekenddomestic', section: 'BoxOffice', label: 'Opening weekend US & Canada' },
  { id: 'title-boxoffice-cumulativeworldwidegross', section: 'BoxOffice', label: 'Gross worldwide' },
  { id: 'title-techspec_runtime', section: 'TechSpecs', label: 'Runtime' },
  { id: 'title-techspec_color', section: 'TechSpecs', label: 'Color' },
  { id: 'title-techspec_soundmix', section: 'TechSpecs', label: 'Sound mix' },
  { id: 'title-techspec_aspectratio', section: 'TechSpecs', label: 'Aspect ratio' },
];

// Page sections in document order.
const SECTIONS = { Details: 'Details', BoxOffice: 'Box office', TechSpecs: 'Technical specs' };

const DEFAULT_IDS = FIELDS.filter((f) => f.default).map((f) => f.id);

async function loadSelectedFields() {
  const { selectedIds } = await chrome.storage.local.get({ selectedIds: DEFAULT_IDS });
  return FIELDS.filter((f) => selectedIds.includes(f.id));
}
