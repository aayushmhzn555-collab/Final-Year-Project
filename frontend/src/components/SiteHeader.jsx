// The bar at the top of the buyer pages
function SiteHeader({ isStaff, onLogout }) {
  const item = 'flex min-h-11 items-center font-semibold hover:text-rust hover:underline'

  return (
    <header className="border-b border-line bg-white font-shop text-ink">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-7 px-5 py-1.5">
        <a href="#/" className="flex min-h-11 items-center text-[19px] font-bold">
          MOTORCYCLE SHOWROOM
        </a>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-6">
          <a href="#/reconditioned" className={item}>Used bikes</a>
          {isStaff && <a href="#/workshop" className={item}>Workshop</a>}
          <button type="button" onClick={onLogout} className={`${item} cursor-pointer`}>
            Logout
          </button>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
