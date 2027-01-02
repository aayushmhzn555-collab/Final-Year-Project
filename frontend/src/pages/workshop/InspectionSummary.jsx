import { DAMAGE_LABELS, formatDate } from '../../format'
import { panelStyle, panelTitle } from '../../styles'

// A saved inspection, for staff
function InspectionSummary({ inspection, areas }) {
  const isFirst = inspection.inspection_type === 'initial'

  return (
    <section className={panelStyle}>
      <h2 className={panelTitle}>
        {isFirst ? 'First' : 'Final'} inspection: {Math.round(inspection.condition_score)}/100
        {!isFirst && (inspection.passed ? ', passed' : ', not passed')}
      </h2>
      <p className="mt-1 text-[15px] text-muted">
        {formatDate(inspection.created_at)} by {inspection.mechanic_name}. Accident damage:{' '}
        {DAMAGE_LABELS[inspection.accident_damage].toLowerCase()}.
      </p>
      {inspection.notes && <p className="mt-2">{inspection.notes}</p>}

      <ul className="mt-2.5">
        {areas.map((area) => {
          const rating = inspection.ratings[area.key]
          return (
            <li key={area.key} className="border-t border-line py-2">
              <span className="flex justify-between gap-4">
                <span>{area.label}</span>
                <strong className={`font-semibold ${rating < 3 ? 'text-bad' : ''}`}>
                  {rating}/5{rating < 3 && ', needs repair'}
                </strong>
              </span>
              {area.parts.map((part) => {
                const defect = inspection.defects.find((item) => item.part === part.key)
                return (
                  defect && (
                    <span key={part.key} className="block text-[15px] text-muted">
                      {part.label}: {defect.note}
                    </span>
                  )
                )
              })}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default InspectionSummary
