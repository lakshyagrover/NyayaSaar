import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../services/api.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import BookmarkButton from '../components/BookmarkButton.jsx'

const UNDO_SECONDS = 5

const STATUS_BADGE = {
  PENDING:    'badge-yellow',
  PROCESSING: 'badge-blue',
  COMPLETED:  'badge-green',
  FAILED:     'badge-red',
}

export default function AllCases() {
  const [searchParams] = useSearchParams()
  const [cases, setCases]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [search, setSearch]         = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [feedback, setFeedback]     = useState(null)

  const [showModal, setShowModal]   = useState(false)
  const [creating, setCreating]     = useState(false)
  const [form, setForm]             = useState({
    title: '',
    caseNumber: '',
    court: '',
    judgmentDate: '',
    caseType: 'Civil',
    status: 'PENDING',
  })

  const fetchCases = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/cases')
      setCases(res.data.cases || [])
    } catch (err) {
      console.error('Failed to load cases:', err)
      setError(err.response?.data?.message || 'Failed to load cases. Please check backend connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCases()
  }, [fetchCases])

  // Delete with a short undo window: the card disappears right away, but the
  // DELETE request only goes out after UNDO_SECONDS. Undo just cancels the
  // timer, so nothing has touched the database yet.
  const [confirmCase, setConfirmCase] = useState(null)
  const [pendingDeleteIds, setPendingDeleteIds] = useState([])
  const deleteTimers = useRef({})

  useEffect(() => {
    const timers = deleteTimers.current
    return () => Object.values(timers).forEach(clearTimeout)
  }, [])

  // Success/error banners clear themselves after 5 seconds.
  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(t)
  }, [feedback])

  const finalizeDelete = async (id, caseNumber) => {
    delete deleteTimers.current[id]
    try {
      await api.delete(`/cases/${id}`)
      setCases((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      console.error('Failed to delete case:', err)
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || `Failed to delete case "${caseNumber}".`,
      })
    } finally {
      setPendingDeleteIds((prev) => prev.filter((x) => x !== id))
    }
  }

  const handleDelete = () => {
    if (!confirmCase) return
    const { id, caseNumber } = confirmCase
    setConfirmCase(null)
    setPendingDeleteIds((prev) => [...prev, id])
    deleteTimers.current[id] = setTimeout(() => finalizeDelete(id, caseNumber), UNDO_SECONDS * 1000)
    setFeedback({ type: 'success', text: `Case "${caseNumber}" deleted.`, undoId: id })
  }

  const undoDelete = (id) => {
    clearTimeout(deleteTimers.current[id])
    delete deleteTimers.current[id]
    setPendingDeleteIds((prev) => prev.filter((x) => x !== id))
    setFeedback({ type: 'success', text: 'Delete undone.' })
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    setCreating(true)
    setFeedback(null)

    try {
      const res = await api.post('/cases', form)
      setShowModal(false)
      setForm({
        title: '',
        caseNumber: '',
        court: '',
        judgmentDate: '',
        caseType: 'Civil',
        status: 'PENDING',
      })
      setFeedback({ type: 'success', text: 'Case created successfully.' })
      setCases((prev) => [res.data.case, ...prev])
    } catch (err) {
      console.error('Failed to create case:', err)
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to create case. Please try again.',
      })
    } finally {
      setCreating(false)
    }
  }

  // Clicking a category on the dashboard opens /cases?type=Civil etc.
  const [typeFilter, setTypeFilter] = useState(() => searchParams.get('type') || 'ALL')
  const visibleCases = cases.filter((c) => !pendingDeleteIds.includes(c.id))
  const types = ['ALL', ...new Set([...cases.map((c) => c.caseType || 'Other'), ...(typeFilter !== 'ALL' ? [typeFilter] : [])])]

  const filteredCases = visibleCases.filter((c) => {
    const q = search.toLowerCase()
    const matchesSearch =
      c.title?.toLowerCase().includes(q) ||
      c.caseNumber?.toLowerCase().includes(q) ||
      c.court?.toLowerCase().includes(q)

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'SUMMARIZED' && c.summary) ||
      (statusFilter === 'PENDING' && !c.summary) ||
      (statusFilter === 'BOOKMARKED' && c.bookmarked)

    const matchesType = typeFilter === 'ALL' || (c.caseType || 'Other') === typeFilter

    return matchesSearch && matchesStatus && matchesType
  })

  const summarizedCount = visibleCases.filter((c) => c.summary).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-court-navy">All Cases</h1>
          <p className="text-sm text-gray-500 mt-1">
            {visibleCases.length} case(s) · {summarizedCount} summarized · {visibleCases.length - summarizedCount} pending
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setFeedback(null)
              setShowModal(true)
            }}
            className="btn-secondary shrink-0"
          >
            + New Case
          </button>
          <Link to="/upload" className="btn-primary shrink-0">
            ⬆️ Upload Judgment
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}
        >
          <span>{feedback.text}</span>
          <div className="flex items-center gap-3 ml-4 shrink-0">
            {feedback.undoId && (
              <button
                onClick={() => undoDelete(feedback.undoId)}
                className="font-semibold underline hover:opacity-75"
              >
                Undo
              </button>
            )}
            <button onClick={() => setFeedback(null)} className="font-bold hover:opacity-75">✕</button>
          </div>
        </div>
      )}

      <div className="card p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input"
            placeholder="Search by title, case number or court..."
          />
        </div>

        <div className="flex items-center gap-1 bg-primary-50 p-1 rounded-lg text-xs font-medium">
          {[
            ['ALL', 'All'],
            ['SUMMARIZED', 'Summarized'],
            ['PENDING', 'Pending'],
            ['BOOKMARKED', '★ Bookmarked'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                statusFilter === key
                  ? 'bg-white text-primary-800 shadow-sm font-semibold'
                  : 'text-gray-600 hover:text-primary-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="form-input lg:w-44"
        >
          {types.map((t) => (
            <option key={t} value={t}>{t === 'ALL' ? 'All categories' : t}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="card text-center py-16">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading cases...</p>
        </div>
      )}

      {!loading && error && (
        <div className="card text-center py-12 border-red-200 bg-red-50/50">
          <h2 className="text-base font-semibold text-red-800">Unable to load cases</h2>
          <p className="text-sm text-red-600 mt-1 max-w-md mx-auto">{error}</p>
          <button onClick={fetchCases} className="btn-secondary mt-4">🔄 Retry</button>
        </div>
      )}

      {!loading && !error && visibleCases.length === 0 && (
        <div className="card flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-court-navy">No cases yet</h2>
            <p className="text-sm text-gray-500">Upload a judgment PDF to get started.</p>
          </div>
          <Link to="/upload" className="btn-primary shrink-0">⬆️ Upload Judgment</Link>
        </div>
      )}

      {!loading && !error && visibleCases.length > 0 && filteredCases.length === 0 && (
        <div className="card flex items-center justify-between gap-4">
          <p className="font-medium text-gray-700">No cases match your search</p>
          <button
            onClick={() => {
              setSearch('')
              setStatusFilter('ALL')
              setTypeFilter('ALL')
            }}
            className="btn-secondary shrink-0"
          >
            Clear Filters
          </button>
        </div>
      )}

      {!loading && !error && filteredCases.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCases.map((c) => {
            const date = c.judgmentDate
              ? new Date(c.judgmentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              : 'Date not set'

            return (
              <div
                key={c.id}
                className="card p-5 flex flex-col hover:border-primary-300 hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary-100 text-primary-800 flex items-center justify-center font-bold font-serif text-lg shrink-0">
                    {c.title?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <BookmarkButton url={`/bookmarks/case/${c.id}`} bookmarked={c.bookmarked} />
                    <span className="text-xs text-gray-500">{c.caseType || 'Other'}</span>
                    <span className={`status ${c.summary ? 'text-primary-700' : 'text-amber-600'}`}>
                      {c.summary ? 'Summarized' : 'Pending'}
                    </span>
                  </div>
                </div>

                <Link to={`/cases/${c.id}`} className="mt-4 block">
                  <h3 className="text-base font-semibold text-gray-900 leading-snug line-clamp-2 hover:text-primary-700">
                    {c.title}
                  </h3>
                </Link>
                <p className="text-xs text-gray-500 mt-1 truncate">{c.caseNumber}</p>

                <div className="mt-3 space-y-1 text-xs text-gray-600">
                  <p className="truncate">{c.court || 'Court not specified'}</p>
                  <p>{date}</p>
                </div>

                <div className="mt-4 flex gap-4 text-xs text-gray-500">
                  <span>{c._count?.citations || 0} citations</span>
                  <span>{c._count?.hearings || 0} hearings</span>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2">
                  <Link to={`/cases/${c.id}`} className="btn-secondary text-xs py-1.5 px-3 flex-1">
                    View
                  </Link>
                  <Link to={`/cases/${c.id}/summary`} className="btn-primary text-xs py-1.5 px-3 flex-1">
                    {c.summary ? '📜 Summary' : '⚡ Summarize'}
                  </Link>
                  <button
                    onClick={() => setConfirmCase(c)}
                    className="text-xs text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg"
                    title="Delete case"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!loading && !error && filteredCases.length > 0 && (
        <p className="text-xs text-gray-500 text-center">
          Showing {filteredCases.length} of {visibleCases.length} cases
        </p>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-court-ivory rounded-xl shadow-xl max-w-lg w-full p-6 relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h2 className="text-lg font-bold text-court-navy">Add New Case</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="form-label">Case Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. State vs. Ramesh Kumar"
                  className="form-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Case Number *</label>
                  <input
                    type="text"
                    required
                    value={form.caseNumber}
                    onChange={(e) => setForm({ ...form, caseNumber: e.target.value })}
                    placeholder="e.g. CRL-2024-0042"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Case Type</label>
                  <select
                    value={form.caseType}
                    onChange={(e) => setForm({ ...form, caseType: e.target.value })}
                    className="form-input"
                  >
                    <option value="Criminal">Criminal</option>
                    <option value="Civil">Civil</option>
                    <option value="Constitutional">Constitutional</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Court</label>
                  <input
                    type="text"
                    value={form.court}
                    onChange={(e) => setForm({ ...form, court: e.target.value })}
                    placeholder="e.g. Tis Hazari District Court"
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Judgment Date</label>
                  <input
                    type="date"
                    value={form.judgmentDate}
                    onChange={(e) => setForm({ ...form, judgmentDate: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Initial Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="form-input"
                >
                  <option value="PENDING">Pending</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                  disabled={creating}
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creating...' : 'Save Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirmCase}
        title="Delete this case?"
        message={`Case "${confirmCase?.caseNumber}" and its summary, citations and hearings will be removed. You'll have ${UNDO_SECONDS} seconds to undo.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmCase(null)}
      />
    </div>
  )
}
