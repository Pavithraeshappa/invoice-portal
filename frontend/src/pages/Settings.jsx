// src/pages/Settings.jsx
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import Layout from '../components/Layout'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL ?? 'http://localhost/invoice-portal/backend/api'

// Helper: call API
const api = (method, path, data) =>
  axios({ method, url: `${API}/${path}`, data, withCredentials: true })

export default function Settings() {
  const { user } = useAuth()

  const [tab, setTab] = useState('profile') // 'profile' | 'password'

  // Profile form
  const [profile, setProfile] = useState({
    business_name: '',
    email        : '',
    phone        : '',
    address      : '',
  })
  const [logoPreview, setLogoPreview]   = useState(null)
  const [logoFile,    setLogoFile]      = useState(null)
  const [saving,      setSaving]        = useState(false)
  const [profileMsg,  setProfileMsg]    = useState('')
  const fileRef = useRef()

  // Password form
  const [pw, setPw] = useState({ current: '', new_pw: '', confirm: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg,    setPwMsg]    = useState('')

  // Load profile fresh from backend on every page load
  useEffect(() => {
    axios.get(`${API}/settings/profile.php`, { withCredentials: true })
      .then(res => {
        const u = res.data.user
        if (!u) return
        setProfile({
          business_name: u.business_name ?? '',
          email        : u.email         ?? '',
          phone        : u.phone         ?? '',
          address      : u.address       ?? '',
        })
        if (u.logo_url) setLogoPreview(`http://localhost${u.logo_url}`)
      })
      .catch(() => {
        if (user) {
          setProfile({
            business_name: user.business_name ?? '',
            email        : user.email         ?? '',
            phone        : user.phone         ?? '',
            address      : user.address       ?? '',
          })
        }
      })
  }, [])

  // Handle logo selection
  const handleLogo = e => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      setProfileMsg('error:Logo must be under 2 MB.')
      return
    }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  // Save profile
  const handleProfileSave = async e => {
    e.preventDefault()
    setSaving(true)
    setProfileMsg('')
    try {
      const formData = new FormData()
      formData.append('business_name', profile.business_name)
      formData.append('email',         profile.email)
      formData.append('phone',         profile.phone)
      formData.append('address',       profile.address)
      if (logoFile) formData.append('logo', logoFile)

      const res = await axios.post(`${API}/settings/index.php`, formData, {
        headers      : { 'Content-Type': 'multipart/form-data' },
        withCredentials: true,
      })
      setProfileMsg('success:Profile saved successfully!')
      setLogoFile(null)
    } catch (err) {
      setProfileMsg('error:' + (err.response?.data?.error ?? 'Failed to save profile.'))
    } finally {
      setSaving(false)
    }
  }

  // Save password
  const handlePasswordSave = async e => {
    e.preventDefault()
    setPwMsg('')
    if (pw.new_pw !== pw.confirm) {
      setPwMsg('error:New passwords do not match.')
      return
    }
    if (pw.new_pw.length < 6) {
      setPwMsg('error:Password must be at least 6 characters.')
      return
    }
    setPwSaving(true)
    try {
      await api('post', 'settings/password.php', {
        current_password : pw.current,
        new_password     : pw.new_pw,
      })
      setPwMsg('success:Password changed successfully!')
      setPw({ current: '', new_pw: '', confirm: '' })
    } catch (err) {
      setPwMsg('error:' + (err.response?.data?.error ?? 'Failed to change password.'))
    } finally {
      setPwSaving(false)
    }
  }

  const Msg = ({ msg }) => {
    if (!msg) return null
    const ok = msg.startsWith('success')
    return (
      <div className={`px-4 py-2.5 rounded-xl text-sm border ${
        ok ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
           : 'bg-red-500/10 border-red-500/30 text-red-400'
      }`}>
        {msg.split(':')[1]}
      </div>
    )
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-4xl text-gray-100">Settings</h1>
          <p className="text-gray-500 mt-1">Manage your business profile and account</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-ink-700 border border-ink-600 w-fit">
          {[['profile', '🏢 Profile'], ['password', '🔑 Password']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === key
                  ? 'bg-gold-400 text-ink-900'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ── Profile Tab ── */}
        {tab === 'profile' && (
          <form onSubmit={handleProfileSave} className="space-y-5">
            {/* Logo Upload */}
            <div className="card p-6">
              <p className="form-label mb-4">Business Logo</p>
              <div className="flex items-center gap-6">
                {/* Logo preview */}
                <div
                  onClick={() => fileRef.current.click()}
                  className="w-24 h-24 rounded-2xl border-2 border-dashed border-ink-500 hover:border-gold-400 transition-colors cursor-pointer flex items-center justify-center bg-ink-700 overflow-hidden group"
                >
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo" className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="text-center">
                      <div className="text-3xl group-hover:scale-110 transition-transform">🏢</div>
                      <div className="text-xs text-gray-600 mt-1">Upload</div>
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => fileRef.current.click()}
                    className="px-4 py-2 rounded-xl bg-ink-600 border border-ink-500 text-gray-300 text-sm hover:border-gold-400 transition-colors"
                  >
                    {logoPreview ? 'Change Logo' : 'Upload Logo'}
                  </button>
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={() => { setLogoPreview(null); setLogoFile(null) }}
                      className="ml-3 text-sm text-red-400 hover:text-red-300 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                  <p className="text-xs text-gray-600 mt-2">PNG or JPG, max 2 MB. Shown on PDF invoices.</p>
                </div>

                <input
                  ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif"
                  onChange={handleLogo} className="hidden"
                />
              </div>
            </div>

            {/* Business Info */}
            <div className="card p-6 space-y-4">
              <p className="form-label">Business Information</p>

              <div>
                <label className="form-label">Business Name <span className="text-red-400">*</span></label>
                <input
                  type="text" required value={profile.business_name}
                  onChange={e => setProfile(p => ({ ...p, business_name: e.target.value }))}
                  className="form-input"
                  placeholder="Your business name"
                />
              </div>

              <div>
                <label className="form-label">Email Address <span className="text-red-400">*</span></label>
                <input
                  type="email" required value={profile.email}
                  onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  className="form-input"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="form-label">Phone</label>
                <input
                  type="text" value={profile.phone}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  className="form-input"
                  placeholder="+91 98765 43210"
                />
              </div>

              <div>
                <label className="form-label">Address</label>
                <textarea
                  rows={3} value={profile.address}
                  onChange={e => setProfile(p => ({ ...p, address: e.target.value }))}
                  className="form-input resize-none"
                  placeholder="Business address (shown on invoices)"
                />
              </div>
            </div>

            <Msg msg={profileMsg} />

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
              ) : 'Save Profile'}
            </button>
          </form>
        )}

        {/* ── Password Tab ── */}
        {tab === 'password' && (
          <form onSubmit={handlePasswordSave} className="card p-6 space-y-4">
            <p className="form-label">Change Password</p>

            <div>
              <label className="form-label">Current Password <span className="text-red-400">*</span></label>
              <input
                type="password" required value={pw.current}
                onChange={e => setPw(p => ({ ...p, current: e.target.value }))}
                className="form-input"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <label className="form-label">New Password <span className="text-red-400">*</span></label>
              <input
                type="password" required value={pw.new_pw}
                onChange={e => setPw(p => ({ ...p, new_pw: e.target.value }))}
                className="form-input"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label className="form-label">Confirm New Password <span className="text-red-400">*</span></label>
              <input
                type="password" required value={pw.confirm}
                onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))}
                className="form-input"
                placeholder="Re-enter new password"
              />
            </div>

            <Msg msg={pwMsg} />

            <button type="submit" disabled={pwSaving} className="btn-primary">
              {pwSaving ? (
                <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
              ) : 'Change Password'}
            </button>
          </form>
        )}
      </div>
    </Layout>
  )
}