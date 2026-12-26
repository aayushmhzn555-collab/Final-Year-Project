function ErrorMessage({ message }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
      <p className="font-semibold">{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-4 rounded-lg bg-red-700 px-5 py-2 font-semibold text-white transition hover:bg-red-800"
      >
        Try again
      </button>
    </div>
  )
}
export default ErrorMessage
