const MAX_SIDE = 1600

// Phone photos are often over 5 MB. Redraw them smaller before uploading,
// so they upload quickly and the pages stay fast.
export const shrinkPhoto = async (file) => {
  let image
  try {
    image = await createImageBitmap(file)
  } catch {
    throw new Error(`${file.name} cannot be read. Use a JPG, PNG or WebP photo.`)
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
}
