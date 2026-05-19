import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase/client'
import { GlassCard } from '../components/GlassCard'
import { CountdownTimer } from '../components/CountdownTimer'
import {
  Plus,
  Lock,
  Unlock,
  Users,
  Calendar,
  AlertCircle,
  X,
  Trash2,
  ListPlus,
  CheckCircle2,
  Loader2
} from 'lucide-react'

// Beautiful avatar choices for demo candidate pictures
const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200'
]

export const CreatorDashboard = () => {
  const { user, isDemoMode } = useAuth()
  const [elections, setElections] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form Fields
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [maxVoters, setMaxVoters] = useState('100')
  const [candidates, setCandidates] = useState([
    { name: '', party: '', bio: '', photo_url: PRESET_AVATARS[0] },
    { name: '', party: '', bio: '', photo_url: PRESET_AVATARS[1] }
  ])

  const [formError, setFormError] = useState('')

  const loadData = async () => {
    setLoading(true)
    if (isDemoMode) {
      const saved = localStorage.getItem('demo_elections') || JSON.stringify([])
      const data = JSON.parse(saved)
      // Filter elections created by this user
      setElections(data.filter((e) => e.creator_id === user.id))
      setLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('elections')
        .select('*')
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setElections(data)
    } catch (err) {
      console.error('Failed to load elections:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [isDemoMode])

  // Manage candidate inputs
  const handleCandidateChange = (index, field, value) => {
    const newCandidates = [...candidates]
    newCandidates[index][field] = value
    setCandidates(newCandidates)
  }

  const addCandidateRow = () => {
    const nextAvatarIdx = candidates.length % PRESET_AVATARS.length
    setCandidates([
      ...candidates,
      { name: '', party: '', bio: '', photo_url: PRESET_AVATARS[nextAvatarIdx] }
    ])
  }

  const removeCandidateRow = (index) => {
    if (candidates.length <= 2) {
      setFormError('An election requires at least 2 candidates to be valid.')
      return
    }
    const newCandidates = candidates.filter((_, idx) => idx !== index)
    setCandidates(newCandidates)
  }

  // Handle Form Submission
  const handleCreateElection = async (e) => {
    e.preventDefault()
    setFormError('')

    // Date Validations
    const start = new Date(startTime)
    const end = new Date(endTime)
    if (start >= end) {
      setFormError('End time must be after start time.')
      return
    }

    // Candidate Validations
    const emptyNames = candidates.some((c) => !c.name.trim())
    if (emptyNames) {
      setFormError('Please provide a name for all candidates.')
      return
    }

    setSubmitting(true)

    if (isDemoMode) {
      // Local Storage creation
      const newElectionId = 'elec-' + Math.random().toString(36).substr(2, 9)
      const newElection = {
        id: newElectionId,
        title,
        description,
        creator_id: user.id,
        creator_name: user.full_name || 'System Organizer',
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
        max_voters: parseInt(maxVoters),
        is_locked: false,
        created_at: new Date().toISOString()
      }

      // Add Candidates
      const demoCandidates = localStorage.getItem('demo_candidates')
        ? JSON.parse(localStorage.getItem('demo_candidates'))
        : []
      const newCandidates = candidates.map((c) => ({
        id: 'cand-' + Math.random().toString(36).substr(2, 9),
        election_id: newElectionId,
        name: c.name,
        party_affiliation: c.party,
        bio: c.bio,
        photo_url: c.photo_url
      }))

      localStorage.setItem('demo_candidates', JSON.stringify([...demoCandidates, ...newCandidates]))

      // Add Election
      const demoElections = JSON.parse(localStorage.getItem('demo_elections') || '[]')
      const updatedElections = [newElection, ...demoElections]
      localStorage.setItem('demo_elections', JSON.stringify(updatedElections))

      // Add Admin audit log
      const logs = JSON.parse(localStorage.getItem('demo_audit_logs') || '[]')
      const newLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        action: 'Election Created',
        details: `Election "${title}" was created by ${user.full_name}.`,
        created_at: new Date().toISOString()
      }
      localStorage.setItem('demo_audit_logs', JSON.stringify([newLog, ...logs]))

      // Clear Form & Close
      resetForm()
      await loadData()
      setSubmitting(false)
      return
    }

    // Real Supabase Insert
    try {
      // 1. Insert Election
      const { data: electionResult, error: elecError } = await supabase
        .from('elections')
        .insert({
          title,
          description,
          creator_id: user.id,
          start_time: new Date(startTime).toISOString(),
          end_time: new Date(endTime).toISOString(),
          max_voters: parseInt(maxVoters)
        })
        .select()
        .single()

      if (elecError) throw elecError

      // 2. Insert Candidates
      const candidatesPayload = candidates.map((c) => ({
        election_id: electionResult.id,
        name: c.name,
        party_affiliation: c.party,
        bio: c.bio,
        photo_url: c.photo_url
      }))

      const { error: candError } = await supabase.from('candidates').insert(candidatesPayload)
      if (candError) throw candError

      // 3. Post Audit Log
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: 'Election Created',
        details: `Election "${title}" with ${candidates.length} candidates was created successfully.`
      })

      resetForm()
      await loadData()
    } catch (err) {
      console.error('Database election creation failed:', err)
      setFormError(err.message || 'Failed to create election. Check database constraints.')
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setStartTime('')
    setEndTime('')
    setMaxVoters('100')
    setCandidates([
      { name: '', party: '', bio: '', photo_url: PRESET_AVATARS[0] },
      { name: '', party: '', bio: '', photo_url: PRESET_AVATARS[1] }
    ])
    setFormError('')
    setShowModal(false)
  }

  // Toggle manual lock
  const handleLockToggle = async (electionId, currentLockState) => {
    const nextState = !currentLockState
    if (isDemoMode) {
      const saved = JSON.parse(localStorage.getItem('demo_elections') || '[]')
      const updated = saved.map((e) => {
        if (e.id === electionId) return { ...e, is_locked: nextState }
        return e
      })
      localStorage.setItem('demo_elections', JSON.stringify(updated))
      
      const logs = JSON.parse(localStorage.getItem('demo_audit_logs') || '[]')
      const newLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        action: nextState ? 'Election Locked' : 'Election Unlocked',
        details: `Election ID ${electionId} manual lock changed to ${nextState.toString().toUpperCase()}`,
        created_at: new Date().toISOString()
      }
      localStorage.setItem('demo_audit_logs', JSON.stringify([newLog, ...logs]))
      
      await loadData()
      return
    }

    try {
      const { error } = await supabase
        .from('elections')
        .update({ is_locked: nextState })
        .eq('id', electionId)

      if (error) throw error
      await supabase.from('audit_logs').insert({
        user_id: user.id,
        action: nextState ? 'Election Locked' : 'Election Unlocked',
        details: `Election ID ${electionId} lock updated to ${nextState}`
      })
      await loadData()
    } catch (err) {
      console.error('Failed to change lock state:', err)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        
        {/* Title bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-sans">
              Election Creator Console
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Build and manage ballots, add candidates, and publish live interactive vote reports.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all self-start md:self-auto"
          >
            <Plus className="h-5 w-5" /> Launch New Election
          </button>
        </div>

        {/* Elections List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-60 bg-white dark:bg-slate-900 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : elections.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {elections.map((election) => (
              <GlassCard key={election.id} className="flex flex-col h-full">
                <div className="mb-4 flex items-center justify-between">
                  <CountdownTimer startTime={election.start_time} endTime={election.end_time} />
                  <button
                    onClick={() => handleLockToggle(election.id, election.is_locked)}
                    className={`p-1.5 rounded-lg border transition-all ${
                      election.is_locked
                        ? 'bg-rose-50 border-rose-200 text-rose-500 dark:bg-rose-950/20 dark:border-rose-900/30'
                        : 'bg-slate-50 border-slate-200 text-slate-450 dark:bg-slate-950 dark:border-slate-800'
                    }`}
                    title={election.is_locked ? 'Unlock Registration' : 'Lock Registration'}
                  >
                    {election.is_locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                  </button>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                  {election.title}
                </h3>

                <p className="text-slate-550 dark:text-slate-400 text-sm mt-3 flex-1 line-clamp-3 leading-relaxed">
                  {election.description || 'No description provided.'}
                </p>

                <div className="border-t border-slate-200/50 dark:border-slate-800/40 pt-4 mt-4 flex items-center justify-between gap-4">
                  <div className="text-xs">
                    <p className="text-slate-400 uppercase font-bold">Quota Max</p>
                    <p className="text-slate-700 dark:text-slate-300 font-mono font-bold">
                      {election.max_voters} voters
                    </p>
                  </div>

                  <Link
                    to={`/election/${election.id}`}
                    className="px-4 py-2 text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-650 dark:text-indigo-400 rounded-xl hover:bg-indigo-500 hover:text-white shadow-sm transition-all"
                  >
                    Control Panel
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 text-center max-w-xl mx-auto shadow-sm">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-2xl mb-4">
              <Calendar className="h-10 w-10 text-indigo-500 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Active Ballots</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm px-6 mb-6">
              You haven't launched any elections yet. Click the button above to set up your first online ballot!
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md"
            >
              Launch Ballot
            </button>
          </div>
        )}

        {/* Create Election Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/40 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden my-8">
              
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800/50">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Build Online Ballot</h3>
                <button
                  onClick={resetForm}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleCreateElection} className="p-6 overflow-y-auto max-h-[70vh] space-y-6">
                {formError && (
                  <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="h-4.5 w-4.5" /> {formError}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Election Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. 2026 Student Body President Election"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-sm font-semibold transition-all"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Ballot Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe the context or constitutional guidelines of the vote..."
                      rows={3}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Start Time
                      </label>
                      <input
                        type="datetime-local"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        End Time
                      </label>
                      <input
                        type="datetime-local"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium transition-all"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Max Voters Limit
                      </label>
                      <div className="relative">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="number"
                          value={maxVoters}
                          onChange={(e) => setMaxVoters(e.target.value)}
                          min="2"
                          placeholder="100"
                          className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium transition-all"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Candidate Builder Section */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-md">Register Candidates</h4>
                      <p className="text-[11px] text-slate-400">At least 2 profiles must compete in the ballot.</p>
                    </div>
                    <button
                      type="button"
                      onClick={addCandidateRow}
                      className="px-3 py-1.5 bg-indigo-550/10 hover:bg-indigo-550/20 text-indigo-550 dark:text-indigo-400 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    >
                      <ListPlus className="h-4 w-4" /> Add Slot
                    </button>
                  </div>

                  <div className="space-y-4">
                    {candidates.map((cand, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/40 relative"
                      >
                        <button
                          type="button"
                          onClick={() => removeCandidateRow(idx)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-rose-500 transition-colors"
                          title="Delete Candidate Slot"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                              Candidate #{idx + 1} Name
                            </label>
                            <input
                              type="text"
                              value={cand.name}
                              onChange={(e) => handleCandidateChange(idx, 'name', e.target.value)}
                              placeholder="Full legal or campaign name"
                              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                              Party / Coalition
                            </label>
                            <input
                              type="text"
                              value={cand.party}
                              onChange={(e) => handleCandidateChange(idx, 'party', e.target.value)}
                              placeholder="e.g. Democratic Alliance, Independent"
                              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                          <div className="md:col-span-2">
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                              Biography Statement
                            </label>
                            <input
                              type="text"
                              value={cand.bio}
                              onChange={(e) => handleCandidateChange(idx, 'bio', e.target.value)}
                              placeholder="Brief slogan or 1-sentence bio description..."
                              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                              Photo URL
                            </label>
                            <input
                              type="text"
                              value={cand.photo_url}
                              onChange={(e) => handleCandidateChange(idx, 'photo_url', e.target.value)}
                              placeholder="Direct link to image asset"
                              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-xs font-bold text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/10 flex items-center gap-1.5 transition-all"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Publishing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Deploy Ballot
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export default CreatorDashboard
