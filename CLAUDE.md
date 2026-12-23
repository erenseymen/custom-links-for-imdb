# Custom Links for IMDb

MV3 extension (Chrome 114+, Firefox 140+), no build step: the repo is the package. Plain JS in src/, no dependencies.

## Commands
- `scripts/build.sh` - builds dist/<name>-<version>-{chrome,firefox,source}.zip (strips browser_specific_settings for Chrome)
- `unzip -l dist/*-firefox.zip` - check manifest is at zip root, no dotfiles

## Architecture gotchas
- Panel starts in a shadow root on IMDb's header row so React hydration doesn't re-render it; after hydration (src/hydration.js, MAIN world, sets `data-imdb-top-info-hydrated` on <html>) content.js moves it to light DOM so Linkclump (`document.links`) sees the links.
- Header row is flex: keep `::slotted(:first-child){flex:1 1 1px}` (not 0, or the title collapses in narrow windows) and panel `flex:0 0 100%` on its own wrapped line; don't push the rating block.
- Don't force the panel font with !important: font extensions (Fontonic) must be able to restyle it.
- Fields come from SSR DOM (data-testid sections) or `#__NEXT_DATA__` (keywords, metascore). Storyline, parents guide etc. load only on scroll, so they're not usable.
- Hover photos: cast from `mainColumnData.castV2` in `#__NEXT_DATA__`; directors/writers have no image there, so v3.sg.media-imdb.com/suggestion (CORS open) is used. `/name/` pages return 202 to fetch.
- Layout text syntax (`Label URL`, `# Row`, `---`, `@fields`) is parsed in src/fields.js `parseLayout`; settings live in chrome.storage.local (`layout`, `selectedIds`). Changing DEFAULT_LAYOUT doesn't touch users' stored layouts.

## Testing
- IMDb blocks curl (HTTP 202): test in the browser (Claude in Chrome on Brave), e.g. https://www.imdb.com/title/tt0111161/ (movie), tt0903747 (series).
- Pure logic (parseLayout, layoutFromLinks) can be tested by loading src/fields.js in Node.
- Unpacked extension ID is derived from the folder path: renaming/moving the repo changes the ID and orphans Brave's stored settings.

## Release
- Bump `version` in manifest.json; gecko id `custom-links-for-imdb@erenseymen.github.io` must never change.
- Store texts are in store/listing.md, screenshot in store/screenshots/. AMO is submitted via the browser (Firefox only, source question "No"); Chrome Web Store is done by the user.
- Torrent sites stay out of DEFAULT_LAYOUT (store policy); they're opt-in via TORRENT_LINKS / the options button.
