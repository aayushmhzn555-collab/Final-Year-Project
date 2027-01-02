// The filters of the marketplace. Every bike for sale is already in the
// browser, so filtering happens here and needs no extra requests.

export const NO_FILTERS = {
  search: '',
  brands: [],
  conditions: [],
  engines: [],
  distance: '',
  minPrice: '',
  maxPrice: '',
  minYear: '',
  maxYear: ''
}

export const CONDITIONS = [
  { id: 'excellent', label: 'Excellent, 85 and up', matches: (bike) => bike.condition_score >= 85 },
  { id: 'good', label: 'Good, 70 to 84', matches: (bike) => bike.condition_score >= 70 && bike.condition_score < 85 },
  { id: 'fair', label: 'Fair, below 70', matches: (bike) => bike.condition_score && bike.condition_score < 70 }
]

export const ENGINES = [
  { id: 'small', label: 'Up to 150 cc', matches: (bike) => bike.engine_cc && bike.engine_cc <= 150 },
  { id: 'medium', label: '151 to 250 cc', matches: (bike) => bike.engine_cc > 150 && bike.engine_cc <= 250 },
  { id: 'large', label: 'Above 250 cc', matches: (bike) => bike.engine_cc > 250 }
]

export const DISTANCES = [
  { id: '', label: 'Any', matches: () => true },
  { id: '15000', label: 'Under 15,000 km', matches: (bike) => bike.mileage_km < 15000 },
  { id: '25000', label: 'Under 25,000 km', matches: (bike) => bike.mileage_km < 25000 }
]

// Nothing ticked means "show all". Two ticks mean "either one".
const matchesAny = (options, ticked, bike) =>
  ticked.length === 0 ||
  options.some((option) => ticked.includes(option.id) && option.matches(bike))

// An empty box means no limit
const isBetween = (value, min, max) =>
  (min === '' || value >= Number(min)) && (max === '' || value <= Number(max))

export const filterBikes = (bikes, filters) => {
  const search = filters.search.trim().toLowerCase()

  return bikes.filter(
    (bike) =>
      `${bike.brand_name} ${bike.model_name}`.toLowerCase().includes(search) &&
      (filters.brands.length === 0 || filters.brands.includes(bike.brand_name)) &&
      matchesAny(CONDITIONS, filters.conditions, bike) &&
      matchesAny(ENGINES, filters.engines, bike) &&
      matchesAny(DISTANCES, [filters.distance], bike) &&
      isBetween(Number(bike.price_npr), filters.minPrice, filters.maxPrice) &&
      isBetween(bike.manufacture_year, filters.minYear, filters.maxYear)
  )
}
