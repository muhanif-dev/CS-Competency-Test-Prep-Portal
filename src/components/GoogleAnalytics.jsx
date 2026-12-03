import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { getSeo, SITE_ORIGIN } from '../seo/routes.js'

const measurementId = 'G-Z622Q7R8E4'
const disableAnalytics = `ga-disable-${measurementId}`

export default function GoogleAnalytics() {
  const { pathname } = useLocation()
  const previousPage = useRef(null)

  useEffect(() => {
    if (!import.meta.env.PROD || window.location.origin !== SITE_ORIGIN) return

    const { path, title } = getSeo(pathname)
    // Only report known public routes, using their canonical URL and title.
    if (!path) {
      window[disableAnalytics] = true
      previousPage.current = null
      return
    }

    const pageLocation = `${SITE_ORIGIN}${path}`
    if (previousPage.current === pageLocation) return

    const page = {
      page_location: pageLocation,
      page_title: title,
      page_referrer: previousPage.current ?? (document.referrer ? new URL(document.referrer).origin : ''),
    }

    window[disableAnalytics] = false
    const loadGoogleTag = !window.gtag
    if (loadGoogleTag) {
      window.dataLayer ??= []
      window.gtag = function gtag() {
        window.dataLayer.push(arguments)
      }
      window.gtag('js', new Date())
    }

    window.gtag('set', page)
    if (loadGoogleTag) {
      window.gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      })

      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
      document.head.appendChild(script)
    }

    window.gtag('event', 'page_view', page)
    previousPage.current = pageLocation
  }, [pathname])

  return null
}
