# C.E. Shanthosh · Through My Eyes

A responsive portfolio for creative production, cinematography, editing, motion design and CGI. Built with Next.js, React, TypeScript and Canvas.

![C.E. Shanthosh portfolio with the green iris and dark theme](docs/desktop.png)

[Mobile layout](docs/mobile.png) · [12-second identity study](public/creative-dna.mp4)

## Run locally

Use Node.js 26 and npm. The lockfile pins the dependencies. The repository includes the finished web assets and needs no API keys.

```sh
npm ci
npm run dev
```

Open [the local site](http://127.0.0.1:3000). On repeat visits, choose **Replay intro** in Work to see the opening again. Reduced motion and data saving disable the animation.

## Production build and tests

Stop the development server before building. Run these commands from the folder that contains `package.json`.

```sh
npm run typecheck
npm run build
npm run preview:export
npm test
```

The preview command generates `preview/index.html` and the files it needs. Open the HTML directly for an offline review. The browser tests require an installed Google Chrome and verify the production build and the offline version. They use a temporary local port and a simulated clipboard. An optional Edge check runs with `node tests/edge.mjs`.

To serve the production build locally, run `npm start` after `npm run build`.

## Edit the portfolio

| File | Purpose |
| --- | --- |
| `app/portfolio.tsx` | Navigation, opening controls, theme, sound, player and featured work |
| `app/page.tsx` | Expertise and biography |
| `app/hiring.tsx` | Role profiles and local enquiry drafts |
| `app/scene.tsx`, `app/optics.ts` | Projected helix, aperture, motion settings and poster fallback |
| `app/tokens.css`, `app/globals.css`, `app/adapt.css` | Palette, layout, responsive rules, accessibility and print styles |
| `public/` | Optimized images, SVG marks and the playable MP4 |
| `art/` | Source artwork and optional scripts for rebuilding the assets |

### Optional asset generation

- `node art/identity.mjs` regenerates the wordmarks, monograms, icons and compressed eye images.
- `node art/render.mjs` renders the silent identity study and poster. This uses Chrome and FFmpeg.
- `node art/share.mjs` captures the social preview with Chrome.

These commands replace the corresponding generated files. The normal build uses the assets already in this repository.

## Project status

This is a review build. The player shows a visual identity study. The five printable role profiles are drafts, and the enquiry form copies text locally without sending or storing it. Search indexing is disabled in `app/layout.tsx` and `next.config.ts`.

Before launch, add cleared portfolio work and a final showreel, confirm the biography and CVs, and connect the approved contact channel. The project has no automatic deployment or publishing workflow.
