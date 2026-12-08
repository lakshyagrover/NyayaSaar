import { useState, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import Toast from '../components/Toast.jsx'

export default function Login() {
  const { login }     = useAuth()
  const navigate      = useNavigate()
  const [params]      = useSearchParams()

  // Opened from the verification email: the link carries the token and the
  // email, so the email is prefilled and the token is sent with the login.
  const verifyToken = params.get('token') || ''
  const [form, setForm]       = useState({ email: params.get('email') || '', password: '' })
  const [error, setError]     = useState(null)
  const [loading, setLoading] = useState(false)
  const [showLinkToast, setShowLinkToast] = useState(!!verifyToken)

  const closeError = useCallback(() => setError(null), [])
  const closeLinkToast = useCallback(() => setShowLinkToast(false), [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(form.email, form.password, verifyToken)
      navigate('/dashboard?welcome=1')
    } catch (err) {
      // A new object every time, so the toast shows again even when the
      // same error repeats.
      setError({
        id: Date.now(),
        text: err.response?.data?.message || 'Login failed. Please try again.',
        code: err.response?.data?.code || null,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Toast show={showLinkToast} onClose={closeLinkToast}>
        <p className="font-semibold">Link verified ✓</p>
        <p className="mt-0.5">Sign in with the password you set to activate your account.</p>
      </Toast>

      <Toast show={!!error} tone="error" onClose={closeError} key={error?.id || 'none'}>
        <p>{error?.text}</p>
        {error?.code === 'USER_NOT_FOUND' && (
          <Link to="/register" className="mt-1 inline-block font-semibold underline">
            Register →
          </Link>
        )}
        {error?.code === 'EMAIL_NOT_VERIFIED' && (
          <Link to="/register" className="mt-1 inline-block font-semibold underline">
            Resend verification link →
          </Link>
        )}
      </Toast>

      <div>
          <h2 className="text-2xl font-bold text-court-navy mb-6">
            {verifyToken ? 'Activate your account' : 'Sign in to your account'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                id="email" name="email" type="email"
                value={form.email} onChange={handleChange}
                required autoComplete="email"
                readOnly={!!verifyToken}
                className="form-input"
                placeholder="judge@districtcourt.gov.in"
              />
            </div>

            <div>
              <label htmlFor="password" className="form-label">Password</label>
              <input
                id="password" name="password" type="password"
                value={form.password} onChange={handleChange}
                required autoComplete="current-password"
                className="form-input"
                placeholder="••••••••"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Signing in...' : verifyToken ? 'Verify & sign in' : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-primary-700 hover:underline">
              Register
            </Link>
          </p>
        </div>
    </AuthLayout>
  )
}
