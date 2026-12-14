// Runs on every page: the theme toggle and the GitHub figures.

import { GITHUB_REPO, THEME_STORAGE_KEY } from '../lib/constants'
import { formatCount } from '../lib/format'

for (const button of document.querySelectorAll('[data-theme-toggle]')) {
	button.addEventListener('click', () => {
		const dark = document.documentElement.classList.toggle('dark')
		try {
			localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
		} catch {}
	})
}

// GitHub allows 60 anonymous API requests an hour per address, so a figure is
// kept for an hour instead of being fetched on every page view.
async function cached(key: string, load: () => Promise<number | null>): Promise<number | null> {
	const storageKey = `vicinae-${key}`
	try {
		const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
		if (stored && Date.now() - stored.at < 3_600_000) return stored.value
	} catch {}

	const value = await load().catch(() => null)
	if (value !== null) {
		try {
			localStorage.setItem(storageKey, JSON.stringify({ value, at: Date.now() }))
		} catch {}
	}
	return value
}

const api = `https://api.github.com/repos/${GITHUB_REPO}`

const starLabels = document.querySelectorAll('[data-github-stars]')
if (starLabels.length > 0) {
	cached('stars', async () => {
		const repo = await (await fetch(api)).json()
		return typeof repo.stargazers_count === 'number' ? repo.stargazers_count : null
	}).then((stars) => {
		if (stars === null) return
		for (const label of starLabels) label.textContent = ` · ${formatCount(stars)} stars`
	})
}

const contributorLabels = document.querySelectorAll('[data-contributors]')
if (contributorLabels.length > 0) {
	cached('contributors', async () => {
		// With one contributor per page, the last page's number is the total.
		const res = await fetch(`${api}/contributors?per_page=1&anon=true`)
		const last = res.headers.get('link')?.match(/page=(\d+)>; rel="last"/)
		return last ? Number(last[1]) : null
	}).then((count) => {
		if (count === null) return
		for (const label of contributorLabels) label.textContent = `${count} contributors`
	})
}
