import { useState, useEffect, useCallback } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../services/api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { roleMeta } from '../lib/roles.js'

export default function Admin() {
  const { user } = useAuth()

  const [users, setUsers] = useState([])
  const [totals, setTotals] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmUser, setConfirmUser] = useState(null)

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
    return <Navigate to="/not-authorized" replace />
  }

  const handleDelete = async () => {
    if (!confirmUser) return
    const { id } = confirmUser
    setDeletingId(id)
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers((prev) => prev.filter((u) => u.id !== id))
      setTotals((prev) => (prev ? { ...prev, users: prev.users - 1 } : prev))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete the account.')
    } finally {
      setDeletingId(null)
      setConfirmUser(null)
    }
  }

  const stats = totals
    ? [
        ['Registered Users', totals.users],
        ['Pending Verification', totals.pending ?? 0],
        ['Cases Uploaded', totals.cases],
        ['Summaries Generated', totals.summaries],
      ]
    : []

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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(([label, value]) => (
            <div key={label} className="card text-center">
              <p className="text-2xl font-bold text-court-navy">{value}</p>
              <p className="text-xs text-gray-500 mt-1">{label}</p>
            </div>
          ))}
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
                  <th className="py-2 pr-4">Status</th>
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
                        {roleMeta(u.role).label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      {u.emailVerified ? (
                        <span className="badge badge-green">Verified</span>
                      ) : (
                        <span className="badge badge-yellow">Pending</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-600">{u._count?.cases ?? 0}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{u._count?.hearings ?? 0}</td>
                    <td className="py-2.5 pr-4 text-gray-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      {u.id !== user?.id && (
                        <button
                          onClick={() => setConfirmUser(u)}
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

      <ConfirmDialog
        open={!!confirmUser}
        title="Delete this account?"
        message={`"${confirmUser?.email}" will be removed along with all of their cases, summaries and hearings.`}
        confirmLabel="Delete account"
        pending={!!deletingId}
        onConfirm={handleDelete}
        onCancel={() => setConfirmUser(null)}
      />
    </div>
  )
}
