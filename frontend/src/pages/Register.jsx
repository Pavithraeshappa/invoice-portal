// src/pages/Register.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { register } = useAuth()
  const navigate     = useNavigate()

  const [form, setForm] = useState({
    business_name: '', email: '', password: '', phone: '', address: '',
  })
  const [errors,  setErrors]  = useState([])
  const [loading, setLoading] = useState(false)

  const handleChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setErrors([])
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard')
    } catch (err) {
      const data = err.response?.data
      if (data?.errors) setErrors(data.errors)
      else setErrors([data?.error ?? 'Registration failed.'])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink-900 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <span className="font-display text-2xl text-gold-400">BillFlow</span>
        </div>

        <div className="card p-8">
          <h2 className="font-display text-3xl text-gray-100 mb-1">Create account</h2>
          <p className="text-gray-500 text-sm mb-6">Start managing invoices in minutes</p>

          {errors.length > 0 && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm space-y-1">
              {errors.map((e, i) => <p key={i}>{e}</p>)}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="form-label">Business / Freelancer Name <span className="text-red-400">*</span></label>
              <input
                type="text" name="business_name" value={form.business_name}
                onChange={handleChange} required placeholder="Acme Studio"
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Email address <span className="text-red-400">*</span></label>
              <input
                type="email" name="email" value={form.email}
                onChange={handleChange} required placeholder="you@company.com"
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Password <span className="text-red-400">*</span></label>
              <input
                type="password" name="password" value={form.password}
                onChange={handleChange} required placeholder="Min. 6 characters"
                className="form-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Phone</label>
                <input
                  type="tel" name="phone" value={form.phone}
                  onChange={handleChange} placeholder="+91 98765 43210"
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Address</label>
                <input
                  type="text" name="address" value={form.address}
                  onChange={handleChange} placeholder="City, Country"
                  className="form-input"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center mt-2">
              {loading ? (
                <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
              ) : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link to="/login" className="text-gold-400 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
