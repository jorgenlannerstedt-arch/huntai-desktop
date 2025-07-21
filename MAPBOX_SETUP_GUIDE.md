# Mapbox Configuration Guide

## Current Issue
Your Mapbox token has URL restrictions preventing map tiles from loading on Replit.

## Your Replit Domain Information
- Owner: jorgenlannerste  
- Workspace: workspace
- Cluster: spock
- Domain pattern: `*.replit.dev` and `*.replit.app`

## Step-by-Step Fix

### Option 1: Remove URL Restrictions (Fastest)
1. Go to https://account.mapbox.com/access-tokens/
2. Find your token: `pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRjeG5uOGswMjYyMmpzNmF3NjhmczR5In0...`
3. Click "Edit token"
4. Under "URL restrictions", select **"No restrictions"**
5. Save changes

### Option 2: Add Specific Domains
If you prefer restrictions, add these to your allowlist:
- `*.replit.dev`
- `*.replit.app`  
- `localhost:*`
- `127.0.0.1:*`

## Verification
After making changes, the map should load immediately without requiring app restart.

## Backup Plan
If issues persist, we can create a new unrestricted token for development.