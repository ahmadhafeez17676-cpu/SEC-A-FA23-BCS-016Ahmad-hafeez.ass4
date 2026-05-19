import React, { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie
} from 'recharts'
import { BarChart3, PieChartIcon } from 'lucide-react'

// Sleek curated colors matching the premium gradient theme
const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444']

export const ResultsChart = ({ data = [] }) => {
  const [chartType, setChartType] = useState('bar') // 'bar' | 'pie'

  const totalVotes = data.reduce((acc, curr) => acc + curr.votes, 0)

  if (data.length === 0 || totalVotes === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-slate-150/40 dark:bg-slate-900/30 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 text-center">
        <p className="text-slate-500 dark:text-slate-400 font-medium">No ballots have been registered yet.</p>
        <p className="text-xs text-slate-400 mt-1">Live results will populate as soon as the first voter casts a ballot.</p>
      </div>
    )
  }

  // Pre-calculate percentages
  const chartData = data.map((item) => ({
    ...item,
    percentage: ((item.votes / totalVotes) * 100).toFixed(1)
  }))

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-slate-900/90 text-white p-3 rounded-xl border border-slate-700/50 backdrop-blur-md shadow-lg text-sm">
          <p className="font-bold">{data.name}</p>
          {data.party && <p className="text-slate-400 text-xs">{data.party}</p>}
          <div className="mt-1 border-t border-slate-700/50 pt-1 flex justify-between gap-6">
            <span>Votes: <strong>{data.votes}</strong></span>
            <span className="text-indigo-400">Ratio: <strong>{data.percentage}%</strong></span>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Real-Time Poll Results</h3>
          <p className="text-xs text-slate-500">Aggregate total: {totalVotes} vote(s)</p>
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-900 rounded-xl p-1 border border-slate-200/50 dark:border-slate-800/40">
          <button
            onClick={() => setChartType('bar')}
            className={`p-2 rounded-lg transition-all ${
              chartType === 'bar'
                ? 'bg-white dark:bg-slate-800 text-indigo-500 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
          </button>
          <button
            onClick={() => setChartType('pie')}
            className={`p-2 rounded-lg transition-all ${
              chartType === 'pie'
                ? 'bg-white dark:bg-slate-800 text-indigo-500 shadow-sm'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
            }`}
          >
            <PieChartIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'bar' ? (
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="name"
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }} />
              <Bar dataKey="votes" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                dataKey="votes"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value, entry, index) => (
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {value}
                  </span>
                )}
              />
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Grid of Results breakdown for screen readers/detailed view */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {chartData.map((candidate, idx) => (
          <div
            key={candidate.name}
            className="flex items-center justify-between p-3 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/40"
          >
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: COLORS[idx % COLORS.length] }}
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {candidate.name}
                </p>
                <p className="text-xs text-slate-500">{candidate.party || 'Independent'}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                {candidate.votes} vote(s)
              </p>
              <p className="text-xs text-indigo-500 font-semibold">{candidate.percentage}%</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export default ResultsChart
