import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useParticipantTracking } from '@/hooks/use-participant-tracking';

interface TestTrackingProps {
  huntId: number;
  userId: string;
}

export function TestTracking({ huntId, userId }: TestTrackingProps) {
  const [isSharing, setIsSharing] = useState(false);
  const [currentPosition, setCurrentPosition] = useState({ lat: 59.290707, lng: 18.388554 });
  const [useRealGPS, setUseRealGPS] = useState(false);
  const participantTracking = useParticipantTracking(huntId, userId);

  // Get real GPS position
  const getRealGPSPosition = (): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('GPS Error:', error);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  };

  // Real GPS tracking for iPhone
  const startRealGPSTracking = async () => {
    try {
      const position = await getRealGPSPosition();
      setCurrentPosition(position);
      setUseRealGPS(true);
      setIsSharing(true);

      // Send real GPS updates every 3 seconds
      const trackingInterval = setInterval(async () => {
        try {
          const newPosition = await getRealGPSPosition();
          setCurrentPosition(newPosition);
          participantTracking.sendLocationUpdate(newPosition.lat, newPosition.lng, 10);
        } catch (error) {
          console.error('GPS update failed:', error);
        }
      }, 3000);

      // Clean up after 60 seconds
      setTimeout(() => {
        clearInterval(trackingInterval);
        setIsSharing(false);
        setUseRealGPS(false);
      }, 60000);
    } catch (error) {
      console.error('Failed to start GPS tracking:', error);
      // Fallback to simulated movement
      simulateMovement();
    }
  };

  // Simulate movement for testing when GPS not available
  const simulateMovement = () => {
    setIsSharing(true);
    setUseRealGPS(false);
    
    const moveInterval = setInterval(() => {
      setCurrentPosition(prev => ({
        lat: prev.lat + (Math.random() - 0.5) * 0.001, // Random movement within ~100m
        lng: prev.lng + (Math.random() - 0.5) * 0.001
      }));
    }, 2000); // Update every 2 seconds

    // Send location updates
    const trackingInterval = setInterval(() => {
      setCurrentPosition(current => {
        participantTracking.sendLocationUpdate(current.lat, current.lng, 10);
        return current;
      });
    }, 3000); // Send update every 3 seconds

    // Clean up after 30 seconds
    setTimeout(() => {
      clearInterval(moveInterval);
      clearInterval(trackingInterval);
      setIsSharing(false);
    }, 30000);
  };

  const allLocations = participantTracking.getAllParticipantLocations();

  return (
    <div className="p-4 max-w-md mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Live Participant Tracking Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-gray-600">
            Hunt ID: {huntId} | User ID: {userId}
          </div>
          
          <div className="space-y-2">
            <div className="text-sm font-medium">Connection Status:</div>
            <div className={`px-2 py-1 rounded text-xs ${
              participantTracking.isConnected 
                ? 'bg-green-100 text-green-800' 
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {participantTracking.isConnected ? '🟢 WebSocket Connected' : '🔄 HTTP Polling Mode'}
            </div>
            <div className="text-xs text-gray-500">
              {participantTracking.isConnected 
                ? 'Real-time updates via WebSocket'
                : 'Fallback mode - updates every 3 seconds'}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Current Position:</div>
            <div className="text-xs bg-gray-100 p-2 rounded">
              Lat: {currentPosition.lat.toFixed(6)}<br/>
              Lng: {currentPosition.lng.toFixed(6)}
              {useRealGPS && <div className="text-green-600 mt-1">📍 Using Real GPS</div>}
            </div>
          </div>

          <div className="space-y-2">
            <Button 
              onClick={startRealGPSTracking}
              disabled={isSharing}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              {isSharing && useRealGPS ? 'Sharing Real GPS Position...' : '📍 Share Real iPhone GPS (60s)'}
            </Button>
            
            <Button 
              onClick={simulateMovement}
              disabled={isSharing}
              className="w-full"
              variant="outline"
            >
              {isSharing && !useRealGPS ? 'Sharing Simulated Position...' : '🎯 Simulate Movement (30s)'}
            </Button>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">
              Other Participants ({allLocations.length}):
            </div>
            {allLocations.length === 0 ? (
              <div className="text-xs text-gray-500 italic">
                No other participants sharing location
              </div>
            ) : (
              <div className="space-y-1">
                {allLocations.map((location, index) => (
                  <div key={index} className="text-xs bg-blue-50 p-2 rounded">
                    <div className="font-medium">
                      {location.participantName || `Participant ${location.hunterId}`}
                    </div>
                    <div>
                      Lat: {location.latitude.toFixed(6)}<br/>
                      Lng: {location.longitude.toFixed(6)}
                    </div>
                    <div className="text-gray-500">
                      Updated: {new Date(location.lastUpdateTime).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="text-xs text-gray-500">
            <div>• Click "Start Position Sharing Test" to simulate GPS movement</div>
            <div>• Position updates every 3 seconds for 30 seconds</div>
            <div>• Open another browser tab/window to see live updates</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}