import { formatKm, formatPrice } from '../format'
import BikeIllustration from './BikeIllustration'
import StatusBadge from './StatusBadge'
function BikeCard({ bike }) {
  return (
    <a
      href={`#/reconditioned/${bike.motorcycle_id}`}
      className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
    >
      <div className="relative bg-gray-200 px-8 pb-4 pt-10">
        <BikeIllustration color={bike.color} className="w-full" />
        <div className="absolute right-3 top-3">
          <StatusBadge status={bike.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm font-semibold text-orange-700">{bike.brand_name}</p>
        <h3 className="text-xl font-bold text-gray-900">{bike.model_name}</h3>
        <p className="mb-5 mt-2 text-sm text-gray-600">
          {bike.manufacture_year} · {formatKm(bike.mileage_km)}
          {bike.engine_cc && ` · ${bike.engine_cc} cc`}
        </p>
        <p className="mt-auto text-2xl font-bold text-gray-900">
          {formatPrice(bike.price_npr)}
        </p>
      </div>
    </a>
  )
}
export default BikeCard
