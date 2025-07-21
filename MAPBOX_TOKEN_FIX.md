# MAPBOX TOKEN FIX - URGENT

## Current Status: 403 FORBIDDEN ERRORS

Your Mapbox token is BLOCKED by URL restrictions. Here's how to fix it:

## FASTEST SOLUTION (30 seconds):

1. **Open:** https://account.mapbox.com/access-tokens/
2. **Find your token:** `pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRjeG5uOGswMjYyMmpzNmF3NjhmczR5In0...`
3. **Click:** "Edit token" or gear icon
4. **Find:** "URL restrictions" section
5. **Select:** "No restrictions" (temporarily for testing)
6. **Click:** "Save token"

## THE MAP WILL WORK IMMEDIATELY AFTER SAVING

## Alternative: Add These Domains to Allowlist
Instead of "No restrictions", add these specific URLs:
- `*.replit.dev`
- `*.replit.app`
- `localhost:*`
- `127.0.0.1:*`

## Why This Happens
Mapbox blocks map tiles from unauthorized domains for security. Your token validates but tiles are rejected.

## Verification
Refresh the /hunt-navigation-test page after saving. Debug panel should show "LOADED" instead of "ERROR".