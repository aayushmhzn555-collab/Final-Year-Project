import { useState } from 'react'
import { getPaint } from '../data/paint'
import { conditionLabel, formatDate } from '../format'
import { panelTitle } from '../styles'
import BikeInspector from './BikeInspector'

const PART_STATUS = {
  ok: { label: 'OK', color: 'text-good', text: () => 'No problem found' },
  repaired: { label: 'Repaired', color: 'text-blue-900', text: (note) => `Found on arrival: ${note}` },
  noted: { label: 'See note', color: 'text-amber-800', text: (note) => note }
}

// What buyers see of the mechanic's inspection
function ConditionReport({ report, color }) {
  const [selected, setSelected] = useState({ area: report.areas[0].key, part: null })
  const area = report.areas.find(({ key }) => key === selected.area)
  const score = Math.round(report.condition_score)

  const marks = Object.fromEntries(
    report.areas.map(({ key, rating }) => [key, { text: `${rating}/5`, color: 'text-good' }])
  )

  const change =
    area.arrival_rating === null
      ? ''
      : area.arrival_rating === area.rating
        ? 'Same as when the bike came to us.'
        : `It was ${area.arrival_rating}/5 when the bike came to us.`

  return (
    <section className="bg-white">
      <div className="px-5 pt-5 pb-3.5 sm:px-6">
        <h2 className={panelTitle}>Mechanic inspection</h2>
        <p className="mt-1.5">
          <strong className="text-[34px] leading-none">{score}</strong>
          <strong>/100, {conditionLabel(score).toLowerCase()} condition.</strong>
          {report.arrival_score !== null &&
            ` It scored ${Math.round(report.arrival_score)} when it came to us.`}
        </p>
      </div>

      <BikeInspector
        areas={report.areas}
        marks={marks}
        selected={selected}
        onSelect={setSelected}
        paint={getPaint(color)}
      />

      <div className="px-5 pt-1.5 pb-5 sm:px-6">
        <h3 className="text-xl font-bold">
          {area.label}: {area.rating}/5
        </h3>
        <p className="mb-2 text-muted">{change}</p>

        {area.parts.map((part) => {
          const status = PART_STATUS[part.status]
          return (
            <button
              key={part.key}
              type="button"
              aria-pressed={part.key === selected.part}
              onClick={() => setSelected({ area: area.key, part: part.key })}
              className={`flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 border-t border-line px-3 py-1.5 text-left ${
                part.key === selected.part ? 'bg-orange-50' : 'hover:bg-shop'
              }`}
            >
              <span>
                <strong className="block font-semibold">{part.label}</strong>
                <span className="text-muted">{status.text(part.note)}</span>
              </span>
              <strong className={`font-semibold ${status.color}`}>{status.label}</strong>
            </button>
          )
        })}

        <div className="border-t border-line pt-3">
          {report.notes && <p className="mb-2">Mechanic&apos;s note: {report.notes}</p>}
          <p className="text-[15px] text-muted">
            Checked on {formatDate(report.inspected_at)}. The 3D bike only shows where each part
            is. The photos show the real bike. Each area counts towards the score:{' '}
            {report.areas.map(({ label, weight }) => `${label.toLowerCase()} ${weight}%`).join(', ')}.
          </p>
        </div>
      </div>
    </section>
  )
}

export default ConditionReport
