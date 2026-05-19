import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../supabase/client'
import { CountdownTimer } from '../components/CountdownTimer'
import { GlassCard } from '../components/GlassCard'
import { Search, Vote, Calendar, Award, CheckCircle2, TrendingUp, Users, Inbox } from 'lucide-react'

// Core seed data for mock/demo environment
const INITIAL_DEMO_ELECTIONS = [
  {
    id: 'elec-1',
    title: '2026 National Student Council Representative',
    description: 'Annual ballot to choose the overall university representative for academic boards and policy advocacy.',
    creator_id: 'creator-id',
    creator_name: 'Academic Affairs Board',
    start_time: new Date(Date.now() - 3600000 * 2).toISOString(), // Started 2 hours ago
    end_time: new Date(Date.now() + 3600000 * 48).toISOString(), // Ends in 48 hours
    max_voters: 100,
    is_locked: false,
    created_at: new Date().toISOString()
  },
  {
    id: 'elec-2',
    title: 'Annual Board of Directors Ballot - 2026',
    description: 'Corporate election for the executive committee seats in ElectiShield Global Corp.',
    creator_id: 'creator-id',
    creator_name: 'Executive Committee',
    start_time: new Date(Date.now() + 3600000 * 24).toISOString(), // Starts in 24 hours
    end_time: new Date(Date.now() + 3600000 * 120).toISOString(), // Ends in 5 days
    max_voters: 50,
    is_locked: false,
    created_at: new Date().toISOString()
  },
  {
    id: 'elec-3',
    title: 'City Center Pedestrian Green Zone Initiative',
    description: 'Community referendum deciding on the proposed pedestrianization and green zone extension on main boulevard.',
    creator_id: 'creator-id',
    creator_name: 'Municipal Council',
    start_time: new Date(Date.now() - 3600000 * 96).toISOString(), // Started 4 days ago
    end_time: new Date(Date.now() - 3600000 * 2).toISOString(), // Ended 2 hours ago
    max_voters: 500,
    is_locked: false,
    created_at: new Date().toISOString()
  }
]

export const Home = () => {
  const { isDemoMode } = useAuth()
  const [elections, setElections] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('active') // 'active' | 'upcoming' | 'completed'

  // Stats counters
  const [stats, setStats] = useState({
    totalElections: 0,
    totalVotes: 0,
    activeVoters: 0
  })

  // Load elections & calculate aggregate metrics
  const loadData = async (mounted) => {
    if (mounted) setLoading(true)
    if (isDemoMode) {
      // Demo initialization
      let saved = localStorage.getItem('demo_elections')
      if (!saved) {
        localStorage.setItem('demo_elections', JSON.stringify(INITIAL_DEMO_ELECTIONS))
        saved = JSON.stringify(INITIAL_DEMO_ELECTIONS)
      }
      const data = JSON.parse(saved)
      if (mounted) setElections(data)

      // Generate Stats
      const votes = localStorage.getItem('demo_votes') ? JSON.parse(localStorage.getItem('demo_votes')).length : 124
      const regs = localStorage.getItem('demo_registrations') ? JSON.parse(localStorage.getItem('demo_registrations')).length : 210
      if (mounted) {
        setStats({
          totalElections: data.length,
          totalVotes: votes,
          activeVoters: regs
        })
        setLoading(false)
      }
      return
    }

    // Real Supabase Fetching
    try {
      // Fetch elections
      const { data: elecData, error } = await supabase
        .from('elections')
        .select(`
          *,
          profiles ( full_name )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      const formatted = elecData.map((e) => ({
        ...e,
        creator_name: e.profiles?.full_name || 'System Organizer'
      }))
      if (mounted) setElections(formatted)

      // Fetch Global Counts
      const { count: totalCount } = await supabase.from('elections').select('*', { count: 'exact', head: true })
      const { count: voteCount } = await supabase.from('votes').select('*', { count: 'exact', head: true })
      const { count: regCount } = await supabase.from('voter_registrations').select('*', { count: 'exact', head: true })

      if (mounted) {
        setStats({
          totalElections: totalCount || 0,
          totalVotes: voteCount || 0,
          activeVoters: regCount || 0
        })
      }
    } catch (err) {
      console.error('Error fetching landing data:', err)
    } finally {
      if (mounted) setLoading(false)
    }
  }

  useEffect(() => {
    let mounted = true
    
    // Safety fallback: if database hangs, force loading to false after 5 seconds
    const safetyTimeout = setTimeout(() => {
      if (mounted) setLoading(false)
    }, 5000)

    loadData(mounted)

    return () => {
      mounted = false
      clearTimeout(safetyTimeout)
    }
  }, [isDemoMode])

  // Categorize elections based on timestamps
  const getCategorizedElections = () => {
    const now = new Date()
    return elections.filter((e) => {
      const start = new Date(e.start_time)
      const end = new Date(e.end_time)

      // Apply Search filter first
      const matchesSearch =
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()))

      if (!matchesSearch) return false

      if (activeTab === 'active') {
        return now >= start && now <= end
      } else if (activeTab === 'upcoming') {
        return now < start
      } else {
        return now > end
      }
    })
  }

  const filteredElections = getCategorizedElections()

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 text-white py-20 px-6">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.25),rgba(255,255,255,0))]" />
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-bold uppercase tracking-wider mb-6">
            <CheckCircle2 className="h-4 w-4" /> Next-Generation Secure Voting
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold font-sans tracking-tight mb-6 max-w-4xl mx-auto leading-tight">
            Decentralized Security, <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              Guaranteed Anonymity.
            </span>
          </h1>
          <p className="text-lg text-slate-350 max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
            Conduct bulletproof, role-based democratic ballots with instant verification, cryptographic voter IDs, and real-time auditable vote tallies.
          </p>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mt-12 bg-white/5 backdrop-blur-md p-6 rounded-3xl border border-white/10">
            <div className="text-center">
              <div className="p-3 bg-indigo-500/10 rounded-2xl w-fit mx-auto mb-2 text-indigo-400">
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white">{stats.totalElections}</p>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-1">Ballots Created</p>
            </div>
            <div className="text-center border-x border-white/10">
              <div className="p-3 bg-purple-500/10 rounded-2xl w-fit mx-auto mb-2 text-purple-400">
                <Vote className="h-5 w-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white">{stats.totalVotes}</p>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-1">Votes Recorded</p>
            </div>
            <div className="text-center">
              <div className="p-3 bg-pink-500/10 rounded-2xl w-fit mx-auto mb-2 text-pink-400">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-white">{stats.activeVoters}</p>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-1">Registrations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Search and Filters bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 shadow-sm">
          {/* Tab buttons */}
          <div className="flex bg-slate-100 dark:bg-slate-950 rounded-2xl p-1 border border-slate-200/30 dark:border-slate-800/30">
            {[
              { id: 'active', label: 'Active Polls', icon: Vote },
              { id: 'upcoming', label: 'Upcoming', icon: Calendar },
              { id: 'completed', label: 'Completed', icon: Award }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-505 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search active ballots..."
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
            />
          </div>
        </div>

        {/* Elections Listing Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 bg-slate-200/50 dark:bg-slate-850 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : filteredElections.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fadeIn">
            {filteredElections.map((election) => (
              <GlassCard key={election.id} className="flex flex-col h-full">
                {/* Header status timer */}
                <div className="mb-4">
                  <CountdownTimer startTime={election.start_time} endTime={election.end_time} />
                </div>

                <h3 className="text-lg font-bold font-sans text-slate-900 dark:text-white leading-snug line-clamp-1">
                  {election.title}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 flex items-center gap-1">
                  By <span className="font-semibold text-slate-700 dark:text-slate-300">{election.creator_name}</span>
                </p>

                <p className="text-slate-650 dark:text-slate-400 text-sm mt-3 flex-1 line-clamp-3 leading-relaxed">
                  {election.description || 'No description provided.'}
                </p>

                {/* Details Footer */}
                <div className="border-t border-slate-200/50 dark:border-slate-800/40 pt-4 mt-4 flex items-center justify-between gap-4">
                  <div className="text-xs">
                    <p className="text-slate-400 uppercase tracking-wider font-bold">Max Quota</p>
                    <p className="text-slate-700 dark:text-slate-300 font-mono font-bold text-sm">
                      {election.max_voters} Voters
                    </p>
                  </div>

                  <Link
                    to={`/election/${election.id}`}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition-all shadow-md ${
                      activeTab === 'completed'
                        ? 'bg-slate-200 dark:bg-slate-850 hover:bg-indigo-500/10 text-slate-750 dark:text-slate-300 hover:text-indigo-500 border border-transparent'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/10'
                    }`}
                  >
                    {activeTab === 'completed' ? 'View Results' : 'Participate & Vote'}
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 text-center max-w-xl mx-auto shadow-sm">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-2xl mb-4">
              <Inbox className="h-10 w-10 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Ballots Found</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm px-6">
              We couldn't find any {activeTab} elections matching "{searchQuery}". Try looking under other categories or search terms.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
export default Home
