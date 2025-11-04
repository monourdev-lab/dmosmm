Using Cookies for Authenticated Scraping

Overview
- Some stock sites show more or different results when authenticated. You can supply your own cookies to let the server make requests as your browser session.

How It Works
- The backend reads cookie strings from environment variables and attaches them to outgoing requests.
- No cookies are exposed to the client; they are used server-side only.

Environment Variables
- `SCRAPER_COOKIES_GLOBAL`: fallback cookies used for any site when a site-specific variable is not set.
- `SCRAPER_COOKIES_FREEPIK`: cookies for `freepik.com`.
- `SCRAPER_COOKIES_ADOBE_STOCK`: cookies for `stock.adobe.com` (and related `ftcdn.net` assets).
- `SCRAPER_COOKIES_SHUTTERSTOCK`: cookies for `shutterstock.com`.
- `SCRAPER_COOKIES_PIXABAY`: cookies for `pixabay.com`.
- `SCRAPER_COOKIES_PEXELS`: cookies for `pexels.com`.
- `SCRAPER_COOKIES_DEPOSITPHOTOS`: cookies for `depositphotos.com`.

How to Get Your Cookie String
1. Log in to the target site in your browser.
2. Open DevTools → Network tab.
3. Click a request to that site (e.g., search page).
4. Copy the full `Cookie` header value.
5. Paste the exact value into the corresponding env variable.

Example `.env.local`
```
# Fallback for all sites
SCRAPER_COOKIES_GLOBAL="_ga=...; _gid=...; session=..."

# Per-site override
SCRAPER_COOKIES_ADOBE_STOCK="some_adobe_cookies_here"
SCRAPER_COOKIES_FREEPIK="some_freepik_cookies_here"
```

Notes
- Use the exact cookie string as seen in your browser; do not JSON-encode.
- Rotate cookies if the site logs you out or the session expires.
- Only provide cookies for sites you consent to access using your account.