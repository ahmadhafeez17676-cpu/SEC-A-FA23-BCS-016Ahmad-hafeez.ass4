import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase/client'
import { GlassCard } from '../components/GlassCard'
import {
  Users,
  UserCheck,
  ShieldCheck,
  Clock,
  ThumbsUp,
  ThumbsDown,
  FileText,
  AlertCircle,
  TrendingUp
} from 'lucide-react'

// Base default mock logs in case localStorage is unseeded
const DEFAULT_MOCK_AUDIT_LOGS = [
  { id: 'log-1', action: 'User Signup', details: 'Voter account registered for voter@electishield.com', created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 'log-2', action: 'Voter Registered', details: 'Registered voter for election Student Council Presidential Election', created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 'log-3', action: 'System Log', details: 'Supabase RLS enabled on all tables successfully', created_at: new Date(Date.now() - 86400000).toISOString() }
]

export const AdminDashboard = () => {
  const { isDemoMode } = useAuth()
  const [activeTab, setActiveTab] = useState('approvals') // 'approvals' | 'audit'
  const [profiles, setProfiles] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [loading, setLoading] = useState(true)

  // Metrics
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    pendingCreators: 0,
    totalLogs: 0
  })

  const loadData = async () => {
    setLoading(true)
    if (isDemoMode) {
      // Demo load
      // Load mock profiles
      let savedProfiles = localStorage.getItem('demo_profiles')
      if (!savedProfiles) {
        const initialProfiles = [
          { id: 'creator-pending-1', email: 'vanguard.creator@example.com', full_name: 'Vanguard Elections', role: 'creator', status: 'pending', created_at: new Date().toISOString() },
          { id: 'creator-pending-2', email: 'civic.voice@example.com', full_name: 'Civic Voices Organization', role: 'creator', status: 'pending', created_at: new Date().toISOString() },
          { id: 'creator-approved-1', email: 'creator@electishield.com', full_name: 'Global Elections Inc', role: 'creator', status: 'approved', created_at: new Date(Date.now() - 86400000).toISOString() },
          { id: 'voter-1', email: 'voter@electishield.com', full_name: 'John Doe', role: 'voter', status: 'approved', created_at: new Date().toISOString() },
          { id: 'admin-1', email: 'admin@electishield.com', full_name: 'System Admin', role: 'admin', status: 'approved', created_at: new Date().toISOString() }
        ]
        localStorage.setItem('demo_profiles', JSON.stringify(initialProfiles))
        savedProfiles = JSON.stringify(initialProfiles)
      }
      const profData = JSON.parse(savedProfiles)
      setProfiles(profData)

      // Load mock logs
      let savedLogs = localStorage.getItem('demo_audit_logs')
      if (!savedLogs) {
        localStorage.setItem('demo_audit_logs', JSON.stringify(DEFAULT_MOCK_AUDIT_LOGS))
        savedLogs = JSON.stringify(DEFAULT_MOCK_AUDIT_LOGS)
      }
      const logData = JSON.parse(savedLogs)
      setAuditLogs(logData)

      // Aggregate Stats
      const pending = profData.filter((p) => p.role === 'creator' && p.status === 'pending').length
      setMetrics({
        totalUsers: profData.length,
        pendingCreators: pending,
        totalLogs: logData.length
      })
      setLoading(false)
      return
    }

    // Real Supabase Fetching
    try {
      // Profiles
      const { data: profData, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
      if (profErr) throw profErr
      setProfiles(profData)

      // Audit Logs
      const { data: logData, error: logErr } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
      if (logErr) throw logErr
      setAuditLogs(logData)

      const pending = profData.filter((p) => p.role === 'creator' && p.status === 'pending').length
      setMetrics({
        totalUsers: profData.length,
        pendingCreators: pending,
        totalLogs: logData.length
      })
    } catch (err) {
      console.error('Error fetching admin details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isDemoMode])

  // Approve or Reject a creator profile
  const handleCreatorApproval = async (profileId, approveStatus) => {
    const updatedStatus = approveStatus ? 'approved' : 'rejected'
    
    if (isDemoMode) {
      const updatedProfiles = profiles.map((p) => {
        if (p.id === profileId) {
          return { ...p, status: updatedStatus }
        }
        return p
      })
      localStorage.setItem('demo_profiles', JSON.stringify(updatedProfiles))
      setProfiles(updatedProfiles)

      // Add audit log
      const newLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        action: 'Creator Status Updated',
        details: `Creator ID ${profileId} was ${updatedStatus.toUpperCase()} by Admin.`,
        created_at: new Date().toISOString()
      }
      const updatedLogs = [newLog, ...auditLogs]
      localStorage.setItem('demo_audit_logs', JSON.stringify(updatedLogs))
      setAuditLogs(updatedLogs)

      // Update counters
      const pending = updatedProfiles.filter((p) => p.role === 'creator' && p.status === 'pending').length
      setMetrics({
        totalUsers: updatedProfiles.length,
        pendingCreators: pending,
        totalLogs: updatedLogs.length
      })
      return
    }

    // Supabase DB Update
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: updatedStatus })
        .eq('id', profileId)

      if (error) throw error

      // Post Audit Log
      await supabase.from('audit_logs').insert({
        action: 'Creator Status Updated',
        details: `Creator ID ${profileId} status set to ${updatedStatus} by Admin.`
      })

      // Reload
      await loadData()
    } catch (err) {
      console.error('Failed to change creator approval status:', err)
    }
  }

  const pendingCreatorsList = profiles.filter((p) => p.role === 'creator' && p.status === 'pending')
  const approvedCreatorsList = profiles.filter((p) => p.role === 'creator' && p.status === 'approved')

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-sans">
              Admin Control Center
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Verify platform creators, inspect system audit reports, and audit data transparency.
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-500 rounded-2xl">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Registered Accounts</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {metrics.totalUsers}
              </p>
            </div>
          </GlassCard>

          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-amber-500/10 text-amber-500 rounded-2xl animate-pulse">
              <UserCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Pending Creators</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {metrics.pendingCreators}
              </p>
            </div>
          </GlassCard>

          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-purple-500/10 text-purple-500 rounded-2xl">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">System Audit Logs</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {metrics.totalLogs}
              </p>
            </div>
          </GlassCard>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 mb-8">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`pb-4 px-4 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'approvals'
                ? 'border-indigo-500 text-indigo-550 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-350'
            }`}
          >
            Creator Verification ({pendingCreatorsList.length})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-4 px-4 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'audit'
                ? 'border-indigo-500 text-indigo-550 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-350'
            }`}
          >
            Audit Trail Logs ({auditLogs.length})
          </button>
        </div>

        {/* Dynamic Content */}
        {loading ? (
          <div className="h-64 bg-white dark:bg-slate-900 animate-pulse rounded-3xl border border-slate-200 dark:border-slate-800" />
        ) : activeTab === 'approvals' ? (
          <div className="space-y-6">
            
            {/* Pending Approvals Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800/50">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">Awaiting Verification</h3>
                <p className="text-xs text-slate-400 mt-0.5">Creators listed below cannot publish ballots until approved.</p>
              </div>

              {pendingCreatorsList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 text-slate-450 border-b border-slate-100 dark:border-slate-850 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-4 px-6">Name / Company</th>
                        <th className="py-4 px-6">Email Address</th>
                        <th className="py-4 px-6">Created Date</th>
                        <th className="py-4 px-6 text-right">Verification Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingCreatorsList.map((creator) => (
                        <tr
                          key={creator.id}
                          className="border-b border-slate-100 dark:border-slate-850 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all"
                        >
                          <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                            {creator.full_name || 'N/A'}
                          </td>
                          <td className="py-4 px-6 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {creator.email}
                          </td>
                          <td className="py-4 px-6 text-slate-500 text-xs">
                            {new Date(creator.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleCreatorApproval(creator.id, true)}
                                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
                              >
                                <ThumbsUp className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                onClick={() => handleCreatorApproval(creator.id, false)}
                                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all"
                              >
                                <ThumbsDown className="h-3.5 w-3.5" /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-sm">
                  <ShieldCheck className="h-10 w-10 text-indigo-500 mx-auto mb-2" />
                  All creators are verified.
                </div>
              )}
            </div>

            {/* Approved Creators List */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800/50">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">Verified Creators</h3>
                <p className="text-xs text-slate-400 mt-0.5">Active organizers with current ballot creation permissions.</p>
              </div>

              {approvedCreatorsList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 text-slate-450 border-b border-slate-100 dark:border-slate-850 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-4 px-6">Name</th>
                        <th className="py-4 px-6">Email</th>
                        <th className="py-4 px-6">Access Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {approvedCreatorsList.map((creator) => (
                        <tr key={creator.id} className="border-b border-slate-100 dark:border-slate-850">
                          <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                            {creator.full_name}
                          </td>
                          <td className="py-4 px-6 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {creator.email}
                          </td>
                          <td className="py-4 px-6">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Approved
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-sm">No approved creators found.</div>
              )}
            </div>
          </div>
        ) : (
          /* Audit Logs View */
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800/50">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">System Audit Log</h3>
              <p className="text-xs text-slate-400 mt-0.5">Immutable record of logins, state updates, registrations, and votes.</p>
            </div>

            {auditLogs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 text-slate-450 border-b border-slate-100 dark:border-slate-850 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-4 px-6">Timestamp</th>
                      <th className="py-4 px-6">Action Event</th>
                      <th className="py-4 px-6">Description Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="border-b border-slate-100 dark:border-slate-850 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all">
                        <td className="py-4 px-6 text-slate-400 text-xs font-mono">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2 py-1 bg-indigo-500/10 text-indigo-650 dark:text-indigo-400 font-bold text-xs rounded-lg border border-indigo-500/10">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-slate-650 dark:text-slate-350 text-xs leading-relaxed">
                          {log.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-sm">No activity logs recorded yet.</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
export default AdminDashboard
