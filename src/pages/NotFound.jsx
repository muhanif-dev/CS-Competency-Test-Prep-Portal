import { Link } from 'react-router-dom'
import PageHero from '../components/PageHero'
import { SUBJECTS_PATH } from '../seo/routes.js'

export default function NotFound() {
  return (
    <PageHero title="Page Not Found" subtitle="Try browsing the Computer Science subjects or return to the homepage.">
      <Link to={SUBJECTS_PATH} className="rounded-lg bg-ulm-purple px-4 py-2.5 text-sm font-semibold text-white hover:bg-ulm-purple-dark">
        Browse Subjects
      </Link>
      <Link to="/" className="rounded-lg border border-ulm-lavender bg-white px-4 py-2.5 text-sm font-semibold text-ulm-purple hover:bg-ulm-lavender/40">
        Go to Homepage
      </Link>
    </PageHero>
  )
}
