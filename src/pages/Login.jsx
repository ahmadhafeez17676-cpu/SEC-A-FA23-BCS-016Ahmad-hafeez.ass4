import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Captcha } from '../components/Captcha'
import { GlassCard } from '../components/GlassCard'
import { Shield, Mail, Lock, Loader2, Info, CheckCircle2 } from 'lucide-react'

export const Login = () => {
  const { login, isDemoMode } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isVerified, setIsVerified] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isVerified) {
      setError('Please complete the safety challenge CAPTCHA first.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    const { data, error: loginErr } = await login(email, password)

    if (loginErr) {
      setError(loginErr.message || 'Invalid credentials. Please try again.')
      setLoading(false)
    } else {
      setSuccess('Sign in successful! Redirecting...')
      setTimeout(() => {
        // Redirect to respective dashboard depending on role metadata
        const userObj = data.user
        // If demo mode, we loaded local structure
        const savedMock = localStorage.getItem('mock_user')
        const activeRole = isDemoMode && savedMock ? JSON.parse(savedMock).role : (userObj.user_metadata?.role || 'voter')
        
        if (activeRole === 'admin') navigate('/admin')
        else if (activeRole === 'creator') navigate('/creator')
        else navigate('/voter')
      }, 1000)
    }
  }

  return (
    <div className="min-h-[calc(screen-16)] flex items-center justify-center p-6 bg-gradient-to-tr from-slate-50 via-indigo-50/20 to-purple-50/10 dark:from-slate-950 dark:to-slate-900/40">
      <div className="max-w-md w-full">
        {/* Logo and Greeting */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/10 mb-3 animate-bounce">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="text-3xl font-extrabold font-sans text-slate-900 dark:text-white tracking-tight">
            Welcome Back
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
            Sign in to access your secure election console.
          </p>
        </div>

        {/* Demo Mode Alert Banner */}
        {isDemoMode && (
          <div className="mb-6 p-4 rounded-2xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 text-slate-700 dark:text-slate-350 text-xs">
            <div className="flex gap-2.5">
              <Info className="h-5 w-5 text-indigo-500 flex-shrink-0" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white mb-1">Developer Demo Mode Active</p>
                <p className="mb-2 leading-relaxed">
                  Supabase variables are unconfigured. You can sign in using simulated profiles:
                </p>
                <div className="space-y-1 font-mono text-[10px] bg-slate-200/50 dark:bg-slate-900/60 p-2 rounded-lg text-slate-800 dark:text-indigo-350">
                  <div>• Admin: <strong>admin@electishield.com</strong></div>
                  <div>• Creator: <strong>creator@electishield.com</strong></div>
                  <div>• Voter: <strong>voter@electishield.com</strong></div>
                  <div className="text-slate-450 italic mt-1">(Any standard password works)</div>
                </div>
              </div>
            </div>
          </div>
        )}

        <GlassCard>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold text-center">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl text-xs font-semibold text-center flex items-center justify-center gap-1.5 animate-pulse">
                <CheckCircle2 className="h-4 w-4" /> {success}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                  required
                />
              </div>
            </div>

            {/* Captcha Block */}
            <Captcha onVerify={setIsVerified} />

            <button
              type="submit"
              disabled={loading || !isVerified}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Authenticating...
                </>
              ) : (
                'Sign In'
              )}
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              New to ElectiShield?{' '}
              <Link to="/register" className="text-indigo-500 font-bold hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </GlassCard>
      </div>
    </div>
  )
}
export default Login
