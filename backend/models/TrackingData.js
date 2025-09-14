const mongoose = require('mongoose');

const TrackingDataSchema = new mongoose.Schema({
  // User reference
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  // Date information
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  // Website information
  domain: {
    type: String,
    required: true,
    lowercase: true,
    index: true
  },
  
  fullUrl: {
    type: String,
    required: true
  },
  
  title: {
    type: String,
    default: ''
  },
  
  favicon: {
    type: String,
    default: ''
  },

  // Time tracking
  timeSpent: {
    type: Number,
    required: true,
    min: 0 // milliseconds
  },
  
  visits: {
    type: Number,
    default: 1,
    min: 1
  },
  
  // Session information
  sessionId: {
    type: String,
    index: true
  },
  
  // Activity data
  activeTime: {
    type: Number,
    default: 0 // Time when user was actually active (not idle)
  },
  
  scrollDepth: {
    type: Number,
    default: 0,
    min: 0,
    max: 100 // Percentage
  },
  
  clicks: {
    type: Number,
    default: 0
  },
  
  keystrokes: {
    type: Number,
    default: 0
  },

  // Classification
  category: {
    type: String,
    enum: ['productive', 'neutral', 'distracting', 'social', 'entertainment', 'shopping', 'news', 'other'],
    default: 'other'
  },
  
  subcategory: {
    type: String,
    default: ''
  },

  // Focus session information
  focusSession: {
    isInFocusMode: {
      type: Boolean,
      default: false
    },
    focusSessionId: {
      type: String,
      default: null
    },
    wasBlocked: {
      type: Boolean,
      default: false
    }
  },

  // Device and browser information
  deviceInfo: {
    userAgent: String,
    platform: String,
    language: String,
    screenResolution: String,
    browserVersion: String
  },

  // Timestamps
  startTime: {
    type: Date,
    required: true
  },
  
  endTime: {
    type: Date,
    required: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
TrackingDataSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Automatically categorize websites
TrackingDataSchema.pre('save', function(next) {
  if (!this.isModified('domain') || this.category !== 'other') {
    return next();
  }
  
  this.category = this.categorizeWebsite(this.domain);
  next();
});

// Method to categorize websites
TrackingDataSchema.methods.categorizeWebsite = function(domain) {
  const productiveSites = [
    'github.com', 'stackoverflow.com', 'docs.google.com', 'notion.so',
    'trello.com', 'slack.com', 'zoom.us', 'microsoft.com', 'coursera.org',
    'udemy.com', 'khanacademy.org', 'codecademy.com', 'freecodecamp.org',
    'developer.mozilla.org', 'w3schools.com', 'medium.com'
  ];
  
  const distractingSites = [
    'youtube.com', 'facebook.com', 'instagram.com', 'twitter.com',
    'reddit.com', 'tiktok.com', 'netflix.com', 'twitch.tv',
    'discord.com', 'snapchat.com', 'pinterest.com'
  ];
  
  const socialSites = [
    'facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com',
    'snapchat.com', 'discord.com', 'telegram.org', 'whatsapp.com'
  ];
  
  const entertainmentSites = [
    'youtube.com', 'netflix.com', 'hulu.com', 'disney.com',
    'twitch.tv', 'spotify.com', 'soundcloud.com', 'tiktok.com'
  ];
  
  const shoppingSites = [
    'amazon.com', 'ebay.com', 'walmart.com', 'target.com',
    'etsy.com', 'shopify.com', 'alibaba.com'
  ];
  
  const newsSites = [
    'cnn.com', 'bbc.com', 'reuters.com', 'nytimes.com',
    'washingtonpost.com', 'theguardian.com', 'npr.org'
  ];
  
  // Check categories
  if (productiveSites.some(site => domain.includes(site))) {
    return 'productive';
  } else if (distractingSites.some(site => domain.includes(site))) {
    return 'distracting';
  } else if (socialSites.some(site => domain.includes(site))) {
    return 'social';
  } else if (entertainmentSites.some(site => domain.includes(site))) {
    return 'entertainment';
  } else if (shoppingSites.some(site => domain.includes(site))) {
    return 'shopping';
  } else if (newsSites.some(site => domain.includes(site))) {
    return 'news';
  } else {
    return 'neutral';
  }
};

// Calculate productivity score for this entry
TrackingDataSchema.methods.getProductivityScore = function() {
  const categoryScores = {
    productive: 100,
    neutral: 60,
    social: 40,
    news: 50,
    shopping: 30,
    entertainment: 20,
    distracting: 10
  };
  
  const baseScore = categoryScores[this.category] || 50;
  
  // Adjust based on activity level
  const activityRatio = this.activeTime / this.timeSpent;
  const activityMultiplier = 0.5 + (activityRatio * 0.5); // 0.5 to 1.0
  
  return Math.round(baseScore * activityMultiplier);
};

// Static method to get user's daily summary
TrackingDataSchema.statics.getDailySummary = async function(userId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  const data = await this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        date: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: '$domain',
        totalTime: { $sum: '$timeSpent' },
        totalActiveTime: { $sum: '$activeTime' },
        totalVisits: { $sum: '$visits' },
        category: { $first: '$category' },
        lastVisit: { $max: '$endTime' }
      }
    },
    {
      $sort: { totalTime: -1 }
    }
  ]);
  
  return data;
};

// Static method to get user's category breakdown
TrackingDataSchema.statics.getCategoryBreakdown = async function(userId, startDate, endDate) {
  return await this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$category',
        totalTime: { $sum: '$timeSpent' },
        totalActiveTime: { $sum: '$activeTime' },
        totalVisits: { $sum: '$visits' },
        uniqueDomains: { $addToSet: '$domain' }
      }
    },
    {
      $addFields: {
        domainCount: { $size: '$uniqueDomains' }
      }
    },
    {
      $sort: { totalTime: -1 }
    }
  ]);
};

// Static method to get productivity trend
TrackingDataSchema.statics.getProductivityTrend = async function(userId, days = 7) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return await this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          day: { $dayOfMonth: '$date' }
        },
        totalTime: { $sum: '$timeSpent' },
        productiveTime: {
          $sum: {
            $cond: [
              { $in: ['$category', ['productive']] },
              '$timeSpent',
              0
            ]
          }
        },
        distractingTime: {
          $sum: {
            $cond: [
              { $in: ['$category', ['distracting', 'social', 'entertainment']] },
              '$timeSpent',
              0
            ]
          }
        }
      }
    },
    {
      $addFields: {
        date: {
          $dateFromParts: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          }
        },
        productivityScore: {
          $cond: [
            { $eq: ['$totalTime', 0] },
            0,
            {
              $multiply: [
                {
                  $divide: ['$productiveTime', '$totalTime']
                },
                100
              ]
            }
          ]
        }
      }
    },
    {
      $sort: { date: 1 }
    }
  ]);
};

// Compound indexes for better query performance
TrackingDataSchema.index({ userId: 1, date: 1 });
TrackingDataSchema.index({ userId: 1, domain: 1, date: 1 });
TrackingDataSchema.index({ userId: 1, category: 1, date: 1 });
TrackingDataSchema.index({ userId: 1, 'focusSession.focusSessionId': 1 });
TrackingDataSchema.index({ domain: 1, createdAt: 1 });

// TTL index to automatically delete old data after 2 years
TrackingDataSchema.index({ createdAt: 1 }, { expireAfterSeconds: 63072000 }); // 2 years

module.exports = mongoose.model('TrackingData', TrackingDataSchema);
