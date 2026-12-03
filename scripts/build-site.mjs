import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { build } from 'vite'
import { headTags } from '../src/seo/head.js'
import { appPages, publicPages, SITE_ORIGIN } from '../src/seo/routes.js'

const dist = resolve('dist')
const ssr = resolve('dist-ssr')

await build()
await build({
  build: { ssr: 'src/seo/entry.jsx', outDir: ssr, copyPublicDir: false, emptyOutDir: true },
})

const { renderPage } = await import(new URL('../dist-ssr/entry.js', import.meta.url))
const shell = await readFile(resolve(dist, 'index.html'), 'utf8')
const headMarker = '<!--site-metadata-->'
const rootMarker = '<div id="root"></div>'
if (!shell.includes(headMarker) || !shell.includes(rootMarker)) throw new Error('Missing HTML template markers')

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function renderHead(path) {
  return headTags(path).map(({ tag, attrs, value }) => {
    const attributes = Object.entries(attrs ?? {}).map(([key, val]) => ` ${key}="${escapeHtml(val)}"`).join('')
    const opening = `<${tag} data-site-seo${attributes}>`
    if (tag === 'title') return `${opening}${escapeHtml(value)}</title>`
    if (tag === 'script') return `${opening}${value}</script>`
    return opening
  }).join('\n    ')
}

async function writePage(path, file, body = '') {
  const filename = resolve(dist, file)
  const markup = body ? `<div id="root" data-prerender-path="${escapeHtml(path)}">${body}</div>` : rootMarker
  const html = shell.replace(headMarker, () => renderHead(path)).replace(rootMarker, () => markup)
  await mkdir(dirname(filename), { recursive: true })
  await writeFile(filename, html)
}

for (const path of Object.keys(publicPages)) {
  const file = path === '/' ? 'index.html' : `${path.slice(1)}.html`
  await writePage(path, file, await renderPage(path))
}

for (const path of Object.keys(appPages)) await writePage(path, `${path.slice(1)}.html`)
await writePage('/404', '404.html', await renderPage('/404'))

const urls = Object.keys(publicPages).map(path => `  <url><loc>${SITE_ORIGIN}${path}</loc></url>`).join('\n')
await writeFile(resolve(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
await writeFile(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`)

const htaccess = await readFile(resolve(dist, '.htaccess'), 'utf8')
const aliases = [...Object.keys(publicPages), ...Object.keys(appPages)].filter(path => path !== '/').map(path => {
  const route = path.slice(1)
  return [
    // Redirect aliases requested by the browser, including after an internal rewrite.
    `RewriteCond %{THE_REQUEST} \\s${path}(?:\\.html)?/?(?:[?\\s]) [NC]`,
    `RewriteCond %{THE_REQUEST} !\\s${path}(?:[?\\s])`,
    `RewriteRule ^${route}(?:\\.html)?/?$ ${path} [R=301,L,NC]`,
  ].join('\n')
}).join('\n\n')
const routeMarker = '# SITE_ROUTE_ALIASES'
if (!htaccess.includes(routeMarker)) throw new Error('Missing Apache canonical route marker')
await writeFile(resolve(dist, '.htaccess'), htaccess.replace(routeMarker, () => aliases))

console.log(`Prerendered ${Object.keys(publicPages).length} public pages and generated sitemap, robots, metadata and routing.`)
