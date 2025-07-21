import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useParticipantTracking } from '@/hooks/use-participant-tracking';
import HuntNavigationSimple from '@/components/mobile/hunt-navigation-simple';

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

  // Test data for hunt navigation interface
  const testUser = {
    firstName: "Erik",
    lastName: "Johansson"
  };

  const testHuntData = {
    title: "Morgonjakten vid Bergvik",
    assignedPass: "Hangaren",  
    currentSat: 1,
    totalSats: 3,
    location: {
      latitude: 59.290707,  
      longitude: 18.388554
    },
    boundary: [
      [59.303507, 18.380636], [59.305106, 18.355539], [59.304366, 18.355449], [59.30426, 18.353856], [59.303699, 18.354234], [59.301831, 18.352114], [59.301551, 18.350085], [59.302056, 18.348304], [59.301323, 18.347735], [59.300913, 18.347794], [59.300653, 18.348446], [59.299548, 18.346369], [59.298941, 18.348055], [59.298311, 18.348282], [59.297811, 18.343991], [59.295774, 18.344125], [59.291985, 18.355904], [59.289257, 18.371277], [59.287521, 18.370553], [59.286638, 18.362024], [59.285111, 18.362288], [59.282313, 18.363496], [59.280337, 18.366996], [59.276189, 18.371597], [59.275691, 18.37152], [59.272657, 18.377073], [59.274321, 18.381822], [59.271535, 18.393523], [59.269114, 18.401525], [59.268638, 18.408079], [59.269917, 18.411029], [59.268254, 18.416881], [59.270079, 18.423635], [59.27605560064646, 18.42716217041016], [59.27956350704184, 18.421840667724613], [59.28272031381474, 18.422012329101566], [59.28473700934552, 18.42063903808594], [59.285876827885154, 18.415489196777347], [59.286282, 18.409639], [59.287162, 18.406069], [59.288635, 18.404837], [59.289196, 18.400788], [59.289937, 18.400823], [59.289626, 18.405751], [59.290029, 18.410325], [59.289652, 18.413035], [59.289723, 18.431087], [59.292921, 18.430896], [59.29374, 18.435493], [59.295873, 18.440347], [59.297746, 18.439293], [59.299821, 18.423001], [59.301516, 18.420348], [59.301137, 18.419022], [59.301634, 18.417695], [59.303901, 18.403221], [59.305105, 18.402971], [59.306354, 18.387959], [59.303507, 18.380636]
    ],
    huntingStands: [
      {
        id: "1",
        name: "Hangaren",
        latitude: 59.279713,
        longitude: 18.38733
      },
      {
        id: "2", 
        name: "S10",
        latitude: 59.27406,
        longitude: 18.401281
      },
      {
        id: "3",
        name: "72", 
        latitude: 59.29738,
        longitude: 18.360968
      },
      {
        id: "4",
        name: "Brasan",
        latitude: 59.299152,
        longitude: 18.365463
      },
      {
        id: "5",
        name: "Pass 7",
        latitude: 59.29319,
        longitude: 18.361395
      }
    ]
  };

  const handleMenuToggle = () => {
    // Menu toggle functionality
  };

  const handleNavigateToPass = () => {
    console.log('Navigation to pass:', testHuntData.assignedPass);
    // Find the assigned hunting stand coordinates
    const assignedStand = testHuntData.huntingStands.find(stand => 
      stand.name === testHuntData.assignedPass
    );
    if (assignedStand) {
      console.log('Found assigned stand:', assignedStand);
      // This would trigger navigation to the stand coordinates
      alert(`Navigering till ${testHuntData.assignedPass}\nKoordinater: ${assignedStand.latitude}, ${assignedStand.longitude}`);
    } else {
      console.log('Stand not found for:', testHuntData.assignedPass);
      alert(`Jaktpass ${testHuntData.assignedPass} hittades inte i standlistan`);
    }
  };

  // Show full hunting interface with error boundary
  try {
    return (
      <div>
        <div style={{ 
          position: 'fixed', 
          top: '50px', 
          left: '8px', 
          zIndex: 999999,
          backgroundColor: 'rgba(0, 255, 0, 0.8)',
          color: 'black',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '12px'
        }}>
          TestTracking Loaded
        </div>
        <HuntNavigationSimple 
          user={{ firstName: "Erik", lastName: "Johansson" }}
          huntData={{
            title: "Morgonjakten vid Bergvik",
            assignedPass: "Hangaren",
            currentSat: 1,
            totalSats: 3,
            location: {
              latitude: 59.290707,
              longitude: 18.388554
            },
            boundary: [
              [59.291, 18.388], [59.291, 18.389], [59.290, 18.389], [59.290, 18.388]
            ] as [number, number][],
            huntingStands: [
              {
                id: "hangaren",
                name: "Hangaren",
                latitude: 59.290707,
                longitude: 18.388554
              }
            ]
          }}
        />
      
      {/* Debug panel - can be toggled off for production */}
      <div className="fixed bottom-4 left-4 right-4 z-[10000]" style={{ display: 'none' }}>
        <Card className="bg-black/80 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Debug Panel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="text-gray-300">
              Hunt ID: {huntId} | User ID: {userId}
            </div>
            
            <div className="space-y-1">
              <div className="font-medium">Connection Status:</div>
              <div className={`px-2 py-1 rounded ${
                participantTracking.isConnected 
                  ? 'bg-green-800 text-green-100' 
                  : 'bg-yellow-800 text-yellow-100'
              }`}>
                {participantTracking.isConnected ? '🟢 WebSocket Connected' : '🔄 HTTP Polling Mode'}
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-medium">Position:</div>
              <div className="bg-gray-800 p-2 rounded">
                Lat: {currentPosition.lat.toFixed(6)}<br/>
                Lng: {currentPosition.lng.toFixed(6)}
                {useRealGPS && <div className="text-green-400 mt-1">📍 Real GPS</div>}
              </div>
            </div>

            <div className="flex space-x-2">
              <Button 
                onClick={startRealGPSTracking}
                disabled={isSharing}
                size="sm"
                className="bg-green-600 hover:bg-green-700"
              >
                {isSharing && useRealGPS ? 'GPS Active' : 'Real GPS'}
              </Button>
              
              <Button 
                onClick={simulateMovement}
                disabled={isSharing}
                size="sm"
                variant="outline"
              >
                {isSharing && !useRealGPS ? 'Simulating' : 'Simulate'}
              </Button>
            </div>

            <div className="space-y-1">
              <div className="font-medium">
                Other Participants ({allLocations.length}):
              </div>
              {allLocations.length === 0 ? (
                <div className="text-gray-400 italic">
                  No other participants
                </div>
              ) : (
                <div className="space-y-1">
                  {allLocations.map((location, index) => (
                    <div key={index} className="bg-blue-800 p-2 rounded">
                      <div className="font-medium">
                        {location.participantName || `Participant ${location.hunterId}`}
                      </div>
                      <div>
                        Lat: {typeof location.latitude === 'number' ? location.latitude.toFixed(6) : location.latitude}<br/>
                        Lng: {typeof location.longitude === 'number' ? location.longitude.toFixed(6) : location.longitude}
                      </div>
                      <div className="text-gray-400">
                        Updated: {location.lastUpdateTime ? new Date(location.lastUpdateTime).toLocaleTimeString() : 'Unknown'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Raw: {JSON.stringify(location).substring(0, 100)}...
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
  } catch (error) {
    console.error('TestTracking error:', error);
    return (
      <div style={{ 
        position: 'fixed', 
        inset: 0,
        backgroundColor: 'red',
        color: 'white',
        padding: '20px',
        fontSize: '18px',
        zIndex: 999999
      }}>
        <h1>TestTracking Error</h1>
        <p>Error: {error instanceof Error ? error.message : 'Unknown error'}</p>
        <p>Check console for details</p>
      </div>
    );
  }
}