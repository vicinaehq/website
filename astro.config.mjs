import cloudflare from '@astrojs/cloudflare'
import { cacheCloudflare } from '@astrojs/cloudflare/cache'
import svelte from '@astrojs/svelte'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
	site: 'https://vicinae.com',

	// URLs have no trailing slash: /open-data is built as open-data.html.
	trailingSlash: 'never',
	build: { format: 'file' },

	// Pages are static files unless they set `prerender = false`; those run in
	// a Cloudflare Worker (the extension pages and the install script).
	adapter: cloudflare({ imageService: 'passthrough' }),

	// Lets a page keep its response at Cloudflare's edge with `Astro.cache.set()`.
	cache: { provider: cacheCloudflare() },

	// Nothing is stored per visitor.
	session: false,

	integrations: [svelte()],

	redirects: {
		'/discord': { status: 302, destination: 'https://discord.com/invite/rP4ecD42p7' },
		'/docs': { status: 302, destination: 'https://docs.vicinae.com' },
	},

	prefetch: true,

	vite: {
		plugins: [tailwindcss()],
	},
})
