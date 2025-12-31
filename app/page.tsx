'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'

interface CallResult {
  attempt: number
  status: string
  timestamp: string
}

export default function Home() {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [callCount, setCallCount] = useState(10)
  const [delay, setDelay] = useState(1)
  const [isRunning, setIsRunning] = useState(false)
  const [jobId, setJobId] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [total, setTotal] = useState(0)
  const [results, setResults] = useState<CallResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  // Load dark mode preference from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('darkMode')
    if (saved === 'true') {
      setDarkMode(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newMode = !darkMode
    setDarkMode(newMode)
    localStorage.setItem('darkMode', String(newMode))
    if (newMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  // Validate phone number format (without setting state)
  const validatePhoneFormat = useCallback((phone: string): boolean => {
    const cleaned = phone.trim()
    return /^\+8801\d{9}$/.test(cleaned) || /^01\d{9}$/.test(cleaned)
  }, [])

  // Validate phone number and set error (for user interaction)
  const validatePhone = useCallback((phone: string): boolean => {
    const isValid = validatePhoneFormat(phone)
    if (!isValid) {
      setValidationError('Invalid format. Use +8801XXXXXXXXX or 01XXXXXXXXX')
    } else {
      setValidationError(null)
    }
    return isValid
  }, [validatePhoneFormat])

  // Validate all inputs (without setting state during render)
  const checkInputsValid = useCallback((): boolean => {
    if (!validatePhoneFormat(phoneNumber)) {
      return false
    }
    if (callCount < 1 || callCount > 500) {
      return false
    }
    if (delay < 0 || delay > 60) {
      return false
    }
    return true
  }, [phoneNumber, callCount, delay, validatePhoneFormat])

  // Validate all inputs and set error (for user interaction)
  const validateInputs = useCallback((): boolean => {
    if (!validatePhoneFormat(phoneNumber)) {
      setValidationError('Invalid format. Use +8801XXXXXXXXX or 01XXXXXXXXX')
      return false
    }
    if (callCount < 1 || callCount > 500) {
      setValidationError('Number of calls must be between 1 and 500')
      return false
    }
    if (delay < 0 || delay > 60) {
      setValidationError('Delay must be between 0 and 60 seconds')
      return false
    }
    setValidationError(null)
    return true
  }, [phoneNumber, callCount, delay, validatePhoneFormat])

  // Poll for progress updates
  useEffect(() => {
    if (!jobId || !isRunning) return

    console.log(`[Frontend] Starting to poll for job ${jobId}`)
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/simulate-calls?jobId=${jobId}`)
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          console.error(`[Frontend] Poll error:`, errorData)
          throw new Error(errorData.error || 'Failed to fetch progress')
        }
        const data = await response.json()
        
        console.log(`[Frontend] Poll result: progress=${data.progress}/${data.total}, status=${data.status}, results=${data.results?.length || 0}`)
        
        setProgress(data.progress)
        setTotal(data.total)
        setResults([...data.results])
        
        if (data.status === 'completed' || data.status === 'error') {
          console.log(`[Frontend] Simulation ${data.status}`)
          setIsRunning(false)
          clearInterval(pollInterval)
        }
      } catch (err) {
        console.error('[Frontend] Error polling progress:', err)
        setIsRunning(false)
        clearInterval(pollInterval)
      }
    }, 500) // Poll every 500ms

    return () => {
      console.log(`[Frontend] Stopping poll for job ${jobId}`)
      clearInterval(pollInterval)
    }
  }, [jobId, isRunning])

  // Start simulation
  const handleStart = async () => {
    if (!validateInputs()) {
      return
    }

    console.log(`[Frontend] Starting simulation: phone=${phoneNumber}, count=${callCount}, delay=${delay}`)
    setError(null)
    setIsRunning(true)
    setProgress(0)
    setResults([])
    setJobId(null)

    try {
      const response = await fetch('/api/simulate-calls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: phoneNumber.trim(),
          count: callCount,
          delay: delay,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error(`[Frontend] API error:`, errorData)
        throw new Error(errorData.error || 'Failed to start simulation')
      }

      const data = await response.json()
      console.log(`[Frontend] Simulation started with jobId: ${data.jobId}`)
      setJobId(data.jobId)
    } catch (err) {
      console.error('[Frontend] Error starting simulation:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
      setIsRunning(false)
    }
  }

  // Export results as CSV
  const exportToCSV = () => {
    if (results.length === 0) return

    const headers = ['Attempt #', 'Status', 'Timestamp']
    const rows = results.map(r => [
      r.attempt,
      r.status,
      new Date(r.timestamp).toLocaleString()
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `call-simulation-${Date.now()}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  // Use useMemo to compute form validity without causing re-renders
  const isFormValid = useMemo(() => {
    return checkInputsValid() && !isRunning
  }, [checkInputsValid, isRunning])
  
  const progressPercentage = total > 0 ? (progress / total) * 100 : 0

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Security Banner */}
      <div className="bg-yellow-100 dark:bg-yellow-900 border-b border-yellow-400 dark:border-yellow-600">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
              <strong>⚠️ SIMULATION ONLY:</strong> This application is a CALL SIMULATOR. <strong>NO REAL CALLS ARE PLACED.</strong> It only simulates call attempts and shows fake results. This is for academic and demo purposes only.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Telecom Call Simulator
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Simulate sequential call attempts to Bangladeshi mobile numbers
            </p>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            aria-label="Toggle dark mode"
          >
            {darkMode ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        </div>

        {/* Main Dashboard */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Simulation Configuration
          </h2>

          {/* Input Fields */}
          <div className="space-y-4">
            {/* Phone Number Input */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Bangladeshi Phone Number
              </label>
              <input
                id="phone"
                type="text"
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value)
                  validatePhone(e.target.value)
                }}
                placeholder="+8801XXXXXXXXX or 01XXXXXXXXX"
                disabled={isRunning}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white ${
                  validationError ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Accepted formats: +8801XXXXXXXXX or 01XXXXXXXXX
              </p>
            </div>

            {/* Number of Calls Input */}
            <div>
              <label htmlFor="count" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Number of Calls (1-500)
              </label>
              <input
                id="count"
                type="number"
                min="1"
                max="500"
                value={callCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0
                  setCallCount(val)
                  validateInputs()
                }}
                disabled={isRunning}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* Delay Input */}
            <div>
              <label htmlFor="delay" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Delay Between Calls (seconds, 0-60)
              </label>
              <input
                id="delay"
                type="number"
                min="0"
                max="60"
                step="0.1"
                value={delay}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0
                  setDelay(val)
                  validateInputs()
                }}
                disabled={isRunning}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* Error Message */}
            {validationError && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-800 dark:text-red-200">{validationError}</p>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
              </div>
            )}

            {/* Start Button */}
            <button
              onClick={handleStart}
              disabled={!isFormValid}
              className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                isFormValid
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
              }`}
            >
              {isRunning ? 'Simulation Running...' : 'Start Simulation'}
            </button>
          </div>
        </div>

        {/* Progress Section */}
        {(isRunning || results.length > 0) && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Simulation Progress
              </h2>
              {results.length > 0 && (
                <button
                  onClick={exportToCSV}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Export CSV
                </button>
              )}
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                <span>Progress: {progress} / {total}</span>
                <span>{progressPercentage.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            {/* Status Feed */}
            <div className="mt-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                Live Status Feed
              </h3>
              <div className="max-h-96 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Attempt #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Timestamp
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {results.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                          Waiting for results...
                        </td>
                      </tr>
                    ) : (
                      [...results].reverse().map((result) => (
                        <tr key={result.attempt} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                            {result.attempt}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              result.status === 'Completed' 
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                : result.status === 'Failed'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                : result.status === 'Busy'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                            }`}>
                              {result.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {new Date(result.timestamp).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

