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
the Lookout from https://vancouverattractions.com/listings/vancouver-lookout;
and False Creek's skyline from https://photovancouver.com/photos/yaletown-and-the-cambie-bridge.
The panorama and food are artistic reconstructions, and the precise moves
played during the date were not supplied. Cittadella replays a full legal 33-ply
game from the standard initial position (including castling and checkmate). No human characters appear. The last chapter
shows only abstract animated crimson ceiling light.

Each chapter has its own animated details. Turning a page pulls back into
a three-dimensional open book, lifts and bends the illustrated paper leaf,
and zooms into the next chapter. Reduced-motion mode skips the camera move.

The Lookout is an actual continuously rotating 360-degree cylindrical
projection behind a modelled observation-deck window ring. Cittadella uses
a Three.js wooden chessboard and individually modelled chess pieces, with a
validated game replay (src/chess-game.js). Kozak uses a closer wall composition
with subtle steam. The page turn captures the live panorama and chess board
state so the illustration on the page matches the current scene.
