# DMOSMM Extension v2.0.0

A modern, intelligent browser extension for downloading assets from stock photo sites like Shutterstock and Freepik.

## 🚀 Features

### ✨ Smart Site Detection
- Automatically detects supported sites (Shutterstock, Freepik)
- Intelligent page type detection (asset pages, search pages, etc.)
- Extensible architecture for adding new sites

### 🎨 Modern UI
- Beautiful, responsive design with smooth animations
- Multiple button styles for different contexts:
  - Inline buttons next to existing download buttons
  - Thumbnail overlay buttons for search results
  - Standalone buttons for asset pages
  - Floating action buttons as fallback
- User-friendly notifications with different types (success, error, warning)
- Accessibility features (high contrast, reduced motion support)

### 🔒 Secure API Communication
- Token-based authentication with secure storage
- Automatic retry logic with exponential backoff
- Multiple endpoint failover (localhost, 127.0.0.1)
- Comprehensive error handling with user-friendly messages

### 📥 Advanced Download Management
- Concurrent download limit management
- Download history tracking
- Smart filename detection and extension guessing
- Progress tracking and status updates
- File size formatting and validation

### 🧠 Intelligent Content Detection
- Dynamic content monitoring for SPA websites
- Asset ID extraction from URLs and DOM elements
- Thumbnail detection for search result pages
- Modal and overlay support for dynamic content

## 🏗️ Architecture

The extension is built with a modular architecture:

```
📁 extension/
├── 📁 modules/           # Core modules
│   ├── siteDetector.js   # Smart site and page detection
│   ├── apiClient.js      # Secure API communication
│   ├── uiManager.js      # UI creation and management
│   └── downloadManager.js # Download handling and file management
├── 📁 src/               # Main scripts
│   ├── main.js          # Main content script orchestrator
│   ├── background.js    # Background service worker
│   └── popup.html       # Extension popup
├── 📁 styles/           # CSS styles
│   └── main.css         # Modern UI styles
└── manifest.json        # Extension manifest (V3)
```

## 🔧 Installation

1. Open Chrome/Edge and navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension` folder
5. The extension should now be installed and active

## ⚙️ Configuration

1. Visit `http://localhost:3000/dashboard/settings`
2. Generate an Extension Token
3. Click any download button on supported sites
4. Paste your token when prompted
5. The token will be securely stored for future use

## 🐛 Debug Mode

Enable debug mode by:
- Adding `?dmosmm_debug=true` to any URL, OR
- Setting `localStorage.setItem('dmosmm_debug', 'true')` in console, OR  
- Using the toggle in the extension popup

Debug mode shows:
- Initialization notifications
- Server connectivity warnings
- Detailed console logging

## 🌐 Supported Sites

### Shutterstock
- Individual asset pages (`/image-*`, `/photo-*`, etc.)
- Search result pages
- Vector and illustration pages

### Freepik
- Individual resource pages (`/premium-*`, `/free-*`)
- Search result pages with thumbnail overlays
- PSD, photo, and vector assets

## 🔍 How It Works

1. **Site Detection**: The extension detects the current site and page type
2. **Button Injection**: Smart UI injection based on page context
3. **Asset Extraction**: Extracts asset IDs from URLs and DOM elements
4. **API Request**: Securely communicates with DMOSMM backend
5. **File Download**: Downloads and saves files with proper naming

## 🛠️ Development

### Adding New Sites

1. Edit `modules/siteDetector.js`
2. Add new site configuration to `siteConfigs` Map
3. Define URL patterns, selectors, and validation rules
4. Test on the target site

### Debugging

Access the extension instance in console:
```javascript
// Get extension status
window.dmosmmExtension.getStatus()

// Get download history
window.dmosmmExtension.modules.downloadManager.getDownloadHistory()

// Test API connectivity
await window.dmosmmExtension.modules.apiClient.testConnection()
```

## 📝 Version History

### v2.0.0 (Current)
- Complete rewrite with modular architecture
- Modern UI with CSS3 animations
- Manifest V3 support
- Enhanced error handling
- Smart content detection
- Multiple endpoint failover

### v1.x (Legacy)
- Basic functionality
- Single-file architecture
- Limited error handling

## 🔐 Security Features

- Input sanitization and validation
- Secure token storage using Chrome storage API
- XSS prevention in token handling
- Rate limiting for API requests
- Origin verification
- No eval() or unsafe practices

## 📊 Performance

- Minimal memory footprint
- Efficient DOM querying with caching
- Debounced mutation observations
- Lazy loading of modules
- Automatic cleanup on page unload

## 🤝 Contributing

When contributing:
1. Follow the modular architecture pattern
2. Add comprehensive error handling
3. Include console logging for debugging
4. Test on multiple sites and scenarios
5. Update documentation

## 🐞 Known Issues

- Icon placeholders (need actual PNG icons)
- Popup debug toggle uses deprecated executeScript API
- Some dynamic content may require page refresh

## 📄 License

This project is part of the DMOSMM system. All rights reserved.
