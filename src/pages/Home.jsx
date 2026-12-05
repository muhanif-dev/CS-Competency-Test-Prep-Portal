import { Award, CheckCircle2, Flame, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import HomeSubjectCard from '../components/HomeSubjectCard'
import PendulumHero from '../components/PendulumHero'
import { competencies } from '../data/competencies'
import { SUBJECTS_PATH } from '../seo/routes.js'

export default function Home() {
  return (
    <>
      <PendulumHero />

      {/* Featured: All-Subjects Grand Mock Exam Card */}
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="relative overflow-hidden rounded-2xl border border-ulm-purple/20 bg-gradient-to-r from-ulm-purple via-[#5B2E8E] to-ulm-dark p-5 sm:p-8 text-white shadow-lg">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-semibold uppercase tracking-wider text-ulm-gold">
                <Flame className="h-3.5 w-3.5 text-ulm-gold shrink-0" />
                <span>Featured Exam Mode</span>
              </span>
              <h2 className="mt-3 text-xl sm:text-2xl lg:text-3xl font-bold text-white break-words">
                All-Subjects Grand Mock Test
              </h2>
              <p className="mt-2 text-xs sm:text-sm md:text-base text-gray-200 leading-relaxed">
                Experience real exam conditions. Questions are randomly generated and proportionally
                balanced across all 10 computer science subjects — testing your complete syllabus readiness.
              </p>
              <div className="mt-4 flex flex-wrap gap-y-2 gap-x-4 text-xs sm:text-sm text-gray-200">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-ulm-gold shrink-0" />
                  All 10 Subjects Covered
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-ulm-gold shrink-0" />
                  3,900+ Questions in Pool
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-ulm-gold shrink-0" />
                  Detailed Explanations
                </span>
              </div>
            </div>

            {/* Quick Action Buttons for All-Subjects */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 sm:gap-3 shrink-0">
              <Link
                to="/practice/setup?competency=all&count=20"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-bold text-ulm-purple shadow-sm hover:bg-ulm-lavender transition"
              >
                <Layers className="h-4 w-4 shrink-0" />
                Quick Mock (20 Qs)
              </Link>
              <Link
                to="/practice/setup?competency=all&count=50"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-ulm-gold px-5 py-3 text-xs sm:text-sm font-bold text-ulm-dark shadow-sm hover:bg-yellow-400 transition"
              >
                <Award className="h-4 w-4 shrink-0" />
                Standard Mock (50 Qs)
              </Link>
              <Link
                to="/practice/setup?competency=all&count=100"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition"
              >
                Full Exam (100 Qs)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Competency Areas Grid */}
      <section id="competency-areas" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 sm:mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-ulm-dark">Individual Competency Areas</h2>
            <p className="mt-1 text-xs sm:text-sm text-gray-600">
              All 10 official syllabus areas. Select any individual subject for targeted practice.
            </p>
          </div>
          <Link
            to={SUBJECTS_PATH}
            className="text-xs sm:text-sm font-semibold text-ulm-purple hover:underline"
          >
            Browse All Subjects &rarr;
          </Link>
        </div>
        <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:max-lg:[&>article:nth-child(odd):nth-last-child(2)]:col-span-full">
          {competencies.map((c) => (
            <HomeSubjectCard key={c.id} competency={c} />
          ))}
        </div>
      </section>
    </>
  )
}
