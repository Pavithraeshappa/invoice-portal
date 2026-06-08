// src/pages/InvoiceDetail.jsx
import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { invoicesAPI, paymentsAPI } from '../services/api'
import Layout from '../components/Layout'
import StatusBadge from '../components/StatusBadge'
import emailjs from '@emailjs/browser'

const EMAILJS_SERVICE_ID          = 'service_mbfgb94'
const EMAILJS_TEMPLATE_ID         = 'template_pjl42n9'
const EMAILJS_PUBLIC_KEY          = 'hgQ8-Ix1oanr0erT7'
const EMAILJS_RECEIPT_TEMPLATE_ID = 'template_pjl42n9'

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n)

const today = new Date().toISOString().split('T')[0]

// Days overdue helper
const getDaysOverdue = (dueDate) => {
  const due = new Date(dueDate)
  const now = new Date()
  due.setHours(0,0,0,0)
  now.setHours(0,0,0,0)
  return Math.floor((now - due) / (1000 * 60 * 60 * 24))
}

export default function InvoiceDetail() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const printRef = useRef(null)

  const [invoice,    setInvoice]    = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [payment,    setPayment]    = useState({ amount: '', payment_date: today, method: '', note: '' })
  const [saving,     setSaving]     = useState(false)
  const [payError,   setPayError]   = useState('')
  const [sending,    setSending]    = useState(false)
  const [sendMsg,    setSendMsg]    = useState('')
  const [pdfLoading, setPdfLoading] = useState(false)

  const load = () => {
    invoicesAPI.getOne(id)
      .then(res => setInvoice(res.data.invoice))
      .catch(() => navigate('/invoices'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  const balance = invoice
    ? parseFloat(invoice.total_amount) - parseFloat(invoice.amount_paid)
    : 0

  const handlePayChange = e =>
    setPayment(prev => ({ ...prev, [e.target.name]: e.target.value }))

  // ── Record payment + send receipt email ──────────────────────────────────
  const handlePaySubmit = async e => {
    e.preventDefault()
    setPayError('')
    setSaving(true)
    const paidAmount = parseFloat(payment.amount)
    try {
      await paymentsAPI.record({
        invoice_id  : parseInt(id),
        amount      : paidAmount,
        payment_date: payment.payment_date,
        method      : payment.method,
        note        : payment.note,
      })

      if (invoice.client_email) {
        const newBalance = Math.max(0, balance - paidAmount)
        emailjs.send(
          EMAILJS_SERVICE_ID,
          EMAILJS_RECEIPT_TEMPLATE_ID,
          {
            client_name   : invoice.client_name,
            client_email  : invoice.client_email,
            invoice_number: invoice.invoice_number,
            amount_paid   : fmt(paidAmount),
            payment_date  : payment.payment_date,
            payment_method: payment.method || 'N/A',
            balance       : fmt(newBalance),
            total_amount  : fmt(invoice.total_amount),
            business_name : invoice.business_name,
            status        : newBalance <= 0 ? 'FULLY PAID' : 'PARTIALLY PAID',
          },
          EMAILJS_PUBLIC_KEY
        ).catch(() => {})
      }

      setPayment({ amount: '', payment_date: today, method: '', note: '' })
      load()
    } catch (err) {
      setPayError(err.response?.data?.error ?? 'Failed to record payment.')
    } finally {
      setSaving(false)
    }
  }

  // ── Send reminder email ──────────────────────────────────────────────────
  const sendReminder = async () => {
    if (!invoice.client_email) {
      setSendMsg('error:This client has no email address saved.')
      return
    }
    setSending(true)
    setSendMsg('')
    try {
      const lineItemsHtml = (invoice.items ?? []).map((item, i) => `
        <tr style="background:${i % 2 === 0 ? '#fafafa' : '#ffffff'};">
          <td style="padding:10px 16px;font-size:13px;color:#333;border-bottom:1px solid #eee;">${item.description}</td>
          <td style="padding:10px 16px;font-size:13px;color:#555;text-align:right;border-bottom:1px solid #eee;">${parseFloat(item.quantity).toFixed(2)}</td>
          <td style="padding:10px 16px;font-size:13px;color:#555;text-align:right;border-bottom:1px solid #eee;">${fmt(item.unit_price)}</td>
          <td style="padding:10px 16px;font-size:13px;font-weight:600;color:#1a1a2e;text-align:right;border-bottom:1px solid #eee;">${fmt(item.line_total)}</td>
        </tr>
      `).join('')

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          client_name   : invoice.client_name,
          client_email  : invoice.client_email,
          invoice_number: invoice.invoice_number,
          amount        : fmt(invoice.total_amount),
          amount_paid   : fmt(invoice.amount_paid),
          balance       : fmt(balance),
          due_date      : invoice.due_date,
          business_name : invoice.business_name,
          line_items    : lineItemsHtml,
        },
        EMAILJS_PUBLIC_KEY
      )
      setSendMsg('success:Reminder sent to ' + invoice.client_email)
    } catch {
      setSendMsg('error:Failed to send reminder. Please try again.')
    } finally {
      setSending(false)
    }
  }

  // ── PDF Download (with base64 logo fix) ──────────────────────────────────
  const downloadPDF = async () => {
    setPdfLoading(true)
    try {
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ])

      if (invoice.logo_url) {
        try {
          const response = await fetch(`http://localhost${invoice.logo_url}`)
          const blob     = await response.blob()
          const base64   = await new Promise((resolve) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result)
            reader.readAsDataURL(blob)
          })
          const logoImg = printRef.current.querySelector('img')
          if (logoImg) logoImg.src = base64
        } catch { /* skip logo */ }
      }

      const el     = printRef.current
      const canvas = await html2canvas(el, {
        scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf     = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
      const pageW   = pdf.internal.pageSize.getWidth()
      const pageH   = pdf.internal.pageSize.getHeight()
      const imgH    = pageW / (canvas.width / canvas.height)

      let posY = 0, remaining = imgH
      while (remaining > 0) {
        pdf.addImage(imgData, 'PNG', 0, -posY, pageW, imgH)
        remaining -= pageH
        posY      += pageH
        if (remaining > 0) pdf.addPage()
      }

      pdf.save(`${invoice.invoice_number}.pdf`)
    } catch (err) {
      console.error('PDF error:', err)
      alert('PDF generation failed.')
    } finally {
      setPdfLoading(false)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    )
  }

  if (!invoice) return null

  const isOverdue  = invoice.status === 'overdue'
  const daysLate   = isOverdue ? getDaysOverdue(invoice.due_date) : 0

  // ── Printable Invoice ─────────────────────────────────────────────────────
  const PrintableInvoice = () => (
    <div
      ref={printRef}
      style={{
        position: 'absolute', left: '-9999px', top: 0,
        width: '794px', background: '#fff', fontFamily: 'Arial, sans-serif',
        color: '#1a1a2e', padding: '48px',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          {invoice.logo_url && (
            <img src={`http://localhost${invoice.logo_url}`} alt="Logo" crossOrigin="anonymous"
              style={{ width: '64px', height: '64px', objectFit: 'contain' }} />
          )}
          <div>
            <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#1a1a2e', letterSpacing: '2px' }}>
              {invoice.business_name}
            </div>
            <div style={{ color: '#888', fontSize: '13px', marginTop: '4px' }}>{invoice.owner_email}</div>
            {invoice.owner_phone   && <div style={{ color: '#888', fontSize: '13px' }}>{invoice.owner_phone}</div>}
            {invoice.owner_address && <div style={{ color: '#888', fontSize: '13px' }}>{invoice.owner_address}</div>}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1a1a2e' }}>INVOICE</div>
          <div style={{ fontSize: '18px', color: '#b8860b', fontWeight: 'bold', marginTop: '4px' }}>{invoice.invoice_number}</div>
          <div style={{
            display: 'inline-block', marginTop: '8px', padding: '4px 12px', borderRadius: '20px',
            fontSize: '12px', fontWeight: 'bold',
            background: invoice.status === 'paid' ? '#d4edda' : invoice.status === 'overdue' ? '#f8d7da' : '#fff3cd',
            color: invoice.status === 'paid' ? '#155724' : invoice.status === 'overdue' ? '#721c24' : '#856404',
          }}>
            {invoice.status.toUpperCase()}
            {isOverdue && ` · ${daysLate} DAYS OVERDUE`}
          </div>
        </div>
      </div>

      <div style={{ height: '3px', background: 'linear-gradient(to right, #f5c518, #b8860b)', borderRadius: '2px', marginBottom: '32px' }} />

      {/* Bill To + Dates */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Bill To</div>
          <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{invoice.client_name}</div>
          {invoice.client_email && <div style={{ color: '#555', fontSize: '13px' }}>{invoice.client_email}</div>}
          {invoice.client_phone && <div style={{ color: '#555', fontSize: '13px' }}>{invoice.client_phone}</div>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ display: 'flex', gap: '40px', justifyContent: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Issue Date</div>
              <div style={{ fontWeight: '600', fontSize: '14px', marginTop: '4px' }}>{invoice.issue_date}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px' }}>Due Date</div>
              <div style={{ fontWeight: '600', fontSize: '14px', marginTop: '4px', color: isOverdue ? '#dc3545' : '#1a1a2e' }}>{invoice.due_date}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
        <thead>
          <tr style={{ background: '#1a1a2e', color: '#fff' }}>
            <th style={{ padding: '12px 16px', textAlign: 'left',  fontSize: '12px', fontWeight: '600' }}>Description</th>
            <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '600', width: '80px'  }}>Qty</th>
            <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '600', width: '120px' }}>Unit Price</th>
            <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12px', fontWeight: '600', width: '120px' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items?.map((item, i) => (
            <tr key={item.id} style={{ background: i % 2 === 0 ? '#fafafa' : '#fff' }}>
              <td style={{ padding: '12px 16px', fontSize: '14px', borderBottom: '1px solid #eee' }}>{item.description}</td>
              <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', borderBottom: '1px solid #eee' }}>{parseFloat(item.quantity).toFixed(2)}</td>
              <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', borderBottom: '1px solid #eee' }}>{fmt(item.unit_price)}</td>
              <td style={{ padding: '12px 16px', textAlign: 'right', fontSize: '14px', fontWeight: '600', borderBottom: '1px solid #eee' }}>{fmt(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ width: '280px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', color: '#555', fontSize: '14px' }}>
            <span>Subtotal</span><span>{fmt(invoice.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', color: '#555', fontSize: '14px', borderBottom: '2px solid #1a1a2e' }}>
            <span>Tax ({invoice.tax_rate}%)</span><span>{fmt(invoice.tax_amount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', fontWeight: 'bold', fontSize: '18px' }}>
            <span>Total</span><span style={{ color: '#b8860b' }}>{fmt(invoice.total_amount)}</span>
          </div>
          {parseFloat(invoice.amount_paid) > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: '#28a745', fontSize: '14px' }}>
              <span>Amount Paid</span><span>{fmt(invoice.amount_paid)}</span>
            </div>
          )}
          {balance > 0.009 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: isOverdue ? '#f8d7da' : '#fff3cd', borderRadius: '6px', marginTop: '8px', fontWeight: 'bold', fontSize: '15px', color: isOverdue ? '#721c24' : '#856404' }}>
              <span>Balance Due</span><span>{fmt(balance)}</span>
            </div>
          )}
        </div>
      </div>

      {invoice.notes && (
        <div style={{ marginTop: '32px', padding: '16px', background: '#f8f9fa', borderRadius: '8px', borderLeft: '4px solid #f5c518' }}>
          <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Notes</div>
          <div style={{ fontSize: '13px', color: '#555' }}>{invoice.notes}</div>
        </div>
      )}

      <div style={{ marginTop: '48px', paddingTop: '16px', borderTop: '1px solid #eee', textAlign: 'center', color: '#aaa', fontSize: '12px' }}>
        Generated by BillFlow · {invoice.business_name}
      </div>
    </div>
  )

  return (
    <Layout>
      <PrintableInvoice />

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/invoices" className="hover:text-gold-400 transition-colors">Invoices</Link>
          <span>/</span>
          <span className="text-gray-300 font-mono">{invoice.invoice_number}</span>
        </div>

        {/* ── Overdue Warning Banner ── */}
        {isOverdue && (
          <div className="px-5 py-4 rounded-xl bg-red-500/10 border border-red-500/40 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🚨</span>
              <div>
                <p className="text-red-400 font-semibold text-base">
                  Payment overdue by {daysLate} day{daysLate !== 1 ? 's' : ''}
                </p>
                <p className="text-red-400/70 text-xs mt-0.5">
                  Due date was {invoice.due_date} · Balance: {fmt(balance)}
                </p>
              </div>
            </div>
            {invoice.client_email && (
              <button
                onClick={sendReminder}
                disabled={sending}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30
                           hover:bg-red-500/30 transition-colors text-sm font-medium whitespace-nowrap"
              >
                {sending ? '⏳ Sending...' : '✉ Send Reminder Now'}
              </button>
            )}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="font-display text-4xl text-gray-100">{invoice.invoice_number}</h1>
              <StatusBadge status={invoice.status} />
              {isOverdue && (
                <span className="text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-semibold">
                  {daysLate}d overdue
                </span>
              )}
            </div>
            <p className="text-gray-500">For {invoice.client_name}</p>
          </div>

          <div className="text-right space-y-2">
            <p className="font-display text-3xl text-gold-400">{fmt(invoice.total_amount)}</p>
            {balance > 0.009 && (
              <p className={`text-sm mt-0.5 ${isOverdue ? 'text-red-400 font-semibold' : 'text-gray-500'}`}>
                Balance due: {fmt(balance)}
              </p>
            )}

            <div className="flex items-center gap-2 justify-end mt-2">
              <button onClick={downloadPDF} disabled={pdfLoading}
                className="px-4 py-2 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-400 text-sm font-medium hover:bg-purple-500/30 transition-colors flex items-center gap-2">
                {pdfLoading
                  ? <><span className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" /> Generating...</>
                  : <>⬇ Download PDF</>}
              </button>

              {invoice.status !== 'paid' && (
                <button onClick={sendReminder} disabled={sending}
                  className="px-4 py-2 rounded-xl bg-blue-500/20 border border-blue-500/40 text-blue-400 text-sm font-medium hover:bg-blue-500/30 transition-colors flex items-center gap-2">
                  {sending
                    ? <><span className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" /> Sending...</>
                    : <>✉ Send Reminder</>}
                </button>
              )}
            </div>

            {sendMsg && (
              <p className={`text-xs mt-1 ${sendMsg.startsWith('success') ? 'text-emerald-400' : 'text-red-400'}`}>
                {sendMsg.split(':')[1]}
              </p>
            )}
          </div>
        </div>

        {/* Invoice details grid */}
        <div className="grid grid-cols-3 gap-4">
          <div className="card p-5">
            <p className="form-label mb-3">From</p>
            <p className="text-gray-200 font-semibold">{invoice.business_name}</p>
            <p className="text-gray-500 text-sm mt-0.5">{invoice.owner_email}</p>
            {invoice.owner_phone && <p className="text-gray-500 text-sm">{invoice.owner_phone}</p>}
          </div>
          <div className="card p-5">
            <p className="form-label mb-3">Bill To</p>
            <p className="text-gray-200 font-semibold">{invoice.client_name}</p>
            <p className="text-gray-500 text-sm mt-0.5">{invoice.client_email || '—'}</p>
            {invoice.client_phone && <p className="text-gray-500 text-sm">{invoice.client_phone}</p>}
          </div>
          <div className="card p-5">
            <p className="form-label mb-3">Dates</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Issued</span>
                <span className="text-gray-200 font-mono">{invoice.issue_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Due</span>
                <span className={`font-mono ${isOverdue ? 'text-red-400 font-semibold' : 'text-gray-200'}`}>
                  {invoice.due_date}
                </span>
              </div>
              {isOverdue && (
                <div className="flex justify-between">
                  <span className="text-red-400/70 text-xs">Overdue by</span>
                  <span className="text-red-400 font-semibold text-xs">{daysLate} days</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Line items */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-ink-600">
            <h2 className="font-display text-lg text-gray-200">Line Items</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink-600">
                <th className="px-6 py-3 text-left  text-xs text-gray-500 uppercase tracking-wider w-1/2">Description</th>
                <th className="px-6 py-3 text-right text-xs text-gray-500 uppercase tracking-wider w-20">Qty</th>
                <th className="px-6 py-3 text-right text-xs text-gray-500 uppercase tracking-wider w-36">Unit Price</th>
                <th className="px-6 py-3 text-right text-xs text-gray-500 uppercase tracking-wider w-36">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items?.map(item => (
                <tr key={item.id} className="border-b border-ink-600 last:border-0">
                  <td className="px-6 py-4 text-gray-200">{item.description}</td>
                  <td className="px-6 py-4 text-right font-mono text-gray-300">{parseFloat(item.quantity).toFixed(2)}</td>
                  <td className="px-6 py-4 text-right font-mono text-gray-300">{fmt(item.unit_price)}</td>
                  <td className="px-6 py-4 text-right font-mono font-semibold text-gray-100">{fmt(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-4 border-t border-ink-600 space-y-2 text-sm">
            <div className="flex justify-end gap-12">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-mono text-gray-200 w-28 text-right">{fmt(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-end gap-12">
              <span className="text-gray-500">Tax ({invoice.tax_rate}%)</span>
              <span className="font-mono text-gray-200 w-28 text-right">{fmt(invoice.tax_amount)}</span>
            </div>
            <div className="flex justify-end gap-12 pt-2 border-t border-ink-600">
              <span className="font-semibold text-gray-200">Total</span>
              <span className="font-mono font-bold text-gold-400 w-28 text-right">{fmt(invoice.total_amount)}</span>
            </div>
            <div className="flex justify-end gap-12">
              <span className="text-emerald-500">Paid</span>
              <span className="font-mono text-emerald-400 w-28 text-right">{fmt(invoice.amount_paid)}</span>
            </div>
            {balance > 0.009 && (
              <div className="flex justify-end gap-12">
                <span className={isOverdue ? 'text-red-400 font-semibold' : 'text-red-400'}>Balance Due</span>
                <span className={`font-mono w-28 text-right ${isOverdue ? 'text-red-400 font-bold' : 'text-red-400'}`}>{fmt(balance)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="card p-5">
            <p className="form-label mb-2">Notes</p>
            <p className="text-gray-400 text-sm whitespace-pre-line">{invoice.notes}</p>
          </div>
        )}

        {/* Record payment */}
        {invoice.status !== 'paid' && (
          <div className="card p-6">
            <h2 className="font-display text-xl text-gray-200 mb-1">Record Payment</h2>
            {invoice.client_email && (
              <p className="text-xs text-gray-500 mb-5">A receipt will be emailed to {invoice.client_email} automatically.</p>
            )}
            {payError && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{payError}</div>
            )}
            <form onSubmit={handlePaySubmit} className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="form-label">
                  Amount <span className="text-red-400">*</span>
                  <span className="ml-2 text-xs text-gray-500 font-normal">Remaining: {fmt(balance)}</span>
                </label>
                <div className="flex gap-2 items-center">
                  <input type="number" name="amount" value={payment.amount}
                    onChange={handlePayChange} min="0.01" step="0.01"
                    placeholder={fmt(balance)} required className="form-input font-mono" />
                  <button type="button"
                    onClick={() => setPayment(prev => ({ ...prev, amount: balance.toFixed(2) }))}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-sm font-medium hover:bg-emerald-500/30 transition-colors whitespace-nowrap">
                    Pay Remaining ✓
                  </button>
                </div>
              </div>
              <div>
                <label className="form-label">Payment Date</label>
                <input type="date" name="payment_date" value={payment.payment_date}
                  onChange={handlePayChange} className="form-input" />
              </div>
              <div>
                <label className="form-label">Method</label>
                <select name="method" value={payment.method} onChange={handlePayChange} className="form-input">
                  <option value="">— Select —</option>
                  <option>Cash</option>
                  <option>Bank Transfer</option>
                  <option>UPI</option>
                  <option>Card</option>
                  <option>Cheque</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="form-label">Note</label>
                <input type="text" name="note" value={payment.note} onChange={handlePayChange}
                  placeholder="Reference or note" className="form-input" />
              </div>
              <div className="col-span-2">
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving
                    ? <span className="w-4 h-4 border-2 border-ink-900 border-t-transparent rounded-full animate-spin" />
                    : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Payment history */}
        {invoice.payments?.length > 0 && (
          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-ink-600">
              <h2 className="font-display text-lg text-gray-200">Payment History</h2>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th><th>Amount</th><th>Method</th><th>Note</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map(p => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs">{p.payment_date}</td>
                    <td className="font-mono text-emerald-400 font-semibold">{fmt(p.amount)}</td>
                    <td className="text-gray-400">{p.method || '—'}</td>
                    <td className="text-gray-500 text-sm">{p.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  )
}