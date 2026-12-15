import { API_URL } from './constants'

interface Icons {
	light: string | null
	dark: string | null
}

export interface StoreCommand {
	id: string
	name: string
	title: string
	description: string | null
}

export interface StoreExtension {
	id: string
	name: string
	title: string
	description: string
	author: { handle: string; name: string; avatarUrl: string; profileUrl: string }
	downloadCount: number
	icons: Icons
	categories: Array<{ id: string; name: string }>
	platforms?: Array<string>
	commands: Array<StoreCommand>
	sourceUrl: string
	readmeUrl: string
	downloadUrl: string
	createdAt: string
	updatedAt: string
}

export async function getExtensions(): Promise<Array<StoreExtension>> {
	const res = await fetch(`${API_URL}/v1/store/list`)
	if (!res.ok) throw new Error(`Store API answered ${res.status}`)
	const data = (await res.json()) as { extensions?: Array<StoreExtension> }
	return data.extensions ?? []
}

export function extensionHref(ext: StoreExtension): string {
	return `/extensions/${ext.author.handle}/${ext.name}`
}

export function installUrl(ext: StoreExtension): string {
	return `vicinae://extensions/${ext.author.handle}/${ext.name}`
}

const PLATFORM_NAMES: Record<string, string> = {
	linux: 'Linux',
	macos: 'macOS',
	windows: 'Windows',
}

export function platformNames(ext: StoreExtension): Array<string> {
	return (ext.platforms ?? []).map((platform) => PLATFORM_NAMES[platform] ?? platform)
}
