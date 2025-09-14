const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration for Chrome extension
const corsOptions = {
  origin: function (origin, callback) {
    // Allow chrome extension, localhost, and null origin
    if (!origin || origin.startsWith('chrome-extension://') || origin.includes('localhost')) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all for demo
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'Productivity Tracker API is running (demo mode - no database)' 
  });
});

// Test endpoint for debugging
app.get('/test', (req, res) => {
  res.json({
    message: 'Test endpoint working',
    timestamp: new Date().toISOString(),
    server: 'Demo mode'
  });
});

// Test POST endpoint
app.post('/test', (req, res) => {
  console.log('Test POST received:', req.body);
  res.json({
    message: 'Test POST successful',
    received: req.body,
    timestamp: new Date().toISOString()
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Productivity Tracker API - Demo Mode',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth/*',
      tracking: '/api/tracking/*',
      users: '/api/users/*',
      reports: '/api/reports/*'
    },
    note: 'Running in demo mode without database connection'
  });
});

// Mock auth endpoints
app.post('/api/auth/register', (req, res) => {
  res.json({ 
    success: true, 
    message: 'User registered successfully (demo mode)',
    user: { 
      id: 'demo-user-' + Date.now(), 
      email: req.body.email,
      name: req.body.name || req.body.email.split('@')[0],
      provider: 'email'
    },
    token: 'demo-jwt-token-' + Date.now()
  });
});

app.post('/api/auth/login', (req, res) => {
  console.log('Backend: Received login request:', req.body);
  
  const { credentials } = req.body;
  
  // Handle Google OAuth login
  if (credentials && credentials.provider === 'google') {
    console.log('Backend: Processing Google login for user:', credentials.user);
    
    res.json({ 
      success: true, 
      message: 'Google login successful (demo mode)',
      user: {
        id: credentials.user.id,
        email: credentials.user.email,
        name: credentials.user.name,
        provider: 'google',
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(credentials.user.name)}&background=4285f4&color=fff`
      },
      token: credentials.user.token
    });
  } else {
    console.log('Backend: Processing regular email login');
    
    // Handle regular email/password login
    res.json({ 
      success: true, 
      message: 'Login successful (demo mode)',
      user: { 
        id: 'demo-user-1', 
        email: req.body.email || credentials?.email || 'demo@example.com',
        name: req.body.name || 'Demo User',
        provider: 'email'
      },
      token: 'demo-jwt-token-' + Date.now()
    });
  }
});

app.post('/api/auth/google', (req, res) => {
  // Dedicated Google OAuth endpoint
  res.json({ 
    success: true, 
    message: 'Google OAuth successful (demo mode)',
    user: {
      id: 'google-demo-user-' + Date.now(),
      email: req.body.email || 'demo.user@gmail.com',
      name: req.body.name || 'Demo Google User',
      provider: 'google',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(req.body.name || 'Demo Google User')}&background=4285f4&color=fff`
    },
    token: 'demo-google-jwt-token-' + Date.now()
  });
});

// Mock tracking endpoints
app.post('/api/tracking/record', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Activity recorded (demo mode)',
    data: req.body
  });
});

app.post('/api/tracking/sync', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Data synced successfully (demo mode)',
    data: req.body
  });
});

app.get('/api/tracking/daily', (req, res) => {
  res.json({
    success: true,
    data: {
      totalTime: 480, // 8 hours in minutes
      productiveTime: 360, // 6 hours
      categories: {
        productive: 360,
        social: 60,
        entertainment: 60
      },
      websites: [
        { domain: 'github.com', time: 120, category: 'productive' },
        { domain: 'stackoverflow.com', time: 90, category: 'productive' },
        { domain: 'youtube.com', time: 60, category: 'entertainment' }
      ]
    }
  });
});

// Mock user endpoints
app.get('/api/users/profile', (req, res) => {
  res.json({
    success: true,
    user: {
      id: 'demo-user-1',
      email: 'demo@example.com',
      name: 'Demo User',
      settings: {
        dailyGoal: 480,
        notifications: true
      }
    }
  });
});

app.put('/api/users/blocked-sites', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Blocked sites updated (demo mode)',
    blockedSites: req.body.blockedSites
  });
});

app.get('/api/users/blocked-sites', (req, res) => {
  res.json({
    success: true,
    blockedSites: ['facebook.com', 'twitter.com', 'instagram.com']
  });
});

// Mock reports endpoints
app.get('/api/reports/daily', (req, res) => {
  res.json({
    success: true,
    report: {
      date: new Date().toISOString().split('T')[0],
      productivityScore: 75,
      totalTime: 480,
      focusTime: 360,
      distractionTime: 120,
      topSites: ['github.com', 'stackoverflow.com', 'youtube.com']
    }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Endpoint not found' 
  });
});

// Start server
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Demo Server running on port ${PORT}`);
  console.log(`📊 API Documentation: http://localhost:${PORT}/api`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
  console.log(`⚠️  Running in DEMO mode - no database required`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = app;