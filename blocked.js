// Blocked page JavaScript functionality

// Debug logging
console.log('🔥 EXTERNAL BLOCKED.JS FILE LOADED SUCCESSFULLY! 🔥');
console.log('Blocked.html loaded');
console.log('Current URL:', window.location.href);

// Get URL parameters
const urlParams = new URLSearchParams(window.location.search);
const blockedSite = urlParams.get('site');
const originalUrl = urlParams.get('original');

console.log('URL Parameters:', { blockedSite, originalUrl });
console.log('Blocked site:', blockedSite);
console.log('Original URL:', originalUrl);

// Motivational quotes
const quotes = [
    { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
    { text: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle" },
    { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
    { text: "Concentrate all your thoughts upon the work at hand.", author: "Alexander Graham Bell" },
    { text: "The successful warrior is the average person with laser-like focus.", author: "Bruce Lee" }
];

// Productive site suggestions
const productiveSites = [
    'https://github.com',
    'https://stackoverflow.com',
    'https://coursera.org',
    'https://khanacademy.org',
    'https://docs.google.com',
    'https://notion.so',
    'https://trello.com',
    'https://todoist.com'
];

// Initialize page
function initializePage() {
    console.log('Initializing blocked page...');
    
    // Set site name
    if (blockedSite) {
        console.log('Setting site name to:', blockedSite);
        const siteNameElement = document.getElementById('siteName');
        if (siteNameElement) {
            siteNameElement.textContent = blockedSite + ' is blocked';
        } else {
            console.error('siteName element not found');
        }
    } else {
        console.log('No blocked site in URL parameters');
    }

    // Set random motivational quote
    console.log('Setting motivational quote...');
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
    const quoteElement = document.getElementById('motivationalQuote');
    const authorElement = document.getElementById('quoteAuthor');
    
    if (quoteElement && authorElement) {
        quoteElement.textContent = `"${randomQuote.text}"`;
        authorElement.textContent = `- ${randomQuote.author}`;
        console.log('Quote set:', randomQuote);
    } else {
        console.error('Quote elements not found');
    }

    // Load stats
    loadBlockingStats();

    // Check if in focus mode
    checkFocusMode();
}

function loadBlockingStats() {
    // Get real data from Chrome storage
    chrome.storage.local.get([
        'blockedToday', 
        'timeSaved', 
        'streakDays', 
        'lastActiveDate',
        'totalBlockedSites'
    ], (result) => {
        // Get today's date
        const today = new Date().toDateString();
        
        // Blocked today count
        let blockedToday = 0;
        if (result.lastActiveDate === today && result.blockedToday) {
            blockedToday = result.blockedToday;
        } else {
            // Reset daily count if it's a new day
            chrome.storage.local.set({ 
                blockedToday: 1, 
                lastActiveDate: today 
            });
            blockedToday = 1;
        }
        
        // Time saved (estimate 5 minutes per blocked site)
        const timeSavedMinutes = blockedToday * 5;
        const hours = Math.floor(timeSavedMinutes / 60);
        const minutes = timeSavedMinutes % 60;
        let timeSavedText = '';
        if (hours > 0) {
            timeSavedText = hours + 'h';
            if (minutes > 0) timeSavedText += ' ' + minutes + 'm';
        } else {
            timeSavedText = minutes + 'm';
        }
        
        // Streak days calculation
        let streakDays = result.streakDays || 1;
        if (result.lastActiveDate !== today) {
            // Check if yesterday was active to maintain streak
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (result.lastActiveDate === yesterday.toDateString()) {
                streakDays += 1;
            } else {
                streakDays = 1; // Reset streak
            }
            chrome.storage.local.set({ streakDays: streakDays });
        }
        
        // Update UI with real data
        const blockedTodayElement = document.getElementById('blockedToday');
        const timeSavedElement = document.getElementById('timeSaved');
        const streakDaysElement = document.getElementById('streakDays');
        
        if (blockedTodayElement) blockedTodayElement.textContent = blockedToday;
        if (timeSavedElement) timeSavedElement.textContent = timeSavedText;
        if (streakDaysElement) streakDaysElement.textContent = streakDays;
        
        // Update storage with current values
        chrome.storage.local.set({
            blockedToday: blockedToday,
            timeSaved: timeSavedMinutes,
            streakDays: streakDays,
            lastActiveDate: today
        });
    });
}

function checkFocusMode() {
    // Check if we're in a focus session
    chrome.storage.local.get(['focusSession'], (result) => {
        if (result.focusSession && result.focusSession.active) {
            showFocusTimer(result.focusSession);
        }
    });
}

function showFocusTimer(focusSession) {
    const timerElement = document.getElementById('focusTimer');
    timerElement.style.display = 'block';

    function updateTimer() {
        const now = Date.now();
        const remaining = focusSession.endTime - now;
        const total = focusSession.endTime - focusSession.startTime;

        if (remaining <= 0) {
            timerElement.style.display = 'none';
            return;
        }

        const minutes = Math.floor(remaining / (1000 * 60));
        const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

        document.getElementById('timerDisplay').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        // Update progress bar
        const progress = ((total - remaining) / total) * 100;
        document.getElementById('progressFill').style.width = progress + '%';
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}

function openProductivitySite() {
    const randomSite = productiveSites[Math.floor(Math.random() * productiveSites.length)];
    window.location.href = randomSite;
}

function goBack() {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = 'https://www.google.com';
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    initializePage();
    
    // Set up button event listeners
    const productivityBtn = document.getElementById('productivityBtn');
    const goBackBtn = document.getElementById('goBackBtn');
    
    if (productivityBtn) productivityBtn.addEventListener('click', openProductivitySite);
    if (goBackBtn) goBackBtn.addEventListener('click', goBack);
});

// Update blocked count for today
chrome.storage.local.get(['blockedToday', 'lastActiveDate'], (result) => {
    const today = new Date().toDateString();
    let blockedToday = 1;
    
    if (result.lastActiveDate === today && result.blockedToday) {
        blockedToday = result.blockedToday + 1;
    }
    
    chrome.storage.local.set({ 
        blockedToday: blockedToday,
        lastActiveDate: today
    });
});
