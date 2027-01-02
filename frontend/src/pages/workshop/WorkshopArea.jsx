import AddBikeForm from './AddBikeForm'
import WorkshopBike from './WorkshopBike'
import WorkshopList from './WorkshopList'

// The staff side of the site: "#/workshop", "#/workshop/add", "#/workshop/3"
function WorkshopArea({ role, bikeId, onLogout }) {
  let content = <WorkshopList role={role} />

  if (bikeId === 'add' && role === 'Admin') {
    content = <AddBikeForm />
  } else if (bikeId) {
    content = <WorkshopBike key={bikeId} id={bikeId} role={role} />
  }

  const item = 'flex min-h-11 items-center font-semibold hover:underline'

  return (
    <main className="min-h-screen bg-shop font-shop text-ink">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-7 px-5 py-1">
          <a href="#/workshop" className="flex min-h-11 items-center text-[19px] font-bold">
            WORKSHOP
          </a>
          <nav aria-label="Staff" className="flex flex-wrap items-center gap-x-6">
            <a href="#/reconditioned" className={item}>View marketplace</a>
            <span className="text-gray-300">{role}</span>
            <button type="button" onClick={onLogout} className={`${item} cursor-pointer`}>
              Logout
            </button>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1320px] px-5 pt-5 pb-10">{content}</div>
    </main>
  )
}

export default WorkshopArea
