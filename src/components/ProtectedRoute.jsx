import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ShieldAlert, Loader2 } from 'lucide-react'

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mx-auto" />
          <p className="mt-4 text-slate-500 dark:text-slate-400 font-medium">Checking authorization...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && (!profile || !allowedRoles.includes(profile.role))) {
    return <Navigate to="/" replace />
  }

  // Handle special case: Creator is pending approval
  if (profile?.role === 'creator' && profile?.status === 'pending') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/40 rounded-3xl p-8 shadow-xl text-center">
          <div className="mx-auto w-16 h-16 bg-amber-100 dark:bg-amber-950/40 rounded-2xl flex items-center justify-center mb-6">
            <ShieldAlert className="h-8 w-8 text-amber-500" />
          </div>
          <h2 className="text-2xl font-bold font-sans tracking-tight mb-2 text-slate-900 dark:text-white">
            Approval Pending
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            Welcome to ElectiShield! Your application to become an **Election Creator** is currently undergoing administrative review. 
          </p>
          <div className="text-sm bg-slate-100 dark:bg-slate-850 p-4 rounded-xl text-slate-500 mb-6">
            Status: <span className="font-semibold text-amber-500">PENDING</span>
          </div>
          <p className="text-xs text-slate-400">
            Once approved, you will have access to build custom ballots, add candidates, and publish live polls.
          </p>
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
