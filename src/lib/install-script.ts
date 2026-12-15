import type { APIRoute } from 'astro'
import { GITHUB_REPO } from './constants'

// Serves the install script of the latest release, so that
// `curl -fsSL https://vicinae.com/install | bash` installs a version whose
// release assets exist. Error statuses make `curl -f` stop before bash runs.

const text = { 'Content-Type': 'text/plain; charset=utf-8' }

// Read from the github.com redirect rather than api.github.com, which allows
// only 60 unauthenticated requests an hour.
async function latestReleaseTag(): Promise<string | null> {
	const res = await fetch(`https://github.com/${GITHUB_REPO}/releases/latest`, {
		redirect: 'manual',
	})
	const match = res.headers.get('location')?.match(/\/releases\/tag\/([^/?#]+)/)
	return match ? decodeURIComponent(match[1]) : null
}

export const GET: APIRoute = async ({ cache }) => {
	try {
		const tag = await latestReleaseTag()
		const res = tag
			? await fetch(
					`https://raw.githubusercontent.com/${GITHUB_REPO}/refs/tags/${tag}/scripts/install.sh`,
					{ headers: { 'User-Agent': 'Vicinae-Proxy/1.0' } },
				)
			: null

		if (!res?.ok) {
			console.error(`Install script not found (tag ${tag}, status ${res?.status})`)
			return new Response('Install script not found\n', { status: 404, headers: text })
		}

		// A new release is picked up within a minute.
		cache.set({ maxAge: 60 })
		return new Response(await res.text(), {
			headers: {
				...text,
				'Cache-Control': 'public, max-age=60',
				'X-Content-Type-Options': 'nosniff',
				'X-Frame-Options': 'DENY',
			},
		})
	} catch (error) {
		console.error('Error fetching install script:', error)
		return new Response('Internal server error\n', { status: 500, headers: text })
	}
}
