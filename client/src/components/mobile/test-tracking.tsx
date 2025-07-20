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
  const [simulatedPosition, setSimulatedPosition] = useState({ lat: 59.290707, lng: 18.388554 });
  const participantTracking = useParticipantTracking(huntId, userId);

  // Simulate movement for testing
  const simulateMovement = () => {
    setIsSharing(true);
    
    const moveInterval = setInterval(() => {
      setSimulatedPosition(prev => ({
        lat: prev.lat + (Math.random() - 0.5) * 0.001, // Random movement within ~100m
        lng: prev.lng + (Math.random() - 0.5) * 0.001
      }));
    }, 2000); // Update every 2 seconds

    // Send location updates
    const trackingInterval = setInterval(() => {
      setSimulatedPosition(current => {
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
            <div className="text-sm font-medium">WebSocket Status:</div>
            <div className={`px-2 py-1 rounded text-xs ${
              participantTracking.isConnected 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              {participantTracking.isConnected ? 'Connected' : 'Disconnected'}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium">Current Position:</div>
            <div className="text-xs bg-gray-100 p-2 rounded">
              Lat: {simulatedPosition.lat.toFixed(6)}<br/>
              Lng: {simulatedPosition.lng.toFixed(6)}
            </div>
          </div>

          <Button 
            onClick={simulateMovement}
            disabled={isSharing}
            className="w-full"
          >
            {isSharing ? 'Sharing Live Position...' : 'Start Position Sharing Test'}
          </Button>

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