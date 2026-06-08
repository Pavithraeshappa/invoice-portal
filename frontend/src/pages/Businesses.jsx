// src/pages/Businesses.jsx
import { useState } from 'react'
import Layout from '../components/Layout'
import { useBusiness } from '../context/BusinessContext'
import { businessesAPI } from '../services/api'

const empty = { name: '', email: '', phone: '', address: '', invoice_prefix: '' }

export default function Businesses() {
  const { businesses, activeBusiness, switchBusiness,
          addBusiness, updateBusiness, removeBusiness } = useBusiness()

  const [form,    setForm]    = useState(empty)
  const [editing, setEditing] = useState(null)
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [logoFile, setLogoFile] = useState(null)

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const startEdit = (biz) => {
    setEditing(biz.id)
    setForm({
      name:           biz.name,
      email:          biz.email          ?? '',
      phone:          biz.phone          ?? '',
      address:        biz.address        ?? '',
      invoice_prefix: biz.invoice_prefix ?? '',
    })
    setError('')
    setSuccess('')
    setLogoFile(null)
  }

  const cancelEdit = () => { setEditing(null); setForm(empty); setError(''); setLogoFile(null) }

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    try {
      let biz
      if (editing) {
        const res = await businessesAPI.update({ ...form, id: editing })
        biz = res.data.business
        updateBusiness(biz)
      } else {
        const res = await businessesAPI.create(form)
        biz = res.data.business
        addBusiness(biz)
      }

      // Upload logo if selected
      if (logoFile) {
        const fd = new FormData()
        fd.append('logo', logoFile)
        fd.append('business_id', biz.id)
        const logoRes = await businessesAPI.uploadLogo(fd)
        const updated = { ...biz, logo_url: logoRes.data.logo_url }
        updateBusiness(updated)
        biz = updated
      }

      setSuccess(editing ? 'Business updated!' : 'Business created!')
      setEditing(null)
      setForm(empty)
      setLogoFile(null)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this business? All its invoices and clients will be unlinked.')) return
    try {
      await businessesAPI.remove(id)
      removeBusiness(id)
    } catch {
      alert('Failed to delete business.')
    }
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="font-display text-4xl text-gray-100">Businesses</h1>
          <p className="text-gray-500 mt-1">Manage all your businesses. Switch between them from the sidebar.</p>
        </div>

        {/* Form */}
        <div className="card p-6">
          <h2 className="font-display text-xl text-gray-200 mb-5">
            {editing ? 'Edit Business' : 'Add New Business'}
          </h2>

          {error   && <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}
          {success && <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">{success}</div>}

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="form-label">Business Name <span className="text-red-400">*</span></label>
              <input name="name" value={form.name} onChange={handleChange}
                className="form-input" placeholder="e.g. Pavi Wholesale" required />
            </div>
            <div>
              <label className="form-label">Invoice Prefix <span className="text-red-400">*</span></label>
              <input name="invoice_prefix" value={form.invoice_prefix} onChange={handleChange}
                className="form-input font-mono" placeholder="e.g. WHL" maxLength={6} required />
              <p className="text-xs text-gray-600 mt-1">
                Invoices will be {form.invoice_prefix || 'WHL'}-001, {form.invoice_prefix || 'WHL'}-002…
              </p>
            </div>
            <div>
              <label className="form-label">Email</label>
              <input name="email" value={form.email} onChange={handleChange}
                className="form-input" placeholder="business@email.com" type="email" />
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange}
                className="form-input" placeholder="+91 98765 43210" />
            </div>
            <div>
              <label className="form-label">Logo</label>
              <input type="file" accept="image/*"
                onChange={e => setLogoFile(e.target.files[0] ?? null)}
                className="form-input text-sm" />
            </div>
            <div className="col-span-2">
              <label className="form-label">Address</label>
              <textarea name="address" value={form.address} onChange={handleChange}
                className="form-input" rows={2} placeholder="Full business address" />
            </div>
            <div className="col-span-2 flex gap-3">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving
                  ? <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
                  : editing ? 'Update Business' : 'Add Business'}
              </button>
              {editing && (
                <button type="button" onClick={cancelEdit} className="btn-ghost">Cancel</button>
              )}
            </div>
          </form>
        </div>

        {/* Business list */}
        <div className="space-y-3">
          {businesses.length === 0 && (
            <div className="card p-8 text-center text-gray-500">
              No businesses yet. Add your first one above!
            </div>
          )}
          {businesses.map(biz => (
            <div key={biz.id}
              className={`card p-5 flex items-center justify-between gap-4
                          ${activeBusiness?.id === biz.id ? 'border-gold-400/40' : ''}`}>
              <div className="flex items-center gap-4 min-w-0">
                {biz.logo_url ? (
                  <img src={`http://localhost${biz.logo_url}`} alt=""
                    className="w-12 h-12 rounded-xl object-contain bg-white/5 p-1 border border-ink-600" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gold-400/10 border border-gold-400/20
                                  flex items-center justify-center text-gold-400 text-xl font-bold">
                    {biz.name?.[0]}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-gray-100 font-semibold truncate">{biz.name}</p>
                    {activeBusiness?.id === biz.id && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gold-400/10 text-gold-400 border border-gold-400/20">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Prefix: <span className="font-mono text-gray-400">{biz.invoice_prefix}</span>
                    {biz.email && <> · {biz.email}</>}
                    {biz.phone && <> · {biz.phone}</>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeBusiness?.id !== biz.id && (
                  <button onClick={() => switchBusiness(biz)}
                    className="px-3 py-1.5 rounded-lg text-xs bg-gold-400/10 text-gold-400
                               border border-gold-400/20 hover:bg-gold-400/20 transition-colors">
                    Switch
                  </button>
                )}
                <button onClick={() => startEdit(biz)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-blue-500/10 text-blue-400
                             border border-blue-500/20 hover:bg-blue-500/20 transition-colors">
                  Edit
                </button>
                <button onClick={() => handleDelete(biz.id)}
                  className="px-3 py-1.5 rounded-lg text-xs bg-red-500/10 text-red-400
                             border border-red-500/20 hover:bg-red-500/20 transition-colors">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  )
}