import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ThemeToggle } from './ThemeToggle'
import { Shield, Menu, X, LogOut, LayoutDashboard, Vote, ShieldCheck } from 'lucide-react'

export const Navbar = () => {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/')
    setIsOpen(false)
  }

  const isActive = (path) => location.pathname === path

  const getDashboardPath = () => {
    if (!profile) return '/'
    switch (profile.role) {
      case 'admin':
        return '/admin'
      case 'creator':
        return '/creator'
      case 'voter':
        return '/voter'
      default:
        return '/'
    }
  }

  const navLinks = [
    { label: 'Explore Elections', path: '/' },
    ...(user
      ? [
          {
            label: 'My Dashboard',
            path: getDashboardPath(),
            icon: LayoutDashboard
          }
        ]
      : [])
  ]

  return (
    <nav className="sticky top-0 z-50 bg-white/75 dark:bg-slate-950/75 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/40 transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/10 group-hover:scale-105 transition-transform">
              <Shield className="h-5 w-5" />
            </div>
            <span className="font-sans font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 dark:from-indigo-400 dark:to-pink-400">
              ElectiShield
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-semibold transition-all px-3 py-2 rounded-xl flex items-center gap-1.5 ${
                  isActive(link.path)
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                {link.icon && <link.icon className="h-4 w-4" />}
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop Auth Actions & ThemeToggle */}
          <div className="hidden md:flex items-center gap-4">
            <ThemeToggle />

            {user ? (
              <div className="flex items-center gap-4 border-l border-slate-200/80 dark:border-slate-800/60 pl-4">
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-sans max-w-[120px] truncate">
                    {profile?.full_name || user.email}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
                    <ShieldCheck className="h-3 w-3" />
                    {profile?.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-500/10 transition-all focus:outline-none"
                  title="Sign Out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-500/10 hover:shadow-indigo-500/25 transition-all"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200/50 dark:border-slate-800/40"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-200/50 dark:border-slate-800/40 bg-white dark:bg-slate-950 px-4 pt-2 pb-4 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setIsOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-base font-semibold ${
                isActive(link.path)
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-650 dark:text-slate-300'
              }`}
            >
              {link.label}
            </Link>
          ))}

          {user ? (
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/60 mt-4 space-y-3">
              <div className="px-4">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {profile?.full_name || user.email}
                </p>
                <p className="text-xs text-indigo-500 uppercase tracking-wider font-semibold">
                  Role: {profile?.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 font-semibold transition-all"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/60 mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setIsOpen(false)}
                className="py-2.5 text-center text-sm font-semibold border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-350"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={() => setIsOpen(false)}
                className="py-2.5 text-center text-sm font-semibold bg-indigo-600 text-white rounded-xl shadow-md"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
export default Navbar
