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
December afternoon, stitched into one closed panorama and then repainted as an
illustration. `src/lookout-scene.js` shows it on the inside of a cylinder behind
a ring of window frames, turning once every 84 seconds. Positions there are in
panorama pixels (6144 across, starting due south). `lookout-mask.webp` marks sky
(red) and water (green), so clouds drift behind the towers and only the water
moves. Rooftop steam is drawn in `src/lookout-sprites.js`. The mullion, sill,
heater grille and top rail are cut from a photo of the Lookout's own windows
(`lookout-post.webp`, `lookout-sill.webp`, `lookout-head.webp`).

Photo credit: Guilhem Vellut, "Vancouver Lookout @ Harbour Centre" (12 December
2011), CC BY 2.0, https://commons.wikimedia.org/wiki/Category:Views_from_the_Vancouver_Lookout
(https://creativecommons.org/licenses/by/2.0/). Stitched, relit and repainted.
Window frames: Wpcpey, "Vancouver Lookout Interior 2018", CC BY-SA 4.0,
https://commons.wikimedia.org/wiki/File:Vancouver_Lookout_Interior_2018.jpg
(https://creativecommons.org/licenses/by-sa/4.0/). Cropped, straightened and
colour-adjusted; those three cut-outs stay under CC BY-SA 4.0.
Keep these credits if the book is shared. The repainting was made with Stable
Diffusion, so small details of the city are invented.

Cittadella uses
a Three.js wooden chessboard and individually modelled chess pieces, with a
validated game replay (src/chess-game.js). Kozak uses a closer wall composition
with subtle steam. The page turn captures the live panorama and chess board
state so the illustration on the page matches the current scene.
