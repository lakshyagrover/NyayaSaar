import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import AuthLayout from '../components/layout/AuthLayout.jsx'
import Toast from '../components/Toast.jsx'
import { ROLES, roleMeta } from '../lib/roles.js'

const emptyForm = { name: '', email: '', password: '', role: 'ADVOCATE' }

export default function Register() {
  const { register } = useAuth()
  const [form, setForm]       = useState(emptyForm)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const closeSuccess = useCallback(() => setSuccess(''), [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const data = await register(form)
      setSuccess(data.message || 'Check your inbox for the verification link.')
      setForm(emptyForm)
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Toast show={!!success} onClose={closeSuccess}>
        <p className="font-semibold">Check your email ✉️</p>
        <p className="mt-0.5">{success}</p>
      </Toast>

      <div>
          <h2 className="text-2xl font-bold text-court-navy mb-6">Register</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="form-label">Full Name</label>
              <input id="name" name="name" type="text" value={form.name} onChange={handleChange}
                required className="form-input" placeholder="Advocate John Doe" />
            </div>

            <div>
              <label htmlFor="email" className="form-label">Email address</label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange}
                required className="form-input" placeholder="john@bar.com" />
            </div>

            <div>
              <label htmlFor="password" className="form-label">Password</label>
              <input id="password" name="password" type="password" value={form.password} onChange={handleChange}
                required minLength={8} className="form-input" placeholder="Min. 8 characters" />
            </div>

            <div>
              <label htmlFor="role" className="form-label">Role</label>
              <select id="role" name="role" value={form.role} onChange={handleChange} className="form-input">
                {ROLES.map((r) => (
                  <option key={r} value={r}>{roleMeta(r).label}</option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary-700 hover:underline">Sign in</Link>
          </p>
        </div>
    </AuthLayout>
  )
}
