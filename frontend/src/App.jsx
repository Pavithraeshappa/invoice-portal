// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider }     from './context/AuthContext'
import { BusinessProvider } from './context/BusinessContext'
import { ThemeProvider }    from './context/ThemeContext'
import ProtectedRoute       from './components/ProtectedRoute'

import Login         from './pages/Login'
import Register      from './pages/Register'
import Dashboard     from './pages/Dashboard'
import Clients       from './pages/Clients'
import Invoices      from './pages/Invoices'
import CreateInvoice from './pages/CreateInvoice'
import InvoiceDetail from './pages/InvoiceDetail'
import Settings      from './pages/Settings'
import Businesses    from './pages/Businesses'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BusinessProvider>
          <BrowserRouter>
            <Routes>
              {/* Public */}
              <Route path="/login"    element={<Login />}    />
              <Route path="/register" element={<Register />} />

              {/* Protected */}
              <Route path="/dashboard" element={
                <ProtectedRoute><Dashboard /></ProtectedRoute>
              } />
              <Route path="/clients" element={
                <ProtectedRoute><Clients /></ProtectedRoute>
              } />
              <Route path="/invoices" element={
                <ProtectedRoute><Invoices /></ProtectedRoute>
              } />
              <Route path="/invoices/new" element={
                <ProtectedRoute><CreateInvoice /></ProtectedRoute>
              } />
              <Route path="/invoices/:id" element={
                <ProtectedRoute><InvoiceDetail /></ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute><Settings /></ProtectedRoute>
              } />
              <Route path="/businesses" element={
                <ProtectedRoute><Businesses /></ProtectedRoute>
              } />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </BusinessProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}