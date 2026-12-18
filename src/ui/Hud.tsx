import { useEffect, useMemo, useRef, useState } from 'react'
import { BODIES, BODY_MAP, FACT_POOL, TOUR_ORDER } from '../data/bodies'
import { SMALL_BODIES } from '../data/small'
import { isBody, moonsOf, TARGET_MAP } from '../data/targets'
import { formatDate } from '../lib/format'
import { CAM_INPUT, zoomStep } from '../state/camInput'
import { SIM, simDate } from '../state/sim'
import { SPEEDS, useApp } from '../state/store'
import {
  IconClose,
  IconCalendar,
  IconCompare,
  IconHelp,
  IconHome,
  IconMinus,
  IconPlus,
  IconMute,
  IconNext,
  IconPause,
  IconPlay,
  IconPrev,
  IconRefresh,
  IconReverse,
  IconSearch,
  IconSettings,
  IconSound,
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
  const soundOn = useApp((s) => s.soundOn)
  const toggle = useApp((s) => s.toggle)
  return (
    <header className="topbar">
      <button className="brand" onClick={overview} aria-label="Orbitarium, kembali ke seluruh tata surya" data-tip="Orbitarium — kembali ke seluruh tata surya">
        <span className="brand__mark" aria-hidden="true" />
        <span className="brand__name">Orbitarium</span>
      </button>
      <nav className="topbar__actions" aria-label="Menu utama">
        <button className="iconbtn" onClick={() => openModal('cari')} aria-label="Cari planet, satelit, atau komet" title="Cari (/)">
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
        <button
          className={`iconbtn iconbtn--round ${soundOn ? 'is-on' : ''}`}
          onClick={() => toggle('soundOn')}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Matikan suara latar' : 'Nyalakan suara latar'}
          title={soundOn ? 'Matikan suara (S)' : 'Nyalakan suara (S)'}
        >
          {soundOn ? <IconSound /> : <IconMute />}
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
/** Satu tombol zoom: klik = satu langkah halus, tahan = zoom terus. */
function ZoomButton({ dir }: { dir: 1 | -1 }) {
  const timer = useRef<number | null>(null)
  const held = useRef(false)
  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    if (held.current) CAM_INPUT.hold = 0
    held.current = false
  }
  useEffect(() => stop, [])
  const label = dir > 0 ? 'Perbesar' : 'Perkecil'
  return (
    <button
      type="button"
      className="camctl__btn"
      aria-label={label}
      data-tip={label}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        stop()
        zoomStep(dir)
        timer.current = window.setTimeout(() => {
          held.current = true
          CAM_INPUT.hold = dir
        }, 350)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // Klik dari papan ketik (Enter/Spasi) tidak melewati pointerdown.
        if (e.detail === 0) zoomStep(dir)
      }}
    >
      {dir > 0 ? <IconPlus /> : <IconMinus />}
    </button>
  )
}

/** Tombol zoom di layar dan tombol kembali ke seluruh tata surya. */
export function CameraControls() {
  const overview = useApp((s) => s.overview)
  return (
    <div className="camctl" role="group" aria-label="Kontrol kamera">
      <div className="camctl__zoom">
        <ZoomButton dir={1} />
        <ZoomButton dir={-1} />
      </div>
      <button
        type="button"
        className="camctl__home"
        onClick={overview}
        aria-label="Kembali ke seluruh tata surya"
        data-tip="Kembali ke seluruh tata surya"
      >
        <IconHome />
        <span className="camctl__text">Seluruh</span>
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function ListItem({ id, name, color, tag }: { id: string; name: string; color: string; tag?: string }) {
  const focus = useApp((s) => s.focus)
  const focusOn = useApp((s) => s.focusOn)
  const setHover = useApp((s) => s.setHover)
  return (
    <li>
      <button
        className={`bodylist__item ${focus === id ? 'is-active' : ''}`}
        aria-current={focus === id ? 'true' : undefined}
        onClick={() => focusOn(id)}
        onPointerEnter={() => setHover(id)}
        onPointerLeave={() => setHover(null)}
        onFocus={() => setHover(id)}
        onBlur={() => setHover(null)}
      >
        <span className="dot" style={{ background: color }} aria-hidden="true" />
        <span className="bodylist__name">{name}</span>
        {tag && <span className="bodylist__tag">{tag}</span>}
      </button>
    </li>
  )
}

export function BodyList() {
  const focus = useApp((s) => s.focus)
  const parent = focus ? TARGET_MAP[focus]?.parent : undefined
  const moonParent = parent ?? (focus && isBody(focus) && moonsOf(focus).length > 0 ? focus : null)
  return (
    <nav className="bodylist" aria-label="Daftar benda langit">
      <p className="bodylist__title">Tata surya</p>
      <ul>
        {BODIES.map((b) => (
          <ListItem key={b.id} id={b.id} name={b.name} color={b.color} tag={b.bodyClass === 'katai' ? 'katai' : undefined} />
        ))}
      </ul>
      {moonParent && (
        <>
          <p className="bodylist__title bodylist__title--sub">{`Satelit ${BODY_MAP[moonParent].name}`}</p>
          <ul>
            {moonsOf(moonParent).map((m) => (
              <ListItem key={m.id} id={m.id} name={m.name} color={m.color} />
            ))}
          </ul>
        </>
      )}
      <p className="bodylist__title bodylist__title--sub">Komet dan asteroid</p>
      <ul>
        {SMALL_BODIES.map((b) => (
          <ListItem key={b.id} id={b.id} name={b.name} color={b.color} />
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

function toInputDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function ElapsedText() {
  const [days, setDays] = useState(() => Math.round(SIM.days))
  useEffect(() => {
    const id = setInterval(() => setDays(Math.round(SIM.days)), 250)
    return () => clearInterval(id)
  }, [])
  if (days === 0) return <>Hari ini</>
  const abs = Math.abs(days).toLocaleString('id-ID')
  return <>{days > 0 ? `${abs} hari setelah hari ini` : `${abs} hari sebelum hari ini`}</>
}

function TimePopover({ onClose }: { onClose: () => void }) {
  const timeDir = useApp((s) => s.timeDir)
  const setTimeDir = useApp((s) => s.setTimeDir)
  const timeScale = useApp((s) => s.timeScale)
  const setDate = useApp((s) => s.setDate)
  const resetDate = useApp((s) => s.resetDate)
  const [value, setValue] = useState(() => toInputDate(simDate()))
  const sp = SPEEDS.find((x) => x.value === timeScale)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="timepop" role="dialog" aria-label="Atur waktu simulasi">
      <div className="timepop__head">
        <strong>Atur waktu simulasi</strong>
        <button className="iconbtn iconbtn--ghost iconbtn--sm" onClick={onClose} aria-label="Tutup pengaturan waktu">
          <IconClose />
        </button>
      </div>
      <label className="timepop__field">
        <span>Pilih tanggal</span>
        <input
          type="date"
          value={value}
          min="1900-01-01"
          max="2100-12-31"
          onChange={(e) => {
            setValue(e.target.value)
            const [y, m, d] = e.target.value.split('-').map(Number)
            if (y && m && d) setDate(new Date(y, m - 1, d, 12))
          }}
        />
      </label>
      <p className="timepop__elapsed">
        <ElapsedText />
      </p>
      <div className="timepop__row" role="radiogroup" aria-label="Arah waktu">
        <button role="radio" aria-checked={timeDir === 1} className={`chipbtn ${timeDir === 1 ? 'is-on' : ''}`} onClick={() => setTimeDir(1)}>
          <IconPlay /> Maju
        </button>
        <button role="radio" aria-checked={timeDir === -1} className={`chipbtn ${timeDir === -1 ? 'is-on' : ''}`} onClick={() => setTimeDir(-1)}>
          <IconReverse /> Mundur
        </button>
        <button
          className="chipbtn"
          onClick={() => {
            resetDate()
            setValue(toInputDate(simDate()))
          }}
        >
          Hari Ini
        </button>
      </div>
      {sp && (
        <p className="timepop__note">
          Kecepatan {sp.name.toLowerCase()}: {sp.explain}.
        </p>
      )}
      <p className="timepop__note">
        Posisi simulasi edukatif: orbit planet disederhanakan, jadi letaknya mendekati posisi sebenarnya, bukan perhitungan astronomi yang presisi.
      </p>
    </div>
  )
}

export function TimeControls() {
  const paused = useApp((s) => s.paused)
  const timeScale = useApp((s) => s.timeScale)
  const timeDir = useApp((s) => s.timeDir)
  const togglePause = useApp((s) => s.togglePause)
  const setTimeScale = useApp((s) => s.setTimeScale)
  const setTimeDir = useApp((s) => s.setTimeDir)
  const resetDate = useApp((s) => s.resetDate)
  const [pop, setPop] = useState(false)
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
      <button
        className={`timebar__dir ${timeDir === -1 ? 'is-on' : ''}`}
        onClick={() => setTimeDir(timeDir === 1 ? -1 : 1)}
        aria-pressed={timeDir === -1}
        aria-label={timeDir === -1 ? 'Waktu berjalan mundur. Ubah ke maju' : 'Putar waktu mundur'}
        title={timeDir === -1 ? 'Waktu mundur (klik untuk maju)' : 'Putar waktu mundur'}
      >
        <IconReverse />
      </button>
      <div className={`seg ${paused ? 'is-paused' : ''}`} role="radiogroup" aria-label="Kecepatan waktu">
        {SPEEDS.map((sp) => {
          const on = timeScale === sp.value
          return (
            <button
              key={sp.value}
              role="radio"
              aria-checked={on}
              className={`seg__btn ${on ? 'is-on' : ''}`}
              onClick={() => setTimeScale(sp.value)}
              title={`${sp.name}: ${sp.explain}`}
              aria-label={`${sp.name}, ${sp.explain}`}
            >
              {sp.label}
            </button>
          )
        })}
      </div>
      <button className="timebar__date" onClick={() => setPop((v) => !v)} aria-expanded={pop} aria-label="Atur tanggal dan arah waktu">
        <span className="timebar__label">
          {paused ? 'Dijeda' : timeDir === -1 ? 'Mundur' : 'Tanggal simulasi'}
          <IconCalendar />
        </span>
        <span className="timebar__value">
          <SimDateText />
        </span>
      </button>
      <button className="timebar__reset" onClick={resetDate} aria-label="Kembali ke tanggal hari ini" title="Hari Ini">
        <IconRefresh />
      </button>
      {pop && <TimePopover onClose={() => setPop(false)} />}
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
          {`Tur ${tour.index + 1} / ${TOUR_ORDER.length}`}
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

const FACT_KEY = 'orbitarium:kartu-fakta'

export function FactCard() {
  const focusOn = useApp((s) => s.focusOn)
  const today = useMemo(() => dayIndex() % FACT_POOL.length, [])
  const [index, setIndex] = useState(today)
  // Kartu yang sudah ditutup tetap tertutup saat halaman dimuat ulang atau logo diklik.
  // Tombol "Fakta" kecil tetap ada untuk membukanya lagi.
  const [open, setOpenState] = useState(() => {
    try {
      return localStorage.getItem(FACT_KEY) !== 'tutup'
    } catch {
      return true
    }
  })
  const setOpen = (v: boolean) => {
    setOpenState(v)
    try {
      if (v) localStorage.removeItem(FACT_KEY)
      else localStorage.setItem(FACT_KEY, 'tutup')
    } catch {
      /* penyimpanan tidak tersedia, cukup diingat selama sesi ini */
    }
  }
  const fact = FACT_POOL[index]
  const next = () => {
    let n = index
    while (n === index && FACT_POOL.length > 1) n = Math.floor(Math.random() * FACT_POOL.length)
    setIndex(n)
  }
  if (!open)
    return (
      <button className="factpill" onClick={() => setOpen(true)} aria-label="Tampilkan kartu fakta">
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
            {`Lihat ${BODY_MAP[fact.bodyId].name}`}
          </button>
        )}
      </div>
    </aside>
  )
}
