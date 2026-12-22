# Store listing

## Name

Custom Links for IMDb

## Summary (≤ 132 characters)

Your own links and the title details you choose, right below the title on IMDb.

## Description

Adds a small panel right below the title on IMDb title pages, with your own links and the title details you pick.

• Your own links: subtitles, streaming, reviews, trailers or anything else with a URL. Write them as URL templates with placeholders such as {imdb_id}, {title} and {year}, filled in from the page you are on.
• Groups and columns: arrange the links in labeled rows and columns, all in one text box.
• Title details at the top: credits, awards, release date, languages, box office, technical specs, keywords, Metascore and more, taken from further down the same page.
• Fast: the panel appears while the page is still loading, and the extension makes no requests of its own.

Open the extension's options to choose the details and edit the links. The defaults include Trakt, YouTube trailers, Stremio, OpenSubtitles and more.

Not affiliated with IMDb. Source code: https://github.com/erenseymen/custom-links-for-imdb

## Category

- Chrome Web Store: Entertainment
- addons.mozilla.org: Games & Entertainment

## Language

English

## Chrome: single purpose

Adds a customizable panel of links and title details below the title on IMDb title pages.

## Chrome: permission justifications

- **storage:** saves the user's settings (which title details to show and the text that defines the links and their layout).
- **Host permission (content scripts on https://www.imdb.com/title/\* and https://www.imdb.com/\*/title/\*):** reads the IMDb title page and draws the panel on it. No other site is accessed.

## Chrome: remote code

No. All code is in the package.

## Chrome: data usage

Collects none of the listed data types. Certify all three statements (no selling or transferring data, no use unrelated to the single purpose, no use for creditworthiness or lending).

Privacy policy: https://github.com/erenseymen/custom-links-for-imdb/blob/master/PRIVACY.md

## AMO: reviewer notes

No build step and no minified code: the package is the source.

To test: open https://www.imdb.com/title/tt0111161/. A panel with links and details appears below the title. The extension's options page sets which details to show and edits the links.

src/hydration.js runs in the page's main world only to read React's hydration state from IMDb's root element; it then sets an attribute on <html> and dispatches an event, so the content script can move its panel out of a shadow root. It sends nothing anywhere.

The extension makes no network requests. Torrent search links are not in the defaults; the user can add them in the options.
