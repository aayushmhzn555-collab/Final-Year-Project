// One place for every call to the backend.
// Set VITE_API_URL in frontend/.env if the backend runs somewhere else.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const getJson = async (path) => {
  let response
  try {
    response = await fetch(`${API_URL}${path}`)
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }
  return data
}
export const getReconditionedBikes = () =>
  getJson('/api/inventory?type=reconditioned')
export const getBike = (id) =>
  getJson(`/api/inventory/${encodeURIComponent(id)}`)
