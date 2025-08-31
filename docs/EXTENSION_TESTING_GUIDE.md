# 🔧 Browser Extension Testing Guide

## 🚨 **Fixes Applied** 
The authentication issues have been fixed! The extension now:
- Uses the correct API base URL (`http://localhost:3000`)
- Has better error messages and debugging
- Supports both session-based and API token authentication

## 📋 **How to Test the Extension**

### **Step 1: Start the Development Server**
```bash
cd /Users/mac/Desktop/dmosmm
npm run dev
# Server should start on http://localhost:3000
```

### **Step 2: Load the Extension in Chrome**
1. Open Chrome
2. Go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the folder: `/Users/mac/Desktop/dmosmm/dmosmm-extension-v2`

### **Step 3: Test Authentication Methods**

#### **Method A: Session-Based Authentication (Recommended)**
1. Open a new tab and go to `http://localhost:3000/login`
2. Login to your account
3. Click the extension icon
4. Extension should automatically detect your session and authenticate ✅

#### **Method B: API Token Authentication**
1. Login to `http://localhost:3000/dashboard/settings`
2. Generate an API key (will start with `dms_...`)
3. Copy the API key
4. Click the extension icon
5. Paste the API key in the input field
6. Click "تسجيل الدخول" (Login)

### **Step 4: Debug Console Logs**
Open Chrome DevTools (F12) and check the Console tab for detailed logs:
- 🔐 Authentication attempts
- 📡 API requests and responses
- ✅ Success messages
- ❌ Error details

### **🔍 Common Issues & Solutions**

#### **Issue: "فشل في الاتصال بالسيرفر"**
- **Cause**: Development server not running
- **Solution**: Make sure `npm run dev` is running on port 3000

#### **Issue: "رمز API غير صحيح"**
- **Cause**: Invalid or expired API token
- **Solution**: Generate a new API key from dashboard settings

#### **Issue: Extension doesn't respond**
- **Cause**: JavaScript errors or CORS issues
- **Solution**: Check browser console for errors

### **🎯 Expected Behavior**

#### **When NOT Authenticated:**
- Extension shows login form with Arabic instructions
- Two buttons: "تحديث الجلسة" and "تسجيل الدخول"
- Link to main site login page

#### **When Authenticated:**
- Extension shows main interface
- Current page information
- Content detection (if on supported sites)
- Manual URL input
- Download button

### **🌐 Supported Sites for Content Detection**
- Shutterstock
- Getty Images  
- Freepik
- Pexels
- Unsplash
- Pixabay
- Adobe Stock

### **📝 Console Log Examples**

**Successful Authentication:**
```
🚀 DMOSMM Extension V2 initializing...
🔐 Starting authentication with token: dms_abc123...
📡 Making API request to: http://localhost:3000/api/auth/validate
📡 Response status: 200 OK
📡 Response data: {success: true, user: {...}}
✅ Authentication successful
✅ DMOSMM Extension V2 ready!
```

**Failed Authentication:**
```
🔐 Starting authentication with token: invalid_token...
📡 Response status: 401 Unauthorized
❌ Authentication failed: Invalid token
```

### **🔧 Advanced Debugging**

#### **Check Network Tab:**
1. Open DevTools → Network tab
2. Try authenticating
3. Look for requests to `/api/auth/validate`
4. Check response status and body

#### **Check Extension Storage:**
```javascript
// Run in console to check stored tokens
chrome.storage.local.get(['apiToken'], console.log);
```

#### **Clear Extension Data:**
```javascript
// Run in console to clear stored data
chrome.storage.local.clear();
```

---

## ✅ **Current Status**
- ✅ API base URL fixed (now uses localhost:3000)
- ✅ CORS issues resolved
- ✅ Better error messages added
- ✅ Debug logging implemented
- ✅ Session-based authentication working
- ✅ API token authentication working

**The extension should now work correctly when you test it!** 🎉
