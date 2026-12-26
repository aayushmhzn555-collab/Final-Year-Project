import { useEffect, useState } from 'react'
import { getReconditionedBikes } from '../api'
import BikeCard from '../components/BikeCard'
import ErrorMessage from '../components/ErrorMessage'
// The API already returns the newest listings first, so "newest" needs no sort.
const SORTERS = {
  priceLow: (a, b) => Number(a.price_npr) - Number(b.price_npr),
  priceHigh: (a, b) => Number(b.price_npr) - Number(a.price_npr),
  mileage: (a, b) => a.mileage_km - b.mileage_km
}
const fieldStyle =
  'w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-orange-600 focus:ring-2 focus:ring-orange-200'
function ReconditionedList() {
  const [bikes, setBikes] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('')
  const [sort, setSort] = useState('newest')
  useEffect(() => {
    getReconditionedBikes()
      .then(setBikes)
      .catch((err) => setError(err.message))
  }, [])
  const allBikes = bikes || []
  const brands = [...new Set(allBikes.map((bike) => bike.brand_name))].sort()
  const visibleBikes = allBikes.filter((bike) => {
    const name = `${bike.brand_name} ${bike.model_name}`.toLowerCase()
    return (
      name.includes(search.trim().toLowerCase()) &&
      (!brand || bike.brand_name === brand)
    )
  })
  if (SORTERS[sort]) {
    visibleBikes.sort(SORTERS[sort])
  }
  const clearFilters = () => {
    setSearch('')
    setBrand('')
  }
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <a href="#/" className="font-semibold text-orange-700 hover:underline">
        ← Dashboard
      </a>
      <h2 className="mt-4 text-3xl font-bold text-gray-900">
        Reconditioned Motorcycles
      </h2>
      <p className="mb-8 mt-2 text-gray-600">
        Second-hand motorcycles from different brands, ready for their next owner.
      </p>
      {error && <ErrorMessage message={error} />}
      {!error && !bikes && (
        <p role="status" className="py-16 text-center text-gray-600">
          Loading motorcycles...
        </p>
      )}
      {bikes && bikes.length === 0 && (
        <p className="rounded-xl bg-white p-10 text-center text-gray-600">
          No reconditioned motorcycles are for sale right now.
        </p>
      )}
      {bikes && bikes.length > 0 && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-gray-700">
              <span className="mb-2 block">Search</span>
              <input
                type="search"
                className={fieldStyle}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Brand or model"
              />
            </label>
            <label className="text-sm font-semibold text-gray-700">
              <span className="mb-2 block">Brand</span>
              <select
                className={fieldStyle}
                value={brand}
                onChange={(event) => setBrand(event.target.value)}
              >
                <option value="">All brands</option>
                {brands.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-gray-700">
              <span className="mb-2 block">Sort by</span>
              <select
                className={fieldStyle}
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Newest listing</option>
                <option value="priceLow">Price: low to high</option>
                <option value="priceHigh">Price: high to low</option>
                <option value="mileage">Lowest mileage</option>
              </select>
            </label>
          </div>
          <p role="status" className="mb-4 text-sm text-gray-600">
            Showing {visibleBikes.length} of {bikes.length}
          </p>
          {visibleBikes.length === 0 ? (
            <div className="rounded-xl bg-white p-10 text-center text-gray-600">
              <p>No motorcycles match your search.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 font-bold text-orange-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleBikes.map((bike) => (
                <BikeCard key={bike.motorcycle_id} bike={bike} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
export default ReconditionedList
