const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email'
    ]
  },
  password: {
    type: String,
    required: function() {
      return !this.googleId; // Password required if not Google OAuth
    },
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include password in queries by default
  },
  avatar: {
    type: String,
    default: null
  },

  // OAuth Information
  googleId: {
    type: String,
    default: null
  },
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,

  // Productivity Settings
  settings: {
    // Blocked Sites
    blockedSites: [{
      type: String,
      lowercase: true
    }],
    
    // Default focus duration (minutes)
    defaultFocusDuration: {
      type: Number,
      default: 25,
      min: 5,
      max: 180
    },
    
    // Work hours for better insights
    workHours: {
      start: {
        type: String,
        default: '09:00'
      },
      end: {
        type: String,
        default: '17:00'
      }
    },
    
    // Timezone
    timezone: {
      type: String,
      default: 'UTC'
    },
    
    // Notification preferences
    notifications: {
      dailyReport: {
        type: Boolean,
        default: true
      },
      weeklyReport: {
        type: Boolean,
        default: true
      },
      focusReminders: {
        type: Boolean,
        default: true
      }
    },
    
    // Privacy settings
    privacy: {
      shareStatistics: {
        type: Boolean,
        default: false
      },
      dataRetention: {
        type: Number,
        default: 365 // days
      }
    }
  },

  // Subscription Information
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'premium', 'enterprise'],
      default: 'free'
    },
    startDate: Date,
    endDate: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  },

  // Usage Statistics
  stats: {
    totalTimeTracked: {
      type: Number,
      default: 0
    },
    totalSitesBlocked: {
      type: Number,
      default: 0
    },
    totalFocusSessions: {
      type: Number,
      default: 0
    },
    longestStreak: {
      type: Number,
      default: 0
    },
    currentStreak: {
      type: Number,
      default: 0
    },
    lastActiveDate: Date
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
});

// Update timestamp on save
UserSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
UserSchema.methods.generateAuthToken = function() {
  const payload = {
    id: this._id,
    email: this.email,
    name: this.name
  };
  
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Get public profile
UserSchema.methods.getPublicProfile = function() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    isEmailVerified: this.isEmailVerified,
    settings: this.settings,
    subscription: this.subscription,
    stats: this.stats,
    createdAt: this.createdAt,
    lastLogin: this.lastLogin
  };
};

// Update last login
UserSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

// Add blocked site
UserSchema.methods.addBlockedSite = function(site) {
  const normalizedSite = site.toLowerCase().replace(/^www\./, '');
  
  if (!this.settings.blockedSites.includes(normalizedSite)) {
    this.settings.blockedSites.push(normalizedSite);
    this.stats.totalSitesBlocked += 1;
  }
  
  return this.save();
};

// Remove blocked site
UserSchema.methods.removeBlockedSite = function(site) {
  const normalizedSite = site.toLowerCase().replace(/^www\./, '');
  const index = this.settings.blockedSites.indexOf(normalizedSite);
  
  if (index > -1) {
    this.settings.blockedSites.splice(index, 1);
  }
  
  return this.save();
};

// Update productivity stats
UserSchema.methods.updateStats = function(statsUpdate) {
  Object.assign(this.stats, statsUpdate);
  this.stats.lastActiveDate = new Date();
  return this.save();
};

// Check if user is premium
UserSchema.methods.isPremium = function() {
  return this.subscription.plan !== 'free' && 
         this.subscription.isActive && 
         this.subscription.endDate > new Date();
};

// Indexes for better performance
UserSchema.index({ email: 1 });
UserSchema.index({ googleId: 1 });
UserSchema.index({ 'stats.lastActiveDate': 1 });
UserSchema.index({ createdAt: 1 });

// Compound index for active users
UserSchema.index({ isActive: 1, 'subscription.isActive': 1 });

module.exports = mongoose.model('User', UserSchema);
