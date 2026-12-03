import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { headTags } from './head.js'

export default function SeoHead() {
  const { pathname } = useLocation()

  useEffect(() => {
    const tags = headTags(pathname)
    const previous = document.head.querySelectorAll('[data-site-seo]')
    const first = previous[0]
    for (const { tag, attrs, value } of tags) {
      const element = document.createElement(tag)
      element.setAttribute('data-site-seo', '')
      for (const [key, content] of Object.entries(attrs ?? {})) element.setAttribute(key, content)
      if (value) element.textContent = value
      document.head.insertBefore(element, first ?? null)
    }
    previous.forEach(element => element.remove())
  }, [pathname])

  return null
}
