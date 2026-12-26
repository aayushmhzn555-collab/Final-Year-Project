// The API sends price_npr as text ("280000.00") because it is a DECIMAL column.
// en-IN groups digits the way Nepal does: 2,80,000
export const formatPrice = (price) =>
  `Rs. ${Number(price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
export const formatKm = (km) => `${Number(km).toLocaleString('en-IN')} km`
