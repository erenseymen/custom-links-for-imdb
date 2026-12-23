// Fields that can be shown, in display order. For a plain field `id` is IMDb's data-testid;
// `read` names another way to read it (see content.js).
// Only fields that are part of the initial HTML are listed, so nothing has to be waited for.
const FIELDS = [
  { id: 'credit-directors', section: 'Credits', label: 'Directors / Creators', read: 'credit', match: /^(directors?|creators?)$/i, default: true },
  { id: 'credit-writers', section: 'Credits', label: 'Writers', read: 'credit', match: /^writers?$/i, default: true },
  { id: 'credit-stars', section: 'Credits', label: 'Stars', read: 'credit', match: /^stars?$/i, default: true },
  { id: 'award_information', section: 'Credits', label: 'Awards', read: 'awards' },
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
  { id: 'title-techspec_color', section: 'TechSpecs', label: 'Color' },
  { id: 'title-techspec_soundmix', section: 'TechSpecs', label: 'Sound mix' },
  { id: 'title-techspec_aspectratio', section: 'TechSpecs', label: 'Aspect ratio' },
  { id: 'data-keywords', section: 'PageData', label: 'Keywords', read: 'keywords' },
  { id: 'data-metascore', section: 'PageData', label: 'Metascore', read: 'metascore' },
];

// Where the fields are, in document order. A section is fully parsed once `after` exists,
// once something follows `selector`, or once a later section has started.
const SECTIONS = {
  // The credits are in the header; the awards follow it, before the cast.
  Credits: { title: 'Credits & awards', selector: '[data-testid="hero-parent"]', after: '[data-testid="title-cast"]' },
  Details: { title: 'Details', selector: '[data-testid="Details"]' },
  BoxOffice: { title: 'Box office', selector: '[data-testid="BoxOffice"]' },
  TechSpecs: { title: 'Technical specs', selector: '[data-testid="TechSpecs"]' },
  // The JSON IMDb hydrates the page from, near the end of the HTML.
  PageData: { title: 'More', selector: '#__NEXT_DATA__' },
};

const DEFAULT_IDS = FIELDS.filter((f) => f.default).map((f) => f.id);

// Placeholders a link's URL template can use, filled in from the page.
const PLACEHOLDERS = {
  imdb_id: 'IMDb ID, e.g. tt0111161',
  imdb_num: 'IMDb ID without "tt", e.g. 0111161',
  title: 'title',
  year: 'release year',
  url: 'this IMDb page',
  type: '"movie" or "series"',
};

// The panel's layout, written in the options' Links box, one entry per line:
//   label URL-template   a link (the URL is the last word)
//   # Name               starts a row of links labeled Name
//   ---                  starts a new column
//   @fields              places the selected fields
const DEFAULT_LAYOUT = `# Info
Ekşi https://eksisozluk.com/?q={title}
Trakt https://app.trakt.tv/search?m=media&q={imdb_id}
YouTube https://www.youtube.com/results?search_query=%22{title}%22+{year}+trailer

# Watch
Stremio stremio:///detail/{type}/{imdb_id}
Google https://www.google.com/search?q=intitle%3A%22{title}%22+izle

# Subtitles
Türkçe Altyazı https://www.turkcealtyazi.org/find.php?cat=sub&find={imdb_id}
OpenSubtitles https://www.opensubtitles.org/search2/sublanguageid-tur/imdbid-{imdb_num}

---
@fields`;

// Torrent sites are not in the default layout; the options page can add them.
const TORRENT_LINKS = `# Torrents
YTS https://yts.gg/browse-movies/{imdb_id}/all/all/0/latest/0/all
Pirate Bay https://pirateproxylive.org/search/{title}/1/99/0
RuTracker https://rutracker.org/forum/tracker.php?nm={title}`;

// Columns of entries: { label, links: [{ name, template }] } for a row of links, { fields: true } for the fields.
// Without an @fields line, the fields get a column of their own at the end.
function parseLayout(text) {
  const columns = [[]];
  let row = null;
  for (const line of text.split('\n').map((l) => l.trim())) {
    const column = columns.at(-1);
    if (/^-{3,}$/.test(line)) {
      if (column.length) columns.push([]);
      row = null;
    } else if (line === '@fields') {
      column.push({ fields: true });
      row = null;
    } else if (line.startsWith('#')) {
      row = { label: line.slice(1).trim() || 'Links', links: [] };
      column.push(row);
    } else if (line) {
      const [, name = '', template] = line.match(/^(?:(.*\S)\s+)?(\S+)$/);
      if (!row) column.push((row = { label: 'Links', links: [] }));
      row.links.push({ name, template });
    }
  }
  if (!columns.flat().some((entry) => entry.fields)) columns.push([{ fields: true }]);
  return columns.filter((column) => column.length);
}

// Links saved before the layout text existed: [{ group, name, template }].
function layoutFromLinks(links) {
  const lines = [];
  let group;
  for (const link of links.filter((l) => l.template)) {
    if (link.group !== group) {
      group = link.group;
      if (lines.length) lines.push('');
      lines.push(`# ${group || 'Links'}`);
    }
    lines.push(link.name ? `${link.name} ${link.template}` : link.template);
  }
  return [...lines, '', '---', '@fields'].join('\n');
}

async function loadSettings() {
  const { selectedIds = DEFAULT_IDS, layout, links } = await chrome.storage.local.get(['selectedIds', 'layout', 'links']);
  const text = layout ?? (links ? layoutFromLinks(links) : DEFAULT_LAYOUT);
  return {
    fields: FIELDS.filter((f) => selectedIds.includes(f.id)),
    layout: text,
    columns: parseLayout(text),
  };
}
