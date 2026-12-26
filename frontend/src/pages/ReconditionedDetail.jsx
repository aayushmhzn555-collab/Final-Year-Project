import { useEffect, useState } from 'react'
import { getBike } from '../api'
import BikeIllustration from '../components/BikeIllustration'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'
import { formatKm, formatPrice } from '../format'
function ReconditionedDetail({ id }) {
  const [bike, setBike] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    getBike(id)
      .then(setBike)
      .catch((err) => setError(err.message))
  }, [id])
  const specs = bike && [
    ['Brand', bike.brand_name],
    ['Model', bike.model_name],
    ['Year', bike.manufacture_year],
    ['Engine', bike.engine_cc ? `${bike.engine_cc} cc` : 'Not recorded'],
    ['Mileage', formatKm(bike.mileage_km)],
    ['Colour', bike.color || 'Not recorded']
  ]
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <a href="#/reconditioned" className="font-semibold text-orange-700 hover:underline">
        ← All reconditioned motorcycles
      </a>
      <div className="mt-6">
        {error && <ErrorMessage message={error} />}
        {!error && !bike && (
          <p role="status" className="py-16 text-center text-gray-600">
            Loading motorcycle...
          </p>
        )}
        {bike && (
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <figure className="rounded-2xl bg-gray-200 p-8">
              <BikeIllustration color={bike.color} className="w-full" />
              <figcaption className="mt-4 text-center text-sm text-gray-600">
                Illustration only. Photo not added yet.
              </figcaption>
            </figure>
            <div>
              <StatusBadge status={bike.status} />
              <h2 className="mt-3 text-3xl font-bold text-gray-900">
                {bike.brand_name} {bike.model_name}
              </h2>
              <p className="mt-2 text-3xl font-bold text-orange-700">
                {formatPrice(bike.price_npr)}
              </p>
              {bike.description && (
                <p className="mt-5 leading-relaxed text-gray-700">
                  {bike.description}
                </p>
              )}
              <h3 className="mt-8 text-lg font-bold text-gray-900">
                Specifications
              </h3>
              <dl className="mt-3 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white px-5">
                {specs.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="text-gray-600">{label}</dt>
                    <dd className="text-right font-semibold text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-8 text-lg font-bold text-gray-900">
                Mechanic inspection
              </h3>
              <p className="mt-3 rounded-xl border border-dashed border-gray-400 p-5 text-gray-600">
                No inspection report has been added for this motorcycle yet.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export default ReconditionedDetail
