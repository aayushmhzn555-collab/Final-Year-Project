// The API sends price_npr as text ("280000.00") because it is a DECIMAL column.
// en-IN groups digits the way Nepal does: 2,80,000
export const formatPrice = (price) =>
  `Rs. ${Number(price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
export const formatKm = (km) => `${Number(km).toLocaleString('en-IN')} km`

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })

export const conditionLabel = (score) => {
  if (score >= 85) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 55) return 'Fair'
  return 'Poor'
}

// "Today", "Yesterday", "5 days ago", "3 weeks ago"
export const formatAge = (date) => {
  const days = Math.floor((Date.now() - new Date(date)) / (24 * 60 * 60 * 1000))
  if (days < 1) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 14) return `${days} days ago`
  return `${Math.floor(days / 7)} weeks ago`
}

export const getBikeName = (bike) => `${bike.brand_name} ${bike.model_name}`

export const DAMAGE_LABELS = { none: 'None found', minor: 'Minor', major: 'Major' }
