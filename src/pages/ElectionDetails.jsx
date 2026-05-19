import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase/client'
import { CountdownTimer } from '../components/CountdownTimer'
import { ResultsChart } from '../components/ResultsChart'
import { Captcha } from '../components/Captcha'
import { GlassCard } from '../components/GlassCard'
import {
  Vote,
  ShieldCheck,
  CheckCircle,
  Clock,
  Key,
  Users,
  AlertTriangle,
  Award,
  Loader2,
  ChevronLeft,
  Lock,
  Unlock,
  AlertCircle
} from 'lucide-react'

export const ElectionDetails = () => {
  const { id } = useParams()
  const { user, profile, isDemoMode } = useAuth()
  const navigate = useNavigate()

  const [election, setElection] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [registration, setRegistration] = useState(null)
  const [resultsData, setResultsData] = useState([])
  const [loading, setLoading] = useState(true)

  // Voting states
  const [selectedCandidate, setSelectedCandidate] = useState(null)
  const [secretVoterId, setSecretVoterId] = useState('')
  const [isCaptchaVerified, setIsCaptchaVerified] = useState(false)
  const [votingProgress, setVotingProgress] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' }) // 'success' | 'error'

  const loadData = async () => {
    setLoading(true)
    setMessage({ text: '', type: '' })
    
    if (isDemoMode) {
      // Demo Fetch
      const savedElec = JSON.parse(localStorage.getItem('demo_elections') || '[]')
      const elec = savedElec.find((e) => e.id === id)
      
      if (!elec) {
        setLoading(false)
        return
      }
      setElection(elec)

      // Fetch Candidates
      const savedCand = JSON.parse(localStorage.getItem('demo_candidates') || '[]')
      const cands = savedCand.filter((c) => c.election_id === id)
      setCandidates(cands)

      // Fetch Registration
      const savedRegs = JSON.parse(localStorage.getItem('demo_registrations') || '[]')
      const reg = savedRegs.find((r) => r.election_id === id && r.voter_id === user?.id)
      setRegistration(reg)

      // Fetch Votes & Format for chart
      const savedVotes = JSON.parse(localStorage.getItem('demo_votes') || '[]')
      const votesForElec = savedVotes.filter((v) => v.election_id === id)
      
      const chartFormat = cands.map((c) => ({
        name: c.name,
        party: c.party_affiliation,
        votes: votesForElec.filter((v) => v.candidate_id === c.id).length
      }))
      setResultsData(chartFormat)
      setLoading(false)
      return
    }

    // Real Supabase DB Loading
    try {
      // 1. Fetch Election
      const { data: elec, error: elecErr } = await supabase
        .from('elections')
        .select(`
          *,
          profiles ( full_name )
        `)
        .eq('id', id)
        .single()
      if (elecErr) throw elecErr

      setElection({
        ...elec,
        creator_name: elec.profiles?.full_name || 'System Organizer'
      })

      // 2. Fetch Candidates
      const { data: cands, error: candErr } = await supabase
        .from('candidates')
        .select('*')
        .eq('election_id', id)
      if (candErr) throw candErr
      setCandidates(cands)

      // 3. Fetch Registration for this Voter
      if (user) {
        const { data: reg, error: regErr } = await supabase
          .from('voter_registrations')
          .select('*')
          .eq('election_id', id)
          .eq('voter_id', user.id)
          .maybeSingle()
        if (!regErr) setRegistration(reg)
      }

      // 4. Fetch Votes for ResultsChart (Aggregate)
      const { data: rawVotes, error: voteErr } = await supabase
        .from('votes')
        .select('candidate_id')
        .eq('election_id', id)
      if (voteErr) throw voteErr

      const chartFormat = cands.map((c) => ({
        name: c.name,
        party: c.party_affiliation,
        votes: rawVotes.filter((v) => v.candidate_id === c.id).length
      }))
      setResultsData(chartFormat)
    } catch (err) {
      console.error('Failed to load election details:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id, user, isDemoMode])

  // Submit Ballots Operation
  const handleCastVote = async (e) => {
    e.preventDefault()
    if (!selectedCandidate) {
      setMessage({ text: 'Please select a candidate.', type: 'error' })
      return
    }
    if (!secretVoterId.trim()) {
      setMessage({ text: 'Please enter your unique Secret Voter ID.', type: 'error' })
      return
    }
    if (!isCaptchaVerified) {
      setMessage({ text: 'Please complete the safety challenge CAPTCHA first.', type: 'error' })
      return
    }

    setVotingProgress(true)
    setMessage({ text: '', type: '' })

    if (isDemoMode) {
      // Demo logic
      const savedRegs = JSON.parse(localStorage.getItem('demo_registrations') || '[]')
      const activeRegIdx = savedRegs.findIndex(
        (r) => r.election_id === id && r.secret_voter_id === secretVoterId.trim()
      )

      if (activeRegIdx === -1) {
        setMessage({ text: 'Invalid Secret Voter ID for this election.', type: 'error' })
        setVotingProgress(false)
        return
      }

      if (savedRegs[activeRegIdx].has_voted) {
        setMessage({ text: 'This Voter ID has already cast a ballot.', type: 'error' })
        setVotingProgress(false)
        return
      }

      // 1. Mark Registration as voted
      savedRegs[activeRegIdx].has_voted = true
      localStorage.setItem('demo_registrations', JSON.stringify(savedRegs))

      // 2. Insert Anonymous Vote
      const savedVotes = JSON.parse(localStorage.getItem('demo_votes') || '[]')
      const newVote = {
        id: 'vote-' + Math.random().toString(36).substr(2, 9),
        election_id: id,
        candidate_id: selectedCandidate,
        created_at: new Date().toISOString()
      }
      localStorage.setItem('demo_votes', JSON.stringify([...savedVotes, newVote]))

      // 3. Add to Audit logs
      const logs = JSON.parse(localStorage.getItem('demo_audit_logs') || '[]')
      const newLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        action: 'Anonymous Vote Cast',
        details: `An anonymous ballot was recorded for election ID ${id}`,
        created_at: new Date().toISOString()
      }
      localStorage.setItem('demo_audit_logs', JSON.stringify([newLog, ...logs]))

      setMessage({ text: 'Ballot successfully cast! Thank you for voting.', type: 'success' })
      setSelectedCandidate(null)
      setSecretVoterId('')
      setIsCaptchaVerified(false)
      setVotingProgress(false)
      await loadData()
      return
    }

    // Real Supabase RPC transaction execution
    try {
      const { data, error } = await supabase.rpc('cast_anonymous_vote', {
        p_election_id: id,
        p_candidate_id: selectedCandidate,
        p_secret_voter_id: secretVoterId.trim()
      })

      if (error) throw error

      if (data && data.success) {
        setMessage({ text: data.message, type: 'success' })
        setSelectedCandidate(null)
        setSecretVoterId('')
        setIsCaptchaVerified(false)
        await loadData()
      } else {
        setMessage({ text: data?.message || 'Failed to submit ballot.', type: 'error' })
      }
    } catch (err) {
      console.error('Cast vote RPC call error:', err)
      setMessage({ text: err.message || 'Error occurred while recording vote.', type: 'error' })
    } finally {
      setVotingProgress(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
      </div>
    )
  }

  if (!election) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Ballot Box Not Found</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">The election you are trying to access does not exist.</p>
          <Link to="/" className="inline-block mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm">
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  const isLocked = election.is_locked
  const isVoter = profile?.role === 'voter'
  const isCreatorOrAdmin = profile?.role === 'creator' || profile?.role === 'admin'
  
  const now = new Date()
  const start = new Date(election.start_time)
  const end = new Date(election.end_time)
  const isUpcoming = now < start
  const hasEnded = now > end
  const isVotingActive = now >= start && now <= end && !isLocked

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-slate-505 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 text-sm font-semibold transition-all mb-6"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Explorations
        </Link>

        {/* Banner Details */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 p-6 md:p-8 shadow-sm mb-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="mb-4">
                <CountdownTimer startTime={election.start_time} endTime={election.end_time} />
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {election.title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 font-semibold">
                Organized by <span className="text-slate-700 dark:text-slate-350">{election.creator_name}</span>
                {isLocked && (
                  <span className="inline-flex items-center gap-1 text-rose-500 font-bold uppercase tracking-wider text-[10px] bg-rose-500/10 px-2 py-0.5 rounded-lg">
                    <Lock className="h-3 w-3" /> Locked
                  </span>
                )}
              </p>
              <p className="text-slate-650 dark:text-slate-400 text-sm mt-4 leading-relaxed max-w-3xl">
                {election.description || 'No instruction statement was added to this ballot.'}
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/30 dark:border-slate-800/30 self-start md:self-auto min-w-[200px]">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Candidate list</p>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{candidates.length}</p>
              </div>
              <div className="text-center border-l border-slate-200 dark:border-slate-800">
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Quota Max</p>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{election.max_voters}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left/Middle Column (Voters Form OR Candidates List) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* 1. If Voter & Election Live & Registered & has NOT voted: Show Active Ballot Form */}
            {isVoter && isVotingActive && registration && !registration.has_voted ? (
              <GlassCard>
                <div className="border-b border-slate-200/50 dark:border-slate-800/40 pb-4 mb-6">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Vote className="text-indigo-500 h-6 w-6" /> Cast Anonymous Ballot
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">Select one representative and submit your secret security ID.</p>
                </div>

                <form onSubmit={handleCastVote} className="space-y-6">
                  {message.text && (
                    <div className={`p-4 rounded-xl text-xs font-semibold text-center border ${
                      message.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600'
                        : 'bg-rose-500/10 border-rose-500/20 text-rose-550'
                    }`}>
                      {message.text}
                    </div>
                  )}

                  {/* Candidate Selection List */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {candidates.map((cand) => (
                      <div
                        key={cand.id}
                        onClick={() => setSelectedCandidate(cand.id)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all duration-300 flex items-start gap-3 relative ${
                          selectedCandidate === cand.id
                            ? 'border-indigo-600 bg-indigo-500/5 dark:bg-indigo-500/10'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-350 dark:hover:border-slate-700 bg-white/40 dark:bg-slate-900/30'
                        }`}
                      >
                        <img
                          src={cand.photo_url || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150'}
                          alt={cand.name}
                          className="w-12 h-12 rounded-xl object-cover bg-slate-100"
                        />
                        <div className="flex-1">
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                            {cand.name}
                          </h4>
                          <p className="text-xs text-indigo-500 font-semibold">{cand.party_affiliation || 'Independent'}</p>
                          {cand.bio && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">{cand.bio}</p>}
                        </div>

                        {selectedCandidate === cand.id && (
                          <div className="absolute right-3 top-3 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-950 flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Secret Key Input Box */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-505 dark:text-slate-450 mb-1.5">
                      Secret Voter ID
                    </label>
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                      <input
                        type="password"
                        value={secretVoterId}
                        onChange={(e) => setSecretVoterId(e.target.value)}
                        placeholder="e.g. ELECT-ABCD-EFGH-1234"
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-slate-950 dark:text-white font-mono tracking-wider text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  {/* Mathematical Captcha */}
                  <Captcha onVerify={setIsCaptchaVerified} />

                  <button
                    type="submit"
                    disabled={votingProgress || !selectedCandidate || !isCaptchaVerified}
                    className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-purple-650 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {votingProgress ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" /> Cryptographic Broadcast...
                      </>
                    ) : (
                      'Record My Anonymous ballot'
                    )}
                  </button>
                </form>
              </GlassCard>
            ) : (
              /* 2. Otherwise display Standard Candidates list information */
              <div className="space-y-4">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Roster Candidates</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {candidates.map((cand) => (
                    <div
                      key={cand.id}
                      className="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm flex items-start gap-4"
                    >
                      <img
                        src={cand.photo_url || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=150'}
                        alt={cand.name}
                        className="w-16 h-16 rounded-2xl object-cover bg-slate-100 dark:bg-slate-950 shadow-sm"
                      />
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-md leading-snug">{cand.name}</h4>
                        <p className="text-xs text-indigo-500 font-bold uppercase tracking-wider mt-0.5">
                          {cand.party_affiliation || 'Independent'}
                        </p>
                        {cand.bio && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 leading-relaxed">
                            {cand.bio}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* General Information Alert Panels */}
            {isVoter && !registration && !isLocked && !hasEnded && (
              <div className="p-4 bg-amber-500/5 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-3xl flex gap-3 text-sm">
                <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">Registration Required</h4>
                  <p className="text-xs leading-relaxed text-slate-650 dark:text-slate-400">
                    You are not registered for this ballot box. Please head back to your dashboard to register and acquire your **Secret Voter ID**.
                  </p>
                </div>
              </div>
            )}
            
            {isVoter && registration?.has_voted && (
              <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-3xl flex gap-3 text-sm">
                <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-1">Ballot Cast Checked</h4>
                  <p className="text-xs leading-relaxed text-slate-650 dark:text-slate-400 font-medium">
                    You have successfully participated in this democratic election. In accordance with our security policies, your ballot is anonymous and cannot be retraced.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Results Chart */}
          <div className="lg:col-span-1">
            <GlassCard>
              {/* Show chart if election is active or completed */}
              <ResultsChart data={resultsData} />
            </GlassCard>
          </div>
        </div>
      </div>
    </div>
  )
}
export default ElectionDetails
