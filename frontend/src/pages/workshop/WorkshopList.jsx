import { useEffect, useState } from 'react'
import { getWorkshopBikes } from '../../api'
import BikePhoto from '../../components/BikePhoto'
import ErrorMessage from '../../components/ErrorMessage'
import { formatAge, formatKm, formatPrice, getBikeName } from '../../format'
import { primaryButton } from '../../styles'
import { getStage } from './stages'

const TABS = [
  { label: 'All', stages: null },
  { label: 'Waiting for inspection', stages: ['inspect'] },
  { label: 'In repair', stages: ['repair'] },
  { label: 'Ready to sell', stages: ['ready'] },
  { label: 'On sale or reserved', stages: ['sale', 'reserved'] }
]

const filterByTab = (bikes, tab) =>
  tab.stages ? bikes.filter((bike) => tab.stages.includes(getStage(bike).id)) : bikes

// "Not checked", "62 on arrival" or "62 to 84"
const describeCondition = ({ arrival_score: before, condition_score: after }) => {
  if (!before) return 'Not checked'
  return after
    ? `${Math.round(before)} to ${Math.round(after)}`
    : `${Math.round(before)} on arrival`
}

const cell = 'border-b border-line px-3.5 py-2.5 text-left'

function WorkshopList({ role }) {
  const [bikes, setBikes] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(TABS[0])

  useEffect(() => {
    getWorkshopBikes()
      .then(setBikes)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <ErrorMessage message={error} />

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[27px] leading-tight font-bold">Bikes in stock</h1>
        {role === 'Admin' && (
          <a href="#/workshop/add" className={primaryButton}>Add a used bike</a>
        )}
      </div>

      {!bikes && (
        <p role="status" className="py-16 text-center text-muted">Loading motorcycles...</p>
      )}

      {bikes && (
        <div className="bg-white">
          <div role="group" aria-label="Show bikes by stage" className="flex flex-wrap gap-x-6 border-b border-line px-4.5 pt-1">
            {TABS.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={item === tab}
                onClick={() => setTab(item)}
                className={`min-h-12 cursor-pointer border-b-3 font-semibold ${
                  item === tab ? 'border-rust' : 'border-transparent hover:border-edge'
                }`}
              >
                {item.label}{' '}
                <span className="ml-1 font-normal text-muted">{filterByTab(bikes, item).length}</span>
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="text-[15px] text-muted">
                <tr>
                  {['Bike', 'Stage', 'Arrived', 'Condition', 'Repair cost'].map((title) => (
                    <th key={title} scope="col" className={`${cell} font-semibold`}>{title}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filterByTab(bikes, tab).map((bike) => {
                  const stage = getStage(bike)
                  return (
                    <tr key={bike.motorcycle_id} className="relative hover:bg-shop">
                      <th scope="row" className={`${cell} font-normal`}>
                        <span className="flex items-center gap-3.5">
                          <BikePhoto fileName={bike.cover_photo} alt="" className="h-17 w-24 shrink-0" />
                          <span>
                            {/* after:inset-0 stretches the link over the whole row */}
                            <a
                              href={`#/workshop/${bike.motorcycle_id}`}
                              className="font-semibold after:absolute after:inset-0 hover:underline"
                            >
                              {getBikeName(bike)}, {bike.manufacture_year}
                            </a>
                            <span className="block text-[15px] text-muted">
                              Stock {bike.motorcycle_id}, {formatKm(bike.mileage_km)}
                            </span>
                          </span>
                        </span>
                      </th>
                      <td className={cell}>
                        <span className={`rounded-xs px-2.5 py-0.5 text-[15px] font-semibold whitespace-nowrap ${stage.style}`}>
                          {stage.label}
                        </span>
                      </td>
                      <td className={cell}>{formatAge(bike.created_at)}</td>
                      <td className={cell}>{describeCondition(bike)}</td>
                      <td className={cell}>{formatPrice(bike.repair_cost)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {filterByTab(bikes, tab).length === 0 && (
            <p className="p-8 text-center text-muted">No bikes at this stage.</p>
          )}
        </div>
      )}
    </>
  )
}

export default WorkshopList
