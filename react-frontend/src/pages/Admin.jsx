import { useState, useEffect, useCallback } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../services/api.js'

export default function Admin() {
  const { user } = useAuth()

  const [users, setUsers] = useState([])
  const [totals, setTotals] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/admin/users')
      setUsers(res.data.users || [])
      setTotals(res.data.totals || null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'ADMIN') load()
  }, [user, load])

  if (user && user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />
  }

  const handleDelete = async (id, email) => {
    if (!window.confirm(`Delete account "${email}"? This removes all of their cases, summaries and hearings too.`)) {
      return
    }
    setDeletingId(id)
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers((prev) => prev.filter((u) => u.id !== id))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete the account.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 font-serif">Admin Controls</h1>
        <p className="text-sm text-gray-500 mt-1">Manage registered accounts across NyayaSaar.</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">{error}</div>
      )}

      {totals && (
        <div className="grid grid-cols-3 gap-4">
          <div className="card text-center">
            <p className="text-2xl font-bold text-court-navy">{totals.users}</p>
            <p className="text-xs text-gray-500 mt-1">Registered Users</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-court-navy">{totals.cases}</p>
            <p className="text-xs text-gray-500 mt-1">Cases Uploaded</p>
          </div>
          <div className="card text-center">
            <p className="text-2xl font-bold text-court-navy">{totals.summaries}</p>
            <p className="text-xs text-gray-500 mt-1">Summaries Generated</p>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-3 text-base">All Users</h2>
        {loading ? (
          <p className="text-sm text-gray-500">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-gray-200">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Cases</th>
                  <th className="py-2 pr-4">Hearings</th>
                  <th className="py-2 pr-4">Joined</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-medium text-gray-900">{u.name}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{u.email}</td>
                    <td className="py-2.5 pr-4">
                      <span className={u.role === 'ADMIN' ? 'status text-primary-700' : 'status text-gray-500'}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-gray-600">{u._count?.cases ?? 0}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{u._count?.hearings ?? 0}</td>
                    <td className="py-2.5 pr-4 text-gray-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      {u.id !== user?.id && (
                        <button
                          onClick={() => handleDelete(u.id, u.email)}
                          disabled={deletingId === u.id}
                          className="text-xs text-red-600 hover:underline disabled:opacity-50"
                        >
                          {deletingId === u.id ? 'Deleting...' : 'Delete'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
