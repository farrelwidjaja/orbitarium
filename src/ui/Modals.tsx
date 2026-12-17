import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BODIES, BODY_MAP } from '../data/bodies'
import type { BodyId } from '../data/types'
import { fullscreenSupported, normalize, toggleFullscreen } from '../lib/format'
import { useApp, type Quality } from '../state/store'
import { IconClose, IconEyeOff, IconExpand, IconShrink } from './Icons'

function Dialog({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current?.querySelector<HTMLElement>('button, input, select')
    first?.focus({ preventScroll: true })
    const body = ref.current?.querySelector<HTMLElement>('.modal__body')
    if (body) body.scrollTop = 0
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !ref.current) return
      const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, [tabindex="0"]'))
      if (!f.length) return
      const a = f[0]
      const z = f[f.length - 1]
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      prev?.focus?.()
    }
  }, [])
  return (
    <div className="modal" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal__box ${className}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="modal__head">
          <h2>{title}</h2>
          <button className="iconbtn iconbtn--ghost" onClick={onClose} aria-label="Tutup">
            <IconClose />
          </button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
function Switch({ label, desc, checked, onChange, kbd }: { label: string; desc?: string; checked: boolean; onChange: () => void; kbd?: string }) {
  return (
    <button className="switch" role="switch" aria-checked={checked} onClick={onChange}>
      <span className="switch__text">
        <span className="switch__label">
          {label}
          {kbd && <kbd aria-hidden="true">{kbd}</kbd>}
        </span>
        {desc && <span className="switch__desc">{desc}</span>}
      </span>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__thumb" />
      </span>
      <span className="switch__state">{checked ? 'Aktif' : 'Mati'}</span>
    </button>
  )
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const id = `seg-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div className="field">
      <span className="field__label" id={id}>
        {label}
      </span>
      <div className="seg seg--wide" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button key={o.value} role="radio" aria-checked={value === o.value} className={`seg__btn ${value === o.value ? 'is-on' : ''}`} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

const QUALITY_NAMES = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi' } as const

export function SettingsModal() {
  const s = useApp()
  const fsOk = useMemo(() => fullscreenSupported(), [])
  const close = () => s.openModal(null)
  return (
    <Dialog title="Tampilan" onClose={close}>
      <div className="stack">
        <Switch label="Label nama" kbd="L" checked={s.showLabels} onChange={() => s.toggle('showLabels')} />
        <Switch label="Garis orbit" kbd="O" checked={s.showOrbits} onChange={() => s.toggle('showOrbits')} />
        <Switch label="Sabuk asteroid" checked={s.showBelt} onChange={() => s.toggle('showBelt')} />
        <Segmented
          label="Skala"
          value={s.scaleMode}
          onChange={s.setScaleMode}
          options={[
            { value: 'sinematik', label: 'Sinematik' },
            { value: 'realistis', label: 'Lebih realistis' },
          ]}
        />
        <p className="hint">
          {s.scaleMode === 'sinematik'
            ? 'Jarak dan ukuran dipadatkan supaya semua planet enak dilihat.'
            : 'Jarak antarplanet sebanding dengan aslinya dan ukuran planet sebanding satu sama lain. Matahari diperkecil agar tidak menelan orbit Merkurius. Pada skala asli yang sesungguhnya, planet akan lebih kecil dari satu piksel.'}
        </p>
        <Segmented<Quality>
          label="Kualitas grafis"
          value={s.quality}
          onChange={s.setQuality}
          options={[
            { value: 'otomatis', label: 'Otomatis' },
            { value: 'rendah', label: 'Rendah' },
            { value: 'sedang', label: 'Sedang' },
            { value: 'tinggi', label: 'Tinggi' },
          ]}
        />
        {s.quality === 'otomatis' && <p className="hint">Saat ini: {QUALITY_NAMES[s.autoQuality]}. Kualitas turun sendiri bila perangkat mulai berat.</p>}
        <div className="row">
          {fsOk && (
            <button className="btn" onClick={toggleFullscreen}>
              {s.isFullscreen ? <IconShrink /> : <IconExpand />}
              {s.isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
              <kbd aria-hidden="true">F</kbd>
            </button>
          )}
          <button
            className="btn btn--ghost"
            onClick={() => {
              close()
              s.toggle('uiHidden')
            }}
          >
            <IconEyeOff /> Sembunyikan UI <kbd aria-hidden="true">H</kbd>
          </button>
        </div>
      </div>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
const SHORTCUTS: [string, string][] = [
  ['Spasi', 'Jeda atau lanjutkan waktu'],
  ['← →', 'Pindah ke planet sebelumnya atau berikutnya'],
  ['Esc', 'Kembali ke seluruh tata surya'],
  ['F', 'Layar penuh'],
  ['L', 'Label nama'],
  ['O', 'Garis orbit'],
  ['H', 'Sembunyikan atau tampilkan UI'],
  ['T', 'Mulai atau hentikan Tur Sinematik'],
  ['/', 'Cari planet'],
]

export function HelpModal() {
  const close = () => {
    try {
      localStorage.setItem('orbitarium-bantuan', '1')
    } catch {
      /* penyimpanan lokal tidak tersedia */
    }
    useApp.getState().openModal(null)
  }
  return (
    <Dialog title="Cara pakai" onClose={close} className="modal__box--help">
      <ul className="howto">
        <li>
          <strong>Putar dan geser.</strong> Seret dengan mouse atau satu jari untuk memutar kamera. Klik kanan atau dua jari untuk menggeser.
        </li>
        <li>
          <strong>Perbesar.</strong> Gulir mouse atau cubit layar.
        </li>
        <li>
          <strong>Pilih planet.</strong> Klik planet, labelnya, atau namanya di daftar. Kamera akan terbang dan mengikutinya.
        </li>
        <li>
          <strong>Kembali.</strong> Klik ruang kosong, tekan Esc, atau tombol Seluruh tata surya.
        </li>
        <li>
          <strong>Tur Sinematik.</strong> Kamera berkeliling dari Merkurius sampai Neptunus dengan satu fakta di tiap planet.
        </li>
      </ul>
      <h3 className="panel__h">Pintasan keyboard</h3>
      <dl className="shortcuts">
        {SHORTCUTS.map(([k, v]) => (
          <div key={k}>
            <dt>
              <kbd>{k}</kbd>
            </dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <button className="btn btn--primary btn--block" onClick={close} data-autofocus>
        Mulai menjelajah
      </button>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
export function SearchModal() {
  const focusOn = useApp((s) => s.focusOn)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const results = useMemo(() => {
    const n = normalize(q)
    if (!n) return BODIES
    return BODIES.filter((b) =>
      [b.name, b.nickname, b.kind, ...(b.moons?.map((m) => m.name) ?? [])].some((t) => normalize(t).includes(n)),
    )
  }, [q])
  const pick = (id: BodyId) => focusOn(id)
  return (
    <Dialog title="Cari planet" onClose={() => useApp.getState().openModal(null)} className="modal__box--search">
      <input
        className="search__input"
        type="search"
        placeholder="Ketik nama planet, julukan, atau bulan"
        value={q}
        data-autofocus
        aria-label="Cari planet"
        aria-controls="search-results"
        aria-activedescendant={results[active] ? `res-${results[active].id}` : undefined}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(a + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(a - 1, 0))
          } else if (e.key === 'Enter' && results[active]) {
            // Cegah Enter yang sama "menekan" tombol yang menerima fokus setelah dialog tertutup.
            e.preventDefault()
            pick(results[active].id)
          }
        }}
      />
      <ul className="search__results" id="search-results" role="listbox" aria-label="Hasil pencarian">
        {results.map((b, i) => (
          <li key={b.id} id={`res-${b.id}`} role="option" aria-selected={i === active}>
            <button className={`search__item ${i === active ? 'is-active' : ''}`} onClick={() => pick(b.id)} onPointerEnter={() => setActive(i)} tabIndex={-1}>
              <span className="dot" style={{ background: b.color }} aria-hidden="true" />
              <span className="search__name">{b.name}</span>
              <span className="search__meta">
                {b.nickname} · {b.kind}
              </span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="search__empty">Tidak ada yang cocok. Coba ketik “Mars” atau “cincin”.</li>}
      </ul>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
const ROWS: [keyof (typeof BODIES)[number]['compare'], string][] = [
  ['diameter', 'Diameter'],
  ['distance', 'Jarak dari Matahari'],
  ['day', 'Satu hari'],
  ['year', 'Satu tahun'],
  ['temperature', 'Suhu'],
  ['moons', 'Bulan'],
  ['gravity', 'Gravitasi'],
]

function SizeCompare({ a, b }: { a: BodyId; b: BodyId }) {
  const A = BODY_MAP[a]
  const B = BODY_MAP[b]
  const max = Math.max(A.radiusKm, B.radiusKm)
  const R = 78
  const ra = Math.max((A.radiusKm / max) * R, 1.2)
  const rb = Math.max((B.radiusKm / max) * R, 1.2)
  const ratio = A.radiusKm >= B.radiusKm ? A.radiusKm / B.radiusKm : B.radiusKm / A.radiusKm
  const bigger = A.radiusKm >= B.radiusKm ? A : B
  const smaller = bigger === A ? B : A
  const tiny = Math.min(ra, rb) < 3
  return (
    <figure className="sizecmp">
      <svg viewBox="0 0 360 180" role="img" aria-label={`Perbandingan ukuran ${A.name} dan ${B.name}`}>
        <defs>
          {[A, B].map((x) => (
            <radialGradient key={x.id} id={`g-${x.id}`} cx="35%" cy="35%" r="75%">
              <stop offset="0" stopColor={x.color} stopOpacity="1" />
              <stop offset="1" stopColor="#050507" stopOpacity="1" />
            </radialGradient>
          ))}
        </defs>
        <line x1="10" x2="350" y1={170} y2={170} stroke="rgba(247,243,236,.18)" />
        <circle cx={95} cy={170 - ra - 4} r={ra} fill={`url(#g-${A.id})`} />
        <circle cx={265} cy={170 - rb - 4} r={rb} fill={`url(#g-${B.id})`} />
        {A.id === B.id && <text x="180" y="20" textAnchor="middle" fill="#A8A29E" fontSize="12">Pilih dua benda yang berbeda</text>}
      </svg>
      <figcaption>
        {A.id === B.id
          ? 'Ukurannya sama, karena bendanya sama.'
          : `${bigger.name} sekitar ${ratio.toLocaleString('id-ID', { maximumFractionDigits: ratio < 10 ? 1 : 0 })} kali lebih lebar daripada ${smaller.name}.`}
        {tiny && ' Benda yang lebih kecil hampir tak terlihat pada skala ini.'}
      </figcaption>
    </figure>
  )
}

export function CompareModal() {
  const compare = useApp((s) => s.compare)
  const setCompare = useApp((s) => s.setCompare)
  const [a, b] = compare
  return (
    <Dialog title="Bandingkan planet" onClose={() => useApp.getState().openModal(null)} className="modal__box--wide">
      <div className="cmp__pickers">
        {([0, 1] as const).map((slot) => (
          <label key={slot} className="field">
            <span className="field__label">{slot === 0 ? 'Benda pertama' : 'Benda kedua'}</span>
            <select value={compare[slot]} onChange={(e) => setCompare(slot, e.target.value as BodyId)} className="select">
              {BODIES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                  {x.bodyClass === 'katai' ? ' (planet katai)' : ''}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <SizeCompare a={a} b={b} />
      <div className="cmp__tablewrap">
        <table className="cmp__table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Data</span>
              </th>
              <th scope="col">{BODY_MAP[a].name}</th>
              <th scope="col">{BODY_MAP[b].name}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Jenis</th>
              <td>{BODY_MAP[a].kind}</td>
              <td>{BODY_MAP[b].kind}</td>
            </tr>
            {ROWS.map(([k, label]) => (
              <tr key={k}>
                <th scope="row">{label}</th>
                <td>{BODY_MAP[a].compare[k]}</td>
                <td>{BODY_MAP[b].compare[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Dialog>
  )
}
