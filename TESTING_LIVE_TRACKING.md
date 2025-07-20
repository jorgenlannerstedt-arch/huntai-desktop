# Testing Live Participant Tracking

## How to Test Real-Time GPS Sharing

The live participant tracking system allows hunters and Hundförare to share their GPS positions in real-time during hunts. Here's how to test it:

### Method 1: Test Interface

1. Open your browser and navigate to: `/test-tracking`
2. You'll see a test interface showing:
   - WebSocket connection status
   - Current position coordinates
   - List of other participants sharing location
3. Click "Start Position Sharing Test" to simulate GPS movement
4. The system will send location updates every 3 seconds for 30 seconds

### Method 2: Multiple Browser Windows

1. Open two browser windows/tabs
2. Navigate both to `/test-tracking`
3. In the first window, click "Start Position Sharing Test"
4. Watch the second window - it should show live updates from the first participant
5. The locations will update in real-time via WebSocket

### Method 3: Mobile Hunt Interface

1. Navigate to `/mobile-showcase`
2. This shows the actual hunt interface with live tracking
3. Hunters and Hundförare markers use live GPS data when available
4. Magnus (Hundförare) falls back to demonstration position near user when no live data

## What You Should See

✅ **WebSocket Connected**: Green status indicator shows "Connected"
✅ **Position Updates**: Coordinates change every 2-3 seconds during test
✅ **Live Markers**: Other participants appear in the list with timestamps
✅ **Real-Time Updates**: Changes in one window appear instantly in others

## Technical Details

- **WebSocket Endpoint**: `/ws` (wss:// for HTTPS, ws:// for HTTP)
- **Hunt Registration**: Each client registers for hunt-specific updates
- **Broadcasting**: Location updates sent to all participants in the same hunt
- **Fallback**: API polling every 10 seconds if WebSocket fails

## Troubleshooting

- **Not Connected**: Check browser console for WebSocket errors
- **No Updates**: Verify hunt ID matches between participants  
- **Desktop Testing**: Uses Bergvik center coordinates as fallback
- **Mobile Testing**: Requires GPS permission for real location data

## Production Usage

In actual hunts, the system:
1. Automatically shares user's GPS position every few seconds
2. Displays other hunters/Hundförare with live markers on map
3. Triggers proximity warnings when Hundförare within 100m
4. Maintains hunter safety coordination through real-time positioning