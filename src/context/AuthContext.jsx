import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabase/client'

const AuthContext = createContext()

// Simulated / Demo state variables for when Supabase is not configured
const MOCK_PROFILES = {
  'admin-id': { id: 'admin-id', email: 'admin@electishield.com', full_name: 'System Admin', role: 'admin', status: 'approved' },
  'creator-id': { id: 'creator-id', email: 'creator@electishield.com', full_name: 'Global Elections Inc', role: 'creator', status: 'approved' },
  'voter-id': { id: 'voter-id', email: 'voter@electishield.com', full_name: 'John Doe', role: 'voter', status: 'approved' }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isDemoMode, setIsDemoMode] = useState(false)

  // Detect if Supabase is running with placeholder/missing credentials
  const checkDemoMode = () => {
    return (
      !import.meta.env.VITE_SUPABASE_URL ||
      !import.meta.env.VITE_SUPABASE_ANON_KEY ||
      import.meta.env.VITE_SUPABASE_ANON_KEY.includes('placeholder')
    )
  }

  const fetchProfile = async (uid, email) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single()

      if (error) {
        console.warn('Profile not found, waiting for auth trigger or creating backup...')
        const newProfile = { id: uid, email, full_name: email.split('@')[0], role: 'voter', status: 'approved' }
        setProfile(newProfile)
      } else {
        setProfile(data)
      }
    } catch (err) {
      console.error('Profile fetch failed:', err)
      const newProfile = { id: uid, email, full_name: email.split('@')[0], role: 'voter', status: 'approved' }
      setProfile(newProfile)
    }
  }

  useEffect(() => {
    const demo = checkDemoMode()
    setIsDemoMode(demo)

    if (demo) {
      console.log('💡 ElectiShield is running in SIMULATED DEMO mode (Supabase credentials not configured).')
      const savedMockUser = localStorage.getItem('mock_user')
      if (savedMockUser) {
        const u = JSON.parse(savedMockUser)
        setUser(u)
        setProfile(MOCK_PROFILES[u.id] || { id: u.id, email: u.email, full_name: u.full_name, role: u.role, status: 'approved' })
      }
      setLoading(false)
      return
    }

    // Safety timeout to prevent infinite loading screens
    const failSafeTimeout = setTimeout(() => {
      setLoading(false)
    }, 8000)

    let mounted = true

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user && mounted) {
          setUser(session.user)
          await fetchProfile(session.user.id, session.user.email)
        } else if (mounted) {
          setUser(null)
          setProfile(null)
        }
      } catch (err) {
        console.error('Error fetching session:', err)
      } finally {
        if (mounted) setLoading(false)
        clearTimeout(failSafeTimeout)
      }
    }

    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user && mounted) {
        setUser(session.user)
        await fetchProfile(session.user.id, session.user.email)
        if (mounted) setLoading(false)
      } else if (mounted) {
        setUser(null)
        setProfile(null)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
      clearTimeout(failSafeTimeout)
    }
  }, [])

  // Auth Operations
  const login = async (email, password) => {
    setLoading(true)
    if (isDemoMode) {
      let matchedId = null
      let matchedRole = 'voter'
      let matchedName = 'Demo User'
      
      if (email === 'admin@electishield.com') {
        matchedId = 'admin-id'; matchedRole = 'admin'; matchedName = 'System Admin'
      } else if (email === 'creator@electishield.com') {
        matchedId = 'creator-id'; matchedRole = 'creator'; matchedName = 'Global Elections Inc'
      } else if (email === 'voter@electishield.com') {
        matchedId = 'voter-id'; matchedRole = 'voter'; matchedName = 'John Doe'
      } else {
        matchedId = 'voter-id-' + Math.random().toString(36).substr(2, 9); matchedRole = 'voter'; matchedName = email.split('@')[0]
      }

      const mockUserObj = { id: matchedId, email, full_name: matchedName, role: matchedRole }
      localStorage.setItem('mock_user', JSON.stringify(mockUserObj))
      setUser(mockUserObj)
      setProfile(MOCK_PROFILES[matchedId] || { id: matchedId, email, full_name: matchedName, role: matchedRole, status: 'approved' })
      setLoading(false)
      return { data: { user: mockUserObj }, error: null }
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      
      // Force loading false after successful login, relying on onAuthStateChange to do the rest.
      setLoading(false)
      return { data, error: null }
    } catch (err) {
      setLoading(false)
      return { data: null, error: err }
    }
  }

  const register = async (email, password, fullName, role) => {
    setLoading(true)
    if (isDemoMode) {
      const mockId = role + '-id-' + Math.random().toString(36).substr(2, 9)
      const mockUserObj = { id: mockId, email, full_name: fullName, role }
      MOCK_PROFILES[mockId] = { id: mockId, email, full_name: fullName, role, status: role === 'creator' ? 'pending' : 'approved' }
      
      localStorage.setItem('mock_user', JSON.stringify(mockUserObj))
      setUser(mockUserObj)
      setProfile(MOCK_PROFILES[mockId])
      setLoading(false)
      return { data: { user: mockUserObj }, error: null }
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: fullName, role: role } }
      })
      if (error) throw error
      setLoading(false)
      return { data, error: null }
    } catch (err) {
      setLoading(false)
      return { data: null, error: err }
    }
  }

  const logout = async () => {
    setLoading(true)
    if (isDemoMode) {
      localStorage.removeItem('mock_user')
      setUser(null)
      setProfile(null)
      setLoading(false)
      return { error: null }
    }

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      setUser(null)
      setProfile(null)
      setLoading(false)
      return { error: null }
    } catch (err) {
      setLoading(false)
      return { error: err }
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, setProfile, loading, login, register, logout, isDemoMode }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
