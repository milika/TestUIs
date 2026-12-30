# TestUIs

PoliView TV interface experiments. Open [Amber v12](docs/index.html) with stills.js alongside it. Select an episode with Up or Down, a number, or a click. Only Enter (touch OK) starts playback. The player simulates playback. It does not connect to a media server.

![Amber episode browser](previews/amber.png)

## Controls

| Key | Action |
| --- | --- |
| Up / Down | Move through menu items and the expanded path |
| Enter | Open, play, pause or confirm |
| Escape / Backspace | From a list, focus the top menu. Press again to cancel. From playback, return to the list. |
| 01–24 | Select a numbered episode |
| Home / End | Jump to the root or Go Back |
| Left / Right | Move between tabs after Back. Enter or Down opens the highlighted tab. |
| F | Toggle fullscreen |
| F2 | Settings, including font selection and local OTF/TTF loading |

## Files

[Amber v12 before the navigation update](archive/Amber-v12/index.html) includes a companion stills.js in the same folder.

- [Archive](archive/) holds the standalone HTML versions through v11, including the intermediate v7 build.
- [Concepts](concepts/) holds the nine original generated images, including the background and scene sheet.
- [Previews](previews/) contains browser and canvas test renders.
- [Tools](tools/) contains the v9, responsive v11 and amber v12 generators and a browser smoke test.

## GitHub Pages

Publish only the `docs` directory from the default branch. It contains the Amber v12 page, stills.js and a .nojekyll marker. The site and all its embedded resources are public when published. Keep the repository private.

Font attribution and terms are embedded in the HTML. The sample artwork and fonts are for prototype evaluation. Review the font terms before distributing a product.

Run `python tools/amber.py` to rebuild the page from the v11 archive and tools/gallery.js. The previous generators target older versions.

Episode metadata comes from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). The selected fields and episodes are redistributed under the same terms. Each entry in docs/stills.js links to its episode and original image. Stills belong to their respective owners. Times are scheduled durations. NCIS season 16 opens at episode 24 to demonstrate the full grid.

The earlier build steps are preserved in `tools/history` and use files from `fonts`. The standalone HTML files need no build step.

On narrow screens and touch devices, a separate control bar sits below the canvas. Hold Up or Down to scroll. Press Back to enable Left and Right on the top menu. During playback the arrows become ten-second seek controls. The artwork fills the available space with proportional cropping.

For a browser-free layout test, install @napi-rs/canvas and run `node tools/layout.cjs` from the repository root.

## Home v1

[Open the separate Home demo](https://milika.github.io/TestUIs/v1/). Continue Watching is selected on launch. Recommendations, subscriptions, playlists and viewing progress are sample data.

Up and Down move through the visible tree. Enter expands or collapses a folder, changes a setting or starts the selected video demo. Back closes the current folder or selects its parent. Click a right-hand tile to select it and double-click to activate it. The grid advances by one row when the selection crosses an edge. Long selected titles scroll in both directions. Left and Right are inactive in the tree.

Edit `docs/v1/tree.js`, then run `python tools/home.py` to rebuild the v1 page from the main demo shell. Run `node tools/home.cjs` with @napi-rs/canvas to check navigation and layouts.

## TV v2

[Launch TV v2](https://milika.github.io/TestUIs/v2/). This is a separate canvas prototype. The media, audio track and subtitle changes are simulated.

While browsing, Left goes back and Right acts as OK. Continue Watching and Recommended start with 36 demo entries each. Load More appends 24 items and selects the first addition. Thin scroll indicators appear on both panes when their content overflows. Up and Down move and wrap among siblings, skipping expanded descendants. Hold either to accelerate. OK enters a folder at its remembered child or starts playback. Back closes the current folder and selects its heading. Clicking an expanded heading closes its entire branch. Only the path to the current selection stays expanded. The Home level previews each section. Deeper levels keep sibling tiles together and remember each folder’s scroll position. Hold Back to reach Home when the host delivers the key. At the Home root, Back passes through to the host.

During playback, OK pauses or resumes, Left and Right seek, Up shows controls and Down opens the audio and subtitle demo. Back dismisses an overlay before leaving playback. Mobile controls stay below the canvas.

Settings provides Ultra Compact, Compact, Standard and Large layouts. Standard displays four columns at 1920×1080. The number of visible rows follows the available height and 16:9 thumbnail size. Settings shows the live canvas and content pane resolutions, 1080p fit scale and aspect relative to 16:9. Canvas margins and tile gaps use a common 1/80-of-width unit (24 px at 1920 px). The unprocessed interface uses the four supplied colors and source SVG logos. The page saves local preferences, progress and tree state on page hide. The canvas dims after three idle minutes while browsing or paused. Thumbnail badges identify the source and episode number or duration. YouTube channel names are illustrative. Titles wrap onto two lines.

CRT Off bypasses rendering; Low composites the CRT output at 50% opacity; High uses the complete adapted output. [CRT-Trinity](https://github.com/bone-machine/CRT-Trinity) is an MIT-licensed ReShade shader; the WebGL2 adaptation in docs/v2/crt-trinity.js ports its flat, neutral shared beam, phosphor mask, quarter-resolution bloom, halation and filmic curve. It omits host-specific source reconstruction, phosphor history and geometry effects; halation shares the quarter-resolution blur. If WebGL2 is unavailable, the untreated canvas remains usable. Animated grain and flicker run in the composite pass while CRT is enabled. Settings reports the measured render loop FPS, not video playback FPS. The original license is in docs/v2/CRT-Trinity-LICENSE.txt. The effect can alter the rendered colors, but the unprocessed UI palette is fixed.

Edit tools/tv.js and run `python tools/tv.py` to generate docs/v2/index.html from the V1 shell. Test with `node tools/tv.cjs` and @napi-rs/canvas.

V2 includes [VCR HD Vector](https://fontstruct.com/fontstructions/show/1976590/vcr-hd-vector) by someguywhomak under the [SIL Open Font License 1.1](fonts/LICENSE-vcr-hd-vector.txt). Select it in Settings → Font after Vector Waves. The default remains VCR OSD Mono.

## CRT Lab

[Open the image tuner](https://milika.github.io/TestUIs/crt/). Requires WebGL 2. Drop, paste or select a still image. F toggles fullscreen, O toggles the original file and C enables a draggable split with the unfiltered raster on the left. Esc exits fullscreen. On devices without the fullscreen API the preview fills the available page.

Copy settings into a message or send the downloaded JSON. Import accepts pasted text and files. Settings are remembered locally. The export records the active parameter values, image dimensions, processed raster, preview output and last fullscreen output. For visual matching use the same image and physical output resolution. No image bytes or filenames are in the settings.

The six WebGL passes and seven tube profiles come from [Zoki’s Lola Retro](https://github.com/zoran123456/lola-retro/blob/f18b4190d853ca2024430f0c57d03ef74c368bb6/web/lola-retro.html) under the [MIT license](docs/crt/LICENSE-lola.txt). This host adds a flat PoliView RGB profile, selectable raster height, corner radius and aspect-preserving still-image framing. Input defaults to a maximum of 540 lines, with Native capped at 1920 × 1080 for memory use. Preview rendering is capped at 8,294,400 pixels. Color phase and RF noise can evolve in time. Run `node tools/lola.cjs` for the preset and renderer wiring tests with a simulated WebGL context.

## Film Grain Lab

[Open the grain-only image tuner](https://milika.github.io/TestUIs/noise/). WebGL 2 runs [Matt DesLauriers’ glsl-film-grain](https://github.com/mattdesl/glsl-film-grain) 1.0.4 with glsl-noise 0.0.0. The grain function uses a distinct seeded XY sampling origin for each exposure, with shared helpers deduplicated across its two noise dependencies. The lab starts in motion on page load. Importing a frozen preset restores its still frame. See [grain license](docs/noise/LICENSE-grain.txt) and [noise license](docs/noise/LICENSE-noise.txt).

Load, drop or paste a photo. F toggles fullscreen, O shows the original, C enables the draggable comparison and P freezes the pattern. Motion → Frame rate defaults to 24 fps and offers 1, 8, 12, 18, 24, 30, 60, 90 and 120 fps. The display shows measured / selected fps. Actual speed depends on refresh rate and GPU performance. Output is limited to 8,294,400 pixels. Size uses output pixels. The five profiles are creative starting points. Freeze before exporting to share an exact grain frame. Copy settings or save JSON, then use Import to apply it to the current image. Settings include dimensions, seed, frame and optional sample ID. Personal image data and filenames remain local. Test with node tools/grain.cjs.

Examples are TMDB backdrops for visual comparison. Their specific disc transfers and processing histories are unverified. Images belong to their respective owners.

- [Aliens](https://image.tmdb.org/t/p/original/gXUdQLbo6eqaTby2cEjFQW1jyVV.jpg)
- [Terminator 2](https://image.tmdb.org/t/p/original/9XGsojvtszYM1tnh6gERmOa29De.jpg)
- [Predator](https://image.tmdb.org/t/p/original/bSzdLYOKjXZRycUey8lvQrDzDRB.jpg)
- [The Abyss](https://image.tmdb.org/t/p/original/zn7sZdHsKl0RasCRk7YLXV1HUTa.jpg)
- [True Lies](https://image.tmdb.org/t/p/original/pmsQRQ6EnFG8wA4Mja6UU7SEgPF.jpg)
- [Dune (2021)](https://image.tmdb.org/t/p/original/h3HsfV8Kn9Sz2QWUYYdP5ya23hx.jpg)
- [The Batman (2022)](https://image.tmdb.org/t/p/original/IYUD7rAIXzBM91TT3Z5fILUS7n.jpg)
- [Oppenheimer (2023)](https://image.tmdb.org/t/p/original/ycnO0cjsAROSGJKuMODgRtWsHQw.jpg)
- [Barbie (2023)](https://image.tmdb.org/t/p/original/iGdHtZBjpBkmSAgkvUeniIfI8ME.jpg)
