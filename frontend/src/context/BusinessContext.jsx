// src/context/BusinessContext.jsx
import { createContext, useContext, useState, useEffect } from 'react'
import { businessesAPI } from '../services/api'
import { useAuth } from './AuthContext'

const BusinessContext = createContext(null)

export function BusinessProvider({ children }) {
  const { user }                                       = useAuth()
  const [businesses,      setBusinesses]      = useState([])
  const [activeBusiness,  setActiveBusiness]  = useState(null)
  const [loadingBusiness, setLoadingBusiness] = useState(true)

  const fetchBusinesses = async () => {
    if (!user) { setLoadingBusiness(false); return }
    try {
      const res  = await businessesAPI.getAll()
      const list = res.data.businesses ?? []
      setBusinesses(list)

      const savedId = localStorage.getItem('active_business_id')
      const found   = list.find(b => b.id === parseInt(savedId))
      setActiveBusiness(found ?? list[0] ?? null)
    } catch {
      setBusinesses([])
    } finally {
      setLoadingBusiness(false)
    }
  }

  useEffect(() => { fetchBusinesses() }, [user])

  const switchBusiness = (business) => {
    setActiveBusiness(business)
    localStorage.setItem('active_business_id', business.id)
  }

  const addBusiness = (business) => {
    setBusinesses(prev => [...prev, business])
    if (!activeBusiness) {
      setActiveBusiness(business)
      localStorage.setItem('active_business_id', business.id)
    }
  }

  const updateBusiness = (updated) => {
    setBusinesses(prev => prev.map(b => b.id === updated.id ? updated : b))
    if (activeBusiness?.id === updated.id) setActiveBusiness(updated)
  }

  const removeBusiness = (id) => {
    const remaining = businesses.filter(b => b.id !== id)
    setBusinesses(remaining)
    if (activeBusiness?.id === id) {
      const next = remaining[0] ?? null
      setActiveBusiness(next)
      if (next) localStorage.setItem('active_business_id', next.id)
      else localStorage.removeItem('active_business_id')
    }
  }

  return (
    <BusinessContext.Provider value={{
      businesses, activeBusiness, loadingBusiness,
      switchBusiness, addBusiness, updateBusiness,
      removeBusiness, fetchBusinesses,
    }}>
      {children}
    </BusinessContext.Provider>
  )
}

export const useBusiness = () => useContext(BusinessContext)