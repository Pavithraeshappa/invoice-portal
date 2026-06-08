// src/pages/Login.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login }  = useAuth()
  const navigate   = useNavigate()

  const [form,    setForm]    = useState({ email: '', password: '' })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error ?? 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink-900 flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex w-1/2 bg-ink-800 border-r border-ink-600
                      flex-col justify-between p-14">
        <span className="font-display text-3xl text-gold-400">BillFlow</span>

        <div>
          <h1 className="font-display text-5xl text-gray-100 leading-tight mb-4">
            Invoicing made<br />
            <span className="text-gold-400">effortless.</span>
          </h1>
          <p className="text-gray-400 max-w-sm leading-relaxed">
            Create professional invoices, track payments, and manage clients —
            all in one clean workspace built for freelancers &amp; small businesses.
          </p>
        </div>

        <p className="text-gray-600 text-sm">© {new Date().getFullYear()} BillFlow</p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <span className="font-display text-2xl text-gold-400">BillFlow</span>
          </div>

          <h2 className="font-display text-3xl text-gray-100 mb-1">Welcome back</h2>
          <p className="text-gray-500 text-sm mb-8">Sign in to your account</p>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="form-label">Email address</label>
              <input
                type="email" name="email" autoComplete="email"
                value={form.email} onChange={handleChange}
                placeholder="you@company.com" required
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Password</label>
              <input
                type="password" name="password" autoComplete="current-password"
                value={form.password} onChange={handleChange}
                placeholder="••••••••" required
                className="form-input"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-2">
              {loading ? (
                <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
              ) : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            New to BillFlow?{' '}
            <Link to="/register" className="text-gold-400 hover:underline font-medium">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
