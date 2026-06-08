// src/components/Layout.jsx
import Sidebar from './Sidebar'

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-ink-900 px-8 py-8 page-enter">
        {children}
      </main>
    </div>
  )
}
