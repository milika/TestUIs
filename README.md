# TestUIs

PoliView TV interface experiments. Open [Cinematic v11](docs/index.html) locally in a desktop browser. All artwork, fonts and sample data are embedded. The player simulates playback. It does not connect to a media server.

![Cinematic episode browser](previews/cinema.png)

## Controls

| Key | Action |
| --- | --- |
| Up / Down | Move through menu items and the expanded path |
| Enter | Open, play, pause or confirm |
| Escape / Backspace | Return one level |
| 01–12 | Activate a numbered item |
| Home / End | Jump to the root or Go Back |
| Left / Right | Go back or open the selection. During playback, seek ten seconds backward or forward. |
| F | Toggle fullscreen |
| F2 | Settings, including font selection and local OTF/TTF loading |

## Files

- [Archive](archive/) holds the standalone HTML versions through v9, including the intermediate v7 build.
- [Concepts](concepts/) holds the nine original generated images, including the background and scene sheet.
- [Previews](previews/) contains browser and canvas test renders.
- [Tools](tools/) contains the v9 and responsive v11 generators and a browser smoke test.

## GitHub Pages

Publish only the `docs` directory from the default branch. It contains the Cinematic v11 standalone page and a .nojekyll marker. The site and all its embedded resources are public when published. Keep the repository private.

Font attribution and terms are embedded in the HTML. The sample artwork and fonts are for prototype evaluation. Review the font terms before distributing a product.

Run `python tools/responsive.py` from the repository root to regenerate the Pages file from the archived v9 page. For a quick test with Python Playwright installed, run `python tools/smoke.py`. Set `CHROME_BIN` to use a specific Chromium executable.

The earlier build steps are preserved in `tools/history` and use files from `fonts`. The standalone HTML files need no build step.

On narrow screens and touch devices, a separate control bar sits below the canvas. Hold Up or Down to scroll. Left goes back and Right opens the selection. During playback the arrows become ten-second seek controls. The artwork fills the available space with proportional cropping.

For a browser-free layout test, install @napi-rs/canvas and run `node tools/layout.cjs` from the repository root.
