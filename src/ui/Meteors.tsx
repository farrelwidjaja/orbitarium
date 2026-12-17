import { useEffect, useRef, useState } from 'react'
import { resolvedQuality, useApp } from '../state/store'
import { IconClose } from './Icons'

interface Streak {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  len: number
  w: number
  hue: number
}

/**
 * Hujan meteor sebagai lapisan efek di atas adegan. Meteor digambar sebagai
 * garis cahaya yang memancar dari satu titik (radian), seperti hujan meteor
 * yang dilihat dari Bumi. Jumlahnya dikurangi di HP dan saat gerak dikurangi.
 */
export function MeteorShower() {
  const on = useApp((s) => s.showMeteors)
  const quality = useApp(resolvedQuality)
  const reduced = useApp((s) => s.reducedMotion)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [infoOpen, setInfoOpen] = useState(true)

  useEffect(() => {
    if (on) setInfoOpen(true)
  }, [on])

  useEffect(() => {
    if (!on) return
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const coarse = window.matchMedia('(pointer: coarse)').matches
    // Meteor per detik.
    const rate = reduced ? 0.6 : quality === 'rendah' || coarse ? 2.2 : quality === 'sedang' ? 3.5 : 5
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const streaks: Streak[] = []
    let acc = 0
    let last = performance.now()
    let raf = 0
    const spawn = () => {
      // Titik pancar di kanan atas layar, meteor menyebar ke arah kiri bawah.
      const rx = w * 0.82
      const ry = h * 0.12
      const ang = Math.PI * (0.62 + Math.random() * 0.36)
      const dist = 40 + Math.random() * Math.min(w, h) * 0.45
      const speed = (reduced ? 260 : 620) + Math.random() * 520
      streaks.push({
        x: rx + Math.cos(ang) * dist,
        y: ry + Math.sin(ang) * dist * 0.8,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed * 0.8,
        life: 0,
        max: 0.45 + Math.random() * 0.6,
        len: 60 + Math.random() * 140,
        w: 1 + Math.random() * 1.6,
        hue: Math.random() < 0.25 ? 150 : 38,
      })
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!document.hidden && !useApp.getState().paused) {
        acc += dt * rate
        while (acc > 1) {
          acc -= 1
          spawn()
        }
      }
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = streaks.length - 1; i >= 0; i--) {
        const s = streaks[i]
        s.life += dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        const k = s.life / s.max
        if (k >= 1) {
          streaks.splice(i, 1)
          continue
        }
        const a = Math.sin(Math.PI * k)
        const sp = Math.hypot(s.vx, s.vy)
        const tx = s.x - (s.vx / sp) * s.len
        const ty = s.y - (s.vy / sp) * s.len
        const g = ctx.createLinearGradient(s.x, s.y, tx, ty)
        g.addColorStop(0, `hsla(${s.hue}, 100%, 92%, ${0.95 * a})`)
        g.addColorStop(0.25, `hsla(${s.hue}, 100%, 70%, ${0.45 * a})`)
        g.addColorStop(1, `hsla(${s.hue}, 100%, 60%, 0)`)
        ctx.strokeStyle = g
        ctx.lineWidth = s.w
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        ctx.fillStyle = `hsla(${s.hue}, 100%, 95%, ${0.8 * a})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.w * 1.2, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      ctx.clearRect(0, 0, w, h)
    }
  }, [on, quality, reduced])

  if (!on) return null
  return (
    <>
      <canvas ref={canvas} className="meteors" aria-hidden="true" />
      {infoOpen && (
        <aside className="meteorinfo" aria-label="Penjelasan hujan meteor">
          <div className="factcard__head">
            <strong>Hujan meteor</strong>
            <button className="iconbtn iconbtn--ghost iconbtn--sm" onClick={() => setInfoOpen(false)} aria-label="Tutup penjelasan hujan meteor">
              <IconClose />
            </button>
          </div>
          <ul>
            <li>
              <b>Meteoroid</b>: batu atau debu kecil yang melayang di antariksa, sering sisa ekor komet.
            </li>
            <li>
              <b>Meteor</b>: kilatan cahaya saat meteoroid terbakar di atmosfer Bumi. Inilah yang disebut “bintang jatuh”.
            </li>
            <li>
              <b>Meteorit</b>: sisa batu yang selamat sampai ke permukaan Bumi.
            </li>
          </ul>
          <p>
            Hujan meteor terjadi saat Bumi melintasi jejak debu komet, misalnya Perseid dari Komet Swift-Tuttle tiap Agustus. Efek di layar ini adalah ilustrasi, bukan posisi meteor sebenarnya.
          </p>
        </aside>
      )}
    </>
  )
}
