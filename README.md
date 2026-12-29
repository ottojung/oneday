# From One Sky to Another

A private, local-first animated pop-up book about December 28, 2026.
Built with React, Vite and Three.js. No server, databases, Skrynia APIs,
analytics, external fonts or remotely hosted assets.

## Development

```sh
npm ci
npm run dev
```

Use the displayed local URL. The app supports keyboard arrows, Home/End,
page buttons and touch swipes. Ambient animation can be paused; the system
reduced-motion preference is respected.

```sh
npm run build
npm run preview
```

The static build is in `dist/`. Vite uses relative asset paths, so the
build can later be served under a GitHub Pages subdirectory. Nothing is
deployed by this repository.

## Scenes

The book contains five handcrafted stylized 3D spreads: Vancouver Lookout,
Kozak, Caffè Cittadella (after dark, based on the supplied interior
reference), the south shore of False Creek at night, and a crimson
animated ceiling projection. The room and the waterfront artwork are
intentionally not depicted. The character clothing and restaurant plates
are artistic placeholders, not claims about exact appearance or orders.
