const VIEWS = [
  { id: 'side', label: 'Side (cover)' },
  { id: 'front', label: 'Front' },
  { id: 'meter', label: 'Meter' },
  { id: 'engine', label: 'Engine' }
]

// Four boxes, one for each photo. Click a box to choose or change its photo.
// previews: { side: 'image address', ... }
function PhotoPicker({ previews, onChoose, onRemove, disabled }) {
  const handleChange = (view, event) => {
    const [file] = event.target.files
    event.target.value = '' // so the same file can be chosen again
    if (file) onChoose(view, file)
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {VIEWS.map(({ id, label }) => (
        <div key={id}>
          <label
            className={`relative block h-32 overflow-hidden border border-dashed border-muted bg-shop hover:border-ink has-focus-visible:outline-3 has-focus-visible:outline-ink ${
              disabled ? 'opacity-50' : 'cursor-pointer'
            }`}
          >
            {previews[id] && <img src={previews[id]} alt="" className="size-full object-cover" />}
            <span
              className={`absolute inset-x-0 bottom-0 px-2 py-1.5 text-center text-[15px] ${
                previews[id] ? 'bg-white/90' : 'top-0 flex items-center justify-center text-muted'
              }`}
            >
              {previews[id] ? `Change ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={disabled}
              onChange={(event) => handleChange(id, event)}
              className="sr-only"
            />
          </label>
          {previews[id] && (
            <button
              type="button"
              aria-label={`Remove the ${id} photo`}
              disabled={disabled}
              onClick={() => onRemove(id)}
              className="min-h-11 w-full cursor-pointer font-semibold text-bad hover:underline disabled:opacity-50"
            >
              Remove
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

export default PhotoPicker
