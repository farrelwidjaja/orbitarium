import { useEffect, useMemo, useState } from 'react'
import { BODIES, BODY_MAP, FACT_POOL, TOUR_ORDER } from '../data/bodies'
import { formatDate } from '../lib/format'
import { SIM, simDate } from '../state/sim'
import { SPEEDS, useApp } from '../state/store'
import {
  IconClose,
  IconCompare,
  IconHelp,
  IconNext,
  IconPause,
  IconPlay,
  IconPrev,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconSpark,
  IconStop,
  IconTour,
} from './Icons'

/* ------------------------------------------------------------------ */
export function TopBar() {
  const openModal = useApp((s) => s.openModal)
  const startTour = useApp((s) => s.startTour)
  const tourActive = useApp((s) => s.tour.active)
  const stopTour = useApp((s) => s.stopTour)
  const overview = useApp((s) => s.overview)
  return (
    <header className="topbar">
      <button className="brand" onClick={overview} aria-label="Orbitarium, kembali ke seluruh tata surya">
        <span className="brand__mark" aria-hidden="true" />
        <span className="brand__name">Orbitarium</span>
      </button>
      <nav className="topbar__actions" aria-label="Menu utama">
        <button className="iconbtn" onClick={() => openModal('cari')} aria-label="Cari planet" title="Cari planet">
          <IconSearch />
          <span className="iconbtn__text">Cari</span>
        </button>
        <button
          className={`iconbtn ${tourActive ? 'is-on' : ''}`}
          onClick={() => (tourActive ? stopTour() : startTour())}
          aria-pressed={tourActive}
          aria-label={tourActive ? 'Hentikan Tur Sinematik' : 'Mulai Tur Sinematik'}
          title={tourActive ? 'Hentikan tur' : 'Tur Sinematik'}
        >
          <IconTour />
          <span className="iconbtn__text">{tourActive ? 'Hentikan tur' : 'Tur'}</span>
        </button>
        <button className="iconbtn" onClick={() => openModal('bandingkan')} aria-label="Bandingkan planet" title="Bandingkan planet">
          <IconCompare />
          <span className="iconbtn__text">Bandingkan</span>
        </button>
        <button className="iconbtn" onClick={() => openModal('pengaturan')} aria-label="Pengaturan tampilan" title="Pengaturan">
          <IconSettings />
          <span className="iconbtn__text">Tampilan</span>
        </button>
        <button className="iconbtn iconbtn--round" onClick={() => openModal('bantuan')} aria-label="Bantuan dan cara pakai" title="Bantuan">
          <IconHelp />
        </button>
      </nav>
    </header>
  )
}

/* ------------------------------------------------------------------ */
export function BodyList() {
  const focus = useApp((s) => s.focus)
  const focusOn = useApp((s) => s.focusOn)
  const setHover = useApp((s) => s.setHover)
  return (
    <nav className="bodylist" aria-label="Daftar planet">
      <p className="bodylist__title">Tata surya</p>
      <ul>
        {BODIES.map((b) => (
          <li key={b.id}>
            <button
              className={`bodylist__item ${focus === b.id ? 'is-active' : ''}`}
              aria-current={focus === b.id ? 'true' : undefined}
              onClick={() => focusOn(b.id)}
              onPointerEnter={() => setHover(b.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(b.id)}
              onBlur={() => setHover(null)}
            >
              <span className="dot" style={{ background: b.color }} aria-hidden="true" />
              <span className="bodylist__name">{b.name}</span>
              {b.bodyClass === 'katai' && <span className="bodylist__tag">katai</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
function SimDateText({ short }: { short?: boolean }) {
  const [text, setText] = useState(() => formatDate(simDate(), short))
  useEffect(() => {
    const id = setInterval(() => setText(formatDate(simDate(), short)), 200)
    return () => clearInterval(id)
  }, [short])
  return <>{text}</>
}

export function TimeControls() {
  const paused = useApp((s) => s.paused)
  const timeScale = useApp((s) => s.timeScale)
  const togglePause = useApp((s) => s.togglePause)
  const setTimeScale = useApp((s) => s.setTimeScale)
  const resetDate = useApp((s) => s.resetDate)
  return (
    <div className="timebar" role="group" aria-label="Kontrol waktu">
      <button
        className="timebar__play"
        onClick={togglePause}
        aria-label={paused ? 'Lanjutkan waktu' : 'Jeda waktu'}
        title={paused ? 'Lanjutkan (Spasi)' : 'Jeda (Spasi)'}
      >
        {paused ? <IconPlay /> : <IconPause />}
      </button>
      <div className="seg" role="radiogroup" aria-label="Kecepatan waktu">
        {SPEEDS.map((sp) => {
          const on = !paused && timeScale === sp.value
          return (
            <button
              key={sp.value}
              role="radio"
              aria-checked={on}
              className={`seg__btn ${on ? 'is-on' : ''}`}
              onClick={() => setTimeScale(sp.value)}
              title={`${sp.name}: 1 detik = ${(sp.value * 2).toLocaleString('id-ID')} hari`}
              aria-label={`${sp.name}, ${sp.label}`}
            >
              {sp.label}
            </button>
          )
        })}
      </div>
      <div className="timebar__date" aria-live="off">
        <span className="timebar__label">{paused ? 'Dijeda' : 'Tanggal simulasi'}</span>
        <span className="timebar__value">
          <SimDateText />
        </span>
      </div>
      <button className="timebar__reset" onClick={resetDate} aria-label="Kembali ke tanggal hari ini" title="Kembali ke hari ini">
        <IconRefresh />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
export function TourBar() {
  const tour = useApp((s) => s.tour)
  const pauseTour = useApp((s) => s.pauseTour)
  const resumeTour = useApp((s) => s.resumeTour)
  const tourStep = useApp((s) => s.tourStep)
  const stopTour = useApp((s) => s.stopTour)
  const openPanel = () => useApp.setState({ panelOpen: true, tour: { ...useApp.getState().tour, active: false, paused: false } })
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    if (!tour.active) return
    const id = setInterval(() => setProgress(SIM.tourProgress), 100)
    return () => clearInterval(id)
  }, [tour.active])
  if (!tour.active) return null
  const body = BODY_MAP[TOUR_ORDER[tour.index]]
  return (
    <section className="tourbar" aria-label="Tur Sinematik" aria-live="polite">
      <div className="tourbar__head">
        <span className="tourbar__count">
          Tur {tour.index + 1} / {TOUR_ORDER.length}
        </span>
        <span className="tourbar__state">{tour.paused ? 'Dijeda' : tour.phase === 'terbang' ? 'Menuju…' : 'Singgah'}</span>
      </div>
      <h2 className="tourbar__name">{body.name}</h2>
      <p className="tourbar__fact">{body.tourFact}</p>
      <div className="tourbar__progress" aria-hidden="true">
        <i style={{ transform: `scaleX(${tour.phase === 'singgah' ? progress : 0})` }} />
      </div>
      <div className="tourbar__controls">
        <button className="iconbtn" onClick={() => tourStep(-1)} disabled={tour.index === 0} aria-label="Planet sebelumnya">
          <IconPrev />
        </button>
        <button
          className="iconbtn iconbtn--primary"
          onClick={() => (tour.paused ? resumeTour() : pauseTour())}
          aria-label={tour.paused ? 'Lanjutkan tur' : 'Jeda tur'}
        >
          {tour.paused ? <IconPlay /> : <IconPause />}
          <span className="iconbtn__text iconbtn__text--always">{tour.paused ? 'Lanjut' : 'Jeda'}</span>
        </button>
        <button className="iconbtn" onClick={() => tourStep(1)} aria-label={tour.index === TOUR_ORDER.length - 1 ? 'Selesaikan tur' : 'Planet berikutnya'}>
          <IconNext />
        </button>
        <button className="iconbtn" onClick={openPanel} aria-label={`Baca selengkapnya tentang ${body.name}`}>
          <span className="iconbtn__text iconbtn__text--always">Selengkapnya</span>
        </button>
        <button className="iconbtn" onClick={stopTour} aria-label="Hentikan tur">
          <IconStop />
          <span className="iconbtn__text iconbtn__text--always">Berhenti</span>
        </button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
function dayIndex() {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  return Math.floor((now.getTime() - start.getTime()) / 86400000)
}

export function FactCard() {
  const focusOn = useApp((s) => s.focusOn)
  const today = useMemo(() => dayIndex() % FACT_POOL.length, [])
  const [index, setIndex] = useState(today)
  const [open, setOpen] = useState(true)
  const fact = FACT_POOL[index]
  const next = () => {
    let n = index
    while (n === index && FACT_POOL.length > 1) n = Math.floor(Math.random() * FACT_POOL.length)
    setIndex(n)
  }
  if (!open)
    return (
      <button className="factpill" onClick={() => setOpen(true)} aria-label="Tampilkan fakta acak">
        <IconSpark />
        <span>Fakta</span>
      </button>
    )
  return (
    <aside className="factcard" aria-label={index === today ? 'Fakta hari ini' : 'Fakta acak'}>
      <div className="factcard__head">
        <span className="factcard__kicker">
          <IconSpark /> {index === today ? 'Fakta hari ini' : 'Fakta acak'}
        </span>
        <button className="iconbtn iconbtn--ghost iconbtn--sm" onClick={() => setOpen(false)} aria-label="Tutup fakta">
          <IconClose />
        </button>
      </div>
      <p className="factcard__text" aria-live="polite">
        {fact.text}
      </p>
      <div className="factcard__actions">
        <button className="linkbtn" onClick={next}>
          Fakta lain
        </button>
        {fact.bodyId && (
          <button className="linkbtn" onClick={() => focusOn(fact.bodyId!)}>
            Lihat {BODY_MAP[fact.bodyId].name}
          </button>
        )}
      </div>
    </aside>
  )
}
