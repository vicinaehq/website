import { defineConfig } from 'cf/config'

export default defineConfig({
	worker: {
		name: 'vicinae-website',
		compatibilityDate: '2026-12-01',
		domains: ['vicinae.com', 'www.vicinae.com'],
	},
})
