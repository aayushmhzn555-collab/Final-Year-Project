import { useEffect, useState } from 'react'
import { getReconditionedBikes } from '../api'
import { filterBikes, NO_FILTERS } from '../bikeFilters'
import BikeCard from '../components/BikeCard'
import ErrorMessage from '../components/ErrorMessage'
import FilterPanel from '../components/FilterPanel'
import { secondaryButton } from '../styles'

// The API already returns the newest listings first, so "newest" needs no sort.
const SORTERS = {
  priceLow: (a, b) => a.price_npr - b.price_npr,
  priceHigh: (a, b) => b.price_npr - a.price_npr,
  condition: (a, b) => b.condition_score - a.condition_score,
  distance: (a, b) => a.mileage_km - b.mileage_km
}

// Kept outside the page, so the filters are still there when a buyer comes
// back from looking at a bike.
let lastFilters = NO_FILTERS

function ReconditionedList() {
  const [bikes, setBikes] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(lastFilters)
  const [sort, setSort] = useState('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    getReconditionedBikes()
      .then(setBikes)
      .catch((err) => setError(err.message))
  }, [])

  const changeFilters = (changes) => {
    lastFilters = { ...filters, ...changes }
    setFilters(lastFilters)
  }
  const clearFilters = () => changeFilters(NO_FILTERS)

  const visibleBikes = filterBikes(bikes || [], filters)
  if (SORTERS[sort]) visibleBikes.sort(SORTERS[sort])

  return (
    <div className="font-shop text-ink">
      <div className="bg-ink">
        <div className="mx-auto max-w-[1200px] px-5 py-4">
          <input
            type="search"
            aria-label="Search bikes"
            value={filters.search}
            onChange={(event) => changeFilters({ search: event.target.value })}
            placeholder="Search brand or model, like Pulsar or R15"
            className="h-[50px] w-full rounded bg-white px-4 text-[17px]"
          />
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-5 pt-5 pb-12">
        <h1 className="mb-4 text-[27px] leading-tight font-bold">Used bikes for sale</h1>

        {error && <ErrorMessage message={error} />}
        {!error && !bikes && (
          <p role="status" className="py-16 text-center text-muted">Loading motorcycles...</p>
        )}
        {bikes?.length === 0 && (
          <p className="bg-white p-10 text-center text-muted">No used bikes are for sale right now.</p>
        )}

        {bikes?.length > 0 && (
          <div className="items-start gap-5 lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
            <aside aria-label="Filters" className="mb-3 bg-white px-4.5 py-2 lg:mb-0">
              <div className="flex min-h-12 items-center justify-between">
                <button
                  type="button"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  className="min-h-11 cursor-pointer text-lg font-bold lg:hidden"
                >
                  {filtersOpen ? 'Hide filters' : 'Show filters'}
                </button>
                <strong className="hidden text-lg lg:block">Filters</strong>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-11 cursor-pointer font-semibold text-rust hover:underline"
                >
                  Clear all
                </button>
              </div>
              <div className={filtersOpen ? '' : 'hidden lg:block'}>
                <FilterPanel bikes={bikes} filters={filters} onChange={changeFilters} />
              </div>
            </aside>

            <section aria-label="Bikes">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-5 py-2.5">
                <p role="status">
                  <strong>
                    {visibleBikes.length} {visibleBikes.length === 1 ? 'bike' : 'bikes'}
                  </strong>{' '}
                  found
                </p>
                <label className="flex items-center gap-2.5">
                  Sort by
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    className="h-11 rounded border border-edge bg-white px-2.5"
                  >
                    <option value="newest">Newest first</option>
                    <option value="priceLow">Price: low to high</option>
                    <option value="priceHigh">Price: high to low</option>
                    <option value="condition">Best condition</option>
                    <option value="distance">Least distance</option>
                  </select>
                </label>
              </div>

              {visibleBikes.map((bike) => (
                <BikeCard key={bike.motorcycle_id} bike={bike} />
              ))}
              {visibleBikes.length === 0 && (
                <div className="bg-white p-10 text-center">
                  <p className="mb-4">No bikes match your search.</p>
                  <button type="button" onClick={clearFilters} className={secondaryButton}>
                    Clear filters
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}

export default ReconditionedList
