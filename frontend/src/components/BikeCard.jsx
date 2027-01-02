import { conditionLabel, formatAge, formatKm, formatPrice, getBikeName } from '../format'
import BikePhoto from './BikePhoto'

// One listing in the marketplace
function BikeCard({ bike }) {
  const score = bike.condition_score && Math.round(bike.condition_score)
  const facts = [formatKm(bike.mileage_km), bike.engine_cc && `${bike.engine_cc} cc`, bike.color]

  return (
    <article className="relative flex flex-col border-b border-line bg-white sm:flex-row">
      <div className="relative shrink-0 sm:w-[300px]">
        <BikePhoto fileName={bike.cover_photo} alt="" className="h-52 w-full" />
        {bike.status === 'reserved' && (
          <span className="absolute top-3 left-0 bg-ink px-3 py-0.5 text-sm font-semibold text-white">
            Reserved
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-5 py-4">
        <div className="flex flex-wrap justify-between gap-x-4">
          <h2 className="text-[21px] leading-tight font-semibold">
            {/* after:inset-0 stretches the link over the whole card */}
            <a
              href={`#/reconditioned/${bike.motorcycle_id}`}
              className="after:absolute after:inset-0 hover:text-rust hover:underline"
            >
              {getBikeName(bike)}, {bike.manufacture_year}
            </a>
          </h2>
          <p className="text-[23px] leading-tight font-bold whitespace-nowrap text-rust">
            {formatPrice(bike.price_npr)}
          </p>
        </div>

        <p className="font-medium">{facts.filter(Boolean).join(' | ')}</p>
        <p className="line-clamp-2 text-muted">{bike.description}</p>

        <div className="mt-auto flex flex-wrap justify-between gap-x-4 pt-2 text-[15px]">
          {score ? (
            <span className="font-semibold text-good">
              Inspected: {score}/100, {conditionLabel(score).toLowerCase()}
            </span>
          ) : (
            <span className="text-muted">Not inspected yet</span>
          )}
          <span className="text-muted">{formatAge(bike.created_at)}</span>
        </div>
      </div>
    </article>
  )
}

export default BikeCard
