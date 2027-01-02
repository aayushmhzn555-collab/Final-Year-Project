// The stage of a bike, in the order it moves through the workshop
export const STAGES = [
  { id: 'inspect', label: 'Waiting for inspection', style: 'bg-amber-200 text-amber-950' },
  { id: 'repair', label: 'In repair', style: 'bg-blue-100 text-blue-950' },
  { id: 'ready', label: 'Ready to sell', style: 'bg-violet-100 text-violet-950' },
  { id: 'sale', label: 'On sale', style: 'bg-emerald-100 text-emerald-950' },
  { id: 'reserved', label: 'Reserved', style: 'bg-gray-200 text-gray-900' },
  { id: 'sold', label: 'Sold', style: 'bg-gray-200 text-gray-900' }
]

const STAGE_OF_STATUS = {
  in_inspection: 'inspect',
  in_repair: 'repair',
  available: 'sale',
  reserved: 'reserved',
  sold: 'sold'
}

// "Ready to sell" is not a status in the database. The API works it out from
// the newest inspection.
export const getStage = (bike) => {
  const id = bike.ready_for_sale ? 'ready' : STAGE_OF_STATUS[bike.status]
  return STAGES.find((stage) => stage.id === id)
}
