const PAINT = {
  black: '#1f2937',
  blue: '#2563eb',
  red: '#dc2626',
  orange: '#ea580c',
  green: '#15803d',
  white: '#f9fafb',
  grey: '#6b7280',
  gray: '#6b7280',
  silver: '#9ca3af',
  yellow: '#eab308'
}

// "Racing Blue" -> blue. Unknown or missing colours fall back to grey.
export const getPaint = (color) => {
  const words = (color || '').toLowerCase().split(/[^a-z]+/)
  const match = words.find((word) => PAINT[word])
  return match ? PAINT[match] : '#6b7280'
}
