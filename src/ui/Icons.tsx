import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = (p: P) => ({
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  ...p,
})

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
)
export const IconPlay = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 5.5v13l11-6.5z" fill="currentColor" stroke="none" />
  </svg>
)
export const IconPause = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 5.5v13M16 5.5v13" strokeWidth={2.6} />
  </svg>
)
export const IconPrev = (p: P) => (
  <svg {...base(p)}>
    <path d="m14.5 6-6 6 6 6" />
  </svg>
)
export const IconNext = (p: P) => (
  <svg {...base(p)}>
    <path d="m9.5 6 6 6-6 6" />
  </svg>
)
export const IconClose = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)
export const IconStop = (p: P) => (
  <svg {...base(p)}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />
  </svg>
)
export const IconSettings = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
)
export const IconHelp = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.4" />
    <circle cx="12" cy="16.6" r=".6" fill="currentColor" />
  </svg>
)
export const IconCompare = (p: P) => (
  <svg {...base(p)}>
    <circle cx="8" cy="13" r="4.5" />
    <circle cx="17" cy="11" r="2.8" />
    <path d="M3 20h18" />
  </svg>
)
export const IconTour = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 16c3-7 13-9 16-4" />
    <path d="m17 8 3 4-4.6 1.2" />
    <circle cx="6" cy="17.5" r="1.6" fill="currentColor" stroke="none" />
  </svg>
)
export const IconExpand = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
)
export const IconShrink = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
  </svg>
)
export const IconEye = (p: P) => (
  <svg {...base(p)}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
)
export const IconEyeOff = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 4l16 16M10.6 6.6A9 9 0 0 1 12 5.5C18 5.5 21.5 12 21.5 12a17 17 0 0 1-3 3.6M6.4 7.9A16 16 0 0 0 2.5 12S6 18.5 12 18.5a8.6 8.6 0 0 0 3.5-.7" />
  </svg>
)
/** Matahari dengan dua lintasan orbit: "seluruh tata surya". */
export const IconHome = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="5.6" />
    <circle cx="12" cy="12" r="9.2" />
    <circle cx="17.6" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="5.5" cy="5.5" r="1.3" fill="currentColor" stroke="none" />
  </svg>
)
export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const IconMinus = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12h14" />
  </svg>
)
export const IconSpark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5 13.8 10l6.7 2-6.7 2L12 20.5 10.2 14l-6.7-2 6.7-2z" />
  </svg>
)
export const IconRefresh = (p: P) => (
  <svg {...base(p)}>
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
    <path d="M19.5 4.5v4h-4" />
  </svg>
)
export const IconChevronUp = (p: P) => (
  <svg {...base(p)}>
    <path d="m6 14.5 6-6 6 6" />
  </svg>
)
export const IconReverse = (p: P) => (
  <svg {...base(p)}>
    <path d="M11 6.5v11L3.5 12z" fill="currentColor" stroke="none" />
    <path d="M20.5 6.5v11L13 12z" fill="currentColor" stroke="none" />
  </svg>
)
export const IconCalendar = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
    <path d="M8 3.5v4M16 3.5v4M4 10h16" />
  </svg>
)
export const IconSound = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
)
export const IconMute = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" />
    <path d="m16 9.5 5 5M21 9.5l-5 5" />
  </svg>
)
