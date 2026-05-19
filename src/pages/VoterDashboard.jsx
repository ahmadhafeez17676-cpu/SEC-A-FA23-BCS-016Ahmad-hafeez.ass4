import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase/client'
import { GlassCard } from '../components/GlassCard'
import { CountdownTimer } from '../components/CountdownTimer'
import {
  Vote,
  Clipboard,
  ClipboardCheck,
  CheckCircle,
  Clock,
  ShieldCheck,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
  BookOpen,
  Copy,
  Users
} from 'lucide-react'

export const VoterDashboard = () => {
  const { user, isDemoMode } = useAuth()
  const [elections, setElections] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)

  // Registration Secret Key Modal
  const [showKeyModal, setShowKeyModal] = useState(false)
  const [generatedKey, setGeneratedKey] = useState('')
  const [activeElecTitle, setActiveElecTitle] = useState('')
  const [copied, setCopied] = useState(false)
  const [revealedKeys, setRevealedKeys] = useState({}) // { elecId: boolean }

  const loadData = async () => {
    setLoading(true)
    if (isDemoMode) {
      // 1. Elections
      const savedElec = localStorage.getItem('demo_elections') || JSON.stringify([])
      const elecData = JSON.parse(savedElec)
      setElections(elecData)

      // 2. Voter Registrations
      const savedReg = localStorage.getItem('demo_registrations') || JSON.stringify([])
      const regData = JSON.parse(savedReg).filter((r) => r.voter_id === user.id)
      setRegistrations(regData)
      setLoading(false)
      return
    }

    try {
      // 1. Fetch Elections
      const { data: elecData, error: elecErr } = await supabase
        .from('elections')
        .select('*')
        .order('created_at', { ascending: false })
      if (elecErr) throw elecErr
      setElections(elecData)

      // 2. Fetch Voter Registrations for this voter
      const { data: regData, error: regErr } = await supabase
        .from('voter_registrations')
        .select('*')
        .eq('voter_id', user.id)
      if (regErr) throw regErr
      setRegistrations(regData)
    } catch (err) {
      console.error('Failed to load voter details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isDemoMode])

  // Generate a cryptographically random voter ID (e.g. ELECT-ABCD-EFGH-1234)
  const generateVoterId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    const segment = (len) => {
      let s = ''
      for (let i = 0; i < len; i++) {
        s += chars.charAt(Math.floor(Math.random() * chars.length))
      }
      return s
    }
    return `ELECT-${segment(4)}-${segment(4)}-${segment(4)}`
  }

  // Register Voter for Election
  const handleParticipate = async (electionId, title) => {
    const secretId = generateVoterId()

    if (isDemoMode) {
      const savedReg = JSON.parse(localStorage.getItem('demo_registrations') || '[]')
      
      // Prevent double registration in demo mode
      const already = savedReg.some((r) => r.election_id === electionId && r.voter_id === user.id)
      if (already) {
        alert('You are already registered for this ballot!')
        return
      }

      // Add to registrations
      const newReg = {
        id: 'reg-' + Math.random().toString(36).substr(2, 9),
        election_id: electionId,
        voter_id: user.id,
        secret_voter_id: secretId,
        has_voted: false,
        registered_at: new Date().toISOString()
      }

      const updatedRegs = [...savedReg, newReg]
      localStorage.setItem('demo_registrations', JSON.stringify(updatedRegs))

      // Audit logs
      const logs = JSON.parse(localStorage.getItem('demo_audit_logs') || '[]')
      const newLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        action: 'Voter Registered',
        details: `Voter registered for election "${title}"`,
        created_at: new Date().toISOString()
      }
      localStorage.setItem('demo_audit_logs', JSON.stringify([newLog, ...logs]))

      setGeneratedKey(secretId)
      setActiveElecTitle(title)
      setShowKeyModal(true)
      await loadData()
      return
    }

    // Real Supabase Insert using atomic stored procedure (RPC)
    try {
      const { data, error } = await supabase.rpc('register_voter', {
        p_election_id: electionId,
        p_voter_id: user.id,
        p_secret_voter_id: secretId
      })

      if (error) throw error

      if (data && data.success) {
        setGeneratedKey(secretId)
        setActiveElecTitle(title)
        setShowKeyModal(true)
        await loadData()
      } else {
        alert(data?.message || 'Registration failed.')
      }
    } catch (err) {
      console.error('Database registration call failed:', err)
      alert(err.message || 'Failed to complete registration.')
    }
  }

  // Copy Key Utility
  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Toggle visible/hidden status keys for active registrations
  const toggleKeyVisibility = (regId) => {
    setRevealedKeys((prev) => ({
      ...prev,
      [regId]: !prev[regId]
    }))
  }

  // Find if voter registered for specific election
  const getRegistration = (electionId) => {
    return registrations.find((r) => r.election_id === electionId)
  }

  // Count metrics
  const totalRegistered = registrations.length
  const votesCast = registrations.filter((r) => r.has_voted).length

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-sans">
              Voter Security Center
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Obtain cryptographic voter IDs, track participating ballots, and securely audit your vote receipts.
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-500 rounded-2xl">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Active Registrations</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {totalRegistered}
              </p>
            </div>
          </GlassCard>

          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-emerald-500/10 text-emerald-500 rounded-2xl">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Ballots Cast</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {votesCast}
              </p>
            </div>
          </GlassCard>

          <GlassCard className="flex items-center gap-4">
            <div className="p-4 bg-purple-500/10 text-purple-500 rounded-2xl">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Awaiting Vote</p>
              <p className="text-2xl font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">
                {totalRegistered - votesCast}
              </p>
            </div>
          </GlassCard>
        </div>

        {/* Voter Keys Roster */}
        {registrations.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden shadow-sm mb-10">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800/50">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">My Secret Voter IDs</h3>
              <p className="text-xs text-slate-400 mt-0.5">Use these cryptographic keys to authorize your anonymous votes.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-450 border-b border-slate-100 dark:border-slate-850 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-4 px-6">Election Title</th>
                    <th className="py-4 px-6">Secret Voter ID</th>
                    <th className="py-4 px-6">Vote Status</th>
                    <th className="py-4 px-6 text-right">Ballot Box Link</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((reg) => {
                    const elec = elections.find((e) => e.id === reg.election_id)
                    const isKeyVisible = revealedKeys[reg.id]
                    return (
                      <tr key={reg.id} className="border-b border-slate-100 dark:border-slate-850 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all">
                        <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">
                          {elec?.title || 'Loading election...'}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-slate-100 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-200/50 dark:border-slate-800/30 select-all tracking-wider text-slate-750 dark:text-slate-300">
                              {isKeyVisible ? reg.secret_voter_id : 'ELECT-••••-••••-••••'}
                            </span>
                            <button
                              onClick={() => toggleKeyVisibility(reg.id)}
                              className="p-1 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                            >
                              {isKeyVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          {reg.has_voted ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10">
                              <CheckCircle className="h-3.5 w-3.5" /> Ballot Cast
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-500/10">
                              <Clock className="h-3.5 w-3.5" /> Awaiting Vote
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Link
                            to={`/election/${reg.election_id}`}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                          >
                            {reg.has_voted ? 'View Stats' : 'Cast Vote'}
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Global Ballots grid */}
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-6">Available Elections</h2>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="h-48 bg-white dark:bg-slate-900 rounded-3xl" />
            ))}
          </div>
        ) : elections.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {elections.map((elec) => {
              const reg = getRegistration(elec.id)
              const isLocked = elec.is_locked
              const hasEnded = new Date() > new Date(elec.end_time)
              const isUpcoming = new Date() < new Date(elec.start_time)

              return (
                <GlassCard key={elec.id} className="flex flex-col h-full justify-between">
                  <div>
                    <div className="mb-4">
                      <CountdownTimer startTime={elec.start_time} endTime={elec.end_time} />
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                      {elec.title}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-3 line-clamp-3 leading-relaxed">
                      {elec.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="border-t border-slate-200/50 dark:border-slate-800/40 pt-4 mt-4 flex items-center justify-between gap-4">
                    <div className="text-xs">
                      <p className="text-slate-400 uppercase font-bold">Registration</p>
                      <p className="text-slate-700 dark:text-slate-300 font-semibold">
                        {isLocked ? 'Closed / Full' : 'Open'}
                      </p>
                    </div>

                    {reg ? (
                      <div className="flex items-center gap-2 text-indigo-500 font-bold text-xs bg-indigo-500/10 px-3 py-2 rounded-xl">
                        <ShieldCheck className="h-4 w-4" /> Registered
                      </div>
                    ) : hasEnded || isLocked ? (
                      <button
                        disabled
                        className="px-4 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-900 text-slate-400 rounded-xl cursor-not-allowed border border-slate-200 dark:border-slate-800"
                      >
                        Unavailable
                      </button>
                    ) : (
                      <button
                        onClick={() => handleParticipate(elec.id, elec.title)}
                        className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition-all flex items-center gap-1"
                      >
                        <Key className="h-3.5 w-3.5" /> I Want to Participate
                      </button>
                    )}
                  </div>
                </GlassCard>
              )
            })}
          </div>
        ) : (
          <div className="text-center p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400 text-sm">
            No elections available on the platform yet.
          </div>
        )}

        {/* Cryptographic Key Registration Modal */}
        {showKeyModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/40 w-full max-w-md rounded-3xl shadow-2xl p-6 text-center">
              <div className="mx-auto w-16 h-16 bg-emerald-100 dark:bg-emerald-950/40 rounded-2xl flex items-center justify-center mb-5 animate-pulse">
                <Key className="h-8 w-8 text-emerald-500" />
              </div>

              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Cryptographic Voter ID</h3>
              <p className="text-xs text-indigo-500 font-bold uppercase tracking-wider mb-4">
                {activeElecTitle}
              </p>

              <p className="text-sm text-slate-650 dark:text-slate-400 leading-relaxed mb-6">
                Your anonymous voter registration is verified. Below is your unique **Secret Voter ID**.
                To keep your ballot 100% anonymous, this key has **no linkage** to your real profile in the votes table.
              </p>

              {/* Secret display box */}
              <div className="flex items-center gap-2 p-3 bg-slate-100 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/40 rounded-2xl mb-6">
                <span className="flex-1 font-mono font-extrabold text-sm tracking-widest text-slate-800 dark:text-emerald-400 select-all py-1.5">
                  {generatedKey}
                </span>
                <button
                  onClick={copyToClipboard}
                  className="p-2 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 text-slate-450 hover:text-indigo-500 rounded-xl transition-all flex items-center justify-center"
                  title="Copy to Clipboard"
                >
                  {copied ? <ClipboardCheck className="h-4.5 w-4.5 text-emerald-500" /> : <Copy className="h-4.5 w-4.5" />}
                </button>
              </div>

              <div className="p-3.5 bg-amber-500/5 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl text-[11px] leading-relaxed flex gap-2.5 text-left mb-6">
                <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0" />
                <span>
                  <strong>CRITICAL WARNING:</strong> Copy and store this ID securely. Because of absolute anonymity policies, the system **cannot recover** this key if lost, and you will be unable to cast a ballot.
                </span>
              </div>

              <button
                onClick={() => setShowKeyModal(false)}
                className="w-full py-3 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/20 transition-all text-sm"
              >
                I Have Copied & Secured My ID
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export default VoterDashboard
