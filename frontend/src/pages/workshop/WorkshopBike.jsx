import { useCallback, useEffect, useState } from 'react'
import { changeBikeStatus, getPhotoUrl, getWorkshopBike, removePhoto, savePhoto } from '../../api'
import BikePhoto from '../../components/BikePhoto'
import ErrorMessage from '../../components/ErrorMessage'
import { formatDate, formatKm, formatPrice, getBikeName } from '../../format'
import { shrinkPhoto } from '../../shrinkPhoto'
import { panelStyle, panelTitle, primaryButton, secondaryButton } from '../../styles'
import InspectionForm from './InspectionForm'
import InspectionSummary from './InspectionSummary'
import PhotoPicker from './PhotoPicker'
import RepairsPanel from './RepairsPanel'
import { getStage } from './stages'

const STEPS = ['Arrived', 'First inspection', 'Repair', 'Final inspection', 'On sale']
const CURRENT_STEP = { inspect: 1, repair: 2, ready: 4, sale: 5, reserved: 5, sold: 5 }

// The line of steps at the top: done steps are dark, the current one is orange
function Steps({ bike, stage }) {
  const current = CURRENT_STEP[stage.id]
  const first = bike.inspections.find((item) => item.inspection_type === 'initial')
  const final = bike.inspections.find((item) => item.inspection_type === 'final')
  const getScore = (item) => item && `${Math.round(item.condition_score)}/100`
  const details = [
    formatDate(bike.created_at),
    getScore(first),
    bike.repairs.length > 0 && `${bike.repairs.length} done`,
    getScore(final),
    stage.id !== 'sale' && current === 5 && stage.label
  ]

  return (
    <ol className="grid grid-cols-2 gap-x-1.5 gap-y-3 sm:grid-cols-5">
      {STEPS.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? 'step' : undefined}
          className={`border-t-5 pt-2 ${
            index < current ? 'border-ink' : index === current ? 'border-rust' : 'border-gray-300'
          }`}
        >
          <strong className="block font-semibold">{step}</strong>
          <span className="text-[15px] text-muted">
            {details[index] || (index === current ? 'Next' : '')}
          </span>
        </li>
      ))}
    </ol>
  )
}

// What the Admin can do with the bike at each stage
const ADMIN_ACTIONS = {
  ready: [{ label: 'Put on sale', status: 'available', done: 'The bike is now on sale.', main: true }],
  sale: [
    { label: 'Mark as reserved', status: 'reserved', done: 'The bike is reserved.' },
    { label: 'Mark as sold', status: 'sold', done: 'The bike is sold.' }
  ],
  reserved: [
    { label: 'Back on sale', status: 'available', done: 'The bike is back on sale.' },
    { label: 'Mark as sold', status: 'sold', done: 'The bike is sold.' }
  ]
}

function WorkshopBike({ id, role }) {
  const [bike, setBike] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadBike = useCallback(
    () =>
      getWorkshopBike(id)
        .then(setBike)
        .catch((err) => setError(err.message)),
    [id]
  )

  useEffect(() => {
    loadBike()
  }, [loadBike])

  const handleSaved = (text) => {
    setMessage(text)
    setActionError('')
    window.scrollTo(0, 0)
    return loadBike()
  }

  // Run an Admin action, with the buttons turned off until it is finished
  const runAction = async (action, doneText) => {
    setBusy(true)
    setMessage('')
    setActionError('')
    try {
      await action()
      await handleSaved(doneText)
    } catch (err) {
      setActionError(err.message)
      window.scrollTo(0, 0)
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = ({ status, done }) => {
    if (status === 'sold' && !window.confirm('Mark this bike as sold? It leaves the marketplace.')) {
      return
    }
    runAction(() => changeBikeStatus(id, status), done)
  }

  const changePhoto = (view, file) =>
    runAction(async () => savePhoto(id, view, await shrinkPhoto(file)), 'The photo was saved.')

  const deletePhoto = (view) => {
    if (window.confirm(`Remove the ${view} photo?`)) {
      runAction(() => removePhoto(id, view), 'The photo was removed.')
    }
  }

  if (error) return <ErrorMessage message={error} />
  if (!bike) {
    return <p role="status" className="py-16 text-center text-muted">Loading motorcycle...</p>
  }

  const stage = getStage(bike)
  const isMechanic = role === 'Mechanic'
  const inWorkshop = bike.status === 'in_inspection' || bike.status === 'in_repair'
  const actions = (role === 'Admin' && ADMIN_ACTIONS[stage.id]) || []
  const facts = [
    `Stock ${bike.motorcycle_id}`,
    formatKm(bike.mileage_km),
    bike.color,
    bike.chassis_number && `Chassis ${bike.chassis_number}`,
    `Asking ${formatPrice(bike.price_npr)}`
  ]

  return (
    <div className="grid gap-5">
      {message && (
        <p role="status" className="bg-emerald-100 px-5 py-3 font-semibold text-emerald-950">{message}</p>
      )}
      {actionError && (
        <p role="alert" className="bg-red-50 px-5 py-3 font-semibold text-bad">{actionError}</p>
      )}

      <section className="flex flex-col gap-5 bg-white px-5 py-4.5 md:flex-row">
        <BikePhoto
          fileName={bike.photos[0]?.file_name}
          alt={getBikeName(bike)}
          className="h-43 w-full shrink-0 md:w-[250px]"
        />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <a href="#/workshop" className="font-semibold text-rust hover:underline">All bikes</a>
              <h1 className="text-[28px] leading-tight font-bold">
                {getBikeName(bike)}, {bike.manufacture_year}
              </h1>
              <p className="text-muted">{facts.filter(Boolean).join(' | ')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <button
                  key={action.status}
                  type="button"
                  disabled={busy}
                  onClick={() => changeStatus(action)}
                  className={action.main ? primaryButton : secondaryButton}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
          <Steps bike={bike} stage={stage} />
        </div>
      </section>

      {/* The key gives an empty form after each saved inspection */}
      {isMechanic && inWorkshop && !bike.ready_for_sale && (
        <InspectionForm key={bike.inspections.length} bike={bike} onSaved={handleSaved} />
      )}

      {role === 'Admin' && (
        <section className={panelStyle}>
          <h2 className={`${panelTitle} mb-3`}>Photos</h2>
          <PhotoPicker
            previews={Object.fromEntries(
              bike.photos.map((photo) => [photo.view, getPhotoUrl(photo.file_name)])
            )}
            onChoose={changePhoto}
            onRemove={deletePhoto}
            disabled={busy}
          />
        </section>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {bike.status !== 'in_inspection' && (
          <RepairsPanel
            bikeId={id}
            repairs={bike.repairs}
            canAdd={isMechanic && bike.status === 'in_repair'}
            onSaved={handleSaved}
          />
        )}
        {bike.inspections.length === 0 && !isMechanic && (
          <p className={`${panelStyle} text-muted`}>A mechanic has to do the first inspection.</p>
        )}
        <div className="grid gap-5">
          {bike.inspections.map((inspection) => (
            <InspectionSummary key={inspection.inspection_id} inspection={inspection} areas={bike.areas} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default WorkshopBike
