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
The food and chess positions are illustrative; the specific dishes and
moves were not supplied. No human characters appear. The last chapter
shows only abstract animated crimson ceiling light.

Each chapter has its own animated details. Turning a page pulls back into
a three-dimensional open book, lifts and bends the illustrated paper leaf,
and zooms into the next chapter. Reduced-motion mode skips the camera move.
