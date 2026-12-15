/** 4263 -> "4.3k" */
export function formatCount(n: number): string {
	return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n)
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC',
})

/** "2026-07-02T11:50:05.013Z" -> "Jul 2, 2026" */
export function formatDate(iso: string): string {
	return dateFormat.format(new Date(iso))
}
