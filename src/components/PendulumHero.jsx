import { ArrowRight, Braces, Pause, Play, SkipForward } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MOCK_PATH } from '../seo/routes.js'
import './PendulumHero.css'

const frames = [
  { subject: 'Databases', question: 'What makes a row unique?' },
  { subject: 'Databases', answer: 'A primary key.', detail: 'It uniquely identifies each row in a table.' },
  { subject: 'Computer Networks', question: 'What maps names to IP addresses?' },
  { subject: 'Computer Networks', answer: 'DNS.', detail: 'The Domain Name System resolves domain names to IP addresses.' },
  { subject: 'Algorithms', question: 'How fast is binary search?' },
  { subject: 'Algorithms', answer: 'O(log n).', detail: 'On sorted data, it halves the search space at each step.' },
]

const HOLD_MS = 3400
const SWING_MS = 1650
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function drawSwing(stage, geometry, direction, elapsed) {
  if (!geometry) return
  const { width, height, pivot, amplitude } = geometry
  const progress = Math.max(0, Math.min(1, (elapsed - HOLD_MS) / SWING_MS))
  const angle = -direction * amplitude * Math.cos(Math.PI * progress)
  const slope = Math.tan(angle)
  // Keep both ends of the wipe on the same line as the swinging rope.
  const edgeAt = (y) => `${50 + (y + pivot) * slope * 100 / width}%`
  stage.style.setProperty('--pendulum-angle', `${-angle}rad`)
  stage.style.setProperty('--wipe-top', edgeAt(0))
  stage.style.setProperty('--wipe-bottom', edgeAt(height))
}

function Scene({ frame, side }) {
  return (
    <div className="pendulum-scene" data-scene={frame.answer ? 'answer' : 'question'} data-wipe={side} aria-hidden="true">
      <div className="pendulum-copy">
        <p className="pendulum-subject">{frame.subject} <span /> {frame.answer ? 'Answer' : 'Question'}</p>
        <p className="pendulum-headline">{frame.question || frame.answer}</p>
        <div className="pendulum-detail">{frame.detail && <p>{frame.detail}</p>}</div>
      </div>
    </div>
  )
}

export default function PendulumHero() {
  const stage = useRef(null)
  const geometry = useRef(null)
  const elapsed = useRef(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(true)
  const [restart, setRestart] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const direction = index % 2 === 0 ? 1 : -1
  const current = frames[index]
  const upcoming = frames[(index + 1) % frames.length]
  const animating = playing && !reducedMotion
  const playbackLabel = playing ? 'Pause question animation' : 'Play question animation'
  const advanceLabel = current.question ? 'Reveal answer' : 'Next question'

  const showNext = useCallback(() => {
    elapsed.current = 0
    setIndex((current) => (current + 1) % frames.length)
  }, [])

  useEffect(() => {
    const preference = window.matchMedia(REDUCED_MOTION)
    function updatePreference(event) {
      elapsed.current = 0
      setReducedMotion(event.matches)
    }
    updatePreference(preference)
    preference.addEventListener('change', updatePreference)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(stage.current)
    return () => {
      preference.removeEventListener('change', updatePreference)
      observer.disconnect()
    }
  }, [])

  useLayoutEffect(() => {
    const element = stage.current
    function measure() {
      const width = element.clientWidth
      const height = element.clientHeight
      if (!width || !height) return
      const pivot = Math.max(width * 0.74, 260)
      geometry.current = { width, height, pivot, amplitude: Math.atan((width / 2 + 12) / pivot) }
      element.style.setProperty('--rope-top', `${-pivot}px`)
      element.style.setProperty('--rope-length', `${pivot + height * 0.83}px`)
      drawSwing(element, geometry.current, direction, elapsed.current)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [direction, reducedMotion])

  useEffect(() => {
    if (!animating || !visible) return
    const element = stage.current
    let frame
    let lastTime
    function tick(time) {
      if (lastTime !== undefined) elapsed.current += Math.min(50, time - lastTime)
      lastTime = time
      drawSwing(element, geometry.current, direction, elapsed.current)
      if (elapsed.current >= HOLD_MS + SWING_MS) showNext()
      else frame = window.requestAnimationFrame(tick)
    }
    const hold = window.setTimeout(() => {
      elapsed.current = Math.max(elapsed.current, HOLD_MS)
      frame = window.requestAnimationFrame(tick)
    }, Math.max(0, HOLD_MS - elapsed.current))
    return () => {
      window.clearTimeout(hold)
      window.cancelAnimationFrame(frame)
    }
  }, [animating, direction, restart, showNext, visible])

  function togglePlayback() {
    if (playing) {
      if (elapsed.current >= HOLD_MS + SWING_MS / 2) showNext()
      else {
        elapsed.current = 0
        drawSwing(stage.current, geometry.current, direction, 0)
      }
    }
    setPlaying((current) => !current)
  }

  function advance() {
    if (!animating || elapsed.current >= HOLD_MS) showNext()
    else {
      elapsed.current = HOLD_MS
      setRestart((current) => current + 1)
    }
  }

  return (
    <section className="pendulum-hero border-b border-ulm-lavender" aria-labelledby="home-title">
      <div className="pendulum-inner mx-auto max-w-6xl px-4 py-3 sm:px-6 sm:py-4">
        <div ref={stage} className="pendulum-stage">
          <Scene frame={current} />
          <Scene frame={upcoming} side={direction === 1 ? 'left' : 'right'} />
          <div className="pendulum-arm" aria-hidden="true">
            <span className="pendulum-bob"><Braces aria-hidden="true" /></span>
          </div>
          <div className="pendulum-header">
            <h1 id="home-title">CS Competency Test Prep</h1>
            <div className="pendulum-controls">
              {!reducedMotion && (
                <button type="button" className="motion-reduce:hidden" onClick={togglePlayback} aria-label={playbackLabel} title={playbackLabel}>
                  {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                </button>
              )}
              <button type="button" onClick={advance} aria-label={advanceLabel} title={advanceLabel}>
                <SkipForward aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="sr-only" aria-live={animating ? 'off' : 'polite'}>
            {current.subject}. {current.question || current.answer} {current.detail}
          </p>
        </div>

        <div className="pendulum-summary mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div>
            <p className="text-sm leading-relaxed text-gray-700 sm:text-base">Practice across all 10 competency areas or take a full mock exam.</p>
            <a href="#competency-areas" className="mt-1 inline-flex text-sm font-semibold text-ulm-purple hover:underline">Explore Subjects</a>
          </div>
          <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row">
            <Link to={MOCK_PATH}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ulm-purple px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-ulm-purple-dark">
              Take Full Mock Test
            </Link>
            <Link to="/practice/setup"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-ulm-purple/25 bg-white px-4 py-2.5 text-sm font-semibold text-ulm-purple transition-colors hover:bg-ulm-lavender/55">
              Practice by Subject <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
