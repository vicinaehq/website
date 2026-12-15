import type { Element, Root } from 'hast'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'

const isAbsolute = (url: string) => /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)

// "https://github.com/o/r/tree/main/dir" -> "https://raw.githubusercontent.com/o/r/main/dir"
const toRawUrl = (githubUrl: string) =>
	githubUrl.replace('github.com', 'raw.githubusercontent.com').replace(/\/(tree|blob)\//, '/')

/** Points relative images and links at the extension's folder on GitHub. */
function rehypeResolveUrls(sourceUrl: string) {
	const files = `${toRawUrl(sourceUrl)}/`
	const pages = `${sourceUrl}/`

	return (tree: Root) => {
		visit(tree, 'element', (node: Element) => {
			const { properties } = node
			if (node.tagName === 'img' && typeof properties.src === 'string') {
				if (!isAbsolute(properties.src)) properties.src = new URL(properties.src, files).href
				properties.loading = 'lazy'
			}
			if (node.tagName === 'a' && typeof properties.href === 'string') {
				if (!isAbsolute(properties.href)) properties.href = new URL(properties.href, pages).href
				if (!properties.href.startsWith('#')) {
					properties.target = '_blank'
					properties.rel = ['noopener', 'noreferrer']
				}
			}
		})
	}
}

/**
 * Renders an extension's README to HTML. READMEs are written by extension
 * authors and may contain raw HTML, so the result is sanitized.
 */
export async function renderReadme(markdown: string, sourceUrl: string): Promise<string> {
	const file = await unified()
		.use(remarkParse)
		.use(remarkGfm)
		.use(remarkRehype, { allowDangerousHtml: true })
		.use(rehypeRaw)
		.use(rehypeSanitize)
		.use(rehypeResolveUrls, sourceUrl)
		.use(rehypeStringify)
		.process(markdown)
	return String(file)
}

export async function fetchReadme(readmeUrl: string): Promise<string> {
	try {
		const res = await fetch(toRawUrl(readmeUrl))
		return res.ok ? await res.text() : ''
	} catch {
		return ''
	}
}
