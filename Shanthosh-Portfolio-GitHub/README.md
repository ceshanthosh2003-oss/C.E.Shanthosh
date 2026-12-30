# Through my eyes

[Visit C.E. Shanthosh’s portfolio](https://ceshanthosh.vercel.app/)

The application lives in the `Shanthosh-Portfolio-GitHub` directory of the repository. This is also the Vercel project root.

## Explore

- The eye follows a pointer or briefly responds to a tap. Pause motion, switch themes or replay the introduction from Work. Reduced motion uses a still image.
- [Into Focus](https://ceshanthosh.vercel.app/work/dna) is a silent identity study. The player loads on demand.
- [Through my eyes](https://ceshanthosh.vercel.app/work/iris) has a rotatable iris. Select Wireframe, Clay or Lighting and use the slider to compare with the finished render. The arrow keys rotate the focused model and Home resets it.
- **Ask Shanthosh** searches the project catalogue and role profiles locally. Hiring connects five disciplines to printable profiles. Brief prepares an editable enquiry. Lab offers example production workflows.
- The contact form copies a draft when delivery is unavailable. It makes no claim of successful delivery without confirmation from the server.

Work has four empty landscape frames and six portrait frames. The optional film library runs on localhost only via Start-preview.ps1. Its files stay outside source control. Production always disables the studio and its upload API.

## Development

Use Node.js 26 and npm in this directory.

```sh
npm ci
npm run dev
```

Open [the development server](http://127.0.0.1:3000). Stop development before a production check.

```sh
npm run build
npm run preview:export
npm test
npm start
```

The tests use an installed Chrome through Playwright Core, a temporary local server and simulated mail providers. Run them with the optional configuration unset. The offline preview opens from `preview/index.html` with its adjacent assets.

## Maintenance

- Update the public catalogue in `app/projects.json`, the role profiles in `app/roles.json` and the corresponding media mapping in `app/catalogue.ts`.
- The hero controller lives in `app/scene.tsx`. The 3D shader in `app/eye-rig.ts` also powers the comparison viewer. Colours, type and responsive styles are under `app/*.css`.
- The local guide uses no model service and does not store conversation history. The optional `?metrics=1` flag records browser performance marks for selected actions without capturing user text.
- [.env.example](.env.example) lists optional configuration names. Configure delivery only on the server with a verified sender, recipient, Resend and Turnstile. Keep secrets out of repository files and public settings.
- The existing noindex setting remains in place. Review both `app/layout.tsx` and `next.config.ts` before enabling search indexing.
