import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BODIES, BODY_MAP } from '../data/bodies'
import { isBody, TARGET_MAP, TARGETS } from '../data/targets'
import type { Target } from '../data/types'
import { fullscreenSupported, normalize, toggleFullscreen } from '../lib/format'
import { QUALITY_LABEL, useApp, type Quality } from '../state/store'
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

export function SettingsModal() {
  const s = useApp()
  const fsOk = useMemo(() => fullscreenSupported(), [])
  const close = () => s.openModal(null)
  return (
    <Dialog title="Tampilan" onClose={close}>
      <div className="stack">
        <Switch label="Label nama" kbd="L" checked={s.showLabels} onChange={() => s.toggle('showLabels')} />
        <Switch label="Garis orbit" kbd="O" checked={s.showOrbits} onChange={() => s.toggle('showOrbits')} />
        <Switch label="Satelit" desc="Bulan-bulan planet, muncul saat kamera mendekat." checked={s.showMoons} onChange={() => s.toggle('showMoons')} />
        <Switch label="Komet" desc="Halley, Encke, dan 67P beserta ekornya." checked={s.showComets} onChange={() => s.toggle('showComets')} />
        <Switch label="Asteroid" desc="Sabuk asteroid, Ceres, Vesta, dan Bennu." checked={s.showBelt} onChange={() => s.toggle('showBelt')} />
        <Switch label="Hujan meteor" kbd="M" desc="Efek ilustrasi bintang jatuh, dengan penjelasan singkat." checked={s.showMeteors} onChange={() => s.toggle('showMeteors')} />
        <Switch label="Suara latar" kbd="S" desc="Dengung antariksa yang dibuat langsung oleh peramban. Mati sampai kamu menyalakannya." checked={s.soundOn} onChange={() => s.toggle('soundOn')} />
        {s.soundOn && (
          <label className="field">
            <span className="field__label">{`Volume ${Math.round(s.volume * 100)}%`}</span>
            <input className="range" type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => s.setVolume(Number(e.target.value))} aria-label="Volume suara latar" />
          </label>
        )}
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
            { value: 'ultra', label: 'Ultra' },
          ]}
        />
        <p className="hint">
          {s.quality === 'otomatis'
            ? `Saat ini: ${QUALITY_LABEL[s.autoQuality]}. Kualitas turun sendiri bila perangkat mulai berat, lalu naik lagi saat sudah lancar.`
            : s.quality === 'ultra'
              ? 'Ultra memakai tekstur 4K dan detail paling tinggi. Cocok untuk komputer dengan kartu grafis yang kuat.'
              : 'Kualitas tetap seperti yang kamu pilih.'}
        </p>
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
  ['← →', 'Pindah ke benda sebelumnya atau berikutnya'],
  ['Esc atau 0', 'Kembali ke seluruh tata surya'],
  ['+ −', 'Perbesar atau perkecil'],
  ['F', 'Layar penuh'],
  ['L', 'Label nama'],
  ['O', 'Garis orbit'],
  ['H', 'Sembunyikan atau tampilkan UI'],
  ['T', 'Mulai atau hentikan Tur Sinematik'],
  ['/', 'Cari planet, satelit, atau komet'],
  ['M', 'Hujan meteor'],
  ['S', 'Suara latar'],
  ['?', 'Buka bantuan ini'],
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
          <strong>Putar dan geser.</strong> Seret dengan mouse atau satu jari untuk memutar kamera. Untuk menggeser, seret dengan klik kanan, atau seret dengan dua jari di layar sentuh.
        </li>
        <li>
          <strong>Perbesar dan perkecil.</strong> Gulir mouse, cubit layar, atau pakai tombol + dan − di layar. Tahan tombolnya untuk zoom terus.
        </li>
        <li>
          <strong>Pilih benda.</strong> Klik planet, satelit, komet, labelnya, atau namanya di daftar. Kamera akan terbang dan mengikutinya.
        </li>
        <li>
          <strong>Kembali.</strong> Tekan tombol Seluruh, logo Orbitarium, Esc, atau klik ruang kosong. Panel info ikut tertutup.
        </li>
        <li>
          <strong>Tur Sinematik.</strong> Kamera berkeliling dari Merkurius sampai Neptunus dengan satu fakta di tiap planet. Bisa dijeda, dilewati, atau dihentikan.
        </li>
        <li>
          <strong>Waktu.</strong> Pilih kecepatan, putar mundur, atau ketuk tanggal untuk melompat ke hari tertentu. Posisi di sini adalah simulasi edukatif, bukan perhitungan astronomi presisi.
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
      <h3 className="panel__h">Sumber data dan gambar</h3>
      <p className="hint">
        Data planet dan satelit dari NASA Planetary Fact Sheet dan NASA Science. Peta Bumi siang dan malam memakai citra NASA Blue Marble dan Earth at Night (domain publik). Permukaan planet lain digambar secara prosedural. Ukuran dan jarak memakai skala visual supaya semuanya terlihat.
      </p>
      <button className="btn btn--primary btn--block" onClick={close} data-autofocus>
        Mulai menjelajah
      </button>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
function levenshtein(a: string, b: string) {
  if (a === b) return 0
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]
}

const GROUP_LABEL: Record<Target['group'], string> = {
  bintang: 'Bintang',
  planet: 'Planet',
  katai: 'Planet katai',
  satelit: 'Satelit',
  komet: 'Komet',
  asteroid: 'Asteroid',
}

/** Kata yang dipakai untuk mencocokkan pencarian, sudah dinormalkan. */
const SEARCH_INDEX = TARGETS.map((t) => ({
  t,
  name: normalize(t.name),
  words: [t.name, t.nickname, t.kind, ...(t.keywords ?? [])].map(normalize),
}))

/**
 * Pencarian yang memaafkan salah ketik. Cocok persis atau sebagian diutamakan.
 * Kalau tidak ada, dipakai jarak Levenshtein ke nama, sehingga "jupitr" tetap
 * menemukan Jupiter dan muncul saran "Maksudmu Jupiter?".
 */
export function searchTargets(q: string): { results: Target[]; suggestion: Target | null } {
  const n = normalize(q)
  if (!n) return { results: TARGETS.filter((t) => t.group !== 'satelit'), suggestion: null }
  const scored: { t: Target; score: number }[] = []
  for (const e of SEARCH_INDEX) {
    let score = 0
    if (e.name === n) score = 100
    else if (e.name.startsWith(n)) score = 80
    else if (e.name.includes(n)) score = 60
    else if (e.words.some((w) => w.includes(n))) score = 40
    if (score) scored.push({ t: e.t, score })
  }
  if (scored.length) {
    scored.sort((a, b) => b.score - a.score)
    return { results: scored.map((x) => x.t), suggestion: null }
  }
  const limit = n.length <= 3 ? 1 : n.length <= 6 ? 2 : 3
  const fuzzy: { t: Target; d: number }[] = []
  for (const e of SEARCH_INDEX) {
    const d = Math.min(levenshtein(n, e.name), levenshtein(n, e.name.slice(0, n.length)) + 0.5)
    if (d <= limit) fuzzy.push({ t: e.t, d })
  }
  fuzzy.sort((a, b) => a.d - b.d)
  return { results: fuzzy.map((x) => x.t), suggestion: fuzzy[0]?.t ?? null }
}

export function SearchModal() {
  const focusOn = useApp((s) => s.focusOn)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const { results, suggestion } = useMemo(() => searchTargets(q), [q])
  const pick = (id: string) => focusOn(id)
  return (
    <Dialog title="Cari" onClose={() => useApp.getState().openModal(null)} className="modal__box--search">
      <input
        className="search__input"
        type="search"
        placeholder="Planet, satelit, komet, atau julukan"
        value={q}
        data-autofocus
        aria-label="Cari planet, satelit, atau komet"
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
      {suggestion && (
        <p className="search__suggest" role="status">
          <button type="button" className="linkbtn" onClick={() => pick(suggestion.id)}>
            {`Maksudmu ${suggestion.name}?`}
          </button>
        </p>
      )}
      <ul className="search__results" id="search-results" role="listbox" aria-label="Hasil pencarian">
        {results.map((b, i) => (
          <li key={b.id} id={`res-${b.id}`} role="option" aria-selected={i === active}>
            <button className={`search__item ${i === active ? 'is-active' : ''}`} onClick={() => pick(b.id)} onPointerEnter={() => setActive(i)} tabIndex={-1}>
              <span className="dot" style={{ background: b.color }} aria-hidden="true" />
              <span className="search__name">{b.name}</span>
              <span className="search__meta">{`${GROUP_LABEL[b.group]} · ${b.nickname}`}</span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="search__empty">Tidak ada yang cocok. Coba ketik “Mars”, “Titan”, atau “Halley”.</li>}
      </ul>
      {!q && <p className="hint">Satelit bisa dicari dengan namanya, misalnya Europa, Titan, atau Triton.</p>}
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
  ['moons', 'Satelit alami'],
  ['gravity', 'Gravitasi'],
]

const fmtNum = (n: number, d = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: d })

function bigNumber(n: number) {
  if (n >= 1e6) return `${fmtNum(n / 1e6, n >= 1e7 ? 0 : 1)} juta`
  if (n >= 1e4) return fmtNum(Math.round(n / 100) * 100)
  return fmtNum(n, n < 10 ? 1 : 0)
}

function lengthText(cm: number) {
  if (cm < 100) return `${fmtNum(cm, cm < 10 ? 1 : 0)} cm`
  if (cm < 100000) return `${fmtNum(cm / 100, cm < 1000 ? 1 : 0)} meter`
  return `${fmtNum(cm / 100000, 1)} km`
}

function SizeCompare({ a, b }: { a: string; b: string }) {
  const A = TARGET_MAP[a]
  const B = TARGET_MAP[b]
  const [visual, setVisual] = useState(false)
  const max = Math.max(A.radiusKm, B.radiusKm)
  const R = 78
  // Skala visual memakai akar pangkat tiga supaya benda kecil tetap terlihat. Skala nyata memakai rasio asli.
  const scale = (r: number) => (visual ? Math.cbrt(r / max) : r / max) * R
  const ra = Math.max(scale(A.radiusKm), 1.2)
  const rb = Math.max(scale(B.radiusKm), 1.2)
  const bigger = A.radiusKm >= B.radiusKm ? A : B
  const smaller = bigger === A ? B : A
  const ratio = bigger.radiusKm / smaller.radiusKm
  const volume = ratio ** 3
  const tiny = Math.min(ra, rb) < 3
  return (
    <figure className="sizecmp">
      <div className="seg sizecmp__mode" role="radiogroup" aria-label="Skala gambar">
        <button role="radio" aria-checked={!visual} className={`seg__btn ${!visual ? 'is-on' : ''}`} onClick={() => setVisual(false)}>
          Lebih nyata
        </button>
        <button role="radio" aria-checked={visual} className={`seg__btn ${visual ? 'is-on' : ''}`} onClick={() => setVisual(true)}>
          Skala visual
        </button>
      </div>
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
        {A.id === B.id && (
          <text x="180" y="20" textAnchor="middle" fill="#A8A29E" fontSize="12">
            Pilih dua benda yang berbeda
          </text>
        )}
      </svg>
      <figcaption>
        {A.id === B.id ? (
          'Ukurannya sama, karena bendanya sama.'
        ) : (
          <>
            <span className="sizecmp__lead">{`${bigger.name} sekitar ${fmtNum(ratio, ratio < 10 ? 1 : 0)} kali lebih lebar daripada ${smaller.name}.`}</span>
            {` Volumenya sekitar ${bigNumber(volume)} kali, jadi kira-kira ${bigNumber(volume)} ${smaller.name} bisa muat di dalam ${bigger.name} kalau isinya dilebur. `}
            {`Kalau ${smaller.name} sebesar kelereng (1,5 cm), ${bigger.name} kira-kira sebesar ${lengthText(1.5 * ratio)}.`}
          </>
        )}
        {visual && ' Gambar memakai skala visual, jadi selisihnya tampak lebih kecil daripada aslinya.'}
        {!visual && tiny && ' Benda yang lebih kecil hampir tak terlihat pada skala nyata. Coba Skala visual.'}
      </figcaption>
    </figure>
  )
}

const OPTION_GROUPS: { label: string; items: Target[] }[] = [
  { label: 'Matahari dan planet', items: TARGETS.filter((t) => t.group === 'bintang' || t.group === 'planet' || t.group === 'katai') },
  { label: 'Satelit', items: TARGETS.filter((t) => t.group === 'satelit') },
  { label: 'Komet dan asteroid', items: TARGETS.filter((t) => t.group === 'komet' || t.group === 'asteroid') },
]

function diameterText(t: Target) {
  return `${fmtNum(t.radiusKm * 2, t.radiusKm < 5 ? 1 : 0)} km`
}

export function CompareModal() {
  const compare = useApp((s) => s.compare)
  const setCompare = useApp((s) => s.setCompare)
  const [a, b] = compare
  const A = TARGET_MAP[a]
  const B = TARGET_MAP[b]
  const both = isBody(a) && isBody(b)
  return (
    <Dialog title="Bandingkan ukuran" onClose={() => useApp.getState().openModal(null)} className="modal__box--wide">
      <div className="cmp__pickers">
        {([0, 1] as const).map((slot) => (
          <label key={slot} className="field">
            <span className="field__label">{slot === 0 ? 'Benda pertama' : 'Benda kedua'}</span>
            <select value={compare[slot]} onChange={(e) => setCompare(slot, e.target.value)} className="select">
              {OPTION_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.group === 'katai' ? `${x.name} (planet katai)` : x.group === 'satelit' && x.parent ? `${x.name} (${BODY_MAP[x.parent].name})` : x.name}
                    </option>
                  ))}
                </optgroup>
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
              <th scope="col">{A.name}</th>
              <th scope="col">{B.name}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Jenis</th>
              <td>{A.kind}</td>
              <td>{B.kind}</td>
            </tr>
            {both ? (
              ROWS.map(([k, label]) => (
                <tr key={k}>
                  <th scope="row">{label}</th>
                  <td>{BODY_MAP[a as keyof typeof BODY_MAP].compare[k]}</td>
                  <td>{BODY_MAP[b as keyof typeof BODY_MAP].compare[k]}</td>
                </tr>
              ))
            ) : (
              <tr>
                <th scope="row">Diameter</th>
                <td>{diameterText(A)}</td>
                <td>{diameterText(B)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Dialog>
  )
}
