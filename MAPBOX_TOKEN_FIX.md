# MAPBOX TOKEN CONFIGURATION GUIDE

## Current Issue: 403 Forbidden Errors
Your Mapbox token has URL restrictions blocking Replit domains.

## Step-by-Step Instructions:

1. **Go to:** https://account.mapbox.com/access-tokens/
2. **Find your token:** Look for the one starting with `pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRjeG5uOGswMjYy...`
3. **Click the token name or "Configure" button**

## Look for ONE of These Options:

### Option A: "URL Restrictions" Section
- If you see "URL restrictions" with a toggle or dropdown
- **Disable/turn off** URL restrictions entirely
- OR add these domains: `*.replit.dev`, `*.replit.app`, `localhost:*`

### Option B: "Allowed URLs" or "Referrer Restrictions" 
- If you see a text box for allowed URLs
- **Leave it empty** (unrestricted)
- OR add: `*.replit.dev`, `*.replit.app`, `localhost:*`, `127.0.0.1:*`

### Option C: "Public Token" vs "Restricted Token"
- If you see token type options
- Choose **"Public Token"** for unrestricted access

### Option D: "Scopes" or "Permissions"
- Make sure these are enabled:
  - Maps API
  - Styles API  
  - Fonts API
  - Sprites API

## Why This Happens
Mapbox blocks map tiles from unauthorized domains for security. Your token validates but tiles are rejected.

## Verification
Refresh the /hunt-navigation-test page after saving. Debug panel should show "LOADED" instead of "ERROR".