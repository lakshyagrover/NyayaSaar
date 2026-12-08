import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import bannerBg from '../assets/dashboard-banner.jpg'
import { roleMeta } from '../lib/roles.js'

const CITATION_TYPE_LABELS = {
  case_law: 'Case Law',
  statute: 'Acts & Statutes',
  section: 'Sections & Articles',
  case_name: 'Cases Named',
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function daysUntil(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return Math.round((d - today) / (1000 * 60 * 60 * 24))
}

export default function Dashboard() {
  const { user } = useAuth()
  const meta = roleMeta(user?.role)
  const isResearcher = user?.role === 'RESEARCHER'

  const [cases, setCases] = useState([])
  const [totalCases, setTotalCases] = useState(0)
  const [hearings, setHearings] = useState([])
  const [citationTypes, setCitationTypes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // The citation-type breakdown is only shown to Researchers, so the
        // extra request is skipped for every other role.
        const [cRes, hRes, tRes] = await Promise.all([
          api.get('/cases?limit=100'),
          api.get('/hearings?upcoming=true'),
          isResearcher ? api.get('/dashboard/citation-types') : Promise.resolve(null),
        ])
        setCases(cRes.data.cases || [])
        setTotalCases(cRes.data.pagination?.total || 0)
        setHearings(hRes.data.hearings || [])
        setCitationTypes(tRes?.data?.types || [])
      } catch (err) {
        console.error('Dashboard load failed:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isResearcher])

  const summaries = cases.filter((c) => c.summary).length
  const citations = cases.reduce((sum, c) => sum + (c._count?.citations || 0), 0)
  const summaryPercent = cases.length ? Math.round((summaries / cases.length) * 100) : 0
  const pendingSummaries = cases.filter((c) => !c.summary && c.extractedText).slice(0, 3)

  // A case only needs OCR if it has a PDF and still has no text -- checking
  // the text itself rather than `status`, because text added by hand in the
  // edit form doesn't change the status flag.
  const withDocument = cases.filter((c) => (c._count?.documents || 0) > 0).length
  const ocrPending = cases.filter((c) => (c._count?.documents || 0) > 0 && !c.extractedText).length
  const textReady = cases.filter((c) => c.extractedText).length
  const textPercent = cases.length ? Math.round((textReady / cases.length) * 100) : 0
  const hearingsThisWeek = hearings.filter((h) => daysUntil(h.date) <= 7).length

  const byType = {}
  cases.forEach((c) => {
    const t = c.caseType || 'Other'
    byType[t] = (byType[t] || 0) + 1
  })
  const typeList = Object.entries(byType).sort((a, b) => b[1] - a[1])

  const nextHearing = hearings[0]
  const nextDays = nextHearing ? daysUntil(nextHearing.date) : null
  const totalTypedCitations = citationTypes.reduce((s, t) => s + t.count, 0)

  let stats
  if (user?.role === 'JUDGE') {
    stats = [
      { label: 'Matters Before Me', value: totalCases, icon: '📁', link: '/cases', note: `${summaries} with AI brief` },
      { label: 'Case Types on Docket', value: typeList.length, icon: '🗂️', link: '/cases', note: typeList[0] ? `Mostly ${typeList[0][0]}` : 'No cases yet' },
      { label: 'Hearings This Week', value: hearingsThisWeek, icon: '📅', link: '/hearings', note: nextHearing ? `Next in ${nextDays} day(s)` : 'None scheduled' },
      { label: 'Citations Referenced', value: citations, icon: '⚖️', link: '/cases', note: 'Across all matters' },
    ]
  } else if (user?.role === 'COURT_STAFF') {
    stats = [
      { label: 'Case Records', value: totalCases, icon: '📁', link: '/cases', note: 'Records on file' },
      { label: 'OCR / Extraction Pending', value: ocrPending, icon: '🔎', link: '/cases', note: ocrPending ? 'Need text extraction' : 'All digitized' },
      { label: 'Hearings This Week', value: hearingsThisWeek, icon: '📅', link: '/hearings', note: `${hearings.length} upcoming in total` },
      { label: 'Documents on File', value: withDocument, icon: '📄', link: '/cases', note: 'Cases with a PDF attached' },
    ]
  } else if (isResearcher) {
    stats = [
      { label: 'Case Library Size', value: totalCases, icon: '📚', link: '/cases', note: 'Judgments available' },
      { label: 'Citations Found', value: citations, icon: '⚖️', link: '/cases', note: 'Cases, Acts & Sections' },
      { label: 'Case Types Covered', value: typeList.length, icon: '🗂️', link: '/cases', note: typeList[0] ? `Mostly ${typeList[0][0]}` : 'No cases yet' },
      { label: 'AI Summaries Ready', value: summaries, icon: '📜', link: '/cases', note: `${summaryPercent}% of library` },
    ]
  } else {
    stats = [
      { label: 'Total Cases', value: totalCases, icon: '📁', link: '/cases', note: 'Judgments uploaded' },
      { label: 'AI Summaries', value: summaries, icon: '📜', link: '/cases', note: `${summaryPercent}% of cases summarized` },
      { label: 'Upcoming Hearings', value: hearings.length, icon: '📅', link: '/hearings', note: nextHearing ? `Next in ${nextDays} day(s)` : 'None scheduled' },
      { label: 'Citations Found', value: citations, icon: '⚖️', link: '/cases', note: 'Cases, Acts & Sections' },
    ]
  }

  const isStaff = user?.role === 'COURT_STAFF'
  const progressLabel = isStaff
    ? 'Text extracted / digitized'
    : user?.role === 'JUDGE'
    ? 'Briefs ready for review'
    : 'Cases summarized'
  const progressCount = isStaff ? textReady : summaries
  const progressPercent = isStaff ? textPercent : summaryPercent

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-court-navy text-white p-7 sm:p-10">
        <img
          src={bannerBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55 grayscale"
          style={{ objectPosition: 'center 20%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-court-navy via-court-navy/85 to-court-navy/55" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs text-white/60">{today}</p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1">
              {greeting()}, <span className="text-court-gold">{user?.name?.split(' ')[0]}</span>
            </h1>
            <p className="text-sm text-white/70 mt-2 max-w-lg">{meta.tagline}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to={meta.primaryAction.href} className="btn-primary bg-primary-600 hover:bg-primary-500 px-5">
              {meta.primaryAction.emoji} {meta.primaryAction.label}
            </Link>
            <Link
              to={meta.secondaryAction.href}
              className="inline-flex items-center px-5 py-2 rounded-lg text-sm font-medium border border-white/30 text-white hover:bg-white/10 transition-colors"
            >
              {meta.secondaryAction.emoji} {meta.secondaryAction.label}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon, link, note }) => (
          <Link
            key={label}
            to={link}
            className="card p-5 hover:border-primary-300 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center text-lg">{icon}</div>
            </div>
            <p className="text-4xl font-bold text-court-navy mt-3 font-serif">{loading ? '—' : value}</p>
            <p className="text-xs text-primary-700 mt-1">{loading ? '' : note}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-court-navy">{meta.recentCasesHeading}</h2>
              <p className="text-xs text-gray-500">{meta.recentCasesNote}</p>
            </div>
            <Link to="/cases" className="text-xs font-medium text-primary-700 hover:underline">View all →</Link>
          </div>

          {cases.length === 0 ? (
            <div className="flex items-center justify-between gap-4 py-2">
              <p className="text-sm text-gray-600">No cases yet</p>
              <Link to="/upload" className="btn-primary shrink-0">Upload your first judgment</Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {cases.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/cases/${c.id}`}
                  className="py-3 flex items-center gap-4 hover:bg-primary-50/60 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-primary-100 text-primary-800 flex items-center justify-center font-bold font-serif shrink-0">
                    {c.title?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {c.bookmarked && <span className="text-primary-700 mr-1">★</span>}
                      {c.title}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {c.caseNumber} · {c.court || 'Court not specified'}
                    </p>
                  </div>
                  <span className="hidden sm:inline text-xs text-gray-500 shrink-0">{c.caseType || 'Other'}</span>
                  <span className={`status shrink-0 ${c.summary ? 'text-primary-700' : 'text-amber-600'}`}>
                    {c.summary ? 'Summarized' : 'Pending'}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {isResearcher ? (
            <div className="card">
              <h2 className="text-lg font-semibold text-court-navy mb-4">Citations by Type</h2>
              {citationTypes.length === 0 ? (
                <p className="text-sm text-gray-500">No citations extracted yet.</p>
              ) : (
                <div className="space-y-3">
                  {citationTypes.map(({ type, count }) => (
                    <div key={type} className="text-xs">
                      <div className="flex justify-between mb-1">
                        <span className="text-gray-600">{CITATION_TYPE_LABELS[type] || type}</span>
                        <span className="font-semibold text-court-navy">{count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-primary-50 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary-600"
                          style={{ width: `${totalTypedCitations ? (count / totalTypedCitations) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-court-navy">Upcoming Hearings</h2>
                <Link to="/hearings" className="text-xs font-medium text-primary-700 hover:underline">View all →</Link>
              </div>

              {hearings.length === 0 ? (
                <div className="flex items-center justify-between gap-4 py-2">
                  <p className="text-sm text-gray-500">No upcoming hearings.</p>
                  <Link to="/hearings" className="text-xs text-primary-700 hover:underline shrink-0">+ Schedule one</Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {hearings.slice(0, 3).map((h) => {
                    const d = new Date(h.date)
                    const left = daysUntil(h.date)
                    return (
                      <Link
                        key={h.id}
                        to={`/cases/${h.case?.id}`}
                        className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-primary-200 transition-colors"
                      >
                        <div className="w-12 text-center rounded-lg bg-court-navy text-white py-1.5 shrink-0">
                          <p className="text-[10px] uppercase text-court-gold">
                            {d.toLocaleDateString('en-IN', { month: 'short' })}
                          </p>
                          <p className="text-lg font-bold leading-tight">{d.getDate()}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 truncate">{h.case?.title}</p>
                          <p className="text-xs text-gray-500 truncate">
                            {h.time || 'Time not set'}{h.location ? ` · ${h.location}` : ''}
                          </p>
                        </div>
                        <span className="text-[10px] font-semibold text-primary-700 bg-primary-50 px-2 py-1 rounded-full shrink-0">
                          {left === 0 ? 'Today' : left === 1 ? 'Tomorrow' : `${left}d`}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h2 className="text-lg font-semibold text-court-navy">
              {isStaff ? 'Digitization Overview' : 'Overview'}
            </h2>

            <div className="mt-4">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-600">{progressLabel}</span>
                <span className="font-semibold text-court-navy">{progressCount}/{cases.length}</span>
              </div>
              <div className="h-2 rounded-full bg-primary-50 overflow-hidden">
                <div className="h-full rounded-full bg-primary-600" style={{ width: `${progressPercent}%` }} />
              </div>
              {isStaff && ocrPending > 0 && (
                <p className="text-xs text-amber-700 mt-2">
                  {ocrPending} record(s) still need OCR or manual text entry.
                </p>
              )}
            </div>

            <p className="text-xs text-gray-600 mt-5 mb-2">Cases by category</p>
            {typeList.length === 0 ? (
              <p className="text-xs text-gray-400">No cases yet.</p>
            ) : (
              <div className="space-y-1">
                {typeList.map(([type, count]) => (
                  <Link
                    key={type}
                    to={`/cases?type=${encodeURIComponent(type)}`}
                    className="flex items-center gap-2 text-xs p-1 -mx-1 rounded-lg hover:bg-primary-50 transition-colors"
                  >
                    <span className="w-24 text-gray-600 truncate">{type}</span>
                    <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-court-gold"
                        style={{ width: `${(count / cases.length) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-semibold text-court-navy">{count}</span>
                  </Link>
                ))}
              </div>
            )}

            {!isResearcher && pendingSummaries.length > 0 && (
              <>
                <p className="text-xs text-gray-600 mt-5 mb-2">Waiting for AI summary</p>
                <div className="space-y-1">
                  {pendingSummaries.map((c) => (
                    <Link
                      key={c.id}
                      to={`/cases/${c.id}/summary`}
                      className="flex items-center justify-between text-xs p-2 rounded-lg hover:bg-primary-50"
                    >
                      <span className="truncate text-gray-800">{c.title}</span>
                      <span className="text-primary-700 font-medium shrink-0 ml-2">Generate →</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
