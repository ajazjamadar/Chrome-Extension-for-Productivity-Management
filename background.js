// Background Service Worker - Core functionality
class ProductivityTracker {
  constructor() {
    this.activeTab = null;
    this.startTime = null;
    this.sessionData = {};
    this.blockedSites = [];
    this.focusMode = false;
    this.user = null;
    this.API_BASE = 'http://localhost:5000/api';
    
    this.init();
  }

  async init() {
    // Load user data and preferences
    await this.loadUserData();
    await this.loadBlockedSites();
    
    // Set up event listeners
    this.setupListeners();
    
    // Start tracking
    this.startTracking();
    
    // Set up daily report generation
    this.setupDailyReports();
    
    console.log('Focus Extension initialized successfully');
    console.log('Current blocked sites:', this.blockedSites);
  }

  setupListeners() {
    // Tab activation listener
    chrome.tabs.onActivated.addListener(async (activeInfo) => {
      await this.handleTabChange(activeInfo.tabId);
    });

    // Tab update listener (URL changes)
    chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        await this.handleTabChange(tabId, tab.url);
      }
    });

    // Window focus listener
    chrome.windows.onFocusChanged.addListener(async (windowId) => {
      if (windowId === chrome.windows.WINDOW_ID_NONE) {
        this.handleWindowBlur();
      } else {
        const tabs = await chrome.tabs.query({ active: true, windowId });
        if (tabs[0]) {
          await this.handleTabChange(tabs[0].id, tabs[0].url);
        }
      }
    });

    // Extension messages
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      // Handle message asynchronously
      this.handleMessage(request, sender, sendResponse)
        .catch(error => {
          console.error('Message handling error:', error);
          sendResponse({ error: error.message });
        });
      
      return true; // Keep message channel open for async response
    });

    // Alarm listener for periodic saves
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === 'saveData') {
        this.saveCurrentSession();
      } else if (alarm.name === 'dailyReport') {
        this.generateDailyReport();
      }
    });
  }

  async handleTabChange(tabId, url = null) {
    // Save current session data
    if (this.activeTab && this.startTime) {
      await this.saveTimeSpent();
    }

    // Get tab info if URL not provided
    if (!url) {
      try {
        const tab = await chrome.tabs.get(tabId);
        url = tab.url;
      } catch (error) {
        console.log('Could not get tab info:', error);
        return;
      }
    }

    // Check if site is blocked
    if (await this.isSiteBlocked(url)) {
      await this.blockSite(tabId, url);
      return;
    }

    // Start tracking new site
    this.activeTab = {
      id: tabId,
      url: url,
      domain: this.extractDomain(url)
    };
    this.startTime = Date.now();
  }

  async handleWindowBlur() {
    if (this.activeTab && this.startTime) {
      await this.saveTimeSpent();
      this.activeTab = null;
      this.startTime = null;
    }
  }

  async saveTimeSpent() {
    if (!this.activeTab || !this.startTime) return;

    const timeSpent = Date.now() - this.startTime;
    const domain = this.activeTab.domain;
    
    if (timeSpent < 1000) return; // Ignore very short visits

    // Get today's date
    const today = new Date().toDateString();
    
    // Load existing data
    const result = await chrome.storage.local.get(['dailyData']);
    let dailyData = result.dailyData || {};
    
    if (!dailyData[today]) {
      dailyData[today] = {};
    }
    
    if (!dailyData[today][domain]) {
      dailyData[today][domain] = {
        timeSpent: 0,
        visits: 0,
        lastVisit: Date.now()
      };
    }
    
    dailyData[today][domain].timeSpent += timeSpent;
    dailyData[today][domain].visits += 1;
    dailyData[today][domain].lastVisit = Date.now();
    
    // Save to local storage
    await chrome.storage.local.set({ dailyData });
    
    // Sync to backend if user is logged in
    if (this.user) {
      await this.syncToBackend(domain, timeSpent);
    }
  }

  async saveCurrentSession() {
    // Save the current session data
    await this.saveTimeSpent();
    
    // Additional session saving logic can be added here
    console.log('Current session saved');
  }

  async syncToBackend(domain, timeSpent) {
    try {
      const response = await fetch(`${this.API_BASE}/tracking/record`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.user.token}`
        },
        body: JSON.stringify({
          domain,
          timeSpent,
          timestamp: Date.now()
        })
      });
    } catch (error) {
      console.log('Sync error:', error);
    }
  }

  async isSiteBlocked(url) {
    if (!url) return false;
    
    const domain = this.extractDomain(url);
    if (!domain) return false;
    
    console.log('Checking if site is blocked:', domain);
    console.log('Current blocked sites:', this.blockedSites);
    console.log('Focus mode active:', this.focusMode);
    
    // Skip checking internal chrome pages and extension pages
    if (url.startsWith('chrome://') || url.startsWith('chrome-extension://')) {
      return false;
    }
    
    // Check permanent blocked sites
    if (this.blockedSites && this.blockedSites.length > 0) {
      const isBlocked = this.blockedSites.some(site => {
        const normalizedSite = site.toLowerCase().replace(/^www\./, '');
        const normalizedDomain = domain.toLowerCase().replace(/^www\./, '');
        return normalizedDomain.includes(normalizedSite) || normalizedSite.includes(normalizedDomain);
      });
      
      if (isBlocked) {
        console.log('Site blocked by permanent block list:', domain);
        return true;
      }
    }
    
    // Check focus mode
    if (this.focusMode) {
      const focusData = await chrome.storage.local.get(['focusSession']);
      if (focusData.focusSession && focusData.focusSession.active) {
        const focusSites = focusData.focusSession.blockedSites || [];
        if (focusSites.some(site => domain.includes(site))) {
          console.log('Site blocked by focus session:', domain);
          return true;
        }
      }
    }
    
    return false;
  }

  async blockSite(tabId, url) {
    console.log('Blocking site - TabID:', tabId, 'URL:', url);
    
    const domain = this.extractDomain(url);
    console.log('Extracted domain:', domain);
    
    const blockedPageUrl = chrome.runtime.getURL('blocked.html') + 
                          `?site=${encodeURIComponent(domain)}&original=${encodeURIComponent(url)}`;
    
    console.log('Redirecting to blocked page:', blockedPageUrl);
    
    try {
      await chrome.tabs.update(tabId, { url: blockedPageUrl });
      console.log('Successfully redirected to blocked page');
    } catch (error) {
      console.error('Error blocking site:', error);
    }
  }

  extractDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return '';
    }
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'getTodayStats':
          sendResponse(await this.getTodayStats());
          break;
          
        case 'startFocusMode':
          await this.startFocusMode(request.duration, request.blockedSites);
          sendResponse({ success: true });
          break;
          
        case 'stopFocusMode':
          await this.stopFocusMode();
          sendResponse({ success: true });
          break;
          
        case 'getFocusStatus':
          sendResponse(await this.getFocusStatus());
          break;
          
        case 'addBlockedSite':
          console.log('Received addBlockedSite message for:', request.site);
          await this.addBlockedSite(request.site);
          sendResponse({ success: true });
          break;
          
        case 'removeBlockedSite':
          await this.removeBlockedSite(request.site);
          sendResponse({ success: true });
          break;
          
        case 'getBlockedSites':
          sendResponse(await this.getBlockedSites());
          break;
          
        case 'addFocusBlockedSite':
          console.log('Received addFocusBlockedSite message for:', request.site);
          await this.addFocusBlockedSite(request.site);
          sendResponse({ success: true });
          break;
          
        case 'removeFocusBlockedSite':
          await this.removeFocusBlockedSite(request.site);
          sendResponse({ success: true });
          break;
          
        case 'getFocusBlockedSites':
          sendResponse(await this.getFocusBlockedSites());
          break;
          
        case 'login':
          sendResponse(await this.handleLogin(request.credentials));
          break;
          
        case 'getUser':
          const result = await chrome.storage.local.get(['user']);
          sendResponse({ user: result.user || null });
          break;
          
        case 'logout':
          await this.handleLogout();
          sendResponse({ success: true });
          break;
          
        case 'getWeeklyReport':
          sendResponse(await this.getWeeklyReport());
          break;
          
        case 'getProductivityScore':
          sendResponse(await this.getProductivityScore());
          break;
          
        default:
          console.warn('Unknown action:', request.action);
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ error: error.message });
    }
  }

  async getTodayStats() {
    const today = new Date().toDateString();
    const result = await chrome.storage.local.get(['dailyData']);
    const dailyData = result.dailyData || {};
    
    return dailyData[today] || {};
  }

  async startFocusMode(duration, blockedSites) {
    this.focusMode = true;
    const endTime = Date.now() + (duration * 60 * 1000);
    
    await chrome.storage.local.set({
      focusSession: {
        active: true,
        startTime: Date.now(),
        endTime: endTime,
        blockedSites: blockedSites || []
      }
    });
    
    // Set alarm to end focus mode
    chrome.alarms.create('endFocus', { when: endTime });
    
    // Update badge
    chrome.action.setBadgeText({ text: 'FOCUS' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF6B6B' });
  }

  async stopFocusMode() {
    this.focusMode = false;
    
    await chrome.storage.local.set({
      focusSession: { active: false }
    });
    
    chrome.alarms.clear('endFocus');
    chrome.action.setBadgeText({ text: '' });
  }

  async getFocusStatus() {
    try {
      const result = await chrome.storage.local.get(['focusSession']);
      return result.focusSession || { active: false };
    } catch (error) {
      console.error('Error getting focus status:', error);
      return { active: false };
    }
  }

  async getFocusBlockedSites() {
    try {
      const result = await chrome.storage.local.get(['focusBlockedSites']);
      return result.focusBlockedSites || [];
    } catch (error) {
      console.error('Error getting focus blocked sites:', error);
      return [];
    }
  }

  async addFocusBlockedSite(site) {
    console.log('Adding focus blocked site:', site);
    
    try {
      const result = await chrome.storage.local.get(['focusBlockedSites']);
      let focusBlockedSites = result.focusBlockedSites || [];
      
      console.log('Current focus blocked sites before adding:', focusBlockedSites);
      
      if (!focusBlockedSites.includes(site)) {
        focusBlockedSites.push(site);
        await chrome.storage.local.set({ focusBlockedSites });
        console.log('Focus blocked site added! New list:', focusBlockedSites);
      } else {
        console.log('Focus blocked site already in list');
      }
    } catch (error) {
      console.error('Error adding focus blocked site:', error);
      throw error;
    }
  }

  async removeFocusBlockedSite(site) {
    console.log('Removing focus blocked site:', site);
    
    try {
      const result = await chrome.storage.local.get(['focusBlockedSites']);
      let focusBlockedSites = result.focusBlockedSites || [];
      
      const index = focusBlockedSites.indexOf(site);
      if (index > -1) {
        focusBlockedSites.splice(index, 1);
        await chrome.storage.local.set({ focusBlockedSites });
        console.log('Focus blocked site removed! New list:', focusBlockedSites);
      }
    } catch (error) {
      console.error('Error removing focus blocked site:', error);
      throw error;
    }
  }

  async addBlockedSite(site) {
    console.log('Adding blocked site:', site);
    
    const result = await chrome.storage.local.get(['blockedSites']);
    let blockedSites = result.blockedSites || [];
    
    console.log('Current blocked sites before adding:', blockedSites);
    
    if (!blockedSites.includes(site)) {
      blockedSites.push(site);
      await chrome.storage.local.set({ blockedSites });
      this.blockedSites = blockedSites;
      
      console.log('Site added! New blocked sites list:', blockedSites);
      
      // Sync to backend
      if (this.user) {
        await this.syncBlockedSitesToBackend();
      }
    } else {
      console.log('Site already in blocked list');
    }
  }

  async removeBlockedSite(site) {
    const result = await chrome.storage.local.get(['blockedSites']);
    let blockedSites = result.blockedSites || [];
    
    blockedSites = blockedSites.filter(s => s !== site);
    await chrome.storage.local.set({ blockedSites });
    this.blockedSites = blockedSites;
    
    // Sync to backend
    if (this.user) {
      await this.syncBlockedSitesToBackend();
    }
  }

  async getBlockedSites() {
    const result = await chrome.storage.local.get(['blockedSites']);
    return result.blockedSites || [];
  }

  async handleLogin(credentials) {
    try {
      console.log('Background: handleLogin called with credentials:', credentials);
      
      const response = await fetch(`${this.API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      
      console.log('Background: API response status:', response.status);
      
      const data = await response.json();
      console.log('Background: API response data:', data);
      
      if (data.success) {
        this.user = data.user;
        await chrome.storage.local.set({ user: data.user });
        
        // Sync local data to backend
        await this.syncLocalDataToBackend();
        
        console.log('Background: Login successful, user stored:', data.user);
        return { success: true, user: data.user };
      } else {
        console.log('Background: Login failed, error:', data.message);
        return { success: false, error: data.message };
      }
    } catch (error) {
      console.error('Background: Login error:', error);
      return { success: false, error: 'Connection failed' };
    }
  }

  async handleLogout() {
    this.user = null;
    await chrome.storage.local.remove(['user']);
  }

  async syncLocalDataToBackend() {
    // Sync blocked sites
    await this.syncBlockedSitesToBackend();
    
    // Sync daily data
    const result = await chrome.storage.local.get(['dailyData']);
    if (result.dailyData) {
      try {
        await fetch(`${this.API_BASE}/tracking/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.user.token}`
          },
          body: JSON.stringify({ dailyData: result.dailyData })
        });
      } catch (error) {
        console.log('Sync error:', error);
      }
    }
  }

  async syncBlockedSitesToBackend() {
    try {
      await fetch(`${this.API_BASE}/users/blocked-sites`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.user.token}`
        },
        body: JSON.stringify({ blockedSites: this.blockedSites })
      });
    } catch (error) {
      console.log('Sync error:', error);
    }
  }

  async loadUserData() {
    const result = await chrome.storage.local.get(['user']);
    this.user = result.user || null;
  }

  async loadBlockedSites() {
    const result = await chrome.storage.local.get(['blockedSites']);
    this.blockedSites = result.blockedSites || [];
  }

  startTracking() {
    // Set up periodic data saving
    chrome.alarms.create('saveData', { periodInMinutes: 1 });
  }

  setupDailyReports() {
    // Set up daily report generation at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    chrome.alarms.create('dailyReport', { when: tomorrow.getTime() });
  }

  async generateDailyReport() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateKey = yesterday.toDateString();
    
    const result = await chrome.storage.local.get(['dailyData']);
    const dailyData = result.dailyData || {};
    
    if (dailyData[dateKey]) {
      // Generate productivity score and insights
      const report = this.calculateProductivityReport(dailyData[dateKey]);
      
      // Save report
      const reportsResult = await chrome.storage.local.get(['reports']);
      let reports = reportsResult.reports || {};
      reports[dateKey] = report;
      
      await chrome.storage.local.set({ reports });
      
      // Sync to backend
      if (this.user) {
        await this.syncReportToBackend(dateKey, report);
      }
      
      // Show notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Daily Productivity Report Ready!',
        message: `Productivity Score: ${report.score}/100`
      });
    }
    
    // Schedule next report
    this.setupDailyReports();
  }

  calculateProductivityReport(dayData) {
    const productiveSites = ['github.com', 'stackoverflow.com', 'docs.google.com', 'notion.so'];
    const distractingSites = ['youtube.com', 'facebook.com', 'instagram.com', 'twitter.com', 'reddit.com'];
    
    let totalTime = 0;
    let productiveTime = 0;
    let distractingTime = 0;
    let topSites = [];
    
    for (const [domain, data] of Object.entries(dayData)) {
      totalTime += data.timeSpent;
      topSites.push({ domain, timeSpent: data.timeSpent, visits: data.visits });
      
      if (productiveSites.some(site => domain.includes(site))) {
        productiveTime += data.timeSpent;
      }
      
      if (distractingSites.some(site => domain.includes(site))) {
        distractingTime += data.timeSpent;
      }
    }
    
    topSites.sort((a, b) => b.timeSpent - a.timeSpent);
    
    const productivityRatio = totalTime > 0 ? productiveTime / totalTime : 0;
    const distractionRatio = totalTime > 0 ? distractingTime / totalTime : 0;
    
    let score = Math.max(0, Math.min(100, 
      (productivityRatio * 60) + 
      ((1 - distractionRatio) * 40)
    ));
    
    return {
      score: Math.round(score),
      totalTime,
      productiveTime,
      distractingTime,
      topSites: topSites.slice(0, 10),
      insights: this.generateInsights(productivityRatio, distractionRatio, topSites)
    };
  }

  generateInsights(productivityRatio, distractionRatio, topSites) {
    const insights = [];
    
    if (productivityRatio > 0.6) {
      insights.push("Great job! You spent most of your time on productive activities.");
    } else if (productivityRatio < 0.3) {
      insights.push("Consider focusing more on productive tasks tomorrow.");
    }
    
    if (distractionRatio > 0.4) {
      insights.push("Try to reduce time on distracting websites.");
    }
    
    if (topSites.length > 0) {
      const topSite = topSites[0];
      const hours = Math.floor(topSite.timeSpent / (1000 * 60 * 60));
      const minutes = Math.floor((topSite.timeSpent % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        insights.push(`You spent ${hours}h ${minutes}m on ${topSite.domain}.`);
      } else {
        insights.push(`You spent ${minutes}m on ${topSite.domain}.`);
      }
    }
    
    return insights;
  }

  async getWeeklyReport() {
    const reports = await chrome.storage.local.get(['reports']);
    const dailyReports = reports.reports || {};
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const weeklyData = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekAgo);
      date.setDate(date.getDate() + i);
      const dateKey = date.toDateString();
      
      weeklyData.push({
        date: dateKey,
        data: dailyReports[dateKey] || { score: 0, totalTime: 0 }
      });
    }
    
    return weeklyData;
  }

  async getProductivityScore() {
    const today = new Date().toDateString();
    const todayStats = await this.getTodayStats();
    
    if (Object.keys(todayStats).length === 0) {
      return { score: 0, message: "Start browsing to see your productivity score!" };
    }
    
    const report = this.calculateProductivityReport(todayStats);
    return {
      score: report.score,
      message: report.insights[0] || "Keep up the good work!"
    };
  }
}

// Initialize the tracker
new ProductivityTracker();
