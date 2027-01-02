// One place for every call to the backend.
// Set VITE_API_URL in frontend/.env if the backend runs somewhere else.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const getJson = async (path, options) => {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }
  return data
}

// action: "login" or "register"
export const sendAccountForm = (action, form) =>
  getJson(`/api/auth/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form)
  })

// Uploaded photos are served by the backend
export const getPhotoUrl = (fileName) => `${API_URL}/uploads/${fileName}`
export const getReconditionedBikes = () =>
  getJson('/api/inventory?type=reconditioned')
export const getBike = (id) =>
  getJson(`/api/inventory/${encodeURIComponent(id)}`)

export const getConditionReport = (id) =>
  getJson(`/api/inventory/${encodeURIComponent(id)}/report`)

export const getBrands = () => getJson('/api/motorcycles/brands')

export const getModels = (brandId) =>
  getJson(`/api/motorcycles/brands/${brandId}/models`)

// Calls below are for staff, so they send the saved token.
// A file is sent as it is. Anything else is sent as JSON.
const staffRequest = async (path, method = 'GET', body) => {
  const isFile = body instanceof Blob
  try {
    return await getJson(path, {
      method,
      headers: {
        'Content-Type': isFile ? body.type : 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: isFile ? body : body && JSON.stringify(body)
    })
  } catch (error) {
    // Logins last one hour. After that, go back to the login page.
    if (error.message === 'Invalid or expired token.') {
      localStorage.removeItem('token')
      window.location.reload()
    }
    throw error
  }
}

export const getWorkshopBikes = () => staffRequest('/api/workshop')

export const getWorkshopBike = (id) =>
  staffRequest(`/api/workshop/${encodeURIComponent(id)}`)

export const saveInspection = (id, inspection) =>
  staffRequest(`/api/workshop/${id}/inspections`, 'POST', inspection)

export const saveRepair = (id, repair) =>
  staffRequest(`/api/workshop/${id}/repairs`, 'POST', repair)

export const addBike = (bike) => staffRequest('/api/inventory', 'POST', bike)

export const changeBikeStatus = (id, status) =>
  staffRequest(`/api/inventory/${id}/status`, 'PATCH', { status })

export const savePhoto = (id, view, photo) =>
  staffRequest(`/api/inventory/${id}/photos/${view}`, 'PUT', photo)

export const removePhoto = (id, view) =>
  staffRequest(`/api/inventory/${id}/photos/${view}`, 'DELETE')
