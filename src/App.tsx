import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { bindAudio } from './lib/audio'
import { toggleFullscreen } from './lib/format'
import { useApp, type ResolvedQuality } from './state/store'
import { BodyList, CameraControls, FactCard, TimeControls, TopBar, TourBar } from './ui/Hud'
import { zoomStep } from './state/camInput'
import { IconEye } from './ui/Icons'
import { InfoPanel, ReopenPanel } from './ui/InfoPanel'
import { Intro } from './ui/Intro'
import { Labels } from './ui/Labels'
import { MeteorShower } from './ui/Meteors'
import { CompareModal, HelpModal, SearchModal, SettingsModal } from './ui/Modals'

const Scene = lazy(() => import('./three/Scene').then((m) => ({ default: m.Scene })))

function webglSupported() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Tebakan awal kualitas dari perangkat. Pengatur kualitas otomatis menyesuaikan lagi sambil berjalan. */
function guessQuality(): ResolvedQuality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const mem = nav.deviceMemory ?? 8
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  if (cores <= 2 || mem <= 2) return 'rendah'
  if (coarse || small || cores <= 4 || mem <= 4) return 'sedang'
  return 'tinggi'
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    window.__orbitErrors?.push(`render: ${String(error)}`)
  }
  render() {
    if (this.state.failed)
      return (
        <Fallback
          title="Ada yang tidak beres"
          text="Adegan 3D gagal dimuat di perangkat ini. Coba muat ulang halaman. Kalau masih gagal, coba peramban lain atau perbarui peramban kamu."
          reload
        />
      )
    return this.props.children
  }
}

function Fallback({ title, text, reload }: { title: string; text: string; reload?: boolean }) {
  return (
    <main className="fallback">
      <div className="fallback__box">
        <span className="brand__mark" aria-hidden="true" />
        <h1>{title}</h1>
        <p>{text}</p>
        {reload && (
          <button className="btn btn--primary" onClick={() => location.reload()}>
            Muat ulang
          </button>
        )}
      </div>
    </main>
  )
}

function isTypingTarget(el: Element | null) {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable
}

function useGlobalListeners() {
  useEffect(() => bindAudio(), [])
  useEffect(() => {
    const s = useApp.getState()
    s.setAutoQuality(guessQuality())

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => useApp.getState().setReducedMotion(mq.matches)
    onMotion()
    mq.addEventListener('change', onMotion)

    const d = document as Document & { webkitFullscreenElement?: Element }
    const onFs = () => useApp.getState().setFullscreen(Boolean(document.fullscreenElement || d.webkitFullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('webkitfullscreenchange', onFs)

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const st = useApp.getState()
      if (!st.introDone) return
      const active = document.activeElement
      if (isTypingTarget(active)) {
        if (e.key === 'Escape' && st.modal) st.openModal(null)
        return
      }
      if (e.key === 'Escape') {
        if (st.modal) st.openModal(null)
        else if (st.uiHidden) st.toggle('uiHidden')
        else if (st.tour.active) st.stopTour()
        else if (st.focus && st.panelOpen && st.sheetExpanded) st.setSheetExpanded(false)
        else if (st.focus) st.overview()
        return
      }
      if (st.modal) return
      const onButton = active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement
      switch (e.key) {
        case ' ':
        case 'Spacebar':
          if (onButton) return
          e.preventDefault()
          if (st.tour.active) {
            if (st.tour.paused) st.resumeTour()
            else st.pauseTour()
          } else st.togglePause()
          break
        case 'ArrowRight':
          if (active?.closest('[role="radiogroup"]')) return
          e.preventDefault()
          st.step(1)
          break
        case 'ArrowLeft':
          if (active?.closest('[role="radiogroup"]')) return
          e.preventDefault()
          st.step(-1)
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 'l':
        case 'L':
          st.toggle('showLabels')
          break
        case 'o':
        case 'O':
          st.toggle('showOrbits')
          break
        case 'h':
        case 'H':
          st.toggle('uiHidden')
          break
        case 't':
        case 'T':
          if (st.tour.active) st.stopTour()
          else st.startTour()
          break
        case '/':
          e.preventDefault()
          st.openModal('cari')
          break
        case '?':
          st.openModal('bantuan')
          break
        case 'm':
        case 'M':
          st.toggle('showMeteors')
          break
        case 's':
        case 'S':
          st.toggle('soundOn')
          break
        case '+':
        case '=':
          zoomStep(1)
          break
        case '-':
        case '_':
          zoomStep(-1)
          break
        case '0':
          st.overview()
          break
      }
    }
    window.addEventListener('keydown', onKey)

    // Bantuan muncul sekali pada kunjungan pertama, setelah intro.
    const unsub = useApp.subscribe((st, prev) => {
      if (st.introDone && !prev.introDone) {
        let seen = false
        try {
          seen = localStorage.getItem('orbitarium-bantuan') === '1'
        } catch {
          seen = true
        }
        if (!seen) setTimeout(() => !useApp.getState().modal && useApp.getState().openModal('bantuan'), 4600)
      }
    })

    return () => {
      mq.removeEventListener('change', onMotion)
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('webkitfullscreenchange', onFs)
      window.removeEventListener('keydown', onKey)
      unsub()
    }
  }, [])
}

function Modals() {
  const modal = useApp((s) => s.modal)
  if (modal === 'pengaturan') return <SettingsModal />
  if (modal === 'bantuan') return <HelpModal />
  if (modal === 'cari') return <SearchModal />
  if (modal === 'bandingkan') return <CompareModal />
  return null
}

/** Pemberitahuan kecil saat kualitas otomatis berubah. */
function QualityToast() {
  const notice = useApp((s) => s.qualityNotice)
  const [shown, setShown] = useState<typeof notice>(null)
  useEffect(() => {
    if (!notice) return
    setShown(notice)
    const id = setTimeout(() => setShown(null), 3300)
    return () => clearTimeout(id)
  }, [notice])
  if (!shown) return null
  return (
    <div className="qtoast" role="status" key={shown.seq}>
      {shown.text}
    </div>
  )
}

function Ui() {
  const introDone = useApp((s) => s.introDone)
  const uiHidden = useApp((s) => s.uiHidden)
  const tour = useApp((s) => s.tour.active)
  const focus = useApp((s) => s.focus)
  const panelOpen = useApp((s) => s.panelOpen)
  const toggle = useApp((s) => s.toggle)
  const cls = [
    'ui',
    introDone ? 'is-in' : '',
    uiHidden ? 'is-hidden' : '',
    tour ? 'has-tour' : '',
    focus && panelOpen ? 'has-panel' : '',
    focus && !panelOpen && !tour ? 'has-reopen' : '',
  ].join(' ')
  return (
    <>
      <div className={cls} aria-hidden={uiHidden || !introDone} inert={uiHidden || !introDone}>
        <MeteorShower />
        <QualityToast />
        <TopBar />
        <BodyList />
        <TimeControls />
        <CameraControls />
        <FactCard />
        <TourBar />
        <ReopenPanel />
        <InfoPanel />
      </div>
      {uiHidden && (
        <button className="showui" onClick={() => toggle('uiHidden')}>
          <IconEye /> Tampilkan UI
        </button>
      )}
      <Modals />
    </>
  )
}

export default function App() {
  const supported = useMemo(webglSupported, [])
  // SEMENTARA: mode uji tata letak tanpa 3D, untuk peramban uji yang tidak punya WebGL.
  const tanpa3d = useMemo(() => new URLSearchParams(location.search).has('tanpa3d'), [])
  useGlobalListeners()
  if (!supported && !tanpa3d)
    return (
      <Fallback
        title="Peramban ini belum mendukung WebGL"
        text="Orbitarium memakai WebGL untuk menggambar tata surya 3D. Buka halaman ini di versi terbaru Chrome, Edge, Firefox, atau Safari, dan pastikan akselerasi perangkat keras aktif."
      />
    )
  return (
    <ErrorBoundary>
      <h1 className="sr-only">Orbitarium, simulasi tata surya 3D interaktif</h1>
      {!tanpa3d && (
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      )}
      <Labels />
      <Ui />
      <Intro />
    </ErrorBoundary>
  )
}
