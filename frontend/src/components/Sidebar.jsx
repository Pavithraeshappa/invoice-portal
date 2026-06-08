// src/components/Sidebar.jsx
import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useBusiness } from '../context/BusinessContext'
import { useTheme } from '../context/ThemeContext'

const NAV = [
  { to: '/dashboard',  label: 'Dashboard',  icon: '◈' },
  { to: '/invoices',   label: 'Invoices',   icon: '⊞' },
  { to: '/clients',    label: 'Clients',    icon: '◎' },
  { to: '/businesses', label: 'Businesses', icon: '🏢' },
  { to: '/settings',   label: 'Settings',   icon: '⚙' },
]

export default function Sidebar() {
  const { user, logout }                               = useAuth()
  const { businesses, activeBusiness, switchBusiness } = useBusiness()
  const { theme, toggleTheme }                         = useTheme()
  const navigate                                       = useNavigate()
  const [open, setOpen]                                = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const isLight = theme === 'light'

  return (
    <aside className={`w-60 shrink-0 h-screen sticky top-0 border-r flex flex-col py-6 px-3
                       transition-colors duration-300
                       ${isLight
                         ? 'bg-white border-gray-200'
                         : 'bg-ink-900 border-ink-600'}`}>

      {/* Logo */}
      <div className="px-3 mb-4">
        <span className="font-display text-2xl text-gold-400 tracking-tight">BillFlow</span>
        <p className={`text-xs mt-0.5 font-body ${isLight ? 'text-gray-400' : 'text-gray-500'}`}>
          Invoice Portal
        </p>
      </div>

      {/* Business Switcher */}
      <div className="px-3 mb-6 relative">
        <button
          onClick={() => setOpen(o => !o)}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors
                      ${isLight
                        ? 'bg-gray-50 border-gray-200 hover:border-gold-400/60'
                        : 'bg-ink-700 border-ink-600 hover:border-gold-400/40'}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {activeBusiness?.logo_url ? (
              <img src={`http://localhost${activeBusiness.logo_url}`} alt=""
                className="w-5 h-5 rounded object-contain" />
            ) : (
              <div className="w-5 h-5 rounded bg-gold-400/20 flex items-center justify-center
                              text-gold-400 text-xs font-bold">
                {activeBusiness?.name?.[0] ?? '?'}
              </div>
            )}
            <span className={`text-sm truncate font-medium ${isLight ? 'text-gray-700' : 'text-gray-200'}`}>
              {activeBusiness?.name ?? 'No business'}
            </span>
          </div>
          <span className={`text-xs ml-1 ${isLight ? 'text-gray-400' : 'text-gray-500'}`}>
            {open ? '▲' : '▼'}
          </span>
        </button>

        {/* Dropdown */}
        {open && (
          <div className={`absolute left-3 right-3 top-full mt-1 z-50 rounded-xl shadow-lg overflow-hidden border
                           ${isLight ? 'bg-white border-gray-200' : 'bg-ink-800 border-ink-600'}`}>
            {businesses.map(biz => (
              <button key={biz.id}
                onClick={() => { switchBusiness(biz); setOpen(false) }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-left text-sm transition-colors
                            ${activeBusiness?.id === biz.id
                              ? 'text-gold-400'
                              : isLight ? 'text-gray-600 hover:bg-gray-50' : 'text-gray-300 hover:bg-ink-700'}`}
              >
                {biz.logo_url ? (
                  <img src={`http://localhost${biz.logo_url}`} alt="" className="w-4 h-4 rounded object-contain" />
                ) : (
                  <div className="w-4 h-4 rounded bg-gold-400/20 flex items-center justify-center text-gold-400 text-xs font-bold">
                    {biz.name?.[0]}
                  </div>
                )}
                <span className="truncate">{biz.name}</span>
                {activeBusiness?.id === biz.id && <span className="ml-auto text-xs">✓</span>}
              </button>
            ))}
            <div className={`border-t ${isLight ? 'border-gray-100' : 'border-ink-600'}`}>
              <button
                onClick={() => { navigate('/businesses'); setOpen(false) }}
                className={`w-full px-3 py-2.5 text-left text-xs text-gold-400 transition-colors
                            ${isLight ? 'hover:bg-gray-50' : 'hover:bg-ink-700'}`}
              >
                + Add / Manage Businesses
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex flex-col gap-1 flex-1">
        {NAV.map(({ to, label, icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="text-lg leading-none">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Theme toggle */}
      <div className="px-3 mb-3">
        <button
          onClick={toggleTheme}
          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border
                      transition-all duration-200 text-sm font-medium
                      ${isLight
                        ? 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gold-400/50'
                        : 'bg-ink-700 border-ink-600 text-gray-400 hover:border-gold-400/40'}`}
        >
          <span>{isLight ? '☀️ Light Mode' : '🌙 Dark Mode'}</span>
          <div className={`w-10 h-5 rounded-full relative transition-colors duration-300
                           ${isLight ? 'bg-gold-400' : 'bg-ink-500'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300
                             ${isLight ? 'left-5' : 'left-0.5'}`} />
          </div>
        </button>
      </div>

      {/* User + logout */}
      <div className={`border-t pt-4 px-3 mt-1 ${isLight ? 'border-gray-200' : 'border-ink-600'}`}>
        <p className={`text-xs mb-0.5 truncate ${isLight ? 'text-gray-400' : 'text-gray-500'}`}>
          {user?.business_name}
        </p>
        <p className={`text-xs truncate mb-3 ${isLight ? 'text-gray-400' : 'text-gray-600'}`}>
          {user?.email}
        </p>
        <button onClick={handleLogout} className="btn-ghost w-full justify-center text-xs py-2">
          Sign Out
        </button>
      </div>
    </aside>
  )
}