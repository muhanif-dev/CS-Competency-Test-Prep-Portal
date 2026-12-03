import { getCompetencyById } from '../data/competencies.js'
import { breadcrumbsFor, getSeo, SITE_NAME, SITE_ORIGIN, SUBJECTS_PATH } from './routes.js'

export const SOCIAL_IMAGE = '/social-preview.png'

export function headTags(pathname) {
  const { title, description, indexable, path } = getSeo(pathname)
  const tags = [
    { tag: 'title', value: title },
    { tag: 'meta', attrs: { name: 'description', content: description } },
  ]
  if (!indexable) {
    tags.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } })
    return tags
  }

  const url = SITE_ORIGIN + path
  const image = SITE_ORIGIN + SOCIAL_IMAGE
  const imageAlt = 'TestPrepHub · Computer Science Competency Test Prep'
  tags.push(
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...Object.entries({
      'og:type': 'website',
      'og:site_name': SITE_NAME,
      'og:title': title,
      'og:description': description,
      'og:url': url,
      'og:image': image,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': imageAlt,
    }).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ...Object.entries({
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': description,
      'twitter:image': image,
      'twitter:image:alt': imageAlt,
    }).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } })),
  )

  let schema
  if (path === '/') {
    schema = { '@type': 'WebSite', name: SITE_NAME, url }
  } else if (path.startsWith(`${SUBJECTS_PATH}/`)) {
    const subject = getCompetencyById(path.slice(SUBJECTS_PATH.length + 1))
    schema = {
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbsFor(subject).map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: SITE_ORIGIN + crumb.path,
      })),
    }
  }
  if (schema) {
    const value = JSON.stringify({ '@context': 'https://schema.org', ...schema }).replaceAll('<', '\\u003c')
    tags.push({ tag: 'script', attrs: { type: 'application/ld+json' }, value })
  }
  return tags
}
