import { useState } from 'react'
import { saveInspection } from '../../api'
import BikeInspector from '../../components/BikeInspector'
import { getPaint } from '../../data/paint'
import { DAMAGE_LABELS } from '../../format'
import { fieldStyle, panelTitle, primaryButton, secondaryButton } from '../../styles'

const PASS_RATING = 3 // the same rule as backend/config/inspectionAreas.js

// Same sum as the backend, so the mechanic sees the score before saving.
// The backend works it out again and saves its own result.
const calculateScore = (areas, ratings) =>
  areas.reduce((total, { key, weight }) => total + weight * ratings[key], 0) / 5

const getMark = (rating) => {
  if (!rating) return { text: 'To do', color: 'text-amber-800' }
  return { text: `${rating}/5`, color: rating < PASS_RATING ? 'text-bad' : 'text-good' }
}

// One part: OK or Defect, and a note when it has a defect
function PartCheck({ part, isSelected, note, lastNote, onShow, onChange }) {
  const hasDefect = note !== undefined
  const choice = 'h-11 cursor-pointer border border-edge px-3.5 font-semibold'

  return (
    <div className={`border-t border-line px-2 py-2 ${isSelected ? 'bg-orange-50' : ''}`}>
      <div className="flex items-center justify-between gap-2.5">
        <button type="button" onClick={onShow} className="min-h-11 flex-1 cursor-pointer text-left leading-snug">
          <strong className="block font-semibold underline underline-offset-3">{part.label}</strong>
          <span className="text-[15px] text-muted">{part.check}</span>
        </button>
        <div role="group" aria-label={part.label} className="flex shrink-0">
          <button
            type="button"
            aria-pressed={!hasDefect}
            onClick={() => onChange(undefined)}
            className={`${choice} rounded-l ${hasDefect ? 'bg-white' : 'bg-good text-white'}`}
          >
            OK
          </button>
          <button
            type="button"
            aria-pressed={hasDefect}
            onClick={() => onChange(note ?? '')}
            className={`${choice} rounded-r border-l-0 ${hasDefect ? 'bg-bad text-white' : 'bg-white'}`}
          >
            Defect
          </button>
        </div>
      </div>
      {lastNote && <p className="text-[15px] text-amber-800">Last inspection: {lastNote}</p>}
      {hasDefect && (
        <input
          aria-label={`What is wrong with: ${part.label}`}
          placeholder="What is wrong?"
          value={note}
          onChange={(event) => onChange(event.target.value)}
          maxLength={255}
          className={`${fieldStyle} mt-2`}
        />
      )}
    </div>
  )
}

function InspectionForm({ bike, onSaved }) {
  const { areas } = bike
  const lastInspection = bike.inspections[0]
  const isFirst = bike.status === 'in_inspection'

  const [selected, setSelected] = useState({ area: areas[0].key, part: null })
  const [ratings, setRatings] = useState({}) // { engine: 4, ... }
  const [defects, setDefects] = useState({}) // { chain: 'Loose', ... }
  const [damage, setDamage] = useState(lastInspection?.accident_damage || 'none')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const area = areas.find(({ key }) => key === selected.area)
  const unrated = areas.filter(({ key }) => !ratings[key])
  const nextArea = unrated.find(({ key }) => key !== area.key)
  const failed = areas.filter(({ key }) => ratings[key] < PASS_RATING)
  const marks = Object.fromEntries(areas.map(({ key }) => [key, getMark(ratings[key])]))

  const handleSave = async () => {
    setError('')
    setSaving(true)
    try {
      const result = await saveInspection(bike.motorcycle_id, {
        ratings,
        defects: Object.entries(defects)
          .filter(([, note]) => note !== undefined)
          .map(([part, note]) => ({ part, note })),
        accident_damage: damage,
        notes
      })
      onSaved(`${result.message} Score: ${Math.round(result.condition_score)}/100.`)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <section className="bg-white">
      <div className="px-5 pt-4.5 pb-3 sm:px-6">
        <h2 className={panelTitle}>{isFirst ? 'First inspection' : 'Final inspection'}</h2>
        <p className="text-muted">
          {isFirst
            ? 'Check the bike as it arrived. Repairs come next.'
            : 'Do this after the repairs. Every area needs 3 or more before the bike can go on sale.'}
        </p>
      </div>

      <div className="grid border-t border-line lg:grid-cols-[minmax(0,1fr)_430px]">
        <BikeInspector
          areas={areas}
          marks={marks}
          selected={selected}
          onSelect={setSelected}
          paint={getPaint(bike.color)}
        />

        <div className="border-line px-4 pt-4 pb-5 sm:px-5 lg:border-l">
          <h3 className="mb-2 text-[23px] leading-tight font-bold">{area.label}</h3>
          {area.parts.map((part) => (
            <PartCheck
              key={part.key}
              part={part}
              isSelected={part.key === selected.part}
              note={defects[part.key]}
              lastNote={lastInspection?.defects.find((defect) => defect.part === part.key)?.note}
              onShow={() => setSelected({ area: area.key, part: part.key })}
              onChange={(note) => setDefects({ ...defects, [part.key]: note })}
            />
          ))}

          <div className="border-t border-line px-2 pt-3.5">
            <p className="mb-1.5 font-semibold">Rating, 1 is bad and 5 is like new</p>
            <div role="group" aria-label={`${area.label} rating`} className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-label={`${area.label}: ${number} out of 5`}
                  aria-pressed={ratings[area.key] === number}
                  onClick={() => setRatings({ ...ratings, [area.key]: number })}
                  className={`h-11.5 w-12.5 cursor-pointer rounded border text-lg font-bold ${
                    ratings[area.key] === number
                      ? 'border-ink bg-ink text-white'
                      : 'border-edge bg-white hover:border-ink'
                  }`}
                >
                  {number}
                </button>
              ))}
            </div>
            {nextArea && (
              <button
                type="button"
                onClick={() => setSelected({ area: nextArea.key, part: null })}
                className={`${secondaryButton} mt-3`}
              >
                Next: {nextArea.label}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-x-5 gap-y-4 border-t border-line px-5 pt-4 pb-5 sm:px-6">
        <label className="w-44 font-semibold">
          Accident damage
          <select value={damage} onChange={(event) => setDamage(event.target.value)} className={`${fieldStyle} mt-1`}>
            {Object.entries(DAMAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="min-w-60 flex-1 font-semibold">
          {isFirst ? 'Note for the workshop' : 'Note for buyers'}
          <input
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={1000}
            className={`${fieldStyle} mt-1`}
          />
        </label>
        <p role="status" className="min-w-40 leading-tight font-semibold">
          {unrated.length > 0 ? (
            `${unrated.length} ${unrated.length === 1 ? 'area' : 'areas'} still to rate`
          ) : (
            <>
              <span className="text-3xl font-bold">{Math.round(calculateScore(areas, ratings))}</span>/100
              {failed.length > 0 && (
                <span className="block text-bad">
                  Needs repair: {failed.map(({ label }) => label.toLowerCase()).join(', ')}
                </span>
              )}
            </>
          )}
        </p>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || unrated.length > 0}
          className={primaryButton}
        >
          {saving ? 'Saving...' : 'Save inspection'}
        </button>
        {error && <p role="alert" className="w-full font-semibold text-bad">{error}</p>}
      </div>
    </section>
  )
}

export default InspectionForm
