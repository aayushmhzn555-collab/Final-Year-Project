import { getPhotoUrl } from '../api'

// A bike's photo, or a plain box when it has none yet
function BikePhoto({ fileName, alt, className = '' }) {
  if (!fileName) {
    return (
      <div className={`flex items-center justify-center bg-gray-200 text-center text-sm text-muted ${className}`}>
        No photo yet
      </div>
    )
  }
  return (
    <img src={getPhotoUrl(fileName)} alt={alt} className={`bg-gray-200 object-cover ${className}`} />
  )
}

export default BikePhoto
