# Vicinae website

The site at [vicinae.com](https://vicinae.com): the landing page, the extension
store, the open data page and the install script. Built with
[Astro](https://astro.build) and [Svelte](https://svelte.dev), hosted on
Cloudflare Workers.

## Commands

```bash
npm install
npm run dev      # development server on http://localhost:4321
npm run preview  # production build, served locally by the Workers runtime
npm run check    # type check
npm run lint     # Biome
npm run deploy   # build and deploy (needs `npx cf auth login` once)
```

## Pages

| Path | Source | Rendered |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | at build time |
| `/extensions` | `src/pages/extensions/index.astro` | on request, cached 5 minutes |
| `/extensions/<author>/<name>` | `src/pages/extensions/[author]/[name].astro` | on request, cached 5 minutes |
| `/open-data` | `src/pages/open-data.astro`, `src/components/OpenData.svelte` | at build time; the chart loads its data in the browser |
| `/install`, `/install.sh` | `src/lib/install-script.ts` | on request, cached 1 minute |
| `/discord`, `/docs` | redirects in `astro.config.mjs` | |

The extension pages read `api.vicinae.com/v1/store/list`, and the chart reads
`api.vicinae.com/v1/telemetry/analytics`. The install script is the
`scripts/install.sh` of the latest Vicinae release.

Screenshots on the landing page are in `public/images`. The ones under
`frames/` are window captures, 1156×720, saved as WebP.

## Hosting

`cloudflare.config.ts` names the Worker. The domain is attached to the Worker
in the Cloudflare dashboard, or with `domains` in that file.
