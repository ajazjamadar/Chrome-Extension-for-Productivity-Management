// Popup JavaScript - Advanced functionality with animations
class ProductivityPopup {
  constructor() {
    this.currentTab = 'dashboard';
    this.user = null;
    this.focusTimer = null;
    this.charts = {};
    
    this.init();
  }

  async init() {
    // Show loading screen initially
    this.showLoading();
    
    // Initialize components
    await this.loadUserData();
    this.setupEventListeners();
    this.setupTabNavigation();
    
    // Load initial data
    await this.loadDashboardData();
    await this.loadBlockedSites();
    
    // Hide loading and show app
    this.hideLoading();
    
    // Setup periodic updates
    this.setupPeriodicUpdates();
  }

  showLoading() {
    document.getElementById('loadingScreen').style.display = 'flex';
    document.getElementById('app').style.display = 'none';
  }

  hideLoading() {
    setTimeout(() => {
      document.getElementById('loadingScreen').style.display = 'none';
      document.getElementById('app').style.display = 'block';
    }, 1000); // Show loading for at least 1 second for smooth experience
  }

  setupEventListeners() {
    // Login/Logout
    document.getElementById('loginBtn').addEventListener('click', () => this.showLoginModal());
    document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
    document.getElementById('closeLoginModal').addEventListener('click', () => this.hideLoginModal());
    document.getElementById('loginForm').addEventListener('submit', (e) => this.handleLogin(e));
    document.getElementById('googleAuthBtn').addEventListener('click', () => this.handleGoogleAuth());

    // Dashboard
    document.getElementById('refreshBtn').addEventListener('click', () => this.refreshDashboard());

    // Focus Mode
    document.querySelectorAll('.duration-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.selectDuration(e));
    });
    document.getElementById('startFocusBtn').addEventListener('click', () => this.startFocusMode());
    document.getElementById('stopFocusBtn').addEventListener('click', () => this.stopFocusMode());

    // Site Blocking
    document.getElementById('addSiteBtn').addEventListener('click', () => this.addBlockedSite());
    document.getElementById('newSiteInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.addBlockedSite();
    });
    document.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.quickAddSite(e));
    });

    // Focus Mode Site Blocking - with null checks
    const addFocusSiteBtn = document.getElementById('addFocusSiteBtn');
    const focusSiteInput = document.getElementById('focusSiteInput');
    
    if (addFocusSiteBtn) {
      addFocusSiteBtn.addEventListener('click', () => this.addFocusBlockedSite());
    }
    
    if (focusSiteInput) {
      focusSiteInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.addFocusBlockedSite();
      });
    }

    // Reports
    document.querySelectorAll('.report-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.switchReportPeriod(e));
    });

    // Modal close on outside click
    document.getElementById('loginModal').addEventListener('click', (e) => {
      if (e.target.id === 'loginModal') this.hideLoginModal();
    });
  }

  setupTabNavigation() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tabName = e.currentTarget.dataset.tab;
        this.switchTab(tabName);
      });
    });
  }

  switchTab(tabName) {
    // Remove active class from all tabs and content
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    // Add active class to selected tab and content
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(tabName).classList.add('active');

    this.currentTab = tabName;

    // Load tab-specific data
    switch (tabName) {
      case 'dashboard':
        this.loadDashboardData();
        break;
      case 'focus':
        this.loadFocusData();
        break;
      case 'blocking':
        this.loadBlockedSites();
        break;
      case 'reports':
        this.loadReportsData();
        break;
    }
  }

  async loadUserData() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getUser' });
      this.user = response;
      
      if (this.user) {
        this.showUserInfo();
      } else {
        this.hideUserInfo();
      }
    } catch (error) {
      console.log('No user data found');
    }
  }

  showUserInfo() {
    document.getElementById('loginBtn').style.display = 'none';
    document.getElementById('userInfo').style.display = 'flex';
    document.getElementById('userName').textContent = this.user.name || this.user.email;
    
    if (this.user.avatar) {
      document.getElementById('userAvatar').src = this.user.avatar;
    } else {
      document.getElementById('userAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(this.user.name || this.user.email)}&background=667eea&color=fff`;
    }
  }

  hideUserInfo() {
    document.getElementById('loginBtn').style.display = 'flex';
    document.getElementById('userInfo').style.display = 'none';
  }

  async loadDashboardData() {
    try {
      // Get today's stats
      const stats = await chrome.runtime.sendMessage({ action: 'getTodayStats' });
      this.updateDashboardStats(stats);

      // Get productivity score
      const scoreData = await chrome.runtime.sendMessage({ action: 'getProductivityScore' });
      this.updateProductivityScore(scoreData);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }

  updateDashboardStats(stats) {
    let totalTime = 0;
    let productiveTime = 0;
    let distractingTime = 0;
    const topSites = [];

    const productiveSites = ['github.com', 'stackoverflow.com', 'docs.google.com', 'notion.so'];
    const distractingSites = ['youtube.com', 'facebook.com', 'instagram.com', 'twitter.com', 'reddit.com'];

    // Calculate stats
    for (const [domain, data] of Object.entries(stats)) {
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

    // Update UI
    document.getElementById('totalTime').textContent = this.formatTime(totalTime);
    document.getElementById('productiveTime').textContent = this.formatTime(productiveTime);
    document.getElementById('distractingTime').textContent = this.formatTime(distractingTime);

    this.updateTopSites(topSites.slice(0, 5));
  }

  updateProductivityScore(scoreData) {
    const score = scoreData.score || 0;
    const message = scoreData.message || 'Start browsing to see your score!';

    // Animate score
    this.animateScore(score);
    
    // Update message
    document.getElementById('scoreMessage').textContent = message;
  }

  animateScore(targetScore) {
    const scoreElement = document.getElementById('scoreValue');
    const circleElement = document.getElementById('scoreCircle');
    
    let currentScore = 0;
    const increment = targetScore / 50; // 50 steps animation
    
    const animation = setInterval(() => {
      currentScore += increment;
      
      if (currentScore >= targetScore) {
        currentScore = targetScore;
        clearInterval(animation);
      }
      
      // Update text
      scoreElement.textContent = Math.round(currentScore);
      
      // Update circle (circumference = 2 * π * r = 314)
      const offset = 314 - (currentScore / 100) * 314;
      circleElement.style.strokeDashoffset = offset;
      
      // Change color based on score
      if (currentScore >= 80) {
        circleElement.style.stroke = '#4ade80';
      } else if (currentScore >= 60) {
        circleElement.style.stroke = '#f59e0b';
      } else {
        circleElement.style.stroke = '#ef4444';
      }
    }, 20);
  }

  updateTopSites(sites) {
    const container = document.getElementById('topSitesList');
    
    if (sites.length === 0) {
      container.innerHTML = `
        <div class="no-data">
          <i class="fas fa-chart-bar"></i>
          <p>No browsing data yet. Start browsing to see your top sites!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = sites.map(site => `
      <div class="site-item">
        <div class="site-info">
          <div class="site-favicon">${site.domain.charAt(0).toUpperCase()}</div>
          <span class="site-name">${site.domain}</span>
        </div>
        <span class="site-time">${this.formatTime(site.timeSpent)}</span>
      </div>
    `).join('');
  }

  formatTime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m`;
    } else {
      return `${seconds}s`;
    }
  }

  async refreshDashboard() {
    const refreshBtn = document.getElementById('refreshBtn');
    refreshBtn.style.transform = 'rotate(360deg)';
    
    await this.loadDashboardData();
    
    setTimeout(() => {
      refreshBtn.style.transform = 'rotate(0deg)';
    }, 500);
  }

  // Focus Mode Functions
  selectDuration(e) {
    document.querySelectorAll('.duration-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
  }

  async loadFocusData() {
    try {
      const focusData = await chrome.runtime.sendMessage({ action: 'getFocusStatus' });
      
      // Load focus blocked sites when focus tab is opened
      this.loadFocusBlockedSites();
      
      if (focusData && focusData.active) {
        this.showActiveFocusMode(focusData);
      } else {
        this.showInactiveFocusMode();
      }
    } catch (error) {
      console.error('Error loading focus data:', error);
    }
  }

  showActiveFocusMode(focusData) {
    document.getElementById('focusControls').style.display = 'none';
    document.getElementById('focusTimer').style.display = 'block';
    document.getElementById('focusStatusText').textContent = 'Focus mode active';
    
    // Start timer display
    this.startTimerDisplay(focusData.endTime);
  }

  showInactiveFocusMode() {
    document.getElementById('focusControls').style.display = 'block';
    document.getElementById('focusTimer').style.display = 'none';
    document.getElementById('focusStatusText').textContent = 'Ready to focus';
  }

  async startFocusMode() {
    const selectedDuration = document.querySelector('.duration-btn.active').dataset.duration;
    const selectedSites = Array.from(document.querySelectorAll('.site-chip.active'))
      .map(chip => chip.dataset.site);

    try {
      await chrome.runtime.sendMessage({
        action: 'startFocusMode',
        duration: parseInt(selectedDuration),
        blockedSites: selectedSites
      });

      // Show success animation
      this.showFocusStartAnimation();
      
      // Reload focus data
      setTimeout(() => {
        this.loadFocusData();
      }, 1000);

    } catch (error) {
      console.error('Error starting focus mode:', error);
    }
  }

  showFocusStartAnimation() {
    const indicator = document.querySelector('.focus-indicator');
    indicator.style.animation = 'none';
    setTimeout(() => {
      indicator.style.animation = 'focusPulse 2s ease-in-out infinite';
    }, 100);
  }

  async stopFocusMode() {
    try {
      await chrome.runtime.sendMessage({ action: 'stopFocusMode' });
      
      if (this.focusTimer) {
        clearInterval(this.focusTimer);
      }
      
      this.showInactiveFocusMode();
    } catch (error) {
      console.error('Error stopping focus mode:', error);
    }
  }

  startTimerDisplay(endTime) {
    const updateTimer = () => {
      const now = Date.now();
      const remaining = endTime - now;
      
      if (remaining <= 0) {
        this.showInactiveFocusMode();
        return;
      }
      
      const minutes = Math.floor(remaining / (1000 * 60));
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
      
      document.getElementById('timerDisplay').textContent = 
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      
      // Update circle progress
      const totalDuration = parseInt(document.querySelector('.duration-btn.active').dataset.duration) * 60 * 1000;
      const elapsed = totalDuration - remaining;
      const progress = elapsed / totalDuration;
      const circumference = 2 * Math.PI * 90; // radius = 90
      const offset = circumference - (progress * circumference);
      
      document.getElementById('timerCircle').style.strokeDasharray = circumference;
      document.getElementById('timerCircle').style.strokeDashoffset = offset;
    };

    updateTimer();
    this.focusTimer = setInterval(updateTimer, 1000);
  }

  // Site Blocking Functions
  async loadBlockedSites() {
    try {
      const blockedSites = await chrome.runtime.sendMessage({ action: 'getBlockedSites' });
      this.updateBlockedSitesList(blockedSites);
    } catch (error) {
      console.error('Error loading blocked sites:', error);
    }
  }

  updateBlockedSitesList(sites) {
    const container = document.getElementById('blockedSitesList');
    
    if (sites.length === 0) {
      container.innerHTML = `
        <div class="no-data">
          <i class="fas fa-shield-alt"></i>
          <p>No blocked sites yet. Add sites you want to block permanently.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = sites.map(site => `
      <div class="blocked-site-item">
        <div class="blocked-site-info">
          <div class="blocked-site-icon">
            <i class="fas fa-ban"></i>
          </div>
          <span class="blocked-site-name">${site}</span>
        </div>
        <button class="remove-site-btn" onclick="popup.removeBlockedSite('${site}')">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `).join('');
  }

  async addBlockedSite() {
    const input = document.getElementById('newSiteInput');
    const site = input.value.trim();
    
    if (!site) return;
    
    // Validate domain format
    if (!this.isValidDomain(site)) {
      this.showError('Please enter a valid domain (e.g., facebook.com)');
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        action: 'addBlockedSite',
        site: site
      });

      input.value = '';
      this.loadBlockedSites();
      this.showSuccess('Site blocked successfully!');
    } catch (error) {
      console.error('Error adding blocked site:', error);
      this.showError('Failed to add blocked site');
    }
  }

  async removeBlockedSite(site) {
    try {
      await chrome.runtime.sendMessage({
        action: 'removeBlockedSite',
        site: site
      });

      this.loadBlockedSites();
      this.showSuccess('Site unblocked successfully!');
    } catch (error) {
      console.error('Error removing blocked site:', error);
      this.showError('Failed to remove blocked site');
    }
  }

  // Focus Mode Site Blocking Functions
  async addFocusBlockedSite() {
    const input = document.getElementById('focusSiteInput');
    if (!input) {
      this.showError('Focus site input not found');
      return;
    }
    
    const site = input.value.trim();

    if (!site) {
      this.showError('Please enter a website URL');
      return;
    }

    // Clean up the URL
    const cleanSite = site.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];

    try {
      // Check if background script is available
      if (!chrome.runtime || !chrome.runtime.sendMessage) {
        throw new Error('Chrome runtime not available');
      }

      // Send message with error handling
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'addFocusBlockedSite',
          site: cleanSite
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });

      input.value = '';
      this.loadFocusBlockedSites();
      this.showSuccess(`${cleanSite} will be blocked during focus mode!`);
    } catch (error) {
      console.error('Error adding focus blocked site:', error);
      
      // Show specific error message based on the error type
      if (error.message.includes('Could not establish connection')) {
        this.showError('Extension needs to be reloaded. Please reload the extension from chrome://extensions/');
      } else if (error.message.includes('Chrome runtime not available')) {
        this.showError('Chrome extension runtime is not available. Please reload the page.');
      } else {
        this.showError(`Failed to add focus blocked site: ${error.message}`);
      }
    }
  }

  async loadFocusBlockedSites() {
    try {
      // Check if background script is available
      if (!chrome.runtime || !chrome.runtime.sendMessage) {
        console.warn('Chrome runtime not available, skipping focus sites load');
        return;
      }

      const focusSites = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({ action: 'getFocusBlockedSites' }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response || []);
          }
        });
      });
      
      this.updateFocusBlockedSitesList(focusSites);
    } catch (error) {
      console.error('Error loading focus blocked sites:', error);
      
      // Show empty state instead of error to user
      this.updateFocusBlockedSitesList([]);
      
      // Only show error if it's a connection issue
      if (error.message.includes('Could not establish connection')) {
        console.warn('Extension background script not available. Please reload the extension.');
      }
    }
  }

  updateFocusBlockedSitesList(sites) {
    const container = document.getElementById('focusBlockedSitesList');
    
    if (!sites || sites.length === 0) {
      container.innerHTML = `
        <div class="no-data">
          <i class="fas fa-clock"></i>
          <p>No focus-specific blocked sites yet.<br>Add sites to block only during focus sessions.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = sites.map((site, index) => `
      <div class="blocked-site-item" data-site="${site}">
        <div class="blocked-site-info">
          <div class="blocked-site-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="#f97316" stroke-width="2"/>
              <path d="M15 9l-6 6M9 9l6 6" stroke="#f97316" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="blocked-site-details">
            <div class="blocked-site-url">${site}</div>
            <div class="blocked-site-note">⏰ Active during focus sessions only</div>
          </div>
        </div>
        <button class="remove-site-btn" data-site="${site}" title="Remove from focus mode blocking">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    `).join('');

    this.setupFocusRemoveButtons();
  }

  setupFocusRemoveButtons() {
    document.querySelectorAll('#focusBlockedSitesList .remove-site-btn').forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const site = button.getAttribute('data-site');
        if (site) {
          this.confirmAndRemoveFocusSite(site, button);
        }
      });
    });
  }

  async confirmAndRemoveFocusSite(site, buttonElement) {
    // Add visual feedback
    buttonElement.style.transform = 'scale(0.9)';
    buttonElement.style.opacity = '0.7';
    
    // Show confirmation dialog
    const confirmed = confirm(`Are you sure you want to remove "${site}" from focus mode blocking?\n\nThis site will no longer be blocked during focus sessions.`);
    
    if (confirmed) {
      try {
        await this.removeFocusBlockedSite(site);
        this.showSuccess(`${site} has been removed from focus mode blocking!`);
      } catch (error) {
        // Reset button if error
        buttonElement.style.transform = 'scale(1)';
        buttonElement.style.opacity = '1';
        this.showError(`Failed to remove ${site}. Please try again.`);
      }
    } else {
      // Reset button if cancelled
      buttonElement.style.transform = 'scale(1)';
      buttonElement.style.opacity = '1';
    }
  }

  async removeFocusBlockedSite(site) {
    try {
      await chrome.runtime.sendMessage({
        action: 'removeFocusBlockedSite',
        site: site
      });

      this.loadFocusBlockedSites();
      this.showSuccess('Site removed from focus mode blocking!');
    } catch (error) {
      console.error('Error removing focus blocked site:', error);
      this.showError('Failed to remove focus blocked site');
    }
  }

  async quickAddSite(e) {
    const site = e.currentTarget.dataset.site;
    
    try {
      await chrome.runtime.sendMessage({
        action: 'addBlockedSite',
        site: site
      });

      this.loadBlockedSites();
      this.showSuccess(`${site} blocked successfully!`);
      
      // Animate button
      e.currentTarget.style.transform = 'scale(0.95)';
      setTimeout(() => {
        e.currentTarget.style.transform = 'scale(1)';
      }, 150);
    } catch (error) {
      console.error('Error quick adding site:', error);
    }
  }

  isValidDomain(domain) {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    return domainRegex.test(domain) || domain.includes('.');
  }

  // Reports Functions
  async loadReportsData() {
    try {
      const weeklyData = await chrome.runtime.sendMessage({ action: 'getWeeklyReport' });
      this.updateProductivityChart(weeklyData);
      this.updateTimeDistributionChart();
      this.updateInsights();
    } catch (error) {
      console.error('Error loading reports data:', error);
    }
  }

  switchReportPeriod(e) {
    document.querySelectorAll('.report-btn').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    
    const period = e.target.dataset.period;
    // Load data for selected period
    this.loadReportsData();
  }

  updateProductivityChart(weeklyData) {
    const ctx = document.getElementById('productivityChart').getContext('2d');
    
    if (this.charts.productivity) {
      this.charts.productivity.destroy();
    }

    const labels = weeklyData.map(day => {
      const date = new Date(day.date);
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    });

    const scores = weeklyData.map(day => day.data.score || 0);

    this.charts.productivity = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Productivity Score',
          data: scores,
          borderColor: 'rgb(102, 126, 234)',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: 'rgb(102, 126, 234)',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              color: '#6b7280'
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: '#6b7280'
            }
          }
        },
        animation: {
          duration: 2000,
          easing: 'easeInOutQuart'
        }
      }
    });
  }

  updateTimeDistributionChart() {
    const ctx = document.getElementById('timeChart').getContext('2d');
    
    if (this.charts.timeDistribution) {
      this.charts.timeDistribution.destroy();
    }

    // Mock data - replace with real data
    const data = [30, 45, 25]; // Productive, Neutral, Distracting
    const labels = ['Productive', 'Neutral', 'Distracting'];
    const colors = ['#4ade80', '#f59e0b', '#ef4444'];

    this.charts.timeDistribution = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 20,
              color: '#6b7280'
            }
          }
        },
        animation: {
          animateRotate: true,
          duration: 2000
        }
      }
    });
  }

  updateInsights() {
    const insights = [
      {
        icon: 'fas fa-chart-line',
        text: 'Your productivity has improved by 15% this week! Keep up the great work.'
      },
      {
        icon: 'fas fa-clock',
        text: 'You spend most of your time on GitHub and Stack Overflow - excellent for learning!'
      },
      {
        icon: 'fas fa-target',
        text: 'Try setting focus sessions to reduce distracting site usage by 20%.'
      }
    ];

    const container = document.getElementById('insightsList');
    container.innerHTML = insights.map(insight => `
      <div class="insight-item">
        <div class="insight-icon">
          <i class="${insight.icon}"></i>
        </div>
        <div class="insight-text">${insight.text}</div>
      </div>
    `).join('');
  }

  // Authentication Functions
  showLoginModal() {
    document.getElementById('loginModal').style.display = 'flex';
  }

  hideLoginModal() {
    document.getElementById('loginModal').style.display = 'none';
  }

  async handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
      const result = await chrome.runtime.sendMessage({
        action: 'login',
        credentials: { email, password }
      });

      if (result.success) {
        this.user = result.user;
        this.showUserInfo();
        this.hideLoginModal();
        this.showSuccess('Login successful!');
      } else {
        this.showError(result.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      this.showError('Login failed');
    }
  }

  async handleGoogleAuth() {
    try {
      // Implement Google OAuth
      chrome.identity.getAuthToken({ interactive: true }, (token) => {
        if (token) {
          // Handle Google OAuth token
          this.showSuccess('Google login successful!');
        } else {
          this.showError('Google login failed');
        }
      });
    } catch (error) {
      console.error('Google auth error:', error);
      this.showError('Google login failed');
    }
  }

  async logout() {
    try {
      await chrome.runtime.sendMessage({ action: 'logout' });
      this.user = null;
      this.hideUserInfo();
      this.showSuccess('Logged out successfully!');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Utility Functions
  setupPeriodicUpdates() {
    // Update dashboard every 30 seconds
    setInterval(() => {
      if (this.currentTab === 'dashboard') {
        this.loadDashboardData();
      }
    }, 30000);
  }

  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showNotification(message, type) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      padding: 12px 20px;
      border-radius: 8px;
      color: white;
      font-size: 14px;
      font-weight: 500;
      animation: slideInRight 0.3s ease;
      background: ${type === 'success' ? '#22c55e' : '#ef4444'};
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.remove();
        }
      }, 300);
    }, 3000);
  }
}

// CSS for notifications
const notificationStyles = `
  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  @keyframes slideOutRight {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`;

// Add notification styles to head
const style = document.createElement('style');
style.textContent = notificationStyles;
document.head.appendChild(style);

// Initialize popup
const popup = new ProductivityPopup();

// Make popup available globally for HTML onclick handlers
window.popup = popup;
