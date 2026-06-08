// src/pages/Invoices.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { invoicesAPI } from '../services/api'
import Layout from '../components/Layout'
import StatusBadge from '../components/StatusBadge'
import { useBusiness } from '../context/BusinessContext'

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

const STATUSES = ['all', 'sent', 'partial', 'paid', 'overdue', 'draft']

// Calculate days overdue
const daysOverdue = (dueDate) => {
  const due  = new Date(dueDate)
  const now  = new Date()
  due.setHours(0,0,0,0)
  now.setHours(0,0,0,0)
  const diff = Math.floor((now - due) / (1000 * 60 * 60 * 24))
  return diff
}

export default function Invoices() {
  const { activeBusiness } = useBusiness()

  const [invoices, setInvoices] = useState([])
  const [filter,   setFilter]   = useState('all')
  const [loading,  setLoading]  = useState(true)
  const [deleting, setDeleting] = useState(null)

  const loadInvoices = () => {
    if (!activeBusiness) { setLoading(false); return }
    setLoading(true)
    invoicesAPI.getAll({ business_id: activeBusiness.id })
      .then(res => setInvoices(res.data.invoices))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadInvoices() }, [activeBusiness])

  const handleDelete = async (id, e) => {
    e.preventDefault()
    if (!window.confirm('Delete this invoice?')) return
    setDeleting(id)
    try {
      await invoicesAPI.remove(id)
      setInvoices(prev => prev.filter(i => i.id !== id))
    } catch (err) {
      alert(err.response?.data?.error ?? 'Could not delete.')
    } finally {
      setDeleting(null)
    }
  }

  const visible = filter === 'all'
    ? invoices
    : invoices.filter(i => i.status === filter)

  // Summary stats for overdue
  const overdueInvoices  = invoices.filter(i => i.status === 'overdue')
  const totalOverdue     = overdueInvoices.reduce((s, i) => s + parseFloat(i.total_amount) - parseFloat(i.amount_paid), 0)
  const mostOverdueDays  = overdueInvoices.reduce((max, i) => Math.max(max, daysOverdue(i.due_date)), 0)

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-4xl text-gray-100">Invoices</h1>
            <p className="text-gray-500 mt-1">
              {activeBusiness
                ? <><span className="text-gold-400">{activeBusiness.name}</span> · {invoices.length} total</>
                : 'No business selected'}
            </p>
          </div>
          <Link to="/invoices/new" className="btn-primary">+ New Invoice</Link>
        </div>

        {/* No business warning */}
        {!activeBusiness && (
          <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm">
            ⚠ No business selected. Go to{' '}
            <a href="/businesses" className="underline">Businesses</a>{' '}
            and add one, then switch to it from the sidebar.
          </div>
        )}

        {/* Overdue warning banner */}
        {overdueInvoices.length > 0 && (
          <div className="px-5 py-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🚨</span>
              <div>
                <p className="text-red-400 font-semibold text-sm">
                  {overdueInvoices.length} overdue invoice{overdueInvoices.length > 1 ? 's' : ''} — {fmt(totalOverdue)} pending
                </p>
                <p className="text-red-400/70 text-xs mt-0.5">
                  Oldest is {mostOverdueDays} days overdue — send reminders now!
                </p>
              </div>
            </div>
            <button
              onClick={() => setFilter('overdue')}
              className="px-3 py-1.5 rounded-lg text-xs bg-red-500/20 text-red-400
                         border border-red-500/30 hover:bg-red-500/30 transition-colors whitespace-nowrap"
            >
              View Overdue
            </button>
          </div>
        )}

        {/* Filter tabs */}
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all
                ${filter === s
                  ? s === 'overdue'
                    ? 'bg-red-500 text-white border-red-500'
                    : 'bg-gold-400 text-ink-900 border-gold-400'
                  : s === 'overdue' && invoices.filter(i => i.status === 'overdue').length > 0
                    ? 'border-red-500/50 text-red-400 hover:border-red-500 hover:text-red-300'
                    : 'border-ink-500 text-gray-400 hover:border-gold-400 hover:text-gold-400'}`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
              {s !== 'all' && (
                <span className="ml-1.5 text-xs opacity-60">
                  {invoices.filter(i => i.status === s).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : visible.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <p className="font-display text-2xl mb-2">
                {filter === 'all' ? 'No invoices yet' : `No ${filter} invoices`}
              </p>
              {filter === 'all' && (
                <Link to="/invoices/new" className="btn-primary inline-flex mt-4">
                  Create your first invoice
                </Link>
              )}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visible.map(inv => {
                  const isOverdue = inv.status === 'overdue'
                  const days      = isOverdue ? daysOverdue(inv.due_date) : 0
                  return (
                    <tr key={inv.id}
                      className={isOverdue ? 'bg-red-500/5 border-l-2 border-l-red-500' : ''}>
                      <td>
                        <Link to={`/invoices/${inv.id}`}
                          className={`hover:underline font-mono text-xs ${isOverdue ? 'text-red-400' : 'text-gold-400'}`}>
                          {inv.invoice_number}
                        </Link>
                      </td>
                      <td className="font-medium text-gray-200">{inv.client_name}</td>
                      <td className="font-mono text-xs text-gray-400">{inv.issue_date}</td>
                      <td className={`font-mono text-xs ${isOverdue ? 'text-red-400 font-semibold' : 'text-gray-400'}`}>
                        {inv.due_date}
                        {isOverdue && (
                          <span className="ml-1.5 text-xs bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full">
                            {days}d late
                          </span>
                        )}
                      </td>
                      <td className="font-mono text-sm font-semibold">{fmt(inv.total_amount)}</td>
                      <td className="font-mono text-sm text-emerald-400">{fmt(inv.amount_paid)}</td>
                      <td><StatusBadge status={inv.status} /></td>
                      <td>
                        <button
                          onClick={e => handleDelete(inv.id, e)}
                          disabled={deleting === inv.id}
                          className="btn-danger py-1 px-3 text-xs"
                        >
                          {deleting === inv.id ? '…' : 'Del'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  )
}