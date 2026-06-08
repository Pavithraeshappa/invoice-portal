// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { dashboardAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useBusiness } from '../context/BusinessContext'
import Layout from '../components/Layout'
import StatusBadge from '../components/StatusBadge'

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n)

// Days overdue helper
const daysOverdue = (dueDate) => {
  const due = new Date(dueDate)
  const now = new Date()
  due.setHours(0,0,0,0)
  now.setHours(0,0,0,0)
  return Math.floor((now - due) / (1000 * 60 * 60 * 24))
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card p-6 flex flex-col gap-1">
      <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">{label}</p>
      <p className={`font-display text-3xl mt-1 ${accent ?? 'text-gray-100'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-600">{sub}</p>}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-ink-700 border border-ink-500 rounded-xl px-4 py-2.5 text-sm shadow-xl">
        <p className="text-gray-400 mb-1">{label}</p>
        <p className="text-gold-400 font-semibold">{fmt(payload[0].value)}</p>
      </div>
    )
  }
  return null
}

const RANGE_OPTIONS = [
  { label: '3M',  months: 3  },
  { label: '6M',  months: 6  },
  { label: '12M', months: 12 },
  { label: 'All', months: 0  },
]

export default function Dashboard() {
  const { user }           = useAuth()
  const { activeBusiness } = useBusiness()
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [range,   setRange]   = useState(6)

  const loadStats = () => {
    if (!activeBusiness) { setLoading(false); return }
    setLoading(true)
    dashboardAPI.getStats({ business_id: activeBusiness.id })
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadStats() }, [activeBusiness])

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    )
  }

  if (!activeBusiness) {
    return (
      <Layout>
        <div className="max-w-6xl mx-auto space-y-8">
          <div>
            <h1 className="font-display text-4xl text-gray-100">
              Good day, <span className="text-gold-400">{user?.business_name}</span>
            </h1>
          </div>
          <div className="card p-10 text-center">
            <p className="text-4xl mb-4">🏢</p>
            <h2 className="font-display text-2xl text-gray-200 mb-2">No business yet</h2>
            <p className="text-gray-500 text-sm mb-6">Add your first business to start creating invoices.</p>
            <Link to="/businesses" className="btn-primary">+ Add Business</Link>
          </div>
        </div>
      </Layout>
    )
  }

  const s          = data?.stats ?? {}
  const fullChart  = data?.monthly_revenue?.map(r => ({
    month  : r.month,
    revenue: parseFloat(r.revenue),
  })) ?? []
  const chart      = range === 0 ? fullChart : fullChart.slice(-range)
  const rangeTotal = chart.reduce((sum, r) => sum + r.revenue, 0)
  const rangeAvg   = chart.length ? rangeTotal / chart.length : 0

  // Overdue invoices for aging report
  const recentInvoices  = data?.recent_invoices ?? []
  const overdueInvoices = recentInvoices.filter(i => i.status === 'overdue')

  // Aging buckets from all overdue
  const aging = {
    '0-30' : { count: 0, amount: 0 },
    '31-60': { count: 0, amount: 0 },
    '61-90': { count: 0, amount: 0 },
    '90+'  : { count: 0, amount: 0 },
  }
  overdueInvoices.forEach(inv => {
    const days = daysOverdue(inv.due_date)
    const bal  = parseFloat(inv.total_amount) - parseFloat(inv.amount_paid)
    if      (days <= 30) { aging['0-30'].count++;  aging['0-30'].amount  += bal }
    else if (days <= 60) { aging['31-60'].count++; aging['31-60'].amount += bal }
    else if (days <= 90) { aging['61-90'].count++; aging['61-90'].amount += bal }
    else                 { aging['90+'].count++;   aging['90+'].amount   += bal }
  })

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-4xl text-gray-100">
              <span className="text-gold-400">{activeBusiness.name}</span>
            </h1>
            <p className="text-gray-500 mt-1">
              {activeBusiness.invoice_prefix} · Here's what's happening with this business
            </p>
          </div>
          <Link to="/invoices/new" className="btn-primary">+ New Invoice</Link>
        </div>

        {/* Overdue alert banner */}
        {s.overdue_count > 0 && (
          <div className="px-5 py-4 rounded-xl bg-red-500/10 border border-red-500/30
                          flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🚨</span>
              <div>
                <p className="text-red-400 font-semibold">
                  {s.overdue_count} overdue invoice{s.overdue_count > 1 ? 's' : ''} — {fmt(s.overdue_amount)} unpaid
                </p>
                <p className="text-red-400/60 text-xs mt-0.5">
                  Send reminders to recover payments faster
                </p>
              </div>
            </div>
            <Link to="/invoices"
              className="px-4 py-2 rounded-xl text-sm bg-red-500/20 text-red-400
                         border border-red-500/30 hover:bg-red-500/30 transition-colors whitespace-nowrap">
              View Overdue →
            </Link>
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Revenue"
            value={fmt(s.total_collected ?? 0)}
            sub={`${s.paid_count ?? 0} paid invoices`}
            accent="text-gold-400"
          />
          <StatCard
            label="Outstanding"
            value={fmt(s.total_outstanding ?? 0)}
            sub={`${s.pending_count ?? 0} pending`}
          />
          <StatCard
            label="Overdue"
            value={fmt(s.overdue_amount ?? 0)}
            sub={`${s.overdue_count ?? 0} overdue`}
            accent={s.overdue_count > 0 ? 'text-red-400' : undefined}
          />
          <StatCard
            label="Total Clients"
            value={s.total_clients ?? 0}
            sub="Active client records"
          />
        </div>

        {/* Aging Report — only show if there are overdue invoices */}
        {s.overdue_count > 0 && (
          <div className="card p-6">
            <h2 className="font-display text-xl text-gray-200 mb-1">Aging Report</h2>
            <p className="text-xs text-gray-500 mb-5">Overdue invoices grouped by how long they are past due</p>
            <div className="grid grid-cols-4 gap-3">
              {Object.entries(aging).map(([label, val]) => (
                <div key={label}
                  className={`rounded-xl p-4 border text-center
                    ${label === '90+' ? 'bg-red-500/10 border-red-500/30' :
                      label === '61-90' ? 'bg-orange-500/10 border-orange-500/30' :
                      label === '31-60' ? 'bg-amber-500/10 border-amber-500/30' :
                      'bg-yellow-500/10 border-yellow-500/30'}`}>
                  <p className={`text-xs font-semibold mb-1
                    ${label === '90+' ? 'text-red-400' :
                      label === '61-90' ? 'text-orange-400' :
                      label === '31-60' ? 'text-amber-400' :
                      'text-yellow-400'}`}>
                    {label} days
                  </p>
                  <p className="font-display text-xl text-gray-100">{val.count}</p>
                  <p className="text-xs text-gray-500 mt-1">{fmt(val.amount)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Revenue Chart */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-xl text-gray-200">Revenue Trend</h2>
              {chart.length > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">
                  {range === 0 ? 'All time' : `Last ${range} months`} ·{' '}
                  Total <span className="text-gold-400">{fmt(rangeTotal)}</span> ·{' '}
                  Avg <span className="text-gray-400">{fmt(rangeAvg)}/mo</span>
                </p>
              )}
            </div>
            <div className="flex gap-1 p-1 rounded-xl bg-ink-700 border border-ink-600">
              {RANGE_OPTIONS.map(opt => (
                <button
                  key={opt.label}
                  onClick={() => setRange(opt.months)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    range === opt.months
                      ? 'bg-gold-400 text-ink-900'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {chart.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-600 text-sm">
              No payment data yet. Record your first payment to see trends here.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chart} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f5c842" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f5c842" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#252a3a" />
                <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={false} tickLine={false}
                  tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue"
                  stroke="#f5c842" strokeWidth={2}
                  fill="url(#goldGrad)"
                  dot={{ fill: '#f5c842', r: 3 }}
                  activeDot={{ r: 5, fill: '#f5c842' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Quick Stats Row */}
        {chart.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            <div className="card p-5 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Best Month</p>
              <p className="text-gold-400 font-display text-2xl">
                {fmt(Math.max(...chart.map(r => r.revenue)))}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {chart.find(r => r.revenue === Math.max(...chart.map(x => x.revenue)))?.month}
              </p>
            </div>
            <div className="card p-5 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Monthly Avg</p>
              <p className="text-gray-200 font-display text-2xl">{fmt(rangeAvg)}</p>
              <p className="text-xs text-gray-600 mt-1">over {chart.length} months</p>
            </div>
            <div className="card p-5 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Period Total</p>
              <p className="text-emerald-400 font-display text-2xl">{fmt(rangeTotal)}</p>
              <p className="text-xs text-gray-600 mt-1">collected</p>
            </div>
          </div>
        )}

        {/* Recent Invoices */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-ink-600">
            <h2 className="font-display text-xl text-gray-200">Recent Invoices</h2>
            <Link to="/invoices" className="text-gold-400 text-sm hover:underline">View all →</Link>
          </div>
          {!recentInvoices.length ? (
            <div className="px-6 py-10 text-center text-gray-600 text-sm">No invoices yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map(inv => {
                  const isOverdue = inv.status === 'overdue'
                  const days      = isOverdue ? daysOverdue(inv.due_date) : 0
                  return (
                    <tr key={inv.id} className={isOverdue ? 'bg-red-500/5' : ''}>
                      <td>
                        <Link to={`/invoices/${inv.id}`}
                          className={`hover:underline font-mono text-xs ${isOverdue ? 'text-red-400' : 'text-gold-400'}`}>
                          {inv.invoice_number}
                        </Link>
                      </td>
                      <td className="font-medium text-gray-200">{inv.client_name}</td>
                      <td className={`font-mono text-xs ${isOverdue ? 'text-red-400' : ''}`}>
                        {inv.due_date}
                        {isOverdue && (
                          <span className="ml-1.5 text-xs bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full">
                            {days}d late
                          </span>
                        )}
                      </td>
                      <td className="font-mono text-sm">{fmt(inv.total_amount)}</td>
                      <td><StatusBadge status={inv.status} /></td>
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