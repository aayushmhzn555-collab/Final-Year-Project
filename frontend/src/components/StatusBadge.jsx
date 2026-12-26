function StatusBadge({ status }) {
  const isReserved = status === 'reserved'
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${
        isReserved
          ? 'bg-amber-100 text-amber-900'
          : 'bg-green-100 text-green-900'
      }`}
    >
      {isReserved ? 'Reserved' : 'Available'}
    </span>
  )
}
export default StatusBadge
