// src/components/StatusBadge.jsx
export default function StatusBadge({ status }) {
  const map = {
    paid   : 'badge-paid',
    sent   : 'badge-sent',
    partial: 'badge-partial',
    overdue: 'badge-overdue',
    draft  : 'badge-draft',
  }
  return (
    <span className={`badge ${map[status] ?? 'badge-draft'}`}>
      {status?.charAt(0).toUpperCase() + status?.slice(1)}
    </span>
  )
}
