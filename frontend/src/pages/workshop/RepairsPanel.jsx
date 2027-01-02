import { useState } from 'react'
import { saveRepair } from '../../api'
import { formatDate, formatPrice } from '../../format'
import { fieldStyle, panelStyle, panelTitle, secondaryButton } from '../../styles'

function RepairForm({ bikeId, onSaved }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setError('')
    setSaving(true)
    try {
      const result = await saveRepair(bikeId, Object.fromEntries(new FormData(form)))
      form.reset()
      onSaved(result.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
      <label className="font-semibold">
        Work done
        <input name="work_done" maxLength={255} required className={`${fieldStyle} mt-1`} />
      </label>
      <label className="font-semibold">
        Parts used (optional)
        <input name="parts_used" maxLength={255} className={`${fieldStyle} mt-1`} />
      </label>
      <label className="font-semibold">
        Cost in Rs. (buyers do not see this)
        <input name="cost_npr" type="number" min="0" max="9999999" required className={`${fieldStyle} mt-1`} />
      </label>
      <button type="submit" disabled={saving} className={`${secondaryButton} self-end`}>
        {saving ? 'Saving...' : 'Add repair'}
      </button>
      {error && <p role="alert" className="font-semibold text-bad sm:col-span-2">{error}</p>}
    </form>
  )
}

function RepairsPanel({ bikeId, repairs, canAdd, onSaved }) {
  const total = repairs.reduce((sum, repair) => sum + Number(repair.cost_npr), 0)

  return (
    <section className={panelStyle}>
      <h2 className={panelTitle}>Repairs</h2>
      {repairs.length === 0 && <p className="mt-2 text-muted">No repairs yet.</p>}
      {repairs.length > 0 && (
        <>
          <ul className="mt-2">
            {repairs.map((repair) => (
              <li key={repair.repair_id} className="flex justify-between gap-5 border-t border-line py-2.5">
                <span>
                  {repair.work_done}
                  <span className="block text-[15px] text-muted">
                    {formatDate(repair.created_at)} by {repair.mechanic_name}
                    {repair.parts_used && `. Parts: ${repair.parts_used}`}
                  </span>
                </span>
                <span className="whitespace-nowrap">{formatPrice(repair.cost_npr)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t-2 border-ink pt-2.5 font-bold">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </p>
        </>
      )}
      {canAdd && <RepairForm bikeId={bikeId} onSaved={onSaved} />}
    </section>
  )
}

export default RepairsPanel
