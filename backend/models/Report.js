const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Report metadata
  type: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'custom'],
    required: true,
    index: true
  },
  
  period: {
    start: {
      type: Date,
      required: true
    },
    end: {
      type: Date,
      required: true
    }
  },

  // Overall metrics
  metrics: {
    // Time metrics (in milliseconds)
    totalTime: {
      type: Number,
      default: 0
    },
    productiveTime: {
      type: Number,
      default: 0
    },
    distractingTime: {
      type: Number,
      default: 0
    },
    neutralTime: {
      type: Number,
      default: 0
    },
    
    // Activity metrics
    totalVisits: {
      type: Number,
      default: 0
    },
    uniqueDomains: {
      type: Number,
      default: 0
    },
    totalClicks: {
      type: Number,
      default: 0
    },
    totalKeystrokes: {
      type: Number,
      default: 0
    },
    
    // Productivity score (0-100)
    productivityScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    
    // Focus sessions
    focusSessions: {
      total: {
        type: Number,
        default: 0
      },
      completed: {
        type: Number,
        default: 0
      },
      totalFocusTime: {
        type: Number,
        default: 0
      },
      averageSessionLength: {
        type: Number,
        default: 0
      }
    },
    
    // Blocked attempts
    blockedAttempts: {
      type: Number,
      default: 0
    }
  },

  // Category breakdown
  categoryBreakdown: [{
    category: {
      type: String,
      enum: ['productive', 'neutral', 'distracting', 'social', 'entertainment', 'shopping', 'news', 'other']
    },
    timeSpent: Number,
    percentage: Number,
    visits: Number,
    domains: [String]
  }],

  // Top sites
  topSites: [{
    domain: String,
    timeSpent: Number,
    visits: Number,
    category: String,
    lastVisit: Date,
    percentage: Number
  }],

  // Daily breakdown (for weekly/monthly reports)
  dailyBreakdown: [{
    date: Date,
    totalTime: Number,
    productiveTime: Number,
    distractingTime: Number,
    productivityScore: Number,
    focusSessions: Number,
    blockedAttempts: Number
  }],

  // Hourly patterns
  hourlyPattern: [{
    hour: {
      type: Number,
      min: 0,
      max: 23
    },
    timeSpent: Number,
    productivityScore: Number
  }],

  // Insights and recommendations
  insights: [{
    type: {
      type: String,
      enum: ['achievement', 'improvement', 'warning', 'tip', 'milestone']
    },
    title: String,
    description: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    actionable: {
      type: Boolean,
      default: false
    },
    action: String
  }],

  // Comparisons with previous periods
  comparison: {
    previousPeriod: {
      totalTime: Number,
      productivityScore: Number,
      focusSessions: Number
    },
    changes: {
      timeChange: Number, // percentage
      scoreChange: Number, // percentage
      focusChange: Number, // percentage
    },
    trend: {
      type: String,
      enum: ['improving', 'declining', 'stable']
    }
  },

  // Goals and achievements
  goals: [{
    type: {
      type: String,
      enum: ['productivity_score', 'focus_sessions', 'reduced_distractions', 'custom']
    },
    target: Number,
    achieved: Number,
    percentage: Number,
    status: {
      type: String,
      enum: ['achieved', 'in_progress', 'not_started', 'failed']
    }
  }],

  // Export and sharing
  sharing: {
    isPublic: {
      type: Boolean,
      default: false
    },
    shareId: {
      type: String,
      unique: true,
      sparse: true
    },
    sharedAt: Date,
    views: {
      type: Number,
      default: 0
    }
  },

  // Generation metadata
  generatedAt: {
    type: Date,
    default: Date.now
  },
  
  generationTime: {
    type: Number, // milliseconds taken to generate
    default: 0
  },
  
  version: {
    type: String,
    default: '1.0'
  },

  // Status
  status: {
    type: String,
    enum: ['generating', 'completed', 'failed', 'archived'],
    default: 'generating'
  },
  
  error: {
    message: String,
    stack: String
  }
});

// Update comparison data before saving
ReportSchema.pre('save', async function(next) {
  if (!this.isNew || this.comparison.previousPeriod) {
    return next();
  }
  
  try {
    await this.calculateComparison();
    next();
  } catch (error) {
    next(error);
  }
});

// Method to calculate comparison with previous period
ReportSchema.methods.calculateComparison = async function() {
  const periodLength = this.period.end - this.period.start;
  const previousEnd = new Date(this.period.start);
  const previousStart = new Date(this.period.start.getTime() - periodLength);
  
  const previousReport = await this.constructor.findOne({
    userId: this.userId,
    type: this.type,
    'period.start': previousStart,
    'period.end': previousEnd,
    status: 'completed'
  });
  
  if (previousReport) {
    this.comparison.previousPeriod = {
      totalTime: previousReport.metrics.totalTime,
      productivityScore: previousReport.metrics.productivityScore,
      focusSessions: previousReport.metrics.focusSessions.total
    };
    
    // Calculate percentage changes
    this.comparison.changes = {
      timeChange: this.calculatePercentageChange(
        previousReport.metrics.totalTime,
        this.metrics.totalTime
      ),
      scoreChange: this.calculatePercentageChange(
        previousReport.metrics.productivityScore,
        this.metrics.productivityScore
      ),
      focusChange: this.calculatePercentageChange(
        previousReport.metrics.focusSessions.total,
        this.metrics.focusSessions.total
      )
    };
    
    // Determine overall trend
    const scoreImprovement = this.comparison.changes.scoreChange > 5;
    const focusImprovement = this.comparison.changes.focusChange > 0;
    const balancedTime = Math.abs(this.comparison.changes.timeChange) < 20;
    
    if (scoreImprovement && (focusImprovement || balancedTime)) {
      this.comparison.trend = 'improving';
    } else if (this.comparison.changes.scoreChange < -10) {
      this.comparison.trend = 'declining';
    } else {
      this.comparison.trend = 'stable';
    }
  }
};

// Helper method to calculate percentage change
ReportSchema.methods.calculatePercentageChange = function(oldValue, newValue) {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return Math.round(((newValue - oldValue) / oldValue) * 100);
};

// Method to generate insights
ReportSchema.methods.generateInsights = function() {
  const insights = [];
  
  // Productivity score insights
  if (this.metrics.productivityScore >= 80) {
    insights.push({
      type: 'achievement',
      title: 'Excellent Productivity!',
      description: `Your productivity score of ${this.metrics.productivityScore}% is outstanding. Keep up the great work!`,
      severity: 'low'
    });
  } else if (this.metrics.productivityScore < 50) {
    insights.push({
      type: 'improvement',
      title: 'Room for Improvement',
      description: `Your productivity score is ${this.metrics.productivityScore}%. Consider using focus mode more often.`,
      severity: 'medium',
      actionable: true,
      action: 'Start a focus session'
    });
  }
  
  // Focus session insights
  if (this.metrics.focusSessions.total === 0 && this.type === 'daily') {
    insights.push({
      type: 'tip',
      title: 'Try Focus Mode',
      description: 'You haven\'t used focus mode today. Try a 25-minute focus session to boost productivity.',
      severity: 'low',
      actionable: true,
      action: 'Start focus session'
    });
  }
  
  // Distracting time warning
  const distractingPercentage = (this.metrics.distractingTime / this.metrics.totalTime) * 100;
  if (distractingPercentage > 40) {
    insights.push({
      type: 'warning',
      title: 'High Distraction Time',
      description: `${Math.round(distractingPercentage)}% of your time was spent on distracting sites. Consider blocking more sites.`,
      severity: 'high',
      actionable: true,
      action: 'Review blocked sites'
    });
  }
  
  // Improvement trends
  if (this.comparison.changes.scoreChange > 10) {
    insights.push({
      type: 'achievement',
      title: 'Productivity Trending Up!',
      description: `Your productivity has improved by ${this.comparison.changes.scoreChange}% compared to last period.`,
      severity: 'low'
    });
  }
  
  // Milestone achievements
  if (this.metrics.focusSessions.total >= 10 && this.type === 'weekly') {
    insights.push({
      type: 'milestone',
      title: 'Focus Master!',
      description: `You completed ${this.metrics.focusSessions.total} focus sessions this week. That's dedication!`,
      severity: 'low'
    });
  }
  
  this.insights = insights;
};

// Static method to generate daily report
ReportSchema.statics.generateDailyReport = async function(userId, date) {
  const TrackingData = require('./TrackingData');
  
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  const report = new this({
    userId,
    type: 'daily',
    period: {
      start: startOfDay,
      end: endOfDay
    }
  });
  
  try {
    // Get tracking data for the day
    const trackingData = await TrackingData.find({
      userId,
      date: { $gte: startOfDay, $lte: endOfDay }
    });
    
    // Calculate metrics
    await report.calculateMetrics(trackingData);
    
    // Generate insights
    report.generateInsights();
    
    report.status = 'completed';
    await report.save();
    
    return report;
  } catch (error) {
    report.status = 'failed';
    report.error = {
      message: error.message,
      stack: error.stack
    };
    await report.save();
    throw error;
  }
};

// Method to calculate all metrics from tracking data
ReportSchema.methods.calculateMetrics = async function(trackingData) {
  const startTime = Date.now();
  
  // Initialize metrics
  const metrics = {
    totalTime: 0,
    productiveTime: 0,
    distractingTime: 0,
    neutralTime: 0,
    totalVisits: 0,
    uniqueDomains: new Set(),
    totalClicks: 0,
    totalKeystrokes: 0,
    focusSessions: {
      total: 0,
      completed: 0,
      totalFocusTime: 0,
      averageSessionLength: 0
    },
    blockedAttempts: 0
  };
  
  const categoryBreakdown = {};
  const topSites = {};
  const hourlyPattern = Array(24).fill(0).map((_, hour) => ({
    hour,
    timeSpent: 0,
    productivityScore: 0
  }));
  
  // Process tracking data
  for (const entry of trackingData) {
    // Basic metrics
    metrics.totalTime += entry.timeSpent;
    metrics.totalVisits += entry.visits;
    metrics.uniqueDomains.add(entry.domain);
    metrics.totalClicks += entry.clicks || 0;
    metrics.totalKeystrokes += entry.keystrokes || 0;
    
    // Category-based time
    switch (entry.category) {
      case 'productive':
        metrics.productiveTime += entry.timeSpent;
        break;
      case 'distracting':
      case 'social':
      case 'entertainment':
        metrics.distractingTime += entry.timeSpent;
        break;
      default:
        metrics.neutralTime += entry.timeSpent;
    }
    
    // Category breakdown
    if (!categoryBreakdown[entry.category]) {
      categoryBreakdown[entry.category] = {
        category: entry.category,
        timeSpent: 0,
        visits: 0,
        domains: new Set()
      };
    }
    
    categoryBreakdown[entry.category].timeSpent += entry.timeSpent;
    categoryBreakdown[entry.category].visits += entry.visits;
    categoryBreakdown[entry.category].domains.add(entry.domain);
    
    // Top sites
    if (!topSites[entry.domain]) {
      topSites[entry.domain] = {
        domain: entry.domain,
        timeSpent: 0,
        visits: 0,
        category: entry.category,
        lastVisit: entry.endTime
      };
    }
    
    topSites[entry.domain].timeSpent += entry.timeSpent;
    topSites[entry.domain].visits += entry.visits;
    if (entry.endTime > topSites[entry.domain].lastVisit) {
      topSites[entry.domain].lastVisit = entry.endTime;
    }
    
    // Hourly pattern
    const hour = entry.startTime.getHours();
    hourlyPattern[hour].timeSpent += entry.timeSpent;
    
    // Focus sessions
    if (entry.focusSession.isInFocusMode) {
      metrics.focusSessions.totalFocusTime += entry.timeSpent;
    }
    
    if (entry.focusSession.wasBlocked) {
      metrics.blockedAttempts++;
    }
  }
  
  // Finalize metrics
  metrics.uniqueDomains = metrics.uniqueDomains.size;
  metrics.productivityScore = metrics.totalTime > 0 ? 
    Math.round((metrics.productiveTime / metrics.totalTime) * 100) : 0;
  
  // Convert category breakdown
  this.categoryBreakdown = Object.values(categoryBreakdown).map(cat => ({
    ...cat,
    domains: Array.from(cat.domains),
    percentage: metrics.totalTime > 0 ? 
      Math.round((cat.timeSpent / metrics.totalTime) * 100) : 0
  }));
  
  // Convert top sites and sort
  this.topSites = Object.values(topSites)
    .sort((a, b) => b.timeSpent - a.timeSpent)
    .slice(0, 10)
    .map(site => ({
      ...site,
      percentage: metrics.totalTime > 0 ? 
        Math.round((site.timeSpent / metrics.totalTime) * 100) : 0
    }));
  
  // Calculate hourly productivity scores
  this.hourlyPattern = hourlyPattern.map(hour => ({
    ...hour,
    productivityScore: hour.timeSpent > 0 ? 
      Math.round((hour.timeSpent / metrics.totalTime) * 100) : 0
  }));
  
  this.metrics = metrics;
  this.generationTime = Date.now() - startTime;
};

// Indexes for better performance
ReportSchema.index({ userId: 1, type: 1, 'period.start': 1 });
ReportSchema.index({ userId: 1, generatedAt: -1 });
ReportSchema.index({ 'sharing.shareId': 1 });
ReportSchema.index({ status: 1, generatedAt: 1 });

// TTL index to automatically delete old reports after 1 year
ReportSchema.index({ generatedAt: 1 }, { expireAfterSeconds: 31536000 }); // 1 year

module.exports = mongoose.model('Report', ReportSchema);
