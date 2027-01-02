// Reads the logged-in user from the saved login token: { user_id, role }.
// This only decides which pages to show. The backend checks the token and
// role again on every request, so editing it in the browser gains nothing.
export const getUser = () => {
  try {
    const payload = localStorage.getItem('token').split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}
