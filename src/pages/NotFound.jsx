import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-6xl font-bold text-green-800">404</h1>
      <p className="mt-4">Page not found.</p>
      <Link to="/" className="mt-5 text-green-700 underline">
        Return Home
      </Link>
    </main>
  )
}

export default NotFound