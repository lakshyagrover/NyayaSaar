import { Link } from 'react-router-dom'

// Full-screen page (no sidebar, same look as NotFound) shown when a
// signed-in non-admin opens /admin.
export default function NotAuthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-6xl font-bold text-primary-700">403</p>
        <h1 className="mt-4 text-2xl font-semibold text-gray-800">You are not authorized</h1>
        <p className="mt-2 text-gray-500">You don&apos;t have permission to view this page.</p>
        <Link to="/dashboard" className="btn-primary mt-6 inline-flex">Go to Dashboard</Link>
      </div>
    </div>
  )
}
