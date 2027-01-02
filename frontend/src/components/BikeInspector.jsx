import { useEffect, useEffectEvent, useRef, useState } from 'react'

const TURN_BUTTONS = ['right', 'left', 'front', 'back']
const stageButton =
  'h-11 min-w-11 cursor-pointer rounded border border-edge bg-white px-1.5 font-semibold sm:px-2.5 capitalize hover:border-ink disabled:opacity-50'

// The 3D bike with a button for each inspection area under it.
// areas: from the API, each with its list of parts
// marks: the text to show on each area button, { engine: { text: '4/5', color: 'text-good' } }
// selected: { area: 'brakes', part: 'front-brake' }, where part can be null
// onSelect: called with a new selected object
function BikeInspector({ areas, marks, selected, onSelect, paint }) {
  const stageRef = useRef(null)
  const [viewer, setViewer] = useState(null)
  const [failed, setFailed] = useState(false)

  // A part was clicked on the bike, so find the area it belongs to
  const handlePick = useEffectEvent((part) => {
    const area = areas.find((item) => item.parts.some(({ key }) => key === part))
    if (area) onSelect({ area: area.key, part })
  })

  useEffect(() => {
    let current = null
    let closed = false

    // three.js is a big library, so load it only on pages that show the bike
    import('../bike3d/bikeViewer')
      .then(({ createBikeViewer }) => {
        if (closed) return
        current = createBikeViewer(stageRef.current, {
          colour: paint,
          onPick: (part) => handlePick(part)
        })
        setViewer(current)
      })
      .catch(() => setFailed(true))

    return () => {
      closed = true
      current?.destroy()
    }
  }, [paint])

  // Light up the chosen part, or every part of the chosen area
  useEffect(() => {
    if (!viewer) return
    const area = areas.find(({ key }) => key === selected.area)
    viewer.select(selected.part ? [selected.part] : area.parts.map(({ key }) => key))
  }, [viewer, areas, selected])

  return (
    <div>
      <div className="relative h-[400px] overflow-hidden bg-[#e9ebee] sm:h-[480px]">
        <div
          ref={stageRef}
          role="img"
          aria-label="3D motorcycle. The area buttons below do the same without a mouse."
          className="absolute inset-0"
        />
        {!viewer && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-muted">
            {failed
              ? 'The 3D bike cannot be shown on this device. Use the area buttons instead.'
              : 'Loading the 3D bike...'}
          </p>
        )}
        <p className="pointer-events-none absolute top-3 left-4 font-semibold">
          Click a part. Drag to turn the bike.
        </p>
        <div className="absolute inset-x-3 bottom-3 flex justify-between gap-1.5">
          <div className="flex gap-1.5">
            {TURN_BUTTONS.map((side) => (
              <button
                key={side}
                type="button"
                disabled={!viewer}
                onClick={() => viewer.view(side)}
                className={stageButton}
              >
                {side}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button type="button" aria-label="Zoom out" disabled={!viewer} onClick={() => viewer.zoomBy(0.8)} className={stageButton}>
              −
            </button>
            <button type="button" aria-label="Zoom in" disabled={!viewer} onClick={() => viewer.zoomBy(1.25)} className={stageButton}>
              +
            </button>
          </div>
        </div>
      </div>

      <div role="group" aria-label="Inspection areas" className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
        {areas.map((area) => {
          const isOpen = area.key === selected.area
          const mark = marks[area.key]
          return (
            <button
              key={area.key}
              type="button"
              aria-pressed={isOpen}
              onClick={() => onSelect({ area: area.key, part: null })}
              className={`min-h-14 cursor-pointer rounded border px-3 py-1.5 text-left leading-snug font-semibold ${
                isOpen ? 'border-ink bg-ink text-white' : 'border-edge bg-white hover:border-ink'
              }`}
            >
              {area.label}
              <span className={`block text-[15px] ${isOpen ? '' : mark.color}`}>{mark.text}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default BikeInspector
