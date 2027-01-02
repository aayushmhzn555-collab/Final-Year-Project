import { useEffect, useState } from 'react'
import { addBike, getBrands, getModels, savePhoto } from '../../api'
import { shrinkPhoto } from '../../shrinkPhoto'
import { fieldStyle, primaryButton } from '../../styles'
import PhotoPicker from './PhotoPicker'

const TEXT_FIELDS = [
  { name: 'manufacture_year', label: 'Year', type: 'number', min: 1950, required: true },
  { name: 'mileage_km', label: 'Distance covered (km)', type: 'number', min: 0, required: true },
  { name: 'color', label: 'Colour', maxLength: 50, required: true },
  { name: 'price_npr', label: 'Asking price (Rs.)', type: 'number', min: 1, required: true },
  { name: 'chassis_number', label: 'Chassis number', maxLength: 50, required: true },
  { name: 'registration_number', label: 'Registration number', maxLength: 20 }
]

function AddBikeForm() {
  const [brands, setBrands] = useState([])
  const [models, setModels] = useState([])
  const [photos, setPhotos] = useState({}) // { side: { blob, preview }, ... }
  const [savedId, setSavedId] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const chosenPhotos = Object.entries(photos).filter(([, photo]) => photo)

  useEffect(() => {
    getBrands()
      .then(setBrands)
      .catch((err) => setError(err.message))
  }, [])

  const handleBrandChange = (event) => {
    setModels([])
    getModels(event.target.value)
      .then(setModels)
      .catch((err) => setError(err.message))
  }

  const choosePhoto = async (view, file) => {
    setError('')
    try {
      const blob = await shrinkPhoto(file)
      setPhotos((current) => ({
        ...current,
        [view]: { blob, preview: URL.createObjectURL(blob) }
      }))
    } catch (err) {
      setError(err.message)
    }
  }

  // Nothing is uploaded yet, so this only forgets the chosen file
  const forgetPhoto = (view) =>
    setPhotos((current) => ({ ...current, [view]: undefined }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    const bike = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setSaving(true)

    // The photos need the new bike's ID, so the bike is saved first
    let id = null
    try {
      const result = await addBike({ ...bike, showroom_type: 'reconditioned' })
      id = result.motorcycle_id
      for (const [view, { blob }] of chosenPhotos) {
        await savePhoto(id, view, blob)
      }
      window.location.assign(`#/workshop/${id}`)
    } catch (err) {
      setError(id ? `The bike was saved, but a photo was not: ${err.message}` : err.message)
      setSavedId(id)
      setSaving(false)
    }
  }

  const previews = Object.fromEntries(
    chosenPhotos.map(([view, { preview }]) => [view, preview])
  )

  return (
    <div className="mx-auto max-w-[880px]">
      <a href="#/workshop" className="font-semibold text-rust hover:underline">All bikes</a>
      <h1 className="text-[27px] leading-tight font-bold">Add a used bike</h1>
      <p className="mt-1 mb-4 text-muted">
        Buyers see it only after it passes the final inspection and you put it on sale.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-5 bg-white p-5 sm:p-6">
        <div>
          <p className="mb-1.5 font-semibold">Photos (you can add them later)</p>
          <PhotoPicker
            previews={previews}
            onChoose={choosePhoto}
            onRemove={forgetPhoto}
            disabled={saving || savedId}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="font-semibold">
            Brand
            <select defaultValue="" onChange={handleBrandChange} required className={`${fieldStyle} mt-1`}>
              <option value="" disabled>Choose a brand</option>
              {brands.map((brand) => (
                <option key={brand.brand_id} value={brand.brand_id}>{brand.brand_name}</option>
              ))}
            </select>
          </label>
          <label className="font-semibold">
            Model
            <select name="model_id" disabled={models.length === 0} required className={`${fieldStyle} mt-1`}>
              {models.length === 0 && <option value="">Choose a brand first</option>}
              {models.map((model) => (
                <option key={model.model_id} value={model.model_id}>{model.model_name}</option>
              ))}
            </select>
          </label>
          {TEXT_FIELDS.map(({ label, ...field }) => (
            <label key={field.name} className="font-semibold">
              {label}
              {!field.required && ' (optional)'}
              <input {...field} className={`${fieldStyle} mt-1`} />
            </label>
          ))}
        </div>

        <label className="font-semibold">
          Description for buyers (optional)
          <textarea name="description" rows={4} maxLength={2000} className={`${fieldStyle} mt-1 py-2`} />
        </label>

        {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
        <div>
          {savedId ? (
            <a href={`#/workshop/${savedId}`} className={primaryButton}>Open the bike</a>
          ) : (
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? 'Saving...' : 'Save and send to mechanic'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

export default AddBikeForm
