import '@fontsource-variable/unbounded'
import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { SIM } from './state/sim'
import { useApp } from './state/store'
import './index.css'

declare global {
  interface Window {
    __orbitErrors?: string[]
    __orbit?: { useApp: typeof useApp; SIM: typeof SIM }
  }
}

// Catatan galat sederhana, berguna untuk memeriksa halaman tanpa membuka konsol.
window.__orbitErrors = []
window.addEventListener('error', (e) => window.__orbitErrors?.push(`error: ${e.message}`))
window.addEventListener('unhandledrejection', (e) => window.__orbitErrors?.push(`promise: ${String(e.reason)}`))
const origError = console.error.bind(console)
console.error = (...args: unknown[]) => {
  window.__orbitErrors?.push(`console: ${args.map(String).join(' ').slice(0, 300)}`)
  origError(...args)
}

// Pegangan kecil untuk pengujian otomatis.
window.__orbit = { useApp, SIM }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
