import React, { useState, useEffect } from 'react'
import { Clock } from 'lucide-react'

export const CountdownTimer = ({ startTime, endTime }) => {
  const [timeLeft, setTimeLeft] = useState('')
  const [status, setStatus] = useState('') // 'upcoming', 'active', 'ended'
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date().getTime()
      const start = new Date(startTime).getTime()
      const end = new Date(endTime).getTime()

      let targetTime = 0
      let currentStatus = ''

      if (now < start) {
        targetTime = start
        currentStatus = 'upcoming'
      } else if (now >= start && now <= end) {
        targetTime = end
        currentStatus = 'active'
      } else {
        currentStatus = 'ended'
      }

      setStatus(currentStatus)

      if (currentStatus === 'ended') {
        setTimeLeft('Ballot Closed')
        setLoading(false)
        return
      }

      const difference = targetTime - now

      const days = Math.floor(difference / (1000 * 60 * 60 * 24))
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60))
      const seconds = Math.floor((difference % (1000 * 60)) / 1000)

      let timeString = ''
      if (days > 0) timeString += `${days}d `
      timeString += `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`

      setTimeLeft(timeString)
      setLoading(false)
    }

    calculateTime()
    const timer = setInterval(calculateTime, 1000)

    return () => clearInterval(timer)
  }, [startTime, endTime])

  if (loading) return <div className="text-slate-400 text-sm">Loading clock...</div>

  return (
    <div className="flex items-center gap-2">
      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider ${
        status === 'upcoming' 
          ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-500/10'
          : status === 'active'
          ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10 animate-pulse-slow'
          : 'bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-500/10'
      }`}>
        <span className={`w-1.5 h-1.5 rounded-full ${
          status === 'upcoming' ? 'bg-amber-500' : status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'
        }`} />
        {status === 'upcoming' ? 'Starts in' : status === 'active' ? 'Voting Live' : 'Completed'}
      </div>
      
      {status !== 'ended' && (
        <div className="flex items-center gap-1 text-sm font-mono font-bold text-slate-800 dark:text-slate-200">
          <Clock className="h-4 w-4 text-slate-400" />
          {timeLeft}
        </div>
      )}
    </div>
  )
}
export default CountdownTimer
