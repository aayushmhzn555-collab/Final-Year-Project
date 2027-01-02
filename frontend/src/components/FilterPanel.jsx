import { CONDITIONS, DISTANCES, ENGINES } from '../bikeFilters'
import { fieldStyle } from '../styles'

function Group({ title, children }) {
  return (
    <fieldset className="border-t border-line py-3.5">
      <legend className="float-left mb-1 w-full font-bold">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

function Option({ type, name, checked, onChange, label, count }) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-2.5">
      <input type={type} name={name} checked={checked} onChange={onChange} className="size-[18px] accent-rust" />
      <span className="flex-1">{label}</span>
      <span className="text-[15px] text-muted">{count}</span>
    </label>
  )
}

function FilterPanel({ bikes, filters, onChange }) {
  const brands = [...new Set(bikes.map((bike) => bike.brand_name))].sort()

  // Tick or untick one box: add it to the list, or take it out
  const toggle = (name, id) => {
    const ticked = filters[name]
    onChange({
      [name]: ticked.includes(id) ? ticked.filter((item) => item !== id) : [...ticked, id]
    })
  }

  const checkboxes = (name, options) =>
    options.map((option) => (
      <Option
        key={option.id}
        type="checkbox"
        checked={filters[name].includes(option.id)}
        onChange={() => toggle(name, option.id)}
        label={option.label}
        count={bikes.filter(option.matches).length}
      />
    ))

  const range = (minName, maxName) => (
    <div className="grid grid-cols-2 gap-2.5">
      {[[minName, 'Min'], [maxName, 'Max']].map(([name, label]) => (
        <label key={name} className="text-sm text-muted">
          {label}
          <input
            type="number"
            min="0"
            value={filters[name]}
            onChange={(event) => onChange({ [name]: event.target.value })}
            className={fieldStyle}
          />
        </label>
      ))}
    </div>
  )

  return (
    <>
      <Group title="Brand">
        {checkboxes(
          'brands',
          brands.map((brand) => ({
            id: brand,
            label: brand,
            matches: (bike) => bike.brand_name === brand
          }))
        )}
      </Group>
      <Group title="Price (Rs.)">{range('minPrice', 'maxPrice')}</Group>
      <Group title="Condition">{checkboxes('conditions', CONDITIONS)}</Group>
      <Group title="Year">{range('minYear', 'maxYear')}</Group>
      <Group title="Distance covered">
        {DISTANCES.map((option) => (
          <Option
            key={option.id}
            type="radio"
            name="distance"
            checked={filters.distance === option.id}
            onChange={() => onChange({ distance: option.id })}
            label={option.label}
            count={bikes.filter(option.matches).length}
          />
        ))}
      </Group>
      <Group title="Engine">{checkboxes('engines', ENGINES)}</Group>
    </>
  )
}

export default FilterPanel
