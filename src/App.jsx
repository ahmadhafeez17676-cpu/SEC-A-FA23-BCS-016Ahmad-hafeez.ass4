import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import AdminDashboard from './pages/AdminDashboard'
import CreatorDashboard from './pages/CreatorDashboard'
import VoterDashboard from './pages/VoterDashboard'
import ElectionDetails from './pages/ElectionDetails'

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-250 flex flex-col">
            <Navbar />
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                
                {/* Role-Based Protected Consoles */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/creator"
                  element={
                    <ProtectedRoute allowedRoles={['creator']}>
                      <CreatorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/voter"
                  element={
                    <ProtectedRoute allowedRoles={['voter']}>
                      <VoterDashboard />
                    </ProtectedRoute>
                  }
                />
                
                {/* Secure Voting & Results Panel */}
                <Route
                  path="/election/:id"
                  element={
                    <ProtectedRoute>
                      <ElectionDetails />
                    </ProtectedRoute>
                  }
                />
                
                {/* Global Fallback Redirect */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
