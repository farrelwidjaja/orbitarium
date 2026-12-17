import { useEffect, useRef, useState } from 'react'
import { BODY_MAP, NAV_ORDER } from '../data/bodies'
import type { Body } from '../data/types'
import { useApp } from '../state/store'
import { IconChevronUp, IconClose, IconCompare, IconHome, IconNext, IconPrev } from './Icons'

function useIsDesktop() {
  const [d, setD] = useState(() => window.matchMedia('(min-width: 900px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const on = () => setD(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return d
}

function PanelBody({ body }: { body: Body }) {
  return (
    <>
      <div className="panel__desc">
        {body.description.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <section className="panel__section" aria-labelledby="sec-data">
        <h3 id="sec-data" className="panel__h">
          Data kunci
        </h3>
        <dl className="stats">
          {body.stats.map((s) => (
            <div className="stat" key={s.label}>
              <dt>{s.label}</dt>
              <dd>
                <span className="stat__value">{s.value}</span>
                {s.note && <span className="stat__note">{s.note}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="panel__section" aria-labelledby="sec-sejarah">
        <h3 id="sec-sejarah" className="panel__h">
          Sejarah
        </h3>
        {body.history.map((p, i) => (
          <p key={i} className="panel__p">
            {p}
          </p>
        ))}
      </section>

      <section className="panel__section" aria-labelledby="sec-fakta">
        <h3 id="sec-fakta" className="panel__h">
          Fakta menarik
        </h3>
        <ul className="facts">
          {body.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </section>

      {body.missions.length > 0 && (
        <section className="panel__section" aria-labelledby="sec-misi">
          <h3 id="sec-misi" className="panel__h">
            Misi penjelajahan
          </h3>
          <ol className="missions">
            {body.missions.map((m) => (
              <li key={m.name}>
                <span className="missions__year">{m.year}</span>
                <div>
                  <strong>{m.name}</strong>
                  <p>{m.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}

export function InfoPanel() {
  const focus = useApp((s) => s.focus)
  const panelOpen = useApp((s) => s.panelOpen)
  const expanded = useApp((s) => s.sheetExpanded)
  const setExpanded = useApp((s) => s.setSheetExpanded)
  const overview = useApp((s) => s.overview)
  const closePanel = useApp((s) => s.closePanel)
  const focusOn = useApp((s) => s.focusOn)
  const openModal = useApp((s) => s.openModal)
  const desktop = useIsDesktop()
  const scroller = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; start: number } | null>(null)
  const [dragY, setDragY] = useState(0)

  // Gulir ke atas setiap ganti planet.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [focus])

  const open = Boolean(focus && panelOpen)
  if (!focus) return null
  const body = BODY_MAP[focus]
  const idx = NAV_ORDER.indexOf(focus)
  const prev = BODY_MAP[NAV_ORDER[(idx - 1 + NAV_ORDER.length) % NAV_ORDER.length]]
  const next = BODY_MAP[NAV_ORDER[(idx + 1) % NAV_ORDER.length]]

  const onPointerDown = (e: React.PointerEvent) => {
    if (desktop) return
    drag.current = { y: e.clientY, start: dragY }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    setDragY(e.clientY - drag.current.y)
  }
  const onPointerUp = () => {
    if (!drag.current) return
    const dy = dragY
    drag.current = null
    setDragY(0)
    if (dy < -50) setExpanded(true)
    else if (dy > 70) {
      if (expanded) setExpanded(false)
      else closePanel()
    }
  }

  const style = !desktop && dragY ? { transform: `translateY(${Math.max(dragY, expanded ? 0 : -window.innerHeight * 0.3)}px)`, transition: 'none' } : undefined

  return (
    <aside
      className={`panel ${open ? 'is-open' : ''} ${expanded ? 'is-expanded' : ''}`}
      aria-label={`Penjelasan ${body.name}`}
      aria-hidden={!open}
      inert={!open}
      style={style}
    >
      <div
        className="panel__grab"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <button
          className="panel__handle"
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Perkecil panel' : 'Perbesar panel'}
        >
          <i aria-hidden="true" />
          <IconChevronUp className={expanded ? 'flip' : ''} />
        </button>
        <header className="panel__head" key={body.id}>
          <p className="panel__kicker">
            <span className="dot" style={{ background: body.color }} aria-hidden="true" />
            {body.order}
          </p>
          <h2 className="panel__title">{body.name}</h2>
          <p className="panel__nick">
            “{body.nickname}” <span className="badge">{body.kind}</span>
          </p>
        </header>
        <button className="iconbtn iconbtn--ghost panel__close" onClick={closePanel} aria-label="Tutup panel, tetap mengikuti planet">
          <IconClose />
        </button>
      </div>

      <div className="panel__actions">
        <button className="btn" onClick={overview}>
          <IconHome /> Seluruh tata surya
        </button>
        <button className="btn btn--ghost" onClick={() => {
          useApp.getState().setCompare(0, body.id)
          openModal('bandingkan')
        }}>
          <IconCompare /> Bandingkan
        </button>
      </div>

      <div className="panel__scroll" ref={scroller} key={`s-${body.id}`}>
        <PanelBody body={body} />
        <nav className="panel__nav" aria-label="Navigasi planet">
          <button className="navcard" onClick={() => focusOn(prev.id)}>
            <IconPrev />
            <span>
              <small>Sebelumnya</small>
              {prev.name}
            </span>
          </button>
          <button className="navcard navcard--next" onClick={() => focusOn(next.id)}>
            <span>
              <small>Berikutnya</small>
              {next.name}
            </span>
            <IconNext />
          </button>
        </nav>
      </div>
    </aside>
  )
}

/** Tombol kecil untuk membuka lagi panel yang ditutup saat masih mengikuti planet. */
export function ReopenPanel() {
  const focus = useApp((s) => s.focus)
  const panelOpen = useApp((s) => s.panelOpen)
  const tour = useApp((s) => s.tour.active)
  const overview = useApp((s) => s.overview)
  if (!focus || panelOpen || tour) return null
  const body = BODY_MAP[focus]
  return (
    <div className="reopen">
      <button className="btn" onClick={() => useApp.setState({ panelOpen: true })}>
        Info {body.name}
      </button>
      <button className="btn btn--ghost" onClick={overview}>
        <IconHome /> Seluruh tata surya
      </button>
    </div>
  )
}
