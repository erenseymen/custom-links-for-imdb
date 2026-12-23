# Custom Links for IMDb

A browser extension for Chrome and Firefox that adds a small panel right below the title on IMDb title pages. The panel shows your own links (subtitles, streaming, reviews, anything with a URL) and the title details you pick, such as release date or languages.

![The panel below the title on an IMDb page](docs/screenshot.png)

- **Your own links**, built from URL templates with placeholders such as `{imdb_id}` and `{title}`.
- **Groups and columns** that you set up in one text box.
- **Title details** from further down the page, shown at the top: credits and awards, Details, Box office, Technical specs, keywords and Metascore.
- **Photos of the people**: point at a director, creator, writer or star in the panel to see a large photo.
- **Shows up at once**: the panel is drawn while the page is still loading, without waiting for IMDb's scripts.

Not affiliated with IMDb.

## Install

The extension is not in a store. Load it unpacked:

1. Clone this repository, or download it and unzip it somewhere permanent. The browser loads the extension from that folder.
2. Open `chrome://extensions` (`brave://extensions` in Brave, `edge://extensions` in Edge).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the repository folder (the one with `manifest.json`).

It needs Chrome 114 or later, or another Chromium-based browser of the same age. Firefox needs version 140 or later; to try it before it is on addons.mozilla.org, load the `-firefox.zip` from a [release](https://github.com/erenseymen/custom-links-for-imdb/releases) in `about:debugging` → **This Firefox** → **Load Temporary Add-on**.

## Set it up

Open the extension's options from the extensions page (**Details** → **Extension options**).

<img src="docs/options.png" alt="The options: checkboxes for the title details, then the Links box" width="360">

### Title details

Tick the fields to show. They are read from the same page, so they cost no extra requests. The one exception is the photos of the people in the credits, which are loaded from IMDb ahead of time so they show at once.

### Links and layout

The **Links** box describes the whole panel, one entry per line:

| Line | Meaning |
| --- | --- |
| `Label https://example.com/?q={title}` | A link. The last word is the URL template; everything before it is the label. |
| `# Name` | Starts a row of links labeled *Name*. |
| `---` | Starts a new column. |
| `@fields` | Places the title details you ticked. Without this line they get the last column. |

Placeholders, filled in from the page you are on:

| Placeholder | Value |
| --- | --- |
| `{imdb_id}` | IMDb ID, e.g. `tt0111161` |
| `{imdb_num}` | IMDb ID without `tt`, e.g. `0111161` |
| `{title}` | Title |
| `{year}` | Release year |
| `{url}` | The IMDb page's address |
| `{type}` | `movie` or `series` |

An example with two columns of links and the details in a third:

```
# Info
Trakt https://app.trakt.tv/search?m=media&q={imdb_id}
YouTube https://www.youtube.com/results?search_query=%22{title}%22+{year}+trailer

# Watch
Stremio stremio:///detail/{type}/{imdb_id}

---
# Subtitles
OpenSubtitles https://www.opensubtitles.org/search2/sublanguageid-tur/imdbid-{imdb_num}

---
@fields
```

The default links leave out torrent sites; **Add torrent links** puts a Torrents row (YTS, Pirate Bay, RuTracker) into the box.

Changes are saved as you type and apply the next time a page loads. **Reset to defaults** restores the default fields and links; it asks for a second click first.

## How it works

IMDb renders its pages on the server and then hands them to React ("hydration"). An element added to the page before that makes React discard the server HTML and draw the whole page again. So the panel starts out in a shadow root, which React does not see, attached to the header row. Once React has hydrated the page, the panel moves out of the shadow root into the page, in the same place. From then on, tools that read the page's links, such as link selectors, see it too.

`src/hydration.js` runs in the page's own context, where React's properties on the DOM are visible, and tells the content script when hydration is done.

## Files

```
manifest.json
src/
  content.js     reads the page and draws the panel
  fields.js      the fields, the default layout, and settings shared with the options page
  hydration.js   reports when React has hydrated the page
  options.html   options page
  options.js
icons/          icon.svg, the PNGs made from it, and render.py
scripts/
  build.sh       builds the store zips into dist/
store/           store listing text and screenshots
docs/
  screenshot.png
  options.png
```

## Privacy

The extension collects nothing. Its only requests are to IMDb, for the photos of the people in the credits you chose to show. See [PRIVACY.md](PRIVACY.md).

## License

[MIT](LICENSE)
