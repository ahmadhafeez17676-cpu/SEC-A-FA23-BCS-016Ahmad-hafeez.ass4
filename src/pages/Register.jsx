import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Captcha } from '../components/Captcha'
import { GlassCard } from '../components/GlassCard'
import { Shield, User, Mail, Lock, Loader2, UserCheck, Award, AlertTriangle, CheckCircle2 } from 'lucide-react'

export const Register = () => {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('voter') // 'voter' | 'creator'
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

    const { data, error: regErr } = await register(email, password, fullName, role)

    if (regErr) {
      setError(regErr.message || 'Registration failed. Try a different email.')
      setLoading(false)
    } else {
      setSuccess('Account created successfully! Email verification link sent.')
      setTimeout(() => {
        navigate('/login')
      }, 3000)
    }
  }

  return (
    <div className="min-h-[calc(screen-16)] flex items-center justify-center p-6 bg-gradient-to-tr from-slate-50 via-indigo-50/20 to-purple-50/10 dark:from-slate-950 dark:to-slate-900/40">
      <div className="max-w-md w-full">
        {/* Title */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/10 mb-3">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="text-3xl font-extrabold font-sans text-slate-900 dark:text-white tracking-tight">
            Create Account
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
            Join ElectiShield to participate in secure online voting.
          </p>
        </div>

        <GlassCard>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs font-semibold text-center">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl text-xs font-semibold text-center flex flex-col items-center justify-center gap-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4.5 w-4.5" /> Registration Success!
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  Redirecting to login dashboard...
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 dark:text-white text-sm font-medium transition-all"
                  required
                  minLength={6}
                />
              </div>
            </div>

            {/* Role selection toggle */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Choose Access Level
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('voter')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all ${
                    role === 'voter'
                      ? 'border-indigo-550 bg-indigo-500/10 text-indigo-550 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <UserCheck className="h-5 w-5" />
                  <div className="text-xs font-bold">Standard Voter</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('creator')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border text-center transition-all ${
                    role === 'creator'
                      ? 'border-indigo-550 bg-indigo-500/10 text-indigo-550 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <Award className="h-5 w-5" />
                  <div className="text-xs font-bold">Election Creator</div>
                </button>
              </div>
            </div>

            {/* Warning Message for Creator Selection */}
            {role === 'creator' && (
              <div className="p-3 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl text-[11px] leading-relaxed flex gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
                <span>
                  <strong>Note:</strong> Election Creator profiles must be reviewed and approved manually by an Administrator before you can construct ballots.
                </span>
              </div>
            )}

            {/* Captcha challenge */}
            <Captcha onVerify={setIsVerified} />

            <button
              type="submit"
              disabled={loading || !isVerified}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-semibold shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Registering...
                </>
              ) : (
                'Register Now'
              )}
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="text-indigo-500 font-bold hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </GlassCard>
      </div>
    </div>
  )
}
export default Register
