import { BODIES } from '../data/bodies'
import { useApp } from '../state/store'
import { LABEL_ELS } from '../three/LabelDriver'

/** Label nama yang mengikuti benda. Posisi diatur tiap frame oleh LabelDriver. */
export function Labels() {
  const focusOn = useApp((s) => s.focusOn)
  const setHover = useApp((s) => s.setHover)
  return (
    <div className="labels" aria-hidden="true">
      {BODIES.map((b) => (
        <button
          key={b.id}
          tabIndex={-1}
          className={`label label--${b.bodyClass}`}
          ref={(el) => {
            if (el) LABEL_ELS.set(b.id, el)
            else LABEL_ELS.delete(b.id)
          }}
          onClick={() => focusOn(b.id)}
          onPointerEnter={() => setHover(b.id)}
          onPointerLeave={() => setHover(null)}
        >
          {b.name}
          {b.bodyClass === 'katai' && <small> planet katai</small>}
        </button>
      ))}
      {BODIES.flatMap((b) =>
        (b.moons ?? []).map((m) => (
          <span
            key={m.id}
            className="label label--moon"
            ref={(el) => {
              if (el) LABEL_ELS.set(m.id, el)
              else LABEL_ELS.delete(m.id)
            }}
          >
            {m.name}
          </span>
        )),
      )}
    </div>
  )
}
