# PoliView TV · custom renderer guide

Build the media browser in your existing UI framework. Start with **1920 × 1080**, Standard layout, four columns, and a 16:9 image in each tile. Three complete rows fit at this size. Use one focus model for the tree and gallery. Playback is a host action.

![Home reference at 1920 by 1080](reference/01-home.png)

## Start here

1. Register [VCR OSD Mono 1.001](assets/VCR_OSD_MONO_1.001.ttf) at regular weight 400. Use this one face throughout. Keep [the font attribution](assets/LICENSE-vcr-osd-mono.txt) with the font.
2. Load [home.json](fixtures/home.json) and [home.png](fixtures/home.png). The PNG contains twelve clean 320 × 180 stills in row-major order. For each item, sample the source rectangle `atlasRect` and draw it into `imageRect`. Both use [left, top, width, height] in pixels. Draw the labels, marks and progress separately. No network access is required.
3. Freeze the clock at 19:39, select Continue Watching, and compare the result with [01-home.png](reference/01-home.png) at native size. The fixture contains the first screen of a 36-item example. Use the host library for subsequent items.
4. Implement the focus transitions and check the remaining captures below. Use stable IDs for media, groups and cursor positions. Placeholders, timestamps, show names, channels and counts in the screenshots are example data.

## Reference geometry

Coordinates are physical pixels with the origin at the top left. Rectangles describe border centerlines. Keep subpixel coordinates until rasterization. Round each absolute edge independently to avoid cumulative drift.

| Element | Left | Top | Width | Height |
|---|---:|---:|---:|---:|
| Canvas | 0 | 0 | 1920 | 1080 |
| [PoliView logo](assets/poliview.svg) | 24 | 24 | 28.74 | 48 |
| Header rule | 24 | 96 | 1872 | 2.67 stroke |
| Navigation pane | 24 | 120 | 498.96 | 936 |
| Content pane | 546.96 | 120 | 1349.04 | 936 |
| First selected root label | 70.67 | 144 | 428.29 | 52 |
| First still | 570.96 | 219.2 | 307.26 | 172.834 |
| Caption under each still | same as still | image bottom | 307.26 | 68 |

**Header.** Center the logo, POLIVIEW, context and clock vertically at y = 48. POLIVIEW begins at x = 76.74. Start the context at x = 306.07 with two slashes and two spaces. Right-align local 24-hour HH:MM at x = 1896. Use HOME for the root, the open group for a list, or the last two folder names separated by a slash for a deeper path. Keep the complete ancestry in the tree.

**Content heading.** Its centerline is y = 169.6. Start at x = 570.96 and align the count to x = 1872. Show the root section name and total in preview. Inside a group, show the focused item's full title and one-based position / total. Exclude Load More from the count. Leave a 24 px gap before the counter. Use the marquee rule for overflow.

**Grid.** Column origins are 570.96, 902.22, 1233.48 and 1564.74. Row origins are 219.2, 484.034 and 748.867. The horizontal pitch is 331.26 and the vertical pitch is 264.834. Reserve both caption lines even when the label uses one. Leave the remaining space below the final row empty.

## Color and type

| Color | Use |
|---|---|
| `#181212` | Background, selected tree text, outlines, lower image fade |
| `#FFBF00` | Default ink, pane borders, headings, captions, remaining siblings, source marks and metadata |
| `#FFFF30` | Focus fill and frame, expanded ancestry, active stem, progress, counter emphasis and brand text |
| `#D36123` | Header rule and context, inactive branches, unselected connectors, progress track, folder borders and scrollbar track |

The clock itself is amber. Use amber for unspecified foreground colors. Artwork remains full color. Use square corners and flat fills. Pane outlines are 3.33 px wide. Use the SVG colors as supplied.

| Text role | Size in px at 1080p |
|---|---:|
| Brand and clock | 40 |
| Header context | 34.67 |
| Tree label | 38.67 |
| Content heading / count | 42.67 / 33.33 |
| Show or channel on image | 33.80 |
| Episode number or duration | 32.43 |
| Two-line caption | 32 |
| Folder and setting values | 34.67 |

Use em sizes, zero extra tracking and natural glyph advances. Center the ink vertically. With positive ascent and descent from actual glyph bounds, baseline = centerY + (ascent − descent) / 2. Keep UI labels uppercase and media captions in source case.

## Drawing a media tile

![Focused item and matching tree row](reference/02-focused.png)

- Crop to cover the still rectangle without stretching. Place [Jellyfin](assets/jellyfin.svg) or [YouTube](assets/youtube.svg) at the upper left, 12 px from both edges. Fit the logo into a 42.67 px square for Jellyfin or a 61.87 × 42.67 px box for YouTube. Both SVGs include outlines. Both parts of Jellyfin are amber.
- Right-align E13 or 12m at 12 px from the right, vertically centered 33.33 px below the top. Prefer episode number when present. Draw a dark rounded stroke 18% of the font size before the amber fill. Keep the image visible around the glyphs and logos.
- In Continue Watching and Recommended, put the show and season or channel name over the image. Other video lists also show the channel when available. Fade from transparent at 52% of image height to the background at the bottom. Center the overlay horizontally within 12 px insets. Its ink center sits 26.95 px above the image bottom.
- Draw the resume track along the bottom edge, 5.33 px tall. Fill the fraction elapsed in yellow. Clamp to [0,1] and omit the track for absent or zero progress.
- Draw up to two left-aligned caption lines. Their centers are 24.64 and 56.64 px below the image. Break at the last fitting space, or at a glyph boundary for long tokens. Apply overflow behavior to the remaining second line.
- Outline the selected image with an 8 px yellow stroke centered on a rectangle expanded by 2.67 px on each edge. Leave its caption outside the frame. The hit target includes both image and caption.

**Overflow.** Measure actual text width. Preserve character proportions. Append an ellipsis to an unfocused label that overflows. On focus, clip to the label region and scroll the complete string at 60 px/s at 1080p, pausing 450 ms at each end, then reverse. Travel exactly the width of the overflow. Restore the image and fade beneath moving overlay text each frame. Reset the offset on focus change. Apply this to the tree, image title, second caption line and heading independently.

## Tree and navigation

Root order is Continue Watching, Recommended, Shows, Movies, YT Shorts, YT Subscriptions, YT Playlists, Settings. Recommended mixes both providers. On a fresh launch, highlight Continue Watching without opening it. Show its child previews without a tile frame.

| Input | Browsing behavior |
|---|---|
| Up / Down | Move one sibling backward / forward in list order. Default to wrapping. A row of four takes four presses to traverse. |
| Right / OK / Enter | Enter a folder at its remembered child or first child. Activate a setting, load another page or dispatch the focused video to the host. |
| Left / Back | Close the current level and select its parent. At root return to Continue Watching, then allow the host to handle Back. Hold 800 ms to return home. |
| Digits | Select a one-based sibling index. Commit after 750 ms or once no longer valid as a prefix. OK confirms a pending number. |
| Pointer | One click on a tile selects it. Double-click or double-tap within 400 ms activates it. Click a tree folder to open it or close its expanded branch. |
| Held Up / Down | First repeat after 420 ms. Repeat every 160 ms, then 95 ms after 900 ms and 55 ms after 1900 ms. Stop on release or focus loss. |

Keep only the ancestors of the cursor expanded. At root the right pane previews children. Below root it shows siblings of the cursor, with the matching tile selected. Moving onto a season selects the season folder. Only entering that folder reveals its episodes. Keep a separate last child, grid scroll row and tree slot for each folder. Restoring focus must leave playback stopped.

The tree starts at (48,144). Use a 52 px row pitch, 24 px indent per depth and another 24 px before the label. Inset text 5.33 px inside the label. Use [branch.svg](assets/branch.svg) at 17.33 × 24 px, pointing right when closed and rotated 90° clockwise when open. Reserve the right edge for a progress or watched dot of radius 5.33 px. On the yellow selection bar use the background color for text and dot. Never remove the dot on focus.

Draw a vertical stem through leaf siblings and a horizontal elbow to each label. Light only the stem from the first visible leaf through the focused row and the elbow of that row. Keep earlier elbows and the remaining stem orange. Avoid adding extra illuminated lines beside the folder arrows.

**Scrolling.** The tree fits 17 rows including pinned ancestors. Keep the selected row in the middle 20–80% band when content allows. Pin the ancestor chain above the first visible child. Clamp at either end. The gallery scrolls independently by the minimum whole-row displacement needed to reveal focus. For a zero-based index use the following logic.

```text
row = floor(index / columns)
maxFirst = max(0, ceil(itemCount / columns) - visibleRows)
first = clamp(previousFirst, 0, maxFirst)
if row < first: first = row
if row >= first + visibleRows: first = row - visibleRows + 1
```

Draw one thin scrollbar inside each pane only when it overflows. Center it 12 px from the right border. The tree track spans the inner tree height and the grid track begins at the first image. Use a 2.67 px orange track and 4 px yellow thumb. Thumb length is the larger of 24 px and track length × visible / total. Offset it by the scroll fraction of the remaining track. Exclude pinned rows from the scrolling capacity.

## Screen checks

| Reference | Check |
|---|---|
| [03 · Shows](reference/03-shows.png) | Enter Shows. Cover images represent series and the first series is selected. |
| [04 · Seasons](reference/04-seasons.png) | Enter NCIS 2003. Season 16 and Season 24 remain peers. Each [folder](assets/folder.svg) is centered at 42% of image height with width 60% of image height. Show episode counts below and use spare space for the series still and synopsis. |
| [05 · Episodes](reference/05-episodes.png) | Enter Season 16, then move to episode 06. Row two, column two has the focus frame. The tree marks the same episode. |
| [06 · Scrolled list](reference/06-scroll.png) | Move to episode 24. Ancestors remain visible. The gallery shows episodes 13–24. Back returns to the season tiles. |
| [07 · Load More](reference/07-load-more.png) | Continue Watching and Recommended end with Load More while more data exists. Append the next batch before that action and select its first new item. The demo uses batches of 24. |
| [08 · Settings](reference/08-settings.png) | Keep live resolution information visible above the controls in preview and while navigating. Include Layout, Wrap List and Reset Defaults. Use the bundled typeface throughout. |

![Pinned ancestors and gallery at the end of a season](reference/06-scroll.png)

## Scaling and settings

Use the drawable canvas after subtracting system insets and any external touch bar. At the reference resolution the canvas is 1920 × 1080 and the content pane is 1349 × 936. Show both in physical pixels. The scale percentage is 100 × min(W / 1920, H / 1080). The aspect percentage is 100 × (W / H) / (16 / 9). Recompute on resize.

For a TV canvas let g = W / 80. Use g for margins, inter-pane gap, pane padding and tile gaps. Scale fixed reference dimensions by W / 1920. Set pane bottom to H − g and tree width to 0.27 × (W − 3g). The gallery takes the remaining width. In Standard at 16:9, keep four columns across resolutions.

| Layout | Columns at 16:9 | Type and tree pitch multiplier |
|---|---:|---:|
| Ultra Compact | 6 | 0.72 |
| Compact | 5 | 0.86 |
| Standard | 4 | 1.00 |
| Large | 3 | 1.16 |

For other TV aspects, multiply the base column count by (W / H) / (16 / 9), round and keep at least two. Recompute the first image Y from pane top + 2g + 1.2 × heading size. Use 16:9 stills and count only complete rows. On narrow phone screens use one column, a 41% tree split and a touch strip below the canvas with Back, Left, Up, OK, Down, Right.

```text
tileWidth = (paneWidth - 2*g - (columns-1)*g) / columns
imageHeight = tileWidth * 9 / 16
captionSize = min(32 * widthScale * typeMultiplier, tileWidth / 9.5)
captionHeight = ceil(2.12 * captionSize / widthScale) * widthScale
pitch = imageHeight + captionHeight + g
visibleRows = max(1, floor((paneBottom - gridTop) / pitch))
```

Here widthScale = W / 1920. If one full row cannot fit, reduce the image height for that exceptional case. Save layout, wrap, progress, selection and scroll positions across launches. Default to Standard and wrapping enabled.

## Asset notes

The captures use the V2 canvas renderer with a fixed clock. The Settings capture is scoped to this implementation. The fixture atlas is for visual checks. Use provider images and metadata in the application. Episode metadata comes from [TVmaze](https://www.tvmaze.com/api) under [CC BY-SA](https://creativecommons.org/licenses/by-sa/4.0/). The fixture lists episode and still URLs where available. Stills belong to their respective owners.
