# Telecom Call Simulator

A web-based call simulation application built with Next.js for academic and demo purposes. **This application does NOT place real phone calls** - it only simulates call attempts to demonstrate queueing, rate limiting, progress tracking, and logging.

## ⚠️ Important Notice

**THIS IS A SIMULATION-ONLY APPLICATION**

- No real phone calls are placed
- No integration with telecom providers
- No SIP, VoIP, or GSM APIs
- Strictly for academic and demonstration purposes

## 🚀 Features

### Core Functionality
- **Phone Number Validation**: Accepts Bangladeshi mobile numbers in formats:
  - `+8801XXXXXXXXX` (13 digits)
  - `01XXXXXXXXX` (11 digits)
- **Configurable Simulation**: 
  - Number of calls: 1-500
  - Delay between calls: 0-60 seconds
- **Real-time Progress Tracking**: Live updates with progress bar
- **Status Feed**: Real-time display of each attempt with status and timestamp
- **Random Status Simulation**: Each call gets a random status:
  - Ringing
  - Busy
  - No Answer
  - Failed
  - Completed

### Security & Ethics
- **Rate Limiting**: Maximum 10 requests per minute per IP
- **Input Validation**: Client and server-side validation
- **Hard Limits**: Maximum 500 calls per simulation
- **Security Banner**: Prominent warning about simulation-only nature

### Bonus Features
- **Dark Mode**: Toggle between light and dark themes
- **CSV Export**: Export simulation results as CSV file
- **Responsive Design**: Works on desktop and mobile devices
- **Clean UI**: Modern, intuitive interface built with Tailwind CSS

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS with dark mode support
- **Backend**: Next.js API Routes (serverless)
- **State Management**: React Hooks
- **Deployment**: Vercel (serverless compatible)

## 📦 Installation

1. **Clone or download this repository**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Open your browser**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🚢 Deployment on Vercel

### Prerequisites
- A Vercel account ([sign up here](https://vercel.com/signup))
- Git repository (GitHub, GitLab, or Bitbucket)

### Deployment Steps

1. **Push your code to a Git repository**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Deploy to Vercel**:
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your Git repository
   - Vercel will automatically detect Next.js
   - Click "Deploy"

3. **Automatic Configuration**:
   - Vercel will automatically:
     - Install dependencies (`npm install`)
     - Build the project (`npm run build`)
     - Deploy to production
   - Your app will be live at `https://your-project.vercel.app`

### Environment Variables
No environment variables are required for this application.

### Build Settings
Vercel will automatically detect:
- **Framework Preset**: Next.js
- **Build Command**: `next build` (auto-detected)
- **Output Directory**: `.next` (auto-detected)
- **Install Command**: `npm install` (auto-detected)

## 📁 Project Structure

```
call/
├── app/
│   ├── api/
│   │   └── simulate-calls/
│   │       └── route.ts          # API endpoint for simulation
│   ├── globals.css                # Global styles with Tailwind
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Main dashboard page
├── public/                        # Static assets (if any)
├── .gitignore
├── next.config.js                 # Next.js configuration
├── package.json                   # Dependencies
├── postcss.config.js             # PostCSS configuration
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
└── README.md                      # This file
```

## 🔧 How It Works

### Simulation Flow

1. **User Input**: User enters phone number, number of calls, and delay
2. **Validation**: Client-side validation checks format and limits
3. **API Request**: POST request to `/api/simulate-calls`
4. **Server Validation**: Server validates inputs again and checks rate limits
5. **Job Creation**: Server creates a simulation job with unique ID
6. **Sequential Processing**: 
   - For each call (1 to N):
     - Wait for specified delay
     - Generate random status
     - Store result with timestamp
7. **Progress Polling**: Frontend polls `/api/simulate-calls?jobId=...` every 500ms
8. **Real-time Updates**: Progress bar and status feed update in real-time
9. **Completion**: When all calls are processed, job status changes to "completed"

### API Endpoints

#### POST `/api/simulate-calls`
Starts a new simulation job.

**Request Body**:
```json
{
  "phone": "+8801712345678",
  "count": 10,
  "delay": 1
}
```

**Response**:
```json
{
  "jobId": "job_1234567890_abc123"
}
```

#### GET `/api/simulate-calls?jobId=<jobId>`
Gets the current progress of a simulation job.

**Response**:
```json
{
  "status": "running",
  "progress": 5,
  "total": 10,
  "results": [
    {
      "attempt": 1,
      "status": "Ringing",
      "timestamp": "2024-01-01T12:00:00.000Z"
    },
    ...
  ],
  "startTime": 1234567890
}
```

## 🛡️ Security & Rate Limiting

- **Rate Limiting**: 10 requests per minute per IP address
- **Input Validation**: Both client and server-side validation
- **Hard Limits**: 
  - Maximum 500 calls per simulation
  - Maximum 60 seconds delay
  - Phone number format validation
- **No Real Calls**: The application explicitly does not integrate with any telecom APIs

## 🎨 Customization

### Changing Status Options
Edit the `statuses` array in `app/api/simulate-calls/route.ts`:
```typescript
const statuses = ['Ringing', 'Busy', 'No Answer', 'Failed', 'Completed']
```

### Adjusting Rate Limits
Edit constants in `app/api/simulate-calls/route.ts`:
```typescript
const RATE_LIMIT_WINDOW = 60000 // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10 // Max requests per window
```

### Styling
All styles use Tailwind CSS. Modify `app/page.tsx` and `app/globals.css` to customize the appearance.

## 📝 License

This project is provided as-is for academic and demonstration purposes.

## 🤝 Contributing

This is a demonstration project. Feel free to fork and modify for your own purposes.

## ⚠️ Ethical Considerations

- **No Real Calls**: This application is designed to NEVER place real phone calls
- **Educational Purpose**: Intended for learning about web development, API design, and UI/UX
- **No Misuse**: Do not use this application to simulate harassment or spam
- **Compliance**: Ensure compliance with local laws and regulations when deploying

## 🐛 Troubleshooting

### Build Errors
- Ensure Node.js version 18+ is installed
- Run `npm install` to install all dependencies
- Clear `.next` folder and rebuild: `rm -rf .next && npm run build`

### API Errors
- Check browser console for error messages
- Verify rate limits haven't been exceeded
- Ensure inputs are within valid ranges

### Deployment Issues
- Verify `package.json` has correct scripts
- Check Vercel build logs for specific errors
- Ensure all files are committed to Git

## 📞 Support

For issues or questions, please refer to the code comments or create an issue in your repository.

---

**Remember**: This is a simulation-only application. No real calls are placed.

