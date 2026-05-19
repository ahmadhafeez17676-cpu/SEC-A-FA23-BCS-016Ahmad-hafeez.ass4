import React, { useState, useEffect } from 'react'
import { RefreshCw, CheckCircle, XCircle } from 'lucide-react'

export const Captcha = ({ onVerify }) => {
  const [num1, setNum1] = useState(0)
  const [num2, setNum2] = useState(0)
  const [operation, setOperation] = useState('+')
  const [userAnswer, setUserAnswer] = useState('')
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState(false)

  const generateChallenge = () => {
    const ops = ['+', '-', '*']
    const op = ops[Math.floor(Math.random() * ops.length)]
    let n1 = Math.floor(Math.random() * 10) + 1
    let n2 = Math.floor(Math.random() * 10) + 1

    if (op === '*') {
      n1 = Math.floor(Math.random() * 6) + 1
      n2 = Math.floor(Math.random() * 6) + 1
    } else if (op === '-') {
      if (n1 < n2) {
        const temp = n1
        n1 = n2
        n2 = temp
      }
    }

    setNum1(n1)
    setNum2(n2)
    setOperation(op)
    setUserAnswer('')
    setVerified(false)
    setError(false)
    onVerify(false)
  }

  useEffect(() => {
    generateChallenge()
  }, [])

  const checkAnswer = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    let correctAnswer = 0
    switch (operation) {
      case '+':
        correctAnswer = num1 + num2
        break;
      case '-':
        correctAnswer = num1 - num2
        break;
      case '*':
        correctAnswer = num1 * num2
        break;
      default:
        break;
    }

    if (parseInt(userAnswer) === correctAnswer) {
      setVerified(true)
      setError(false)
      onVerify(true)
    } else {
      setError(true)
      onVerify(false)
    }
  }

  return (
    <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/40">
      <div className="flex justify-between items-center mb-3">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Security Challenge
        </label>
        <button
          type="button"
          onClick={generateChallenge}
          className="p-1 text-slate-400 hover:text-indigo-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-all"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center font-mono font-bold text-lg px-4 py-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-500/20 tracking-wider">
          {num1} {operation} {num2} =
        </div>
        <div className="flex-1 flex gap-2">
          <input
            type="number"
            disabled={verified}
            value={userAnswer}
            onChange={(e) => {
              const val = e.target.value;
              setUserAnswer(val);
              
              let correctAnswer = 0;
              switch (operation) {
                case '+': correctAnswer = num1 + num2; break;
                case '-': correctAnswer = num1 - num2; break;
                case '*': correctAnswer = num1 * num2; break;
                default: break;
              }

              if (parseInt(val) === correctAnswer) {
                setVerified(true);
                setError(false);
                onVerify(true);
              } else if (val.length > 0 && parseInt(val) !== correctAnswer) {
                // Only show error if they've typed something and it's wrong, but don't force it aggressively
                onVerify(false);
              } else {
                setError(false);
                onVerify(false);
              }
            }}
            placeholder="Type answer here..."
            className="w-full text-center px-3 py-2 bg-white dark:bg-slate-950 border border-slate-350 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-slate-950 dark:text-white transition-all disabled:opacity-50"
          />
        </div>
      </div>

      {verified && (
        <div className="mt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
          <CheckCircle className="h-4 w-4" /> Verification complete! You can now proceed.
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-center gap-2 text-rose-500 text-sm font-medium">
          <XCircle className="h-4 w-4" /> Incorrect answer. Please try again or refresh.
        </div>
      )}
    </div>
  )
}
export default Captcha
