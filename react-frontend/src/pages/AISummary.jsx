import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api.js'
import CitationList from '../components/CitationList.jsx'

export default function AISummary() {
  const { id } = useParams()

  const [caseData, setCaseData] = useState(null)
  const [summary, setSummary] = useState(null)
  const [citations, setCitations] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [errorCode, setErrorCode] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)
  const [reviewSaving, setReviewSaving] = useState(false)

  const loadCaseAndSummary = useCallback(async () => {
    setLoading(true)
    setError(null)
    setErrorCode(null)
    try {
      const caseRes = await api.get(`/cases/${id}`)
      const c = caseRes.data.case
      setCaseData(c)

      try {
        const sumRes = await api.get(`/summarize?caseId=${id}`)
        if (sumRes.data?.summary) {
          setSummary(sumRes.data.summary)
          setCitations(sumRes.data.citations || c.citations || [])
        } else {
          setSummary(null)
          setCitations(c.citations || [])
        }
      } catch (sumErr) {
        console.warn('Could not load existing summary:', sumErr?.response?.data?.message || sumErr.message)
        setSummary(null)
        setCitations(c.citations || [])
      }
    } catch (err) {
      console.error('Failed to load case:', err)
      const msg =
        err.response?.status === 404
          ? 'Case not found or you do not have permission to view it.'
          : err.response?.data?.message || 'Failed to load case information.'
      setError(msg)
      setErrorCode(err.response?.data?.code || null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadCaseAndSummary()
  }, [loadCaseAndSummary])

  // Lets the user mark a summary as checked against the judgment. Flips
  // straight away and flips back only if saving fails.
  const toggleReviewed = async () => {
    if (!summary || reviewSaving) return
    const next = !summary.reviewed
    setSummary((prev) => ({ ...prev, reviewed: next }))
    setReviewSaving(true)
    try {
      await api.post('/summarize/reviewed', { caseId: id })
    } catch {
      setSummary((prev) => ({ ...prev, reviewed: !next }))
    } finally {
      setReviewSaving(false)
    }
  }

  const handleGenerate = async (force = false) => {
    setGenerating(true)
    setError(null)
    setErrorCode(null)
    setSuccessMsg(null)

    try {
      const res = await api.post('/summarize', {
        caseId: id,
        forceRegenerate: force,
      })

      if (res.data?.summary) {
        setSummary(res.data.summary)
        if (res.data.citations) {
          setCitations(res.data.citations)
        }
        setSuccessMsg(
          res.data.isExisting
            ? 'Existing summary loaded.'
            : 'AI Summary generated successfully.'
        )
      }
    } catch (err) {
      console.error('Failed to generate summary:', err)
      const data = err.response?.data
      setError(data?.message || 'Failed to generate summary. Please try again.')
      setErrorCode(data?.code || null)
    } finally {
      setGenerating(false)
    }
  }

  const handleDownload = () => {
    if (!summary) return
    const lines = [
      caseData?.title || 'Judgment Summary', caseData?.caseNumber || '', '',
      '1. Case Overview', summary.caseOverview, '',
      '2. Important Material Facts', summary.importantFacts, '',
      '3. Legal Issues', summary.legalIssues, '',
      "4. Petitioner's Arguments", summary.petitionerArguments, '',
      "5. Respondent's Arguments", summary.respondentArguments, '',
      "6. Court's Reasoning", summary.courtReasoning, '',
      '7. Final Judgment & Operative Order', summary.finalDecision, '',
      '8. Legal Principles / Ratio Decidendi', summary.legalPrinciples, '',
      summary.disclaimer || '',
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${caseData?.caseNumber || 'case'}-summary.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="card text-center py-20">
        <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500 font-medium">Loading judgment details...</p>
      </div>
    )
  }

  const hasExtractedText = Boolean(
    caseData?.extractedText?.trim() || caseData?.documents?.some((d) => d.extractedText?.trim())
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/cases" className="hover:text-primary-700 hover:underline">
            All Cases
          </Link>
          <span>/</span>
          <Link to={`/cases/${id}`} className="hover:text-primary-700 hover:underline font-mono text-xs">
            {caseData?.caseNumber || `#${id}`}
          </Link>
          <span>/</span>
          <span className="text-gray-900 font-medium">AI Summary</span>
        </div>
        <Link to={`/cases/${id}`} className="text-xs text-primary-700 hover:underline flex items-center gap-1">
          ← Back to Case Details
        </Link>
      </div>

      <div className="card">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs text-gray-500">{caseData?.caseNumber}</span>
              {hasExtractedText ? (
                <span className="status text-green-700">Extracted Text Available</span>
              ) : (
                <span className="status text-amber-600">OCR Pending</span>
              )}
              {summary && (
                <span className="status text-primary-700">Summary Active</span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 font-serif">
              {caseData?.title || 'Court Judgment'}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {caseData?.court || 'District Court'} • Judgment Date:{' '}
              {caseData?.judgmentDate
                ? new Date(caseData.judgmentDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : 'Not specified'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {summary ? (
              <button
                onClick={() => handleGenerate(true)}
                disabled={generating || !hasExtractedText}
                className="btn-secondary text-xs flex items-center gap-1.5"
                title="Regenerate this summary"
              >
                {generating ? 'Regenerating...' : '🔄 Regenerate Summary'}
              </button>
            ) : (
              <button
                onClick={() => handleGenerate(false)}
                disabled={generating || !hasExtractedText}
                className="btn-primary text-xs flex items-center gap-1.5"
              >
                {generating ? 'Analyzing Judgment...' : '⚡ Generate AI Summary'}
              </button>
            )}
            {summary && (
              <button
                onClick={handleDownload}
                className="btn-secondary text-xs flex items-center gap-1.5"
              >
                ⬇️ Download Summary
              </button>
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl text-sm bg-green-50 text-green-800 border border-green-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>✓</span>
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-green-800 font-bold ml-4 hover:opacity-75">
            ✕
          </button>
        </div>
      )}

      {error && (
        <div
          className={`p-5 rounded-xl text-sm border ${
            errorCode === 'NO_EXTRACTED_TEXT'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : errorCode === 'API_KEY_NOT_CONFIGURED'
              ? 'bg-purple-50 border-purple-300 text-purple-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h3 className="font-bold text-sm">
                {errorCode === 'NO_EXTRACTED_TEXT'
                  ? 'Digital Text Layer Missing (Scanned PDF)'
                  : errorCode === 'API_KEY_NOT_CONFIGURED'
                  ? 'AI Summary Unavailable'
                  : 'AI Summarization Notice'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed">{error}</p>

              {errorCode === 'NO_EXTRACTED_TEXT' && (
                <div className="mt-3">
                  <Link
                    to={`/cases/${id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 underline hover:text-amber-900"
                  >
                    Go to Case Details to inspect or enter judgment text →
                  </Link>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                setError(null)
                setErrorCode(null)
              }}
              className="text-gray-500 hover:text-gray-700 font-bold ml-2"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {generating && (
        <div className="card text-center py-12 border-primary-200 bg-primary-50/20">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <h2 className="text-lg font-bold text-gray-900">Analyzing Judgment with AI</h2>
          <p className="text-xs text-gray-600 mt-1 max-w-md mx-auto">
            Extracting facts, legal issues, arguments, ratio decidendi, and operative orders... Long judgments can take a few minutes. Please keep this page open.
          </p>
        </div>
      )}

      {summary ? (
        <div className="space-y-6">
          <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 text-xs text-primary-900 flex flex-col sm:flex-row sm:items-start gap-3">
            <div className="flex-1">
              <p className="font-semibold">Legal Study Aid & Research Disclaimer</p>
              <p className="mt-0.5 text-primary-800 leading-relaxed">
                {summary.disclaimer ||
                  'This summary is an AI-generated study aid designed for legal research and educational reference. It does not constitute formal legal advice.'}
              </p>
              <p className="text-[11px] text-primary-700 mt-1">
                Generated on: {summary.generatedAt ? new Date(summary.generatedAt).toLocaleString() : 'Just now'}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleReviewed}
              className={`shrink-0 self-start inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                summary.reviewed
                  ? 'bg-green-50 text-green-800 border-green-200'
                  : 'bg-court-ivory text-primary-800 border-primary-200 hover:bg-primary-100'
              }`}
            >
              {summary.reviewed ? '✓ Reviewed' : 'Mark as Reviewed'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5">
            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                1. Case Overview
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.caseOverview}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                2. Important Material Facts
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.importantFacts}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                3. Legal Issues & Questions of Law Framed
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.legalIssues}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                4. Arguments of the Petitioner / Appellant
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.petitionerArguments}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                5. Arguments of the Respondent / Defendant
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.respondentArguments}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                6. Court's Findings & Legal Reasoning
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.courtReasoning}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                7. Final Judgment & Operative Order
              </h2>
              <div className="text-sm text-gray-900 leading-relaxed whitespace-pre-wrap font-medium">
                {summary.finalDecision}
              </div>
            </div>

            <div className="card border-l-4 border-l-primary-700">
              <h2 className="font-semibold text-court-navy mb-2 flex items-center gap-2 text-base">
                8. Important Legal Principles & Ratio Decidendi
              </h2>
              <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                {summary.legalPrinciples}
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-base">
              📚 Legal Citations
              <span className="text-sm font-normal text-gray-400">{citations.length}</span>
            </h2>
            {citations.length > 0 ? (
              <CitationList citations={citations} />
            ) : (
              <p className="text-xs text-gray-500 italic">
                No external precedent citations or statutory citations were flagged in this judgment text.
              </p>
            )}
          </div>
        </div>
      ) : !generating ? (
        <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
          <h2 className="text-base font-semibold text-court-navy">No Summary Generated Yet</h2>
          <p className="text-xs text-gray-500 mt-1 max-w-md">
            Generate an AI-powered structured case brief highlighting facts, issues, arguments, reasoning, and final decisions using AI.
          </p>
          </div>

          <div className="shrink-0">
            {hasExtractedText ? (
              <button
                onClick={() => handleGenerate(false)}
                disabled={generating}
                className="btn-primary text-sm flex items-center gap-2"
              >
                ⚡ Generate AI Summary Now
              </button>
            ) : (
              <div className="inline-block p-3 rounded-lg bg-amber-50 text-amber-800 text-xs border border-amber-200">
                Judgment text is not available (OCR Pending). Please upload a digital PDF or edit the case text to generate a summary.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
