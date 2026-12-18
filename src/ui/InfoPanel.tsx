import { useEffect, useRef, useState } from 'react'
import { BODY_MAP, NAV_ORDER } from '../data/bodies'
import { MOONS } from '../data/moons'
import { SMALL_BODIES } from '../data/small'
import { isBody, moonsOf, TARGET_MAP } from '../data/targets'
import type { Target } from '../data/types'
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

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="panel__section" aria-labelledby={`sec-${id}`}>
      <h3 id={`sec-${id}`} className="panel__h">
        {title}
      </h3>
      {children}
    </section>
  )
}

function PanelBody({ body }: { body: Target }) {
  const focusOn = useApp((s) => s.focusOn)
  const moons = isBody(body.id) ? moonsOf(body.id) : []
  const parent = body.parent ? BODY_MAP[body.parent] : null
  return (
    <>
      {parent && (
        <button type="button" className="chiplink" onClick={() => focusOn(parent.id)}>
          <IconPrev /> {`Kembali ke ${parent.name}`}
        </button>
      )}
      <div className="panel__desc">
        {body.description.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <Section id="data" title="Data kunci">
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
      </Section>

      {body.why && body.why.length > 0 && (
        <Section id="penting" title="Kenapa penting?">
          <ul className="facts">
            {body.why.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Section>
      )}

      {body.analogies && body.analogies.length > 0 && (
        <Section id="analogi" title="Supaya terbayang">
          <ul className="facts facts--analogy">
            {body.analogies.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Section>
      )}

      {moons.length > 0 && (
        <Section id="satelit" title="Satelit yang dikenal">
          <p className="panel__p panel__p--muted">
            Pilih untuk terbang ke satelitnya. Daftar ini hanya memuat satelit utama, bukan seluruh satelit yang diketahui.
          </p>
          <div className="moonchips">
            {moons.map((m) => (
              <button type="button" key={m.id} className="moonchip" onClick={() => focusOn(m.id)}>
                <span className="dot" style={{ background: m.color }} aria-hidden="true" />
                {m.name}
              </button>
            ))}
          </div>
        </Section>
      )}

      {body.history.length > 0 && (
        <Section id="sejarah" title="Sejarah">
          {body.history.map((p, i) => (
            <p key={i} className="panel__p">
              {p}
            </p>
          ))}
        </Section>
      )}

      <Section id="fakta" title="Tahukah kamu?">
        <ul className="facts">
          {body.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Section>

      {body.missions.length > 0 && (
        <Section id="misi" title="Misi penjelajahan">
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
        </Section>
      )}
    </>
  )
}

/** Urutan navigasi Sebelumnya/Berikutnya untuk kelompok target yang sedang dilihat. */
function navList(t: Target): string[] {
  if (isBody(t.id)) return NAV_ORDER
  if (t.group === 'satelit' && t.parent) return MOONS.filter((m) => m.parent === t.parent).map((m) => m.id)
  return SMALL_BODIES.map((b) => b.id)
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
  const body = TARGET_MAP[focus]
  if (!body) return null
  const list = navList(body)
  const idx = Math.max(0, list.indexOf(focus))
  const prev = TARGET_MAP[list[(idx - 1 + list.length) % list.length]]
  const next = TARGET_MAP[list[(idx + 1) % list.length]]
  const single = list.length < 2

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
        <button className="iconbtn iconbtn--ghost panel__close" onClick={closePanel} aria-label="Tutup panel, kamera tetap mengikuti">
          <IconClose />
        </button>
      </div>

      <div className="panel__actions">
        <button className="btn" onClick={overview}>
          <IconHome /> Seluruh tata surya
        </button>
        <button
          className="btn btn--ghost"
          onClick={() => {
            useApp.getState().setCompare(0, body.id)
            openModal('bandingkan')
          }}
        >
          <IconCompare /> Bandingkan
        </button>
      </div>

      <div className="panel__scroll" ref={scroller} key={`s-${body.id}`}>
        <PanelBody body={body} />
        {!single && (
          <nav className="panel__nav" aria-label="Navigasi benda langit">
            <button className="navcard" onClick={() => focusOn(prev.id)} aria-label={`Sebelumnya: ${prev.name}`}>
              <IconPrev />
              <span>
                <small>Sebelumnya</small> <span>{prev.name}</span>
              </span>
            </button>
            <button className="navcard navcard--next" onClick={() => focusOn(next.id)} aria-label={`Berikutnya: ${next.name}`}>
              <span>
                <small>Berikutnya</small> <span>{next.name}</span>
              </span>
              <IconNext />
            </button>
          </nav>
        )}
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
  const body = TARGET_MAP[focus]
  if (!body) return null
  return (
    <div className="reopen">
      <button className="btn" onClick={() => useApp.setState({ panelOpen: true })}>
        {`Info ${body.name}`}
      </button>
      <button className="btn btn--ghost" onClick={overview}>
        <IconHome /> Seluruh tata surya
      </button>
    </div>
  )
}
