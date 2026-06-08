// src/pages/Clients.jsx
import { useState, useEffect } from 'react'
import { clientsAPI } from '../services/api'
import Layout from '../components/Layout'
import { useBusiness } from '../context/BusinessContext'

export default function Clients() {
  const { activeBusiness } = useBusiness()

  const [clients,  setClients]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form,     setForm]     = useState({ name: '', email: '', phone: '', address: '' })
  const [saving,   setSaving]   = useState(false)
  const [error,    setError]    = useState('')
  const [deleting, setDeleting] = useState(null)

  const loadClients = () => {
    if (!activeBusiness) { setLoading(false); return }
    setLoading(true)
    clientsAPI.getAll({ business_id: activeBusiness.id })
      .then(res => setClients(res.data.clients))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  // Reload whenever active business changes
  useEffect(() => { loadClients() }, [activeBusiness])

  const handleChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    setError('')
    if (!activeBusiness) {
      setError('Please select a business first.')
      return
    }
    setSaving(true)
    try {
      await clientsAPI.create({ ...form, business_id: activeBusiness.id })
      setForm({ name: '', email: '', phone: '', address: '' })
      setShowForm(false)
      loadClients()
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to create client.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this client?')) return
    setDeleting(id)
    try {
      await clientsAPI.remove(id)
      setClients(prev => prev.filter(c => c.id !== id))
    } catch (err) {
      alert(err.response?.data?.error ?? 'Could not delete client.')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-4xl text-gray-100">Clients</h1>
            <p className="text-gray-500 mt-1">
              {activeBusiness
                ? <><span className="text-gold-400">{activeBusiness.name}</span> · {clients.length} client{clients.length !== 1 ? 's' : ''}</>
                : 'No business selected'}
            </p>
          </div>
          <button onClick={() => setShowForm(p => !p)} className="btn-primary">
            {showForm ? '✕ Cancel' : '+ Add Client'}
          </button>
        </div>

        {/* No business warning */}
        {!activeBusiness && (
          <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm">
            ⚠ No business selected. Go to{' '}
            <a href="/businesses" className="underline">Businesses</a>{' '}
            and add one, then switch to it from the sidebar.
          </div>
        )}

        {/* Add client form */}
        {showForm && (
          <div className="card p-6 animate-[fadeUp_0.25s_ease_both]">
            <h2 className="font-display text-xl text-gray-200 mb-1">New Client</h2>
            <p className="text-xs text-gray-500 mb-5">
              Adding to <span className="text-gold-400">{activeBusiness?.name}</span>
            </p>

            {error && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="form-label">Name <span className="text-red-400">*</span></label>
                <input
                  type="text" name="name" value={form.name} onChange={handleChange}
                  required placeholder="Client or company name" className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Email</label>
                <input type="email" name="email" value={form.email} onChange={handleChange}
                  placeholder="client@email.com" className="form-input" />
              </div>
              <div>
                <label className="form-label">Phone</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange}
                  placeholder="+91 98765 43210" className="form-input" />
              </div>
              <div className="col-span-2">
                <label className="form-label">Address</label>
                <input type="text" name="address" value={form.address} onChange={handleChange}
                  placeholder="Street, City, Country" className="form-input" />
              </div>
              <div className="col-span-2 flex gap-3 pt-1">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? (
                    <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
                  ) : 'Save Client'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : clients.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <p className="font-display text-2xl mb-2">No clients yet</p>
              <p className="text-sm">Add your first client for {activeBusiness?.name} to get started.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Added</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {clients.map(c => (
                  <tr key={c.id}>
                    <td className="font-medium text-gray-200">{c.name}</td>
                    <td className="text-gray-400">{c.email || '—'}</td>
                    <td className="text-gray-400 font-mono text-xs">{c.phone || '—'}</td>
                    <td className="text-gray-500 font-mono text-xs">
                      {new Date(c.created_at).toLocaleDateString('en-IN')}
                    </td>
                    <td>
                      <button
                        onClick={() => handleDelete(c.id)}
                        disabled={deleting === c.id}
                        className="btn-danger py-1 px-3 text-xs"
                      >
                        {deleting === c.id ? '…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  )
}