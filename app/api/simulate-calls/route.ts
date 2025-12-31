import { NextRequest, NextResponse } from 'next/server'

// In-memory store for simulation jobs
// In production, consider using Redis or a database
const simulationJobs = new Map<string, {
  status: 'running' | 'completed' | 'error'
  progress: number
  total: number
  results: Array<{
    attempt: number
    status: string
    timestamp: string
  }>
  startTime: number
}>()

// Rate limiting: track requests per IP (simple in-memory implementation)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT_WINDOW = 60000 // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10 // Max 10 requests per minute per IP

/**
 * Validates Bangladeshi phone number format
 * Accepts: +8801XXXXXXXXX or 01XXXXXXXXX
 */
function validatePhoneNumber(phone: string): boolean {
  // Remove whitespace
  const cleaned = phone.trim()
  
  // Check for +8801XXXXXXXXX format (13 digits starting with +8801)
  if (/^\+8801\d{9}$/.test(cleaned)) {
    return true
  }
  
  // Check for 01XXXXXXXXX format (11 digits starting with 01)
  if (/^01\d{9}$/.test(cleaned)) {
    return true
  }
  
  return false
}

/**
 * Validates and sanitizes input parameters
 */
function validateInputs(phone: string, count: number, delay: number): {
  valid: boolean
  error?: string
} {
  if (!validatePhoneNumber(phone)) {
    return {
      valid: false,
      error: 'Invalid phone number format. Use +8801XXXXXXXXX or 01XXXXXXXXX'
    }
  }
  
  if (count < 1 || count > 500) {
    return {
      valid: false,
      error: 'Number of calls must be between 1 and 500'
    }
  }
  
  if (delay < 0 || delay > 60) {
    return {
      valid: false,
      error: 'Delay must be between 0 and 60 seconds'
    }
  }
  
  return { valid: true }
}

/**
 * Simple rate limiting check
 */
function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const record = rateLimitMap.get(ip)
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW })
    return true
  }
  
  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false
  }
  
  record.count++
  return true
}

/**
 * Simulates a single call attempt
 * Returns a random status from predefined options
 */
function simulateCallAttempt(attemptNumber: number): {
  attempt: number
  status: string
  timestamp: string
} {
  const statuses = ['Ringing', 'Busy', 'No Answer', 'Failed', 'Completed']
  const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]
  
  return {
    attempt: attemptNumber,
    status: randomStatus,
    timestamp: new Date().toISOString()
  }
}

/**
 * POST handler: Start a new simulation job
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown'
    
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before starting a new simulation.' },
        { status: 429 }
      )
    }
    
    const body = await request.json()
    const { phone, count, delay } = body
    
    // Validate inputs
    const validation = validateInputs(phone, count, delay)
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      )
    }
    
    // Generate unique job ID
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    
    // Initialize job
    simulationJobs.set(jobId, {
      status: 'running',
      progress: 0,
      total: count,
      results: [],
      startTime: Date.now()
    })
    
    // Start simulation asynchronously (don't await)
    // IMPORTANT: This simulates calls - NO REAL CALLS ARE PLACED
    console.log(`[API] Starting simulation job ${jobId} for phone ${phone}, ${count} calls, ${delay}s delay`)
    processSimulation(jobId, count, delay).catch(err => {
      console.error(`[API] Simulation job ${jobId} failed:`, err)
      const job = simulationJobs.get(jobId)
      if (job) {
        job.status = 'error'
      }
    })
    
    return NextResponse.json({ jobId })
  } catch (error) {
    console.error('Error starting simulation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET handler: Get simulation progress
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const jobId = searchParams.get('jobId')
  
  if (!jobId) {
    return NextResponse.json(
      { error: 'jobId parameter is required' },
      { status: 400 }
    )
  }
  
  const job = simulationJobs.get(jobId)
  
  if (!job) {
    return NextResponse.json(
      { error: 'Job not found' },
      { status: 404 }
    )
  }
  
  return NextResponse.json({
    status: job.status,
    progress: job.progress,
    total: job.total,
    results: job.results,
    startTime: job.startTime
  })
}

/**
 * Process simulation sequentially with delays
 * This function runs asynchronously and updates the job state
 * IMPORTANT: This is a SIMULATION - no real calls are placed
 */
async function processSimulation(jobId: string, count: number, delaySeconds: number) {
  const job = simulationJobs.get(jobId)
  if (!job) {
    console.error(`Job ${jobId} not found`)
    return
  }
  
  console.log(`[SIMULATION] Starting simulation for job ${jobId}: ${count} simulated calls with ${delaySeconds}s delay`)
  
  try {
    for (let i = 1; i <= count; i++) {
      // Simulate call attempt (NO REAL CALL IS MADE)
      const result = simulateCallAttempt(i)
      
      // Update job state
      job.progress = i
      job.results.push(result)
      
      console.log(`[SIMULATION] Attempt ${i}/${count}: ${result.status} at ${result.timestamp}`)
      
      // Wait for delay (except after last call)
      if (i < count && delaySeconds > 0) {
        await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000))
      }
    }
    
    // Mark as completed
    job.status = 'completed'
    console.log(`[SIMULATION] Completed job ${jobId}: ${job.results.length} simulated calls processed`)
  } catch (error) {
    console.error('Error processing simulation:', error)
    job.status = 'error'
  }
}

