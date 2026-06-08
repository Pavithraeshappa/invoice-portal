// src/pages/CreateInvoice.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { clientsAPI, invoicesAPI } from '../services/api'
import Layout from '../components/Layout'
import { useBusiness } from '../context/BusinessContext'

const today     = new Date().toISOString().split('T')[0]
const nextMonth = new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0]

const EMPTY_ITEM = () => ({ description: '', quantity: 1, unit_price: '' })

export default function CreateInvoice() {
  const navigate = useNavigate()
  const { activeBusiness } = useBusiness()

  const [clients, setClients] = useState([])
  const [form,    setForm]    = useState({
    client_id     : '',
    invoice_number: '',
    issue_date    : today,
    due_date      : nextMonth,
    tax_rate      : 18,
    notes         : '',
  })
  const [items,  setItems]  = useState([EMPTY_ITEM()])
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState([])

  // Reload clients whenever active business changes
  useEffect(() => {
    if (!activeBusiness) return
    clientsAPI.getAll({ business_id: activeBusiness.id })
      .then(res => setClients(res.data.clients))
      .catch(console.error)
  }, [activeBusiness])

  const handleFormChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleItemChange = (idx, field, value) =>
    setItems(prev => prev.map((it, i) =>
      i === idx ? { ...it, [field]: value } : it
    ))

  const addItem    = ()    => setItems(prev => [...prev, EMPTY_ITEM()])
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx))

  // Computed totals
  const subtotal  = items.reduce((sum, it) =>
    sum + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0), 0)
  const taxAmount = subtotal * (parseFloat(form.tax_rate) || 0) / 100
  const total     = subtotal + taxAmount

  const fmtNum = n =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n)

  const handleSubmit = async e => {
    e.preventDefault()
    setErrors([])

    if (!activeBusiness) {
      setErrors(['Please select a business from the sidebar first.'])
      return
    }

    setSaving(true)
    try {
      const payload = {
        ...form,
        client_id  : parseInt(form.client_id),
        business_id: activeBusiness.id,
        tax_rate   : parseFloat(form.tax_rate) || 0,
        items      : items.map(it => ({
          description: it.description,
          quantity   : parseFloat(it.quantity)   || 1,
          unit_price : parseFloat(it.unit_price) || 0,
        })).filter(it => it.description),
      }
      const res = await invoicesAPI.create(payload)
      navigate(`/invoices/${res.data.invoice_id}`)
    } catch (err) {
      const data = err.response?.data
      if (data?.errors) setErrors(data.errors)
      else setErrors([data?.error ?? 'Failed to create invoice.'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-4xl text-gray-100">New Invoice</h1>
          <p className="text-gray-500 mt-1">
            Creating for{' '}
            <span className="text-gold-400 font-medium">
              {activeBusiness?.name ?? '—'}
            </span>
            {' '}· Prefix:{' '}
            <span className="font-mono text-gray-400">
              {activeBusiness?.invoice_prefix ?? '—'}
            </span>
          </p>
        </div>

        {/* No business warning */}
        {!activeBusiness && (
          <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm">
            ⚠ No business selected. Please go to{' '}
            <a href="/businesses" className="underline">Businesses</a>{' '}
            and add one first, then switch to it from the sidebar.
          </div>
        )}

        {errors.length > 0 && (
          <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm space-y-1">
            {errors.map((e, i) => <p key={i}>{e}</p>)}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Client & meta */}
          <div className="card p-6 space-y-4">
            <h2 className="font-display text-lg text-gray-300">Invoice Details</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="form-label">Client <span className="text-red-400">*</span></label>
                <select
                  name="client_id" value={form.client_id} onChange={handleFormChange}
                  required className="form-input"
                >
                  <option value="">— Select a client —</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {clients.length === 0 && activeBusiness && (
                  <p className="text-xs text-amber-400 mt-1">
                    No clients for this business yet.{' '}
                    <a href="/clients" className="underline">Add one first.</a>
                  </p>
                )}
              </div>

              <div>
                <label className="form-label">Invoice Number</label>
                <input
                  type="text" name="invoice_number" value={form.invoice_number}
                  onChange={handleFormChange}
                  placeholder={`${activeBusiness?.invoice_prefix ?? 'INV'}-001 (auto)`}
                  className="form-input font-mono"
                />
              </div>

              <div>
                <label className="form-label">Tax Rate (%)</label>
                <input
                  type="number" name="tax_rate" value={form.tax_rate}
                  onChange={handleFormChange} min="0" max="100" step="0.01"
                  placeholder="18" className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Issue Date</label>
                <input type="date" name="issue_date" value={form.issue_date}
                  onChange={handleFormChange} className="form-input" />
              </div>

              <div>
                <label className="form-label">Due Date <span className="text-red-400">*</span></label>
                <input type="date" name="due_date" value={form.due_date}
                  onChange={handleFormChange} required className="form-input" />
              </div>
            </div>
          </div>

          {/* Line items */}
          <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg text-gray-300">Line Items</h2>
              <button type="button" onClick={addItem} className="btn-ghost text-xs py-1.5 px-3">
                + Add Item
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-12 gap-2 px-1">
                <span className="col-span-6 form-label">Description</span>
                <span className="col-span-2 form-label">Qty</span>
                <span className="col-span-3 form-label">Unit Price</span>
                <span className="col-span-1"></span>
              </div>

              {items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text" value={item.description} placeholder="Service or product"
                    onChange={e => handleItemChange(idx, 'description', e.target.value)}
                    className="form-input col-span-6"
                  />
                  <input
                    type="number" value={item.quantity} min="0.01" step="0.01"
                    onChange={e => handleItemChange(idx, 'quantity', e.target.value)}
                    className="form-input col-span-2 font-mono"
                  />
                  <input
                    type="number" value={item.unit_price} min="0" step="0.01" placeholder="0.00"
                    onChange={e => handleItemChange(idx, 'unit_price', e.target.value)}
                    className="form-input col-span-3 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    disabled={items.length === 1}
                    className="col-span-1 text-gray-600 hover:text-red-400 transition-colors disabled:opacity-20"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-ink-600 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Subtotal</span>
                <span className="font-mono">{fmtNum(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Tax ({form.tax_rate}%)</span>
                <span className="font-mono">{fmtNum(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-gray-100 font-semibold text-base pt-1 border-t border-ink-600">
                <span>Total</span>
                <span className="font-mono text-gold-400">{fmtNum(total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="card p-6">
            <label className="form-label">Notes / Terms</label>
            <textarea
              name="notes" value={form.notes} onChange={handleFormChange}
              rows={3} placeholder="Payment terms, bank details, thank-you note…"
              className="form-input resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button type="submit" disabled={saving || !activeBusiness} className="btn-primary">
              {saving ? (
                <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
              ) : 'Create Invoice'}
            </button>
            <button type="button" onClick={() => navigate('/invoices')} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </Layout>
  )
}