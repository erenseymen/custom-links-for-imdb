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

// Placeholders a link's URL template can use, filled in from the page.
const PLACEHOLDERS = {
  imdb_id: 'IMDb ID, e.g. tt0111161',
  title: 'title',
  year: 'release year',
  url: 'this IMDb page',
  type: '"movie" or "series"',
};

// Custom links: [{ group, name, template }], shown after the fields, one row per group.
// A link without a group goes in the "Links" row.
const DEFAULT_LINKS = [
  { group: 'Watch', name: 'stremio', template: 'stremio:///detail/{type}/{imdb_id}' },
  { group: 'Watch', name: 'google.com', template: 'https://www.google.com/search?q=intitle%3A%22{title}%22+izle' },
  { group: 'Subtitles', name: 'turkcealtyazi.org', template: 'https://www.turkcealtyazi.org/find.php?cat=sub&find={imdb_id}' },
  { group: 'Subtitles', name: 'opensubtitles.org', template: 'https://www.opensubtitles.org/search2/sublanguageid-tur/imdbid-{imdb_id}' },
  { group: 'Torrents', name: 'yts.gg', template: 'https://yts.gg/browse-movies/{imdb_id}/all/all/0/latest/0/all' },
  { group: 'Torrents', name: 'pirateproxylive.org', template: 'https://pirateproxylive.org/search/{title}/1/99/0' },
  { group: 'Torrents', name: 'rutracker.org', template: 'https://rutracker.org/forum/tracker.php?nm={title}' },
  { group: 'More', name: 'eksisozluk.com', template: 'https://eksisozluk.com/?q={title}' },
  { group: 'More', name: 'trakt.tv', template: 'https://app.trakt.tv/search?m=media&q={imdb_id}' },
  { group: 'More', name: 'youtube.com', template: 'https://www.youtube.com/results?search_query=%22{title}%22+{year}+trailer' },
];

async function loadSettings() {
  const { selectedIds, links } = await chrome.storage.local.get({ selectedIds: DEFAULT_IDS, links: DEFAULT_LINKS });
  return {
    fields: FIELDS.filter((f) => selectedIds.includes(f.id)),
    links: links.filter((l) => l.template),
  };
}
