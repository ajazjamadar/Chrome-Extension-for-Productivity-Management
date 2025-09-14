const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');
const handlebars = require('handlebars');

class EmailService {
  constructor() {
    this.transporter = null;
    this.templates = new Map();
    this.initializeTransporter();
    this.loadEmailTemplates();
  }

  initializeTransporter() {
    // Configure email transporter based on environment
    if (process.env.NODE_ENV === 'production') {
      // Production configuration (e.g., SendGrid, AWS SES, etc.)
      this.transporter = nodemailer.createTransport({
        service: 'SendGrid', // or your preferred service
        auth: {
          user: process.env.SENDGRID_USERNAME,
          pass: process.env.SENDGRID_PASSWORD
        }
      });
    } else {
      // Development configuration (Gmail or Ethereal for testing)
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER || 'your-email@gmail.com',
          pass: process.env.EMAIL_PASS || 'your-app-password'
        }
      });
    }

    // Verify connection
    this.transporter.verify((error, success) => {
      if (error) {
        console.error('Email service connection failed:', error);
      } else {
        console.log('Email service connected successfully');
      }
    });
  }

  async loadEmailTemplates() {
    try {
      // Load all email templates
      await this.loadTemplate('welcome', 'Welcome to Productivity Tracker');
      await this.loadTemplate('daily-report', 'Daily Productivity Report');
      await this.loadTemplate('weekly-report', 'Weekly Productivity Report');
      await this.loadTemplate('monthly-report', 'Monthly Productivity Report');
      await this.loadTemplate('password-reset', 'Password Reset Request');
      await this.loadTemplate('goal-achieved', 'Goal Achievement Notification');
      await this.loadTemplate('focus-reminder', 'Focus Session Reminder');
      
      console.log('Email templates loaded successfully');
    } catch (error) {
      console.error('Error loading email templates:', error);
    }
  }

  async loadTemplate(templateName, defaultSubject) {
    try {
      const templatePath = path.join(__dirname, '..', 'templates', 'email', `${templateName}.hbs`);
      
      // Check if template file exists, if not create a basic one
      try {
        const templateContent = await fs.readFile(templatePath, 'utf8');
        const compiledTemplate = handlebars.compile(templateContent);
        
        this.templates.set(templateName, {
          template: compiledTemplate,
          subject: defaultSubject
        });
      } catch (fileError) {
        // Template file doesn't exist, create a basic template
        await this.createBasicTemplate(templateName, defaultSubject);
      }
    } catch (error) {
      console.error(`Error loading template ${templateName}:`, error);
    }
  }

  async createBasicTemplate(templateName, defaultSubject) {
    const templatesDir = path.join(__dirname, '..', 'templates', 'email');
    
    // Create templates directory if it doesn't exist
    try {
      await fs.mkdir(templatesDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    let templateContent;
    
    switch (templateName) {
      case 'welcome':
        templateContent = this.getWelcomeTemplate();
        break;
      case 'daily-report':
        templateContent = this.getDailyReportTemplate();
        break;
      case 'weekly-report':
        templateContent = this.getWeeklyReportTemplate();
        break;
      case 'monthly-report':
        templateContent = this.getMonthlyReportTemplate();
        break;
      case 'password-reset':
        templateContent = this.getPasswordResetTemplate();
        break;
      case 'goal-achieved':
        templateContent = this.getGoalAchievedTemplate();
        break;
      case 'focus-reminder':
        templateContent = this.getFocusReminderTemplate();
        break;
      default:
        templateContent = this.getDefaultTemplate();
    }

    // Save template to file
    const templatePath = path.join(templatesDir, `${templateName}.hbs`);
    await fs.writeFile(templatePath, templateContent);

    // Compile and store template
    const compiledTemplate = handlebars.compile(templateContent);
    this.templates.set(templateName, {
      template: compiledTemplate,
      subject: defaultSubject
    });
  }

  async sendEmail({ to, subject, template, data, attachments = [] }) {
    try {
      if (!this.transporter) {
        throw new Error('Email transporter not initialized');
      }

      let htmlContent;
      let finalSubject = subject;

      if (template && this.templates.has(template)) {
        const templateObj = this.templates.get(template);
        htmlContent = templateObj.template(data);
        if (!subject) {
          finalSubject = templateObj.subject;
        }
      } else {
        htmlContent = `<p>${data.message || 'No content provided'}</p>`;
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'Productivity Tracker <noreply@productivitytracker.com>',
        to,
        subject: finalSubject,
        html: htmlContent,
        attachments
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
      return result;

    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(user) {
    return this.sendEmail({
      to: user.email,
      template: 'welcome',
      data: {
        userName: user.name,
        email: user.email,
        loginUrl: `${process.env.FRONTEND_URL}/login`
      }
    });
  }

  async sendPasswordResetEmail(user, resetToken) {
    return this.sendEmail({
      to: user.email,
      template: 'password-reset',
      data: {
        userName: user.name,
        resetUrl: `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`,
        expiresIn: '1 hour'
      }
    });
  }

  async sendGoalAchievedEmail(user, goal) {
    return this.sendEmail({
      to: user.email,
      template: 'goal-achieved',
      data: {
        userName: user.name,
        goalTitle: goal.title,
        goalDescription: goal.description,
        achievedDate: new Date().toLocaleDateString(),
        dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`
      }
    });
  }

  async sendFocusReminder(user, reminderData) {
    return this.sendEmail({
      to: user.email,
      template: 'focus-reminder',
      data: {
        userName: user.name,
        lastFocusSession: reminderData.lastSession,
        streakDays: reminderData.streak,
        extensionUrl: `${process.env.FRONTEND_URL}/extension`
      }
    });
  }

  // Template content generators
  getWelcomeTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Productivity Tracker</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎯 Welcome to Productivity Tracker!</h1>
        </div>
        <div class="content">
            <h2>Hello {{userName}}! 👋</h2>
            <p>Welcome to your journey towards better productivity! We're excited to help you track your digital habits and boost your focus.</p>
            
            <h3>🚀 Get Started:</h3>
            <ul>
                <li>Install the Chrome extension from your dashboard</li>
                <li>Set up your productivity goals</li>
                <li>Start tracking your website usage</li>
                <li>Use focus mode to block distracting sites</li>
            </ul>
            
            <a href="{{loginUrl}}" class="button">Access Your Dashboard</a>
            
            <p>If you have any questions, feel free to reach out to our support team. Happy tracking! 📊</p>
        </div>
        <div class="footer">
            <p>&copy; 2024 Productivity Tracker. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`;
  }

  getDailyReportTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daily Productivity Report</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 20px; }
        .metric { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
        .score { font-size: 24px; font-weight: bold; color: #667eea; }
        .insight { background: #e8f4fd; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; border-radius: 0 0 10px 10px; background: #f0f0f0; padding: 15px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📊 Daily Productivity Report</h1>
            <p>{{date}}</p>
        </div>
        <div class="content">
            <h2>Hello {{userName}}! 👋</h2>
            
            <div class="metric">
                <h3>🎯 Productivity Score</h3>
                <div class="score">{{productivityScore}}%</div>
            </div>
            
            <div class="metric">
                <h3>⏰ Time Breakdown</h3>
                <p><strong>Total Time:</strong> {{totalTime}}</p>
                <p><strong>Productive Time:</strong> {{productiveTime}}</p>
                <p><strong>Distracting Time:</strong> {{distractingTime}}</p>
            </div>
            
            {{#if topSites}}
            <div class="metric">
                <h3>🌐 Top Websites</h3>
                {{#each topSites}}
                <p><strong>{{this.domain}}:</strong> {{this.timeSpent}}</p>
                {{/each}}
            </div>
            {{/if}}
            
            {{#if insights}}
            <h3>💡 Insights</h3>
            {{#each insights}}
            <div class="insight">
                <strong>{{this.title}}</strong>
                <p>{{this.description}}</p>
            </div>
            {{/each}}
            {{/if}}
        </div>
        <div class="footer">
            <p>Keep up the great work! 🚀</p>
        </div>
    </div>
</body>
</html>`;
  }

  getWeeklyReportTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Weekly Productivity Report</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 20px; }
        .metric { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
        .score { font-size: 24px; font-weight: bold; color: #667eea; }
        .achievement { background: #d4edda; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .improvement { background: #fff3cd; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; border-radius: 0 0 10px 10px; background: #f0f0f0; padding: 15px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📈 Weekly Productivity Report</h1>
            <p>{{weekStart}} - {{weekEnd}}</p>
        </div>
        <div class="content">
            <h2>Hello {{userName}}! 👋</h2>
            
            <div class="metric">
                <h3>🎯 Average Productivity Score</h3>
                <div class="score">{{averageProductivityScore}}%</div>
            </div>
            
            <div class="metric">
                <h3>⏰ Weekly Stats</h3>
                <p><strong>Total Time:</strong> {{totalTime}}</p>
                <p><strong>Daily Average:</strong> {{dailyAverage}}</p>
                {{#if bestDay}}
                <p><strong>Best Day:</strong> {{bestDay.date}} ({{bestDay.productivityScore}}%)</p>
                {{/if}}
            </div>
            
            {{#if achievements}}
            <h3>🏆 Achievements</h3>
            {{#each achievements}}
            <div class="achievement">
                <strong>{{this.title}}</strong>
                <p>{{this.description}}</p>
            </div>
            {{/each}}
            {{/if}}
            
            {{#if improvements}}
            <h3>💡 Areas for Improvement</h3>
            {{#each improvements}}
            <div class="improvement">
                <strong>{{this.title}}</strong>
                <p>{{this.description}}</p>
            </div>
            {{/each}}
            {{/if}}
        </div>
        <div class="footer">
            <p>Great progress this week! Keep it up! 🌟</p>
        </div>
    </div>
</body>
</html>`;
  }

  getMonthlyReportTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Monthly Productivity Report</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 20px; }
        .metric { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; border-left: 4px solid #667eea; }
        .score { font-size: 24px; font-weight: bold; color: #667eea; }
        .category { margin: 5px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; border-radius: 0 0 10px 10px; background: #f0f0f0; padding: 15px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📅 Monthly Productivity Report</h1>
            <p>{{month}}</p>
        </div>
        <div class="content">
            <h2>Hello {{userName}}! 👋</h2>
            
            <div class="metric">
                <h3>🎯 Monthly Productivity Score</h3>
                <div class="score">{{productivityScore}}%</div>
            </div>
            
            <div class="metric">
                <h3>⏰ Monthly Stats</h3>
                <p><strong>Total Time:</strong> {{totalTime}}</p>
                <p><strong>Daily Average:</strong> {{dailyAverage}}</p>
            </div>
            
            {{#if categoryBreakdown}}
            <div class="metric">
                <h3>📊 Category Breakdown</h3>
                {{#each categoryBreakdown}}
                <div class="category">
                    <strong>{{this.category}}:</strong> {{this.percentage}}%
                </div>
                {{/each}}
            </div>
            {{/if}}
            
            <p>Amazing work this month! Your consistency is paying off. 🎉</p>
        </div>
        <div class="footer">
            <p>Here's to an even more productive month ahead! 🚀</p>
        </div>
    </div>
</body>
</html>`;
  }

  getPasswordResetTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Password Reset Request</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button { background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Password Reset Request</h2>
        <p>Hello {{userName}},</p>
        <p>You requested to reset your password. Click the button below to reset it:</p>
        <a href="{{resetUrl}}" class="button">Reset Password</a>
        <p>This link will expire in {{expiresIn}}.</p>
        <p>If you didn't request this, please ignore this email.</p>
    </div>
</body>
</html>`;
  }

  getGoalAchievedTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Goal Achievement</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .celebration { background: #d4edda; padding: 20px; border-radius: 10px; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="celebration">
            <h1>🎉 Congratulations {{userName}}!</h1>
            <h2>You achieved your goal: {{goalTitle}}</h2>
            <p>{{goalDescription}}</p>
            <p>Achieved on: {{achievedDate}}</p>
            <a href="{{dashboardUrl}}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">View Dashboard</a>
        </div>
    </div>
</body>
</html>`;
  }

  getFocusReminderTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Focus Session Reminder</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>🎯 Time for a Focus Session!</h2>
        <p>Hello {{userName}},</p>
        <p>Your last focus session was {{lastFocusSession}}. You've maintained a {{streakDays}}-day streak!</p>
        <p>Ready to boost your productivity today?</p>
        <a href="{{extensionUrl}}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Start Focus Session</a>
    </div>
</body>
</html>`;
  }

  getDefaultTemplate() {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{subject}}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    </style>
</head>
<body>
    <div class="container">
        {{{message}}}
    </div>
</body>
</html>`;
  }
}

module.exports = new EmailService();
