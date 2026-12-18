import { TARGETS } from '../data/targets'
import { useApp } from '../state/store'
import { LABEL_ELS, LEAD_ELS } from '../three/LabelDriver'

/** Label nama yang mengikuti benda. Posisi diatur tiap frame oleh LabelDriver. */
export function Labels() {
  const focusOn = useApp((s) => s.focusOn)
  const setHover = useApp((s) => s.setHover)
  return (
    <div className="labels" aria-hidden="true">
      <svg className="labels__leads" width="100%" height="100%">
        {TARGETS.map((t) => (
          <line
            key={t.id}
            ref={(el) => {
              if (el) LEAD_ELS.set(t.id, el)
              else LEAD_ELS.delete(t.id)
            }}
          />
        ))}
      </svg>
      {TARGETS.map((t) => (
        <button
          key={t.id}
          type="button"
          tabIndex={-1}
          className={`label label--${t.group}`}
          ref={(el) => {
            if (el) LABEL_ELS.set(t.id, el)
            else LABEL_ELS.delete(t.id)
          }}
          onClick={() => focusOn(t.id)}
          onPointerEnter={() => setHover(t.id)}
          onPointerLeave={() => setHover(null)}
        >
          {t.name}
          {t.group === 'katai' && <small> planet katai</small>}
        </button>
      ))}
    </div>
  )
}
