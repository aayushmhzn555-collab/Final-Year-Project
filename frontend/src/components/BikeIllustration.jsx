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
const getPaint = (color) => {
  const words = (color || '').toLowerCase().split(/[^a-z]+/)
  const match = words.find((word) => PAINT[word])
  return match ? PAINT[match] : '#6b7280'
}
function Wheel({ cx }) {
  return (
    <g>
      <circle cx={cx} cy="150" r="40" fill="none" stroke="#111827" strokeWidth="11" />
      <circle cx={cx} cy="150" r="32" fill="none" stroke="#9ca3af" strokeWidth="2.5" />
      {[0, 36, 72, 108, 144].map((angle) => (
        <line
          key={angle}
          x1={cx - 31}
          y1="150"
          x2={cx + 31}
          y2="150"
          stroke="#9ca3af"
          strokeWidth="2.5"
          transform={`rotate(${angle} ${cx} 150)`}
        />
      ))}
      <circle cx={cx} cy="150" r="12" fill="#d1d5db" stroke="#4b5563" strokeWidth="3" />
    </g>
  )
}
// Placeholder drawing in the bike's colour. The motorcycles table has no
// photo column yet, so replace this with an <img> once photos are added.
function BikeIllustration({ color, className = '' }) {
  const paint = getPaint(color)
  return (
    <svg
      viewBox="0 0 320 210"
      className={className}
      role="img"
      aria-label={`Illustration of a ${color || 'grey'} motorcycle`}
    >
      <ellipse cx="160" cy="194" rx="136" ry="6" fill="#111827" opacity="0.12" />
      <Wheel cx={70} />
      <Wheel cx={250} />
      {/* Swingarm, frame and front fork */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M70 150 L142 142" stroke="#4b5563" strokeWidth="9" />
        <path d="M108 98 L136 146 L186 150 L212 88 L128 92" stroke="#374151" strokeWidth="7" />
        <path d="M250 150 L212 62" stroke="#6b7280" strokeWidth="8" />
      </g>
      {/* Engine */}
      <rect x="140" y="112" width="46" height="42" rx="9" fill="#4b5563" />
      <g stroke="#9ca3af" strokeWidth="3" strokeLinecap="round">
        <path d="M148 106 H188" />
        <path d="M147 114 H189" />
        <path d="M147 122 H189" />
      </g>
      <circle cx="158" cy="142" r="10" fill="#9ca3af" />
      {/* Exhaust */}
      <path
        d="M186 128 C196 150 186 162 160 162 L116 162"
        fill="none"
        stroke="#9ca3af"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M60 156 L118 154 L118 168 L64 172 Z" fill="#6b7280" />
      {/* Painted parts: tail, tank, front mudguard */}
      <g fill={paint} stroke="#111827" strokeOpacity="0.35" strokeWidth="2">
        <path d="M58 78 L124 84 L132 106 L104 106 Z" />
        <path d="M130 88 C136 62 176 56 206 70 L212 90 C190 100 156 102 134 98 Z" />
        <path d="M212 116 C230 98 268 98 288 122 C266 110 238 110 216 124 Z" />
      </g>
      {/* Seat, headlight, handlebar */}
      <path d="M56 76 C78 66 100 80 134 80 L132 91 L92 90 Z" fill="#111827" />
      <circle cx="224" cy="76" r="12" fill="#fef3c7" stroke="#374151" strokeWidth="4" />
      <path
        d="M212 62 L206 48 L190 46"
        fill="none"
        stroke="#111827"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
export default BikeIllustration
