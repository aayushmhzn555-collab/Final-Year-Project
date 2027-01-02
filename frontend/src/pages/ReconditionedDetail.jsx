import { useEffect, useState } from 'react'
import { getBike, getConditionReport, getReconditionedBikes } from '../api'
import BikePhoto from '../components/BikePhoto'
import ConditionReport from '../components/ConditionReport'
import ErrorMessage from '../components/ErrorMessage'
import { SHOWROOM_ADDRESS, SHOWROOM_PHONE } from '../data/showroom'
import {
  conditionLabel,
  DAMAGE_LABELS,
  formatDate,
  formatKm,
  formatPrice,
  getBikeName
} from '../format'
import { panelStyle, panelTitle, primaryButton } from '../styles'

function Gallery({ bike }) {
  const [index, setIndex] = useState(0)
  const photo = bike.photos[index]
  const name = getBikeName(bike)

  return (
    <section aria-label="Photos" className="bg-white">
      <BikePhoto
        fileName={photo?.file_name}
        alt={photo && `${name}, ${photo.view} view`}
        className="aspect-[16/10] w-full"
      />
      {bike.photos.length > 1 && (
        <div className="grid grid-cols-4 gap-2 p-2.5">
          {bike.photos.map((item, itemIndex) => (
            <button
              key={item.view}
              type="button"
              aria-label={`Show the ${item.view} photo`}
              aria-pressed={itemIndex === index}
              onClick={() => setIndex(itemIndex)}
              className={`cursor-pointer border-3 ${itemIndex === index ? 'border-rust' : 'border-transparent'}`}
            >
              <BikePhoto fileName={item.file_name} alt="" className="h-16 w-full sm:h-22" />
            </button>
          ))}
        </div>
      )}
      {photo?.credit && <p className="px-3.5 py-2 text-sm text-muted">Photo: {photo.credit}</p>}
    </section>
  )
}

function ReconditionedDetail({ id }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getBike(id), getConditionReport(id), getReconditionedBikes()])
      .then(([bike, report, bikes]) => setData({ bike, report, bikes }))
      .catch((err) => setError(err.message))
  }, [id])

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1200px] px-5 py-12 font-shop text-ink">
        {error ? (
          <ErrorMessage message={error} />
        ) : (
          <p role="status" className="py-16 text-center text-muted">Loading motorcycle...</p>
        )}
      </div>
    )
  }

  const { bike, report, bikes } = data
  const name = getBikeName(bike)
  const score = report && Math.round(report.condition_score)

  const details = [
    ['Brand', bike.brand_name],
    ['Model', bike.model_name],
    ['Year', bike.manufacture_year],
    ['Engine', bike.engine_cc && `${bike.engine_cc} cc`],
    ['Distance covered', formatKm(bike.mileage_km)],
    ['Colour', bike.color],
    ['Accident damage', report && DAMAGE_LABELS[report.accident_damage]],
    ['Status', bike.status === 'reserved' ? 'Reserved' : 'Available']
  ].filter(([, value]) => value)

  // Other bikes with the closest price
  const priceGap = (other) => Math.abs(other.price_npr - bike.price_npr)
  const others = bikes
    .filter((other) => other.motorcycle_id !== bike.motorcycle_id)
    .sort((a, b) => priceGap(a) - priceGap(b))
    .slice(0, 4)

  return (
    <div className="mx-auto max-w-[1200px] px-5 pt-4 pb-12 font-shop text-ink">
      <nav aria-label="Breadcrumb" className="mb-3 flex min-h-11 flex-wrap items-center gap-2 text-[15px]">
        <a href="#/reconditioned" className="font-semibold text-rust hover:underline">Used bikes</a>
        <span aria-hidden="true">/</span>
        <span className="text-muted">{name}</span>
      </nav>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
        <section className={`${panelStyle} lg:col-start-2`}>
          {bike.status === 'reserved' && (
            <span className="mb-2 inline-block bg-ink px-3 py-0.5 text-sm font-semibold text-white">
              Reserved
            </span>
          )}
          <h1 className="text-[26px] leading-tight font-bold">
            {name}, {bike.manufacture_year}
          </h1>
          <p className="mt-2 text-[33px] leading-tight font-bold text-rust">
            {formatPrice(bike.price_npr)}
          </p>
          <p className="mt-2">{formatKm(bike.mileage_km)}{bike.engine_cc && ` | ${bike.engine_cc} cc`}</p>
          <p className={score ? 'font-semibold text-good' : 'text-muted'}>
            {score ? `Inspected: ${score}/100, ${conditionLabel(score).toLowerCase()}` : 'Not inspected yet'}
          </p>
          {SHOWROOM_PHONE && (
            <a href={`tel:${SHOWROOM_PHONE}`} className={`${primaryButton} mt-4 w-full`}>
              Call {SHOWROOM_PHONE}
            </a>
          )}
          <p className="mt-4 border-t border-line pt-3 text-muted">
            {SHOWROOM_ADDRESS && <span className="block text-ink">{SHOWROOM_ADDRESS}</span>}
            See the bike at our showroom before you pay. Ask for stock number {bike.motorcycle_id}.
          </p>
        </section>

        {/* On a computer this column sits on the left, next to the price */}
        <div className="grid gap-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Gallery bike={bike} />
          {bike.description && (
            <section className={panelStyle}>
              <h2 className={panelTitle}>Description</h2>
              <p className="mt-2 max-w-[68ch]">{bike.description}</p>
            </section>
          )}
          {report && <ConditionReport report={report} color={bike.color} />}
          {report?.repairs.length > 0 && (
            <section className={panelStyle}>
              <h2 className={panelTitle}>Repairs we did</h2>
              <ul className="mt-2">
                {report.repairs.map((repair) => (
                  <li key={repair.repair_id} className="flex justify-between gap-5 border-t border-line py-2.5">
                    <span>{repair.work_done}</span>
                    <span className="whitespace-nowrap text-muted">{formatDate(repair.created_at)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className={`${panelStyle} lg:col-start-2`}>
          <h2 className="text-[19px] font-bold">Bike details</h2>
          <dl>
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-line py-2 last:border-0">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {others.length > 0 && (
        <section>
          <h2 className="mt-8 mb-3.5 text-[22px] font-bold">Other used bikes</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((other) => (
              <a
                key={other.motorcycle_id}
                href={`#/reconditioned/${other.motorcycle_id}`}
                className="group bg-white"
              >
                <BikePhoto fileName={other.cover_photo} alt="" className="h-40 w-full" />
                <div className="px-3.5 py-3">
                  <h3 className="text-[17px] font-semibold group-hover:underline">
                    {getBikeName(other)}, {other.manufacture_year}
                  </h3>
                  <p className="text-[15px] text-muted">{formatKm(other.mileage_km)}</p>
                  <p className="text-lg font-bold text-rust">{formatPrice(other.price_npr)}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default ReconditionedDetail
