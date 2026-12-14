// Searches, filters and sorts the list on /extensions, which the server
// renders in full with what this needs in each item's data attributes.

const list = document.querySelector<HTMLElement>('[data-extension-list]')

if (list) {
	const items = [...list.children] as Array<HTMLElement>
	const count = document.querySelector<HTMLElement>('[data-extension-count]')!
	const empty = document.querySelector<HTMLElement>('[data-extension-empty]')!
	const search = document.querySelector<HTMLInputElement>('[data-extension-search]')!
	const categoryButtons = document.querySelectorAll<HTMLElement>('[data-extension-category]')
	const sortButtons = document.querySelectorAll<HTMLElement>('[data-extension-sort]')

	const orders: Record<string, (a: HTMLElement, b: HTMLElement) => number> = {
		popular: (a, b) => Number(b.dataset.downloads) - Number(a.dataset.downloads),
		newest: (a, b) => b.dataset.created!.localeCompare(a.dataset.created!),
		name: (a, b) => a.dataset.title!.localeCompare(b.dataset.title!),
	}

	let category = ''

	function filter() {
		const words = search.value.trim().toLowerCase()
		let shown = 0
		for (const item of items) {
			const matches =
				(!words || item.dataset.search!.includes(words)) &&
				(!category || item.dataset.categories!.split('|').includes(category))
			item.hidden = !matches
			if (matches) shown++
		}
		count.textContent =
			shown === items.length
				? `${items.length} extensions`
				: `${shown} of ${items.length} extensions`
		empty.hidden = shown > 0
	}

	function press(buttons: NodeListOf<HTMLElement>, pressed: HTMLElement) {
		for (const button of buttons) button.setAttribute('aria-pressed', String(button === pressed))
	}

	search.addEventListener('input', filter)

	for (const button of categoryButtons) {
		button.addEventListener('click', () => {
			// Clicking the chosen category again goes back to "All".
			const next = button.dataset.extensionCategory!
			category = next === category ? '' : next
			press(categoryButtons, category ? button : categoryButtons[0])
			filter()
		})
	}

	for (const button of sortButtons) {
		button.addEventListener('click', () => {
			press(sortButtons, button)
			list.append(...items.sort(orders[button.dataset.extensionSort!]))
		})
	}

	// An icon that fails to load is replaced by the extension's initial.
	for (const image of list.querySelectorAll('img')) {
		const showInitial = () => {
			const item = image.closest('li')!
			for (const icon of item.querySelectorAll('img')) icon.remove()
			item.querySelector<HTMLElement>('span[hidden]')?.removeAttribute('hidden')
		}
		if (image.complete && image.naturalWidth === 0) showInitial()
		else image.addEventListener('error', showInitial)
	}

	// The browser may restore what was typed before a reload.
	if (search.value) filter()
}
