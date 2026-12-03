import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { appPages, publicPages, SITE_ORIGIN, teacherQuizPath } from '../src/seo/routes.js'

export function previewSiteRoutes() {
  return {
    name: 'preview-site-routes',
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(async (request, response, next) => {
        if (!['GET', 'HEAD'].includes(request.method)) return next()
        const { pathname, search } = new URL(request.url, SITE_ORIGIN)
        if (request.headers.host?.toLowerCase().split(':')[0] === 'www.testprephub.online') {
          response.writeHead(301, { Location: SITE_ORIGIN + pathname + search })
          return response.end()
        }

        const normalized = pathname.replace(/\/+$/, '').replace(/\.html$/i, '').toLowerCase() || '/'
        const canonicalPath = normalized === '/index' ? '/' : normalized
        const known = Object.hasOwn(publicPages, canonicalPath) || Object.hasOwn(appPages, canonicalPath)
        if (known && pathname !== canonicalPath) {
          response.writeHead(301, { Location: canonicalPath + search })
          return response.end()
        }

        let file
        let status = 200
        if (known) file = canonicalPath === '/' ? 'index.html' : `${canonicalPath.slice(1)}.html`
        else if (teacherQuizPath.test(pathname)) file = 'teacher-quiz.html'
        else if (pathname !== '/404.html' && (pathname.startsWith('/assets/') || /\.[a-z0-9]+$/i.test(pathname))) return next()
        else {
          file = '404.html'
          status = 404
        }

        try {
          const html = await readFile(resolve(dist, file))
          response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
          response.end(request.method === 'HEAD' ? undefined : html)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
