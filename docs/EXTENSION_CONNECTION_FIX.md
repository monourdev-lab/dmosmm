# 🔧 Extension Connection Issue - STEP BY STEP FIX

## 🚨 **Current Issue**
Your extension shows: **"فشل في الاتصال بالسيرفر - تأكد من تشغيل التطبيق"**
*Translation: "Failed to connect to server - make sure the application is running"*

This means the extension JavaScript is working correctly, but it can't reach your API server.

---

## ✅ **STEP-BY-STEP SOLUTION**

### **Step 1: Start Development Server**
```bash
# Open Terminal and run:
cd /Users/mac/Desktop/dmosmm
npm run dev
```

**Expected Output:**
```
▲ Next.js 14.2.32
- Local:        http://localhost:3000
✓ Ready in 1724ms
```

**IMPORTANT:** Keep this terminal window open! The server must stay running.

### **Step 2: Verify Server is Running**
Open a new terminal tab and test:
```bash
curl http://localhost:3000/api/health
```

**Expected Response:**
```json
{"success":true,"message":"DMOSMM API is healthy","timestamp":"...","status":"operational"}
```

### **Step 3: Reload Your Extension**
1. Go to `chrome://extensions/`
2. Find your "DMOSMM" extension
3. Click the **reload button** 🔄

### **Step 4: Test Extension Again**
1. Click the extension icon
2. The error message should be gone
3. You should see the proper login interface

---

## 🔍 **Troubleshooting If Still Not Working**

### **Issue A: Port Already in Use**
If you see `Error: listen EADDRINUSE :::3000`:
```bash
# Kill any process using port 3000
lsof -ti:3000 | xargs kill -9
# Then start again
npm run dev
```

### **Issue B: Extension Cache**
1. Right-click extension icon → "Inspect popup"
2. In DevTools: Application tab → Storage → Clear storage
3. Reload the extension

### **Issue C: CORS Issues** 
If you see CORS errors in console:
1. The extension should work with our CORS fixes
2. Make sure you reloaded the extension after the fixes
3. Check browser console for specific error messages

---

## 🎯 **What Should Happen When Working**

### **In Extension Console (F12):**
```
🚀 DMOSMM Extension V2 initializing...
📡 Making API request to: http://localhost:3000/api/health
✅ DMOSMM Extension V2 ready!
```

### **In Extension UI:**
- ✅ Connection status shows "متصل" (Connected) - green dot
- ✅ Proper Arabic login form appears
- ✅ Two buttons: "تحديث الجلسة" and "تسجيل الدخول"
- ✅ Link to main website login

---

## 🚀 **Quick Test Commands**

Run these in terminal to verify everything:

```bash
# 1. Check if server is running
curl http://localhost:3000/api/health

# 2. Check auth endpoint
curl -X POST http://localhost:3000/api/auth/validate \
  -H "Content-Type: application/json" \
  -d '{"token":"test"}'

# 3. Check processes
ps aux | grep "next dev"
```

---

## 📝 **Key Points**

1. **The development server MUST be running** on port 3000
2. **Keep the terminal window open** while testing the extension  
3. **Reload the extension** after making changes
4. **Check browser console** for detailed error messages

The extension code is now fixed - the issue is just that the API server needs to be running for it to connect successfully.

**Try starting the server with `npm run dev` and the extension should work!** 🎉
