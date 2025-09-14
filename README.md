# 🎯 Productivity Tracker Chrome Extension

A comprehensive productivity tracking solution that helps you monitor your digital habits, block distracting websites, and boost your focus with detailed analytics and insights.

![Productivity Tracker](https://img.shields.io/badge/Version-1.0.0-blue.svg)
![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-green.svg)
![MERN Stack](https://img.shields.io/badge/Stack-MERN-orange.svg)

## ✨ Features

### 🕒 **Time Tracking**
- Automatic website usage monitoring
- Real-time activity detection
- Detailed time breakdown by categories
- Focus session tracking

### 🚫 **Site Blocking**
- Block distracting websites during focus sessions
- Customizable blocked sites list
- Smart category-based blocking
- Focus mode with productivity goals

### 📊 **Analytics & Reports**
- Daily, weekly, and monthly productivity reports
- Visual charts and graphs with Chart.js
- Productivity scoring and trends
- Personalized insights and recommendations

### 🎯 **Goal Setting**
- Set daily productivity targets
- Track goal achievement
- Streak counters and achievements
- Gamified productivity experience

### 🔄 **Cross-Device Sync**
- Sync data across multiple devices
- Cloud backup with MongoDB
- Real-time synchronization
- Account-based data persistence

### 📧 **Smart Notifications**
- Automated email reports
- Goal achievement alerts
- Focus session reminders
- Customizable notification preferences

## 🛠️ Tech Stack

### **Frontend (Chrome Extension)**
- **Manifest V3**: Latest Chrome extension standard
- **Vanilla JavaScript**: Lightweight and fast
- **Chart.js**: Beautiful data visualizations
- **CSS3**: Advanced animations and responsive design
- **Service Workers**: Background processing

### **Backend (MERN Stack)**
- **MongoDB**: Document database for user data
- **Express.js**: Web application framework
- **Node.js**: JavaScript runtime environment
- **JWT**: Secure authentication
- **Node-cron**: Automated report generation
- **Nodemailer**: Email service integration

### **Additional Technologies**
- **Google OAuth**: Seamless user authentication
- **Handlebars**: Email template engine
- **bcrypt**: Secure password hashing
- **Helmet**: Security middleware
- **Express Rate Limit**: API protection

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Chrome Browser
- npm or yarn

### Installation

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd productivity-tracker
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   npm run dev
   ```

3. **Install Chrome Extension**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the project directory
   - Pin the extension to your toolbar

4. **Start Tracking**
   - Click the extension icon
   - Create an account or sign in
   - Configure your settings
   - Start your first focus session!

## 📁 Project Structure

```
productivity-tracker/
├── 📁 backend/                 # MERN Stack Backend
│   ├── 📁 models/             # Database models
│   ├── 📁 routes/             # API endpoints
│   ├── 📁 middleware/         # Express middleware
│   ├── 📁 services/           # Business logic
│   ├── 📁 templates/          # Email templates
│   └── 📄 server.js           # Entry point
├── 📄 manifest.json           # Extension manifest
├── 📄 background.js           # Service worker
├── 📄 content.js              # Content script
├── 📄 popup.html              # Extension popup
├── 📄 popup.css               # Popup styling
├── 📄 popup.js                # Popup functionality
├── 📄 blocked.html            # Blocked page
└── 📁 icons/                  # Extension icons
```

## 🔧 Configuration

### Environment Variables (Backend)

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/productivity_tracker

# Authentication
JWT_SECRET=your_super_secret_key
GOOGLE_CLIENT_ID=your_google_client_id

# Email Service
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Server
PORT=5000
NODE_ENV=development
```

### Extension Configuration

The extension automatically connects to your backend API. Update the API URL in the extension files if needed:

```javascript
// In popup.js and background.js
const API_BASE_URL = 'http://localhost:5000/api';
```

## 📊 Features in Detail

### **Dashboard Interface**
- 🎨 Modern, animated UI with smooth transitions
- 📱 Responsive design that works on all screen sizes
- 🎯 Real-time productivity score and statistics
- 📈 Interactive charts showing daily/weekly trends
- ⚙️ Comprehensive settings panel

### **Time Tracking**
- ⏰ Automatic detection of active vs inactive time
- 🏷️ Smart website categorization (Productive, Social, Entertainment, etc.)
- 🎯 Focus session mode with distraction blocking
- 📊 Detailed breakdown by domain and category

### **Blocking System**
- 🚫 Real-time website blocking during focus sessions
- 📋 Customizable blocked sites list
- 🎯 Category-based blocking rules
- ⏰ Scheduled blocking periods

### **Analytics Engine**
- 📈 Advanced productivity scoring algorithm
- 📊 Daily, weekly, and monthly trend analysis
- 🏆 Achievement tracking and streak counters
- 💡 Personalized insights and recommendations

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **Rate Limiting**: Protection against API abuse
- **CORS Protection**: Secure cross-origin requests
- **Input Validation**: Comprehensive request validation
- **Security Headers**: Helmet.js for security headers

## 📧 Email System

Automated email reports include:

- **Daily Reports**: Daily productivity summary with key metrics
- **Weekly Summaries**: Comprehensive weekly analysis with trends
- **Monthly Analytics**: Detailed monthly insights and comparisons
- **Goal Achievements**: Celebration of productivity milestones
- **Focus Reminders**: Gentle nudges to maintain productivity habits

## 🎨 UI/UX Features

### **Advanced Animations**
- Smooth transitions between views
- Loading animations and progress indicators
- Hover effects and micro-interactions
- Chart animations with Chart.js

### **Responsive Design**
- Optimized for extension popup size
- Flexible layouts that adapt to content
- Touch-friendly interface elements
- Accessibility considerations

## 📱 API Documentation

### **Authentication Endpoints**
```
POST /api/auth/register    # User registration
POST /api/auth/login       # User login
POST /api/auth/google      # Google OAuth
```

### **Tracking Endpoints**
```
POST /api/tracking/record  # Record activity
GET  /api/tracking/daily   # Daily data
GET  /api/tracking/weekly  # Weekly data
```

### **Reports Endpoints**
```
GET /api/reports/daily     # Daily report
GET /api/reports/weekly    # Weekly report
GET /api/reports/insights  # Personalized insights
```

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test                   # Run all tests
npm run test:watch        # Watch mode
```

### Extension Testing
- Load the extension in Chrome
- Test all features manually
- Check console for errors
- Verify API connectivity

## 🚀 Deployment

### **Backend Deployment**
1. Set up MongoDB Atlas or hosting service
2. Deploy to Heroku, AWS, or your preferred platform
3. Configure environment variables
4. Set up domain and SSL

### **Extension Distribution**
1. Package the extension files
2. Submit to Chrome Web Store
3. Update API URLs for production
4. Test thoroughly before publishing

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📋 Roadmap

- [ ] Firefox extension support
- [ ] Mobile app companion
- [ ] Advanced AI insights
- [ ] Team collaboration features
- [ ] Integration with popular productivity tools
- [ ] Advanced blocking rules and scheduling
- [ ] Pomodoro timer integration
- [ ] Calendar integration

## 🐛 Troubleshooting

### Common Issues

**Extension Not Loading**
- Check Chrome developer mode is enabled
- Verify all files are in the correct directory
- Check the console for error messages

**API Connection Issues**
- Verify backend server is running
- Check CORS configuration
- Ensure API URLs are correct

**Database Connection Problems**
- Verify MongoDB is running
- Check connection string in .env
- Ensure database permissions are correct

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Support

For support and questions:
- 📧 Email: support@productivitytracker.com
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/productivity-tracker/issues)
- 📖 Documentation: [Wiki](https://github.com/yourusername/productivity-tracker/wiki)

## 🙏 Acknowledgments

- Chart.js for beautiful data visualizations
- MongoDB team for the excellent database
- Chrome Extension team for comprehensive APIs
- Open source community for inspiration and tools

---

**Made with ❤️ for productivity enthusiasts**

*Start tracking your digital habits today and unlock your productivity potential!*
