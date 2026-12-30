# From One Sky to Another

A private animated, full-screen digital storybook about December 28, 2026.
React, Vite and Three.js; static assets are bundled locally. No Skrynia
interfaces, backend, analytics, external fonts or runtime image requests.

## Development

```sh
npm ci
npm run dev
```

Vite serves on port 5173 by default and reloads source changes. Use the
on-screen arrows, chapter dots, keyboard arrows, Page Up/Down or touch
swipes to turn pages. Text can be hidden and motion can be disabled.
The operating system's reduced-motion setting is respected on load.

```sh
npm run build
npm run preview
```

The result is in `dist/`; asset paths are relative for future subdirectory
hosting. Nothing is deployed automatically.

## Artwork and memory

Full-screen, hand-painted storybook illustrations based on
location references, not photos taken during the date. The actual
Cittadella room reference was provided by Vitalik. Kozak's architecture
was referenced from https://vieamaggi.com/food/kozak-ukrainian-restaurant/;
and False Creek's skyline from https://photovancouver.com/photos/yaletown-and-the-cambie-bridge.
The food is an artistic reconstruction, and the precise moves
played during the date were not supplied. Cittadella replays a full legal 33-ply
game from the standard initial position (including castling and checkmate). No human characters appear. The last chapter
shows only abstract animated crimson ceiling light.

Each chapter has its own animated details. Turning a page pulls back into
a three-dimensional open book, lifts and bends the illustrated paper leaf,
and zooms into the next chapter. Reduced-motion mode skips the camera move.

The Lookout is a real 360-degree view: 19 photos taken from its deck on a clear
December afternoon, stitched into one closed panorama (`lookout-city-*.webp`,
mostly the photographs, with some colour from a Stable Diffusion repaint).
`src/lookout-scene.js` shows it beyond a 3D ring of leaning windows painted with
strips cut from the book's earlier Lookout drawing. The viewer stands inside the
glass and is carried once round every 110 seconds. Positions there are in
panorama pixels (6144 across, starting due south). `lookout-mask.webp` marks sky
(red) and water (green), so only the water moves. Rooftop steam is drawn in
`src/lookout-sprites.js`.

Photo credit: Guilhem Vellut, "Vancouver Lookout @ Harbour Centre" (12 December
2011), CC BY 2.0, https://commons.wikimedia.org/wiki/Category:Views_from_the_Vancouver_Lookout
(https://creativecommons.org/licenses/by/2.0/). Stitched, relit and repainted.
Keep this credit if the book is shared. Small details of the far hills are
repainted.

Cittadella has a playable Three.js chess set (src/chess-scene.js). The reader
plays gold against js-chess-engine (MIT, github.com/josefjadrny/js-chess-engine,
level 2) by clicking or dragging pieces; an idle board shows a suggested move as
a see-through piece, without words. The game is kept while other pages are read.
Kozak uses a closer wall composition
with subtle steam. The page turn captures the live panorama and chess board
state so the illustration on the page matches the current scene.

Cittadella now reconstructs the left-side seating nook from the date photos: peach plaid wingback, cane chair, fringed lamp, red crocheted tablecloth and a black folding chessboard with gold and silver pieces.

## Sound, words and page turns
There is no text on the pages, only round buttons. `src/music.js` handles sound:
the first page plays "Local Forecast - Elevator" by Kevin MacLeod
(incompetech.com, licensed CC BY 4.0, keep this credit) from
`public/music/`; Kozak and Kupla's "Lavender" stream from YouTube; the café is
silent; `src/sea.js` makes the seawall's quiet water. A page's sound begins
0.3 s after the turn ends and rises over 11 s, after the first click, tap or key.
The painted table under the turning book is
`public/scenes/desk.webp` (made with local Stable Diffusion).


## Online
Published by `.github/workflows/pages.yml` on every push to `main`:
https://ottojung.github.io/oneday/
