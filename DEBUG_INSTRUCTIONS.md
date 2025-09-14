# Extension Debug Test

## Step-by-Step Debugging Instructions

### 1. Check Backend Server
- ✅ Server Status: Running on port 5000
- ✅ Health Endpoint: http://localhost:5000/health
- ✅ API Documentation: http://localhost:5000/api

### 2. Load Extension in Chrome

1. **Open Chrome Extensions**: Go to `chrome://extensions/`
2. **Enable Developer Mode**: Toggle the switch in top-right
3. **Remove Old Extension**: If "ProductivityTracker Pro" exists, remove it
4. **Load Extension**: Click "Load unpacked" → Select folder: 
   ```
   C:\Users\ajaxj\OneDrive\Desktop\Chrome_extension\Chrome_extension
   ```
5. **Check for Errors**: Look for any red error messages

### 3. Test Extension Loading

1. **Click Extension Icon**: Should open popup
2. **Check Console**: Right-click extension icon → "Inspect popup" → Console tab
3. **Look for Errors**: Any red error messages?

### 4. Test Google Login

1. **Open Extension**: Click the extension icon
2. **Open Console**: Right-click → "Inspect popup" → Console tab
3. **Click "Sign in with Google"**: Watch console for logs
4. **Expected Logs**:
   ```
   Demo Google User: {id: "google-demo-user-...", ...}
   Popup: Sending login request with credentials: {...}
   Popup: Received response from background: {...}
   ```

### 5. Check Background Script

1. **Go to Extensions**: chrome://extensions/
2. **Find Extension**: "ProductivityTracker Pro"
3. **Click "service worker"**: Opens background script console
4. **Try Google Login**: Watch for background logs:
   ```
   Background: handleLogin called with credentials: {...}
   Background: API response status: 200
   Background: API response data: {...}
   Background: Login successful, user stored: {...}
   ```

### 6. Common Issues & Solutions

**Issue**: "Service worker inactive"
- **Solution**: Reload extension, try clicking extension icon first

**Issue**: "Message timeout" or "Receiving end does not exist"
- **Solution**: Background script not responding, reload extension

**Issue**: "Connection failed"
- **Solution**: Backend server not running, restart server

**Issue**: "Unknown action"
- **Solution**: Background script missing message handler

### 7. Backend Server Logs

When testing Google login, check terminal for:
```
Backend: Received login request: {credentials: {...}}
Backend: Processing Google login for user: {...}
```

### 8. Complete Test Results

Fill this out:
- [ ] Extension loads without errors
- [ ] Popup opens successfully  
- [ ] Console shows no errors
- [ ] Google login button works
- [ ] Backend receives request
- [ ] Login succeeds
- [ ] User info displays

### 9. If Still Failing

Provide the exact error messages from:
1. Extension popup console
2. Background script console  
3. Backend server terminal

## Current Status
- ✅ Backend: Running and responsive
- ✅ API Endpoints: All implemented and working
- ✅ Extension Files: No syntax errors found
- ⏳ Google Login: Ready for testing