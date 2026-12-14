<script lang="ts">
	import { API_URL } from '../lib/constants'

	// The chart on /open-data. Its state lives in the URL, so a view can be
	// shared as a link. Rendered in the browser only: the data is fetched there.

	type Granularity = 'daily' | 'weekly'

	type Period = { period: string; activeUsers: number } & {
		[dimension: string]: Record<string, number> | undefined
	}

	interface Series {
		name: string
		color: string
		values: Array<number>
	}

	/** `filter` is the API parameter that narrows the data to one value of the dimension. */
	const BREAKDOWNS = [
		{ key: 'activeUsers', label: 'Active users', title: 'Active users' },
		{ key: 'productIds', label: 'Distribution', title: 'Active users by distribution' },
		{ key: 'desktops', label: 'Desktop', title: 'Active users by desktop', filter: 'desktop' },
		{
			key: 'architectures',
			label: 'Architecture',
			title: 'Active users by architecture',
			filter: 'arch',
		},
		{
			key: 'displayProtocols',
			label: 'Display server',
			title: 'Active users by display server',
			filter: 'display',
		},
		{
			key: 'chassisTypes',
			label: 'Form factor',
			title: 'Active users by form factor',
			filter: 'chassis',
		},
		{
			key: 'versions',
			label: 'Vicinae version',
			title: 'Active users by Vicinae version',
			filter: 'version',
		},
		{
			key: 'buildProvenances',
			label: 'Provenance',
			title: 'Active users by provenance',
			filter: 'build',
		},
		{ key: 'locales', label: 'Locale', title: 'Active users by locale', filter: 'locale' },
		{
			key: 'screenBuckets',
			label: 'Resolution',
			title: 'Active users by resolution',
			filter: 'screen',
		},
	]

	const FILTERS = BREAKDOWNS.filter((breakdown) => breakdown.filter)

	const RANGES = [
		{ label: '14 days', days: 14 },
		{ label: '30 days', days: 30 },
		{ label: '90 days', days: 90 },
		{ label: '180 days', days: 180 },
		{ label: 'All', days: 9999 },
	]

	/** The chart draws this many values of a dimension; the rest are summed as "Other". */
	const MAX_SERIES = 7
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

	// --- State, kept in the URL -------------------------------------------------

	let search = $state(location.search)
	const params = $derived(new URLSearchParams(search))

	function update(changes: Record<string, string | null>) {
		const next = new URLSearchParams(search)
		for (const [key, value] of Object.entries(changes)) {
			if (value) next.set(key, value)
			else next.delete(key)
		}
		const query = next.toString()
		search = query ? `?${query}` : ''
		history.replaceState(null, '', `${location.pathname}${search}`)
		hovered = null
	}

	const granularity = $derived<Granularity>(
		params.get('granularity') === 'weekly' ? 'weekly' : 'daily',
	)
	const days = $derived(Number.parseInt(params.get('periods') ?? '', 10) || 30)
	const since = $derived(params.get('since') ?? '')
	const until = $derived(params.get('until') ?? '')
	const customRange = $derived(Boolean(since || until))
	const breakdown = $derived(
		BREAKDOWNS.find((item) => item.key === params.get('breakdown')) ?? BREAKDOWNS[0],
	)
	const isTotal = $derived(breakdown.key === 'activeUsers')
	const asShare = $derived(!isTotal && params.get('normalized') === 'true')
	const activeFilters = $derived(
		FILTERS.flatMap((item) => {
			const value = params.get(item.filter!)
			return value ? [{ param: item.filter!, label: item.label, value }] : []
		}),
	)

	// --- Data -------------------------------------------------------------------

	const apiQuery = $derived.by(() => {
		// `periods` counts back from today and `since`/`until` narrow that window,
		// so a custom range asks for the longest window.
		const periods = customRange
			? 9999
			: granularity === 'weekly' && days < 9999
				? Math.ceil(days / 7)
				: days
		const query = new URLSearchParams({ granularity, periods: String(periods) })
		if (since) query.set('since', since)
		if (until) query.set('until', until)
		for (const filter of activeFilters) query.set(filter.param, filter.value)
		return query.toString()
	})

	let data = $state<Array<Period> | null>(null)
	let loading = $state(true)
	let error = $state<string | null>(null)

	const parse = (period: string) => new Date(`${period}T00:00:00`)

	/** The current day or week is still being counted, so it is left out. */
	function withoutIncomplete(periods: Array<Period>, unit: Granularity): Array<Period> {
		const sorted = [...periods].sort((a, b) => a.period.localeCompare(b.period))
		const last = sorted.at(-1)
		if (!last) return sorted
		const age = Date.now() - parse(last.period).getTime()
		const length = (unit === 'daily' ? 1 : 7) * 24 * 60 * 60 * 1000
		return age < length ? sorted.slice(0, -1) : sorted
	}

	$effect(() => {
		const query = apiQuery
		const unit = granularity
		const controller = new AbortController()
		loading = true
		error = null

		fetch(`${API_URL}/v1/telemetry/analytics?${query}`, { signal: controller.signal })
			.then((res) => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`)
				return res.json()
			})
			.then((json: { data: Array<Period> }) => {
				data = withoutIncomplete(json.data, unit)
				loading = false
			})
			.catch((reason) => {
				if (reason.name === 'AbortError') return
				error = reason.message
				loading = false
			})

		return () => controller.abort()
	})

	// --- Chart ------------------------------------------------------------------

	const periods = $derived(data ?? [])
	const count = $derived(periods.length)

	/** Every value of the dimension with its total, largest first. */
	const totals = $derived.by(() => {
		if (isTotal) return []
		const sums = new Map<string, number>()
		for (const period of periods) {
			for (const [name, users] of Object.entries(period[breakdown.key] ?? {})) {
				sums.set(name, (sums.get(name) ?? 0) + users)
			}
		}
		return [...sums].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)
	})
	const grandTotal = $derived(totals.reduce((sum, item) => sum + item.total, 0))

	const series = $derived.by((): Array<Series> => {
		if (isTotal) {
			return [
				{
					name: 'active users',
					color: 'var(--color-series-1)',
					values: periods.map((period) => period.activeUsers),
				},
			]
		}

		const top = totals.slice(0, MAX_SERIES).map((item) => item.name)
		const lines: Array<Series> = top.map((name, index) => ({
			name,
			color: `var(--color-series-${index + 1})`,
			values: periods.map((period) => period[breakdown.key]?.[name] ?? 0),
		}))
		const sums = periods.map((period) =>
			Object.values(period[breakdown.key] ?? {}).reduce((sum, users) => sum + users, 0),
		)
		if (totals.length > MAX_SERIES) {
			lines.push({
				name: 'Other',
				color: 'var(--color-series-other)',
				values: sums.map((sum, index) => sum - lines.reduce((s, line) => s + line.values[index], 0)),
			})
		}
		if (!asShare) return lines
		return lines.map((line) => ({
			...line,
			values: line.values.map((value, index) => (sums[index] ? (value / sums[index]) * 100 : 0)),
		}))
	})

	/** The top of the scale and the distance between gridlines: round numbers. */
	const scale = $derived.by(() => {
		const max = Math.max(1, ...series.flatMap((line) => line.values))
		const rough = max / 4
		const magnitude = 10 ** Math.floor(Math.log10(rough))
		const fraction = rough / magnitude
		const step =
			(fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10) *
			magnitude
		return { step, top: Math.ceil(max / step) * step }
	})

	// Positions are percentages of the plot, so the chart follows its width.
	const x = (index: number) => (count > 1 ? (index / (count - 1)) * 100 : 50)
	const y = (value: number) => 100 - (value / scale.top) * 100
	const path = (values: Array<number>) =>
		values
			.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(2)} ${y(value).toFixed(2)}`)
			.join('')

	const yTicks = $derived.by(() => {
		const ticks = []
		for (let value = 0; value <= scale.top + scale.step / 2; value += scale.step) {
			ticks.push({ value, label: asShare ? `${value}%` : compact(value) })
		}
		return ticks
	})

	// One date label per 90 pixels of plot, six at most.
	let plotWidth = $state(0)

	const xTicks = $derived.by(() => {
		const fitting = plotWidth ? Math.max(2, Math.floor(plotWidth / 90)) : 6
		const slots = Math.min(count, fitting, 6)
		return Array.from({ length: slots }, (_, slot) => {
			const index = slots > 1 ? Math.round((slot * (count - 1)) / (slots - 1)) : 0
			return { index, first: slot === 0, last: slot === slots - 1 && slots > 1 }
		})
	})

	// --- Labels -----------------------------------------------------------------

	function day(period: string, withYear = false): string {
		const [year, month, date] = period.split('-').map(Number)
		return `${MONTHS[month - 1]} ${date}${withYear ? `, ${year}` : ''}`
	}

	const number = (value: number) => Math.round(value).toLocaleString('en-US')
	const compact = (value: number) =>
		value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(value)
	const percent = (value: number) => `${value < 1 ? value.toFixed(2) : value.toFixed(1)}%`
	const reading = (value: number) => (asShare ? `${value.toFixed(1)}%` : number(value))

	const first = $derived(periods[0]?.period ?? '')
	const last = $derived(periods.at(-1)?.period ?? '')
	const subtitle = $derived(
		count > 0
			? `${granularity === 'daily' ? 'Daily' : 'Weekly'} · ${day(first)} – ${day(last, true)}`
			: '',
	)

	// --- Table ------------------------------------------------------------------

	let showAll = $state(false)

	const rows = $derived.by(() => {
		const colorOf = (index: number) =>
			index < MAX_SERIES ? `var(--color-series-${index + 1})` : 'var(--color-series-other)'
		const row = (name: string, total: number, color: string, canFilter: boolean) => ({
			name,
			color,
			canFilter,
			average: count ? number(total / count) : '0',
			share: percent(grandTotal ? (total / grandTotal) * 100 : 0),
		})

		const canFilter = Boolean(breakdown.filter)
		const listed = showAll ? totals : totals.slice(0, MAX_SERIES)
		const result = listed.map((item, index) => row(item.name, item.total, colorOf(index), canFilter))
		if (!showAll && totals.length > MAX_SERIES) {
			const rest = totals.slice(MAX_SERIES).reduce((sum, item) => sum + item.total, 0)
			result.push(row('Other', rest, 'var(--color-series-other)', false))
		}
		return result
	})

	function toggleFilter(value: string) {
		const param = breakdown.filter
		if (param) update({ [param]: params.get(param) === value ? null : value })
	}

	// --- Hover ------------------------------------------------------------------

	let hovered = $state<number | null>(null)
	const hover = $derived(hovered === null || count === 0 ? null : Math.min(hovered, count - 1))

	function onPointerMove(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
		const fraction = box.width ? (event.clientX - box.left) / box.width : 0
		hovered = Math.max(0, Math.min(count - 1, Math.round(fraction * (count - 1))))
	}

	// --- Copy link --------------------------------------------------------------

	let copied = $state(false)

	function copyLink() {
		navigator.clipboard?.writeText(location.href).catch(() => {})
		copied = true
		setTimeout(() => {
			copied = false
		}, 1200)
	}

	const dateInput =
		'min-h-11 rounded-[10px] border border-line bg-surface px-2.5 text-sm text-ink scheme-light dark:scheme-dark'
	const key = 'h-0.5 flex-none'
</script>

<div class="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
	<div
		class="segmented max-sm:w-full max-sm:[&_button]:flex-1 max-sm:[&_button]:px-1"
		role="group"
		aria-label="Range"
	>
		{#each RANGES as range (range.days)}
			<button
				type="button"
				aria-pressed={!customRange && days === range.days}
				onclick={() => update({ periods: String(range.days), since: null, until: null })}
			>
				{range.label}
			</button>
		{/each}
	</div>
	<label class="flex items-center gap-2 text-sm text-muted">
		From
		<input
			type="date"
			class={dateInput}
			value={since || first}
			onchange={(event) => update({ since: event.currentTarget.value || null })}
		/>
	</label>
	<label class="flex items-center gap-2 text-sm text-muted">
		To
		<input
			type="date"
			class={dateInput}
			value={until || last}
			onchange={(event) => update({ until: event.currentTarget.value || null })}
		/>
	</label>
	<div class="segmented" role="group" aria-label="Granularity">
		<button type="button" aria-pressed={granularity === 'daily'} onclick={() => update({ granularity: null })}>
			Daily
		</button>
		<button
			type="button"
			aria-pressed={granularity === 'weekly'}
			onclick={() => update({ granularity: 'weekly' })}
		>
			Weekly
		</button>
	</div>
</div>

<div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Breakdown">
	{#each BREAKDOWNS as item (item.key)}
		<button
			type="button"
			class="pill"
			aria-pressed={breakdown.key === item.key}
			onclick={() => {
				showAll = false
				update({ breakdown: item.key === 'activeUsers' ? null : item.key })
			}}
		>
			{item.label}
		</button>
	{/each}
</div>

{#if activeFilters.length > 0}
	<div class="mt-3 flex flex-wrap items-center gap-2 text-sm">
		<span class="text-muted">Filtered by</span>
		{#each activeFilters as filter (filter.param)}
			<button
				type="button"
				class="flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-ink"
				aria-label="Remove filter {filter.label}: {filter.value}"
				onclick={() => update({ [filter.param]: null })}
			>
				<span class="text-muted">{filter.label}:</span>
				{filter.value}
				<svg viewBox="0 0 16 16" aria-hidden="true" class="size-3 text-muted">
					<path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
				</svg>
			</button>
		{/each}
		{#if activeFilters.length > 1}
			<button
				type="button"
				class="link min-h-9"
				onclick={() => update(Object.fromEntries(activeFilters.map((filter) => [filter.param, null])))}
			>
				Clear all
			</button>
		{/if}
	</div>
{/if}

<section class="mt-5 rounded-[10px] border border-line bg-surface p-6">
	<div class="flex flex-wrap items-start gap-x-6 gap-y-3">
		<div class="mr-auto">
			<h2 class="font-semibold text-ink">{breakdown.title}</h2>
			<p class="mt-0.5 min-h-[22px] text-sm text-muted">{subtitle}</p>
		</div>
		{#if !isTotal}
			<div class="segmented" role="group" aria-label="Values">
				<button type="button" aria-pressed={!asShare} onclick={() => update({ normalized: null })}>
					Users
				</button>
				<button type="button" aria-pressed={asShare} onclick={() => update({ normalized: 'true' })}>
					Share
				</button>
			</div>
		{/if}
	</div>

	{#if error}
		<div class="flex h-[300px] flex-col items-center justify-center text-center">
			<p class="text-ink">The data could not be loaded.</p>
			<p class="mt-1 text-sm text-muted">{error}</p>
		</div>
	{:else if data === null}
		<div class="flex h-[300px] items-center justify-center text-sm text-muted">Loading…</div>
	{:else if count === 0}
		<div class="flex h-[300px] items-center justify-center text-sm text-muted">
			No data for this range.
		</div>
	{:else}
		<div class="transition-opacity duration-200" class:opacity-50={loading}>
			{#if isTotal}
				<p class="mt-3 flex items-baseline gap-2.5">
					<span class="text-[32px]/[1.25] font-semibold text-ink">
						{number(periods[count - 1].activeUsers)}
					</span>
					<span class="text-sm text-muted">
						{granularity === 'daily' ? 'on' : 'week of'}
						{day(last)}
					</span>
				</p>
			{:else}
				<ul class="mt-3.5 flex flex-wrap gap-x-[18px] gap-y-1 text-[13px]">
					{#each series as line (line.name)}
						<li class="flex items-center gap-1.5">
							<span class="{key} w-3.5" style:background={line.color}></span>
							{line.name}
						</li>
					{/each}
				</ul>
			{/if}

			<div class="mt-5 flex">
				<div aria-hidden="true" class="relative h-[300px] w-11 flex-none text-xs text-muted tabular-nums">
					{#each yTicks as tick (tick.value)}
						<span class="absolute right-2 -translate-y-1/2" style:top="{y(tick.value)}%">
							{tick.label}
						</span>
					{/each}
				</div>
				<div
					class="relative h-[300px] min-w-0 flex-1 touch-pan-y"
					role="presentation"
					bind:clientWidth={plotWidth}
					onpointermove={onPointerMove}
					onpointerleave={() => (hovered = null)}
				>
					{#each yTicks as tick (tick.value)}
						<div
							class="absolute inset-x-0 h-px {tick.value === 0 ? 'bg-axis' : 'bg-line'}"
							style:top="{y(tick.value)}%"
						></div>
					{/each}
					<svg
						viewBox="0 0 100 100"
						preserveAspectRatio="none"
						role="img"
						aria-label="{breakdown.title}, {day(first, true)} to {day(last, true)}"
						class="absolute inset-0 size-full overflow-visible"
					>
						{#if isTotal}
							<path
								d="{path(series[0].values)}L{x(count - 1)} 100L{x(0)} 100Z"
								fill="var(--color-series-1)"
								opacity="0.1"
							/>
						{/if}
						{#each series as line (line.name)}
							<path
								d={path(line.values)}
								fill="none"
								stroke={line.color}
								stroke-width="2"
								stroke-linejoin="round"
								stroke-linecap="round"
								vector-effect="non-scaling-stroke"
							/>
						{/each}
					</svg>
					{#if hover !== null}
						{@const left = x(hover)}
						<div class="absolute inset-y-0 w-px bg-axis" style:left="{left}%"></div>
						{#each series as line (line.name)}
							<span
								class="absolute -mt-1.5 -ml-1.5 size-3 rounded-full border-2 border-surface"
								style:left="{left}%"
								style:top="{y(line.values[hover])}%"
								style:background={line.color}
							></span>
						{/each}
						<div
							class="pointer-events-none absolute top-2 z-10 rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px]/[1.5] whitespace-nowrap shadow-[0_4px_14px_rgb(0_0_0/0.12)]"
							style:left={left <= 55 ? `calc(${left}% + 14px)` : 'auto'}
							style:right={left <= 55 ? 'auto' : `calc(${100 - left}% + 14px)`}
						>
							<div class="mb-1 text-muted">
								{granularity === 'weekly' ? 'Week of ' : ''}{day(periods[hover].period, true)}
							</div>
							{#each series as line (line.name)}
								<div class="flex items-center gap-2">
									<span class="{key} w-3" style:background={line.color}></span>
									<strong class="font-semibold text-ink tabular-nums">
										{reading(line.values[hover])}
									</strong>
									<span>{line.name}</span>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>
			<div aria-hidden="true" class="relative ml-11 h-6 text-xs text-muted">
				{#each xTicks as tick (tick.index)}
					<span
						class="absolute top-1.5 whitespace-nowrap {tick.last
							? '-translate-x-full'
							: tick.first
								? ''
								: '-translate-x-1/2'}"
						style:left="{x(tick.index)}%"
					>
						{day(periods[tick.index].period)}
					</span>
				{/each}
			</div>

			{#if !isTotal}
				<div class="mt-5 overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="text-[13px] text-muted">
								<th scope="col" class="w-1/2 border-b border-line py-2 text-left font-medium">
									{breakdown.label}
								</th>
								<th scope="col" class="w-1/4 border-b border-line py-2 text-right font-medium">
									Average {granularity === 'daily' ? 'daily' : 'weekly'} users
								</th>
								<th scope="col" class="w-1/4 border-b border-line py-2 text-right font-medium">
									Share
								</th>
							</tr>
						</thead>
						<tbody>
							{#each rows as row (row.name)}
								<tr class="[&:last-child>*]:border-b-0">
									<th scope="row" class="border-b border-line py-2 text-left font-normal text-ink">
										<span class="flex items-center gap-2">
											<span class="{key} w-3.5" style:background={row.color}></span>
											{#if row.canFilter}
												<button
													type="button"
													class="link"
													aria-pressed={params.get(breakdown.filter!) === row.name}
													title="Show only {row.name}"
													onclick={() => toggleFilter(row.name)}
												>
													{row.name}
												</button>
											{:else}
												{row.name}
											{/if}
										</span>
									</th>
									<td class="border-b border-line py-2 text-right tabular-nums">{row.average}</td>
									<td class="border-b border-line py-2 text-right tabular-nums">{row.share}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if totals.length > MAX_SERIES}
					<button type="button" class="link mt-3 min-h-9 text-sm" onclick={() => (showAll = !showAll)}>
						{showAll ? 'Show fewer' : `Show all ${totals.length}`}
					</button>
				{/if}
			{/if}
		</div>
	{/if}
</section>

<div class="mt-3 flex flex-wrap items-center gap-x-6 text-sm text-muted">
	<span class="mr-auto">Data is anonymized and deduplicated by unique user ID.</span>
	<button type="button" class="link min-h-11" onclick={copyLink}>
		{copied ? 'Copied' : 'Copy link'}
	</button>
</div>
