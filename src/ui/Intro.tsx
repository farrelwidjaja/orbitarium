import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../state/store'

gsap.registerPlugin(useGSAP)

/** Waktu maksimum menunggu adegan siap sebelum intro tetap dilanjutkan. */
const MAX_WAIT = 7000
const MIN_SHOW = 2300

export function Intro() {
  const ready = useApp((s) => s.ready)
  const reduced = useApp((s) => s.reducedMotion)
  const root = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(false)
  const [minPassed, setMinPassed] = useState(false)
  const [timedOut, setTimedOut] = useState(false)

  useGSAP(
    () => {
      if (reduced) return
      const tl = gsap.timeline()
      tl.from('.intro__title span', { opacity: 0, y: 28, filter: 'blur(10px)', duration: 1.1, ease: 'power3.out', stagger: 0.06 })
        .from('.intro__sub', { opacity: 0, y: 10, duration: 0.8, ease: 'power2.out' }, '-=0.5')
        .from('.intro__line', { scaleX: 0, duration: 1.2, ease: 'power2.inOut' }, '-=0.6')
    },
    { scope: root },
  )

  useEffect(() => {
    const a = setTimeout(() => setMinPassed(true), reduced ? 400 : MIN_SHOW)
    const b = setTimeout(() => setTimedOut(true), MAX_WAIT)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [reduced])

  const leave = () => {
    if (leaving) return
    setLeaving(true)
    useApp.getState().finishIntro()
    if (!root.current || reduced) {
      setGone(true)
      return
    }
    gsap.to(root.current, { opacity: 0, duration: 1.4, ease: 'power2.inOut', onComplete: () => setGone(true) })
  }

  useEffect(() => {
    if (!leaving && minPassed && (ready || timedOut)) leave()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minPassed, ready, timedOut])

  if (gone) return null
  const title = 'ORBITARIUM'
  return (
    <div className="intro" ref={root} role="status" aria-live="polite" aria-label="Memuat Orbitarium">
      <div className="intro__inner">
        <h1 className="intro__title" aria-label={title}>
          {title.split('').map((c, i) => (
            <span key={i} aria-hidden="true">
              {c}
            </span>
          ))}
        </h1>
        <p className="intro__sub">Simulasi tata surya 3D</p>
        <div className="intro__line" aria-hidden="true">
          <i className={ready ? 'is-ready' : ''} />
        </div>
      </div>
      <button className="intro__skip" onClick={leave} disabled={leaving}>
        Lewati
      </button>
    </div>
  )
}
