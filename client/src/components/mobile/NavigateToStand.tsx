import { ChevronUp, Eye, MapPin, Type, Mountain, Sun, Map, Satellite } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import WelcomeOverlay from './WelcomeOverlay';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [mapViewType, setMapViewType] = useState<'street' | 'satellite'>('street');
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [mapStyleType, setMapStyleType] = useState<'outdoors' | 'terrain' | 'light'>('light');
  const [shouldCenterOnUser, setShouldCenterOnUser] = useState(false);
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntStarted, setHuntStarted] = useState(false);
  const [arrivalNotified, setArrivalNotified] = useState(false);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started' | 'selected'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [statusPulseCount, setStatusPulseCount] = useState(0);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [progressPercentage, setProgressPercentage] = useState<number>(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number, y: number} | null>(null);
  const [rangeCircleSizes, setRangeCircleSizes] = useState<{radius50m: number, radius100m: number, radius200m: number}>({ radius50m: 50, radius100m: 100, radius200m: 200 });
  
  // Wind animation states
  const [windDirection, setWindDirection] = useState(45); // Wind direction in degrees (0 = North)
  const [windSpeed, setWindSpeed] = useState(3.2); // Wind speed in m/s
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [windParticles, setWindParticles] = useState<Array<{id: string, x: number, y: number, progress: number, direction: number}>>([]);
  const windAnimationRef = useRef<number | null>(null);

  // Mock hunt data for welcome overlay
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson",
    currentSat: 1,
    totalSats: 2,
    passName: "S1"
  };

  const handleNavigateToPass = () => {
    console.log('Navigate to pass S1 clicked - entering navigation mode');
    setIsNavigatingToPass(true);
    setShouldCenterOnUser(true); // Center on user when entering navigation mode
    
    // Zoom to closer level for navigation (but not if "All aktivitet" is selected)
    if (mapInstance && userLocation && selectedMode !== 'active') {
      mapInstance.easeTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 17, // Close zoom for navigation
        duration: 1000
      });
    }
  };

  const findMyLocation = (centerMap = true) => {
    console.log('Find My Location button clicked, centerMap:', centerMap);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          console.log('Got new location:', newLocation);
          setUserLocation(newLocation);
          
          // Center map on user location if requested and map is available
          if (centerMap && mapInstance) {
            console.log('Centering map on user location only');
            setShouldCenterOnUser(true);
            
            // Center directly on user location when "Find my location" is pressed
            mapInstance.easeTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 16, // Close zoom on user
              duration: 1000
            });
            
            // Add Magnus marker directly at user's actual location
            const magnusMarker = document.createElement('div');
            magnusMarker.className = 'magnus-user-marker';
            magnusMarker.innerHTML = `
              <div style="
                background-color: #3b82f6;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                position: relative;
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  color: white;
                  font-size: 10px;
                  font-weight: bold;
                ">M</div>
              </div>
            `;
            
            // Remove existing Magnus markers
            const existingMarkers = document.querySelectorAll('.magnus-user-marker');
            existingMarkers.forEach(marker => marker.remove());
            
            // Add new marker to map
            const marker = new mapboxgl.Marker(magnusMarker)
              .setLngLat([newLocation.lng, newLocation.lat])
              .addTo(mapInstance);
          }
        },
        (error) => {
          console.error('Location error:', error);
          alert('Could not get your location. Please check location permissions.');
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  // Device orientation tracking for direction indicator
  useEffect(() => {
    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setDeviceHeading(360 - event.alpha); // Adjust for Mapbox coordinate system
      }
    };

    // Request permission for iOS devices
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      (DeviceOrientationEvent as any).requestPermission()
        .then((response: string) => {
          if (response === 'granted') {
            window.addEventListener('deviceorientation', handleDeviceOrientation);
          }
        })
        .catch(console.error);
    } else {
      // Non-iOS devices
      window.addEventListener('deviceorientation', handleDeviceOrientation);
    }

    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
    };
  }, []);

  // Load Magnus's actual GPS position on component mount
  useEffect(() => {
    // Get Magnus's actual GPS location - he needs to navigate TO S1
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const magnusActualLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          console.log('Setting Magnus actual GPS position:', magnusActualLocation);
          setUserLocation(magnusActualLocation);
          
          // Zoom map to show both Magnus position and S1 target (unless user has pressed "Find my location" or selected "All aktivitet")
          if (mapInstance && !shouldCenterOnUser && selectedMode !== 'active') {
            const s1Location: [number, number] = [18.395489, 59.285876]; // S1 hunting stand coordinates
            const magnusCoords: [number, number] = [magnusActualLocation.lng, magnusActualLocation.lat];
            
            // Create bounds that include both Magnus and S1
            const bounds = new mapboxgl.LngLatBounds()
              .extend(magnusCoords)
              .extend(s1Location);
            
            // Fit map to show both positions with padding - account for cammo box overlay
            mapInstance.fitBounds(bounds, {
              padding: { top: 250, bottom: 100, left: 50, right: 50 }, // Extra top padding for cammo box
              duration: 1000
            });
          }
        },
        (error) => {
          console.error('Could not get Magnus location:', error);
          // Fallback to a reasonable location near Bergvik if GPS fails
          const fallbackLocation = { lat: 59.290707, lng: 18.388554 };
          setUserLocation(fallbackLocation);
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    }
  }, [mapInstance, shouldCenterOnUser]);

  // Reset centering mode after some time (but not during navigation or when "All aktivitet" is selected)
  useEffect(() => {
    if (shouldCenterOnUser && !isNavigatingToPass && selectedMode !== 'active') {
      const timer = setTimeout(() => {
        setShouldCenterOnUser(false);
        console.log('Reset to default view showing both Magnus and S1');
      }, 5000); // Reset after 5 seconds
      
      return () => clearTimeout(timer);
    }
  }, [shouldCenterOnUser, isNavigatingToPass, selectedMode]);

  // Calculate distance and direction to S1 pass
  useEffect(() => {
    if (userLocation && isNavigatingToPass) {
      const s1Location = { lat: 59.285876, lng: 18.395489 }; // S1 coordinates
      
      // Calculate distance using Haversine formula
      const R = 6371e3; // Earth's radius in meters
      const φ1 = userLocation.lat * Math.PI/180;
      const φ2 = s1Location.lat * Math.PI/180;
      const Δφ = (s1Location.lat - userLocation.lat) * Math.PI/180;
      const Δλ = (s1Location.lng - userLocation.lng) * Math.PI/180;

      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distance = R * c;

      setDistanceToPass(Math.round(distance));

      // Calculate bearing/direction
      const y = Math.sin(Δλ) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
      const bearing = (Math.atan2(y, x) * 180/Math.PI + 360) % 360;
      
      setDirectionToPass(bearing);

      // Notify hunt leader when user arrives at pass (within 50m)
      if (distance <= 50 && !arrivalNotified) {
        console.log('User has arrived at pass - notifying hunt leader');
        // Send notification to hunt leader interface
        setArrivalNotified(true);
        // Future: API call to notify hunt leader
      }

      // Calculate progress percentage (closer = higher percentage)
      // Assume max distance of 500m for 0% and 0m for 100%
      const maxDistance = 500;
      const progress = Math.max(0, Math.min(100, ((maxDistance - distance) / maxDistance) * 100));
      setProgressPercentage(progress);
    }
  }, [userLocation, isNavigatingToPass]);

  // Update user screen position and range circle sizes when map moves or zooms
  useEffect(() => {
    if (userLocation && mapInstance) {
      const updatePositionAndRanges = () => {
        // In active mode, keep user at screen center, otherwise track actual position
        if (selectedMode === 'active') {
          const screenCenterX = window.innerWidth / 2;
          const screenCenterY = window.innerHeight / 2;
          console.log('Keeping user at screen center (active mode):', { x: screenCenterX, y: screenCenterY });
          setUserScreenPosition({ x: screenCenterX, y: screenCenterY });
        } else {
          const screenPos = mapInstance.project([userLocation.lng, userLocation.lat]);
          console.log('Setting userScreenPosition (normal mode):', { x: screenPos.x, y: screenPos.y });
          setUserScreenPosition({ x: screenPos.x, y: screenPos.y });
        }

        // In active mode, use fixed circle sizes based on screen dimensions
        if (selectedMode === 'active') {
          // Fixed circles for active mode - based on screen size for consistent safety zones
          const screenRadius = Math.min(window.innerWidth, window.innerHeight) / 2;
          const radius50m = screenRadius * 0.25;   // 25% of screen radius
          const radius100m = screenRadius * 0.5;   // 50% of screen radius  
          const radius200m = screenRadius * 0.9;   // 90% of screen radius
          setRangeCircleSizes({ radius50m, radius100m, radius200m });
        } else {
          // Dynamic circles for normal mode based on map zoom
          const metersPerDegree = 111320; // Approximate meters per degree at equator
          const lat50m = userLocation.lat + (50 / metersPerDegree);
          const lat100m = userLocation.lat + (100 / metersPerDegree);
          const lat200m = userLocation.lat + (200 / metersPerDegree);
          
          const user50mPoint = mapInstance.project([userLocation.lng, lat50m]);
          const user100mPoint = mapInstance.project([userLocation.lng, lat100m]);
          const user200mPoint = mapInstance.project([userLocation.lng, lat200m]);
          
          const userScreenPos = mapInstance.project([userLocation.lng, userLocation.lat]);
          const radius50m = Math.abs(userScreenPos.y - user50mPoint.y);
          const radius100m = Math.abs(userScreenPos.y - user100mPoint.y);
          const radius200m = Math.abs(userScreenPos.y - user200mPoint.y);
          
          setRangeCircleSizes({ radius50m, radius100m, radius200m });
        }
      };

      // Update position and ranges immediately
      updatePositionAndRanges();

      // Update when map moves or zooms
      mapInstance.on('move', updatePositionAndRanges);
      mapInstance.on('zoom', updatePositionAndRanges);

      return () => {
        mapInstance.off('move', updatePositionAndRanges);
        mapInstance.off('zoom', updatePositionAndRanges);
      };
    }
  }, [userLocation, mapInstance, isNavigatingToPass, selectedMode]);

  // Fetch real weather data for wind information (throttled to prevent excessive calls)
  const fetchWeatherData = useCallback(async (lat: number, lng: number) => {
    if (weatherLoading) return;
    
    setWeatherLoading(true);
    try {
      const response = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
      if (response.ok) {
        const weatherData = await response.json();
        if (weatherData.wind) {
          setWindDirection(weatherData.wind.deg || 45);
          setWindSpeed(weatherData.wind.speed || 3.2);
        }
      }
    } catch (error) {
      console.error('Failed to fetch weather data:', error);
    } finally {
      // Add delay to prevent excessive API calls
      setTimeout(() => setWeatherLoading(false), 5000);
    }
  }, [weatherLoading]);

  // Fetch weather data only once when hunt starts (controlled by hunt leader)
  useEffect(() => {
    if (userLocation && huntStarted && !weatherLoading) {
      fetchWeatherData(userLocation.lat, userLocation.lng);
    }
  }, [huntStarted]);

  // Wind particle creation and animation system
  const createWindParticle = useCallback(() => {
    if (!userScreenPosition) return null;
    
    const id = Math.random().toString(36).substr(2, 9);
    
    // Create wind spread based on wind speed
    const baseSpread = 30; // Base spread in degrees
    const speedMultiplier = Math.min(windSpeed / 15, 1);
    const windSpread = baseSpread + (speedMultiplier * 40); // 30-70 degree spread
    
    // Add random spread around main wind direction
    const spreadAngle = (Math.random() - 0.5) * windSpread;
    const particleDirection = windDirection + spreadAngle;
    const angle = (particleDirection - 90) * (Math.PI / 180); // Convert to radians
    
    const startRadius = 15; // Start particles close to user position
    
    return {
      id,
      x: userScreenPosition.x + Math.cos(angle) * startRadius,
      y: userScreenPosition.y + Math.sin(angle) * startRadius,
      progress: 0,
      direction: angle // Store individual particle direction
    };
  }, [userScreenPosition, windDirection, windSpeed]);

  const animateWindParticles = useCallback(() => {
    setWindParticles(prev => {
      const updated = prev.map(particle => ({
        ...particle,
        progress: particle.progress + Math.max(0.0002 * windSpeed, 0.0001) // Speed based on actual wind
      })).filter(particle => particle.progress < 1); // Remove particles that have traveled full distance

      // Add new particles based on actual wind speed
      const spawnRate = Math.max(0.05 + (windSpeed / 30), 0.08); // 5-40% chance
      if (Math.random() < spawnRate) {
        const newParticle = createWindParticle();
        if (newParticle) {
          updated.push(newParticle);
        }
      }

      return updated;
    });

    windAnimationRef.current = requestAnimationFrame(animateWindParticles);
  }, [windSpeed, createWindParticle]);

  // Start wind animation only when All aktivitet is selected
  useEffect(() => {
    console.log('Wind animation useEffect triggered:', { selectedMode, userScreenPosition, windParticlesLength: windParticles.length });
    
    if (selectedMode === 'active' && userScreenPosition) {
      console.log('Starting wind animation!');
      windAnimationRef.current = requestAnimationFrame(animateWindParticles);

      return () => {
        if (windAnimationRef.current) {
          cancelAnimationFrame(windAnimationRef.current);
        }
      };
    } else {
      // Stop wind animation and clear particles when not in active mode
      if (windAnimationRef.current) {
        console.log('Stopping wind animation');
        cancelAnimationFrame(windAnimationRef.current);
        windAnimationRef.current = null;
      }
      setWindParticles([]);
    }
  }, [selectedMode, userScreenPosition, animateWindParticles]);
  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Map Background - Full Screen */}
      <div className="absolute inset-0">
        <MapboxHuntingMap 
          className="w-full h-full" 
          propertyId={1} 
          userLocation={userLocation}
  
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
          onMapReady={(mapRef) => {
            console.log('Map is ready, storing reference');
            setMapInstance(mapRef);
            // Center map on user location if available
            if (userLocation) {
              mapRef.flyTo({
                center: [userLocation.lng, userLocation.lat],
                zoom: 15,
                duration: 1000
              });
            }
          }}
        />
      </div>

      {/* Welcome Overlay */}
      {!isNavigatingToPass && (
        <WelcomeOverlay
          huntName={currentHunt.name}
          userName={currentHunt.userName}
          currentSat={currentHunt.currentSat}
          totalSats={currentHunt.totalSats}
          passName={currentHunt.passName}
          onNavigateToPass={handleNavigateToPass}
        />
      )}

      {/* Navigation Mode Overlay */}
      {isNavigatingToPass && (
        <div className="absolute inset-0 z-40 pointer-events-none">
          {/* Navigation Info Box - Top Center - Hide instantly when active mode selected */}
          {selectedMode !== 'active' && (
            <div 
              className="absolute top-0 left-0 right-0 z-50"
            style={{
              backgroundImage: `url(${CammoBackground})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              width: 'calc(100vw + 2px)',
              left: '-1px',
              height: distanceToPass <= 100 ? (huntMode === 'started' ? '180px' : '140px') : '100px', // Extra tall for mode selection buttons
              paddingTop: 'max(48px, env(safe-area-inset-top) + 16px)', // Account for Dynamic Island
              paddingBottom: '16px',
              paddingLeft: '24px',
              paddingRight: '24px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              transition: 'height 0.3s ease-in-out'
            }}
          >
            {/* Navigation Text */}
            {distanceToPass > 100 ? (
              <div className="flex items-center justify-between h-full">
                {/* Left: Navigation Text */}
                <div className="text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                  <span className="text-base">Navigerar till: </span>
                  <span className="text-base font-bold">{currentHunt.passName}</span>
                </div>
                
                {/* Right: Distance */}
                <div className="text-white text-right">
                  <span className="text-xl font-bold">{distanceToPass}m</span>
                </div>
              </div>
            ) : arrivalNotified ? (
              <div className="flex flex-col h-full px-4 py-2">
                {/* Status Text - Left aligned */}
                <div className="text-white mb-1 text-left" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px' }}>
                  <span>Status: </span>
                  {huntMode === 'waiting' ? (
                    <span>Avvaktar jaktstart</span>
                  ) : (
                    <span 
                      style={{
                        animation: statusPulseCount < 4 ? 'textPulse 0.8s ease-in-out infinite' : 'none'
                      }}
                    >
                      Jakten startad
                    </span>
                  )}
                </div>
                
                {huntMode === 'waiting' ? (
                  <>
                    {/* Help text */}
                    <div className="text-white mb-3 text-left font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                      Hur vill du använda Huntbase?
                    </div>
                    
                    {/* Two orange buttons side by side */}
                    <div className="flex gap-3">
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                        onClick={() => {
                          console.log('User selected sleep mode');
                          setSelectedMode('sleep');
                          setHuntMode('selected');
                        }}
                        style={{ fontFamily: 'Rockwell, serif', fontSize: '16px', paddingTop: '16px', textAlign: 'center' }}
                      >
                        Stör ej
                      </button>
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                        onClick={() => {
                          console.log('User selected active mode - waiting state - removing recentering');
                          setSelectedMode('active');
                          setHuntMode('selected');
                          
                          // Center map on user and switch to outdoor view + force screen position
                          if (mapInstance && userLocation) {
                            mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                            mapInstance.jumpTo({
                              center: [userLocation.lng, userLocation.lat],
                              zoom: 16.5
                            });
                            
                            // Force user to exact screen center after map centers
                            setTimeout(() => {
                              // Double-check the map is perfectly centered on user location
                              mapInstance.jumpTo({
                                center: [userLocation.lng, userLocation.lat]
                              });
                              
                              // Force screen position to exact center and keep it there
                              const screenCenterX = window.innerWidth / 2;
                              const screenCenterY = window.innerHeight / 2;
                              console.log('Double-centering user position (waiting):', screenCenterX, screenCenterY);
                              setUserScreenPosition({ x: screenCenterX, y: screenCenterY });
                              
                              // Force map to be perfectly centered on user location
                              mapInstance.setCenter([userLocation.lng, userLocation.lat]);
                              
                              // Keep user centered in active mode
                              setShouldCenterOnUser(true);
                            }, 300);
                          }
                        }}
                        style={{ fontFamily: 'Rockwell, serif', fontSize: '16px', paddingTop: '16px', textAlign: 'center' }}
                      >
                        All aktivitet
                      </button>
                    </div>
                    

                  </>
                ) : huntMode === 'started' ? (
                  <>
                    {/* Help text */}
                    <div className="text-white mb-3 text-left font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                      Hur vill du använda Huntbase?
                    </div>
                    
                    {/* Two orange buttons side by side */}
                    <div className="flex gap-3">
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                        onClick={() => {
                          console.log('User selected sleep mode');
                          setSelectedMode('sleep');
                          setHuntMode('selected');
                        }}
                        style={{ fontFamily: 'Rockwell, serif', fontSize: '16px', paddingTop: '16px', textAlign: 'center' }}
                      >
                        Stör ej
                      </button>
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                        onClick={() => {
                          console.log('User selected active mode - started state - removing recentering');
                          setSelectedMode('active');
                          setHuntMode('selected');
                          
                          // Center map on user and switch to outdoor view + force screen position
                          if (mapInstance && userLocation) {
                            mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                            mapInstance.jumpTo({
                              center: [userLocation.lng, userLocation.lat],
                              zoom: 16.5
                            });
                            
                            // Force user to exact screen center after map centers
                            setTimeout(() => {
                              // Double-check the map is perfectly centered on user location
                              mapInstance.jumpTo({
                                center: [userLocation.lng, userLocation.lat]
                              });
                              
                              // Force screen position to exact center and keep it there
                              const screenCenterX = window.innerWidth / 2;
                              const screenCenterY = window.innerHeight / 2;
                              console.log('Double-centering user position (started):', screenCenterX, screenCenterY);
                              setUserScreenPosition({ x: screenCenterX, y: screenCenterY });
                              
                              // Force map to be perfectly centered on user location
                              mapInstance.setCenter([userLocation.lng, userLocation.lat]);
                              
                              // Keep user centered in active mode
                              setShouldCenterOnUser(true);
                            }, 300);
                          }
                        }}
                        style={{ fontFamily: 'Rockwell, serif', fontSize: '16px', paddingTop: '16px', textAlign: 'center' }}
                      >
                        All aktivitet
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center">
                {/* Help text when close */}
                <div className="text-white mb-2" style={{ fontFamily: 'Rockwell, serif', fontSize: '16px' }}>
                  Är du framme vid {currentHunt.passName}?
                </div>
                
                {/* Single confirmation button */}
                <div className="flex justify-center">
                  <button
                    className="bg-green-600 hover:bg-green-700 text-white px-12 py-3 rounded font-bold pointer-events-auto"
                    onClick={() => {
                      console.log('User confirmed they are at the pass and ready');
                      console.log('Sending arrival notification to hunt leader');
                      setArrivalNotified(true);
                      // TODO: Send actual ping to hunt leader via API
                    }}
                    style={{ fontFamily: 'Rockwell, serif', fontSize: '16px', paddingTop: '14px', textAlign: 'center' }}
                  >
                    Jag bekräftar och är redo
                  </button>
                </div>
              </div>
            )}
            </div>
          )}
          
          {/* Range Circles - Show during navigation OR when All aktivitet is selected after arrival */}
          {userScreenPosition && (isNavigatingToPass || (selectedMode === 'active' && arrivalNotified)) && (
            <div className="absolute pointer-events-none" style={{ 
              left: '50px', 
              right: '50px', 
              top: '50px', 
              bottom: '50px' 
            }}>
              {/* Position circles at user's screen coordinates (adjusted for margin) */}
              <div 
                className="absolute"
                style={{
                  left: selectedMode === 'active' 
                    ? `${(window.innerWidth / 2) - 50}px`
                    : `${userScreenPosition.x - 50}px`,
                  top: selectedMode === 'active' 
                    ? `${(window.innerHeight / 2) - 50}px`
                    : `${userScreenPosition.y - 50}px`,
                  transform: 'translate(-50%, -50%)'
                }}
              >
                  {/* 50m Circle */}
                  <div 
                    className="absolute border-2 border-white rounded-full"
                    style={{
                      width: `${rangeCircleSizes.radius50m * 2}px`,
                      height: `${rangeCircleSizes.radius50m * 2}px`,
                      left: `-${rangeCircleSizes.radius50m}px`,
                      top: `-${rangeCircleSizes.radius50m}px`,
                      boxShadow: '0 0 10px rgba(255,255,255,0.5), inset 0 0 10px rgba(255,255,255,0.2)'
                    }}
                  >
                    {/* 50m Label */}
                    <div 
                      className="absolute text-white text-sm font-bold"
                      style={{
                        top: '-20px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                        fontFamily: 'Rockwell, serif'
                      }}
                    >
                      50m
                    </div>
                  </div>

                  {/* 100m Circle */}
                  <div 
                    className="absolute border-2 border-white rounded-full"
                    style={{
                      width: `${rangeCircleSizes.radius100m * 2}px`,
                      height: `${rangeCircleSizes.radius100m * 2}px`,
                      left: `-${rangeCircleSizes.radius100m}px`,
                      top: `-${rangeCircleSizes.radius100m}px`,
                      boxShadow: '0 0 10px rgba(255,255,255,0.5), inset 0 0 10px rgba(255,255,255,0.2)'
                    }}
                  >
                    {/* 100m Label */}
                    <div 
                      className="absolute text-white text-sm font-bold"
                      style={{
                        top: '-20px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                        fontFamily: 'Rockwell, serif'
                      }}
                    >
                      100m
                    </div>
                  </div>
                  
                  {/* 200m Circle */}
                  <div 
                    className="absolute border-2 border-white rounded-full"
                    style={{
                      width: `${rangeCircleSizes.radius200m * 2}px`,
                      height: `${rangeCircleSizes.radius200m * 2}px`,
                      left: `-${rangeCircleSizes.radius200m}px`,
                      top: `-${rangeCircleSizes.radius200m}px`,
                      boxShadow: '0 0 10px rgba(255,255,255,0.5), inset 0 0 10px rgba(255,255,255,0.2)'
                    }}
                  >
                    {/* 200m Label */}
                    <div 
                      className="absolute text-white text-sm font-bold"
                      style={{
                        top: '-20px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                        fontFamily: 'Rockwell, serif'
                      }}
                    >
                      200m
                    </div>
                  </div>
                  
                  {/* Progress Ring and Arrow - Hide only when active mode is selected after arrival */}
                  {!(selectedMode === 'active' && arrivalNotified) && (
                    <>
                      {/* Progress Ring - Around 50m Circle with Orange Progress Line */}
                      <div 
                        className="absolute"
                        style={{
                          width: `${(rangeCircleSizes.radius50m + 20) * 2}px`,
                          height: `${(rangeCircleSizes.radius50m + 20) * 2}px`,
                          left: `-${rangeCircleSizes.radius50m + 20}px`,
                          top: `-${rangeCircleSizes.radius50m + 20}px`
                        }}
                      >
                        <svg 
                          width={`${(rangeCircleSizes.radius50m + 20) * 2}`} 
                          height={`${(rangeCircleSizes.radius50m + 20) * 2}`} 
                          className="absolute inset-0"
                          style={{ transform: `rotate(${directionToPass - 90}deg)` }}
                        >
                          {/* Background ring */}
                          <circle
                            cx={rangeCircleSizes.radius50m + 20}
                            cy={rangeCircleSizes.radius50m + 20}
                            r={rangeCircleSizes.radius50m + 10}
                            fill="none"
                            stroke="rgba(255,255,255,0.3)"
                            strokeWidth="4"
                          />
                          
                          {/* Progress ring */}
                          <circle
                            cx={rangeCircleSizes.radius50m + 20}
                            cy={rangeCircleSizes.radius50m + 20}
                            r={rangeCircleSizes.radius50m + 10}
                            fill="none"
                            stroke="#f97316"
                            strokeWidth="6"
                            strokeLinecap="round"
                            strokeDasharray={`${(progressPercentage / 100) * 2 * Math.PI * (rangeCircleSizes.radius50m + 10)} ${2 * Math.PI * (rangeCircleSizes.radius50m + 10)}`}
                            strokeDashoffset="0"
                            style={{
                              transition: 'stroke-dasharray 0.3s ease-out'
                            }}
                          />
                        </svg>
                      </div>
                      
                      {/* Arrow pointing to target */}
                      <div 
                        className="absolute w-32 h-32 pointer-events-none"
                        style={{
                          left: '-64px',
                          top: '-112px', // Position close to user center location (adjusted for larger arrow)
                          transform: `rotate(${directionToPass}deg)`,
                          transition: 'transform 0.3s ease-out'
                        }}
                      >
                        <svg width="128" height="128" viewBox="0 0 128 128" className="drop-shadow-lg">
                          <path 
                            d="M64 12 L80 44 L64 32 L48 44 Z" 
                            fill="#f97316" 
                            stroke="white" 
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )
          }
        </div>
      )}

      {/* Sleep Mode Overlay - Dims map when Stör ej is selected */}
      {selectedMode === 'sleep' && (
        <div className="absolute inset-0 bg-black bg-opacity-60 z-30 pointer-events-none" />
      )}





      {/* Directional View Cone - Shows where user is looking - follows user position */}
      {selectedMode === 'active' && userScreenPosition && (
        <div className="fixed inset-0 pointer-events-none z-[15]">
          <div
            className="absolute"
            style={{
              left: selectedMode === 'active' 
                ? `${window.innerWidth / 2}px`
                : `${userScreenPosition.x}px`,
              top: selectedMode === 'active' 
                ? `${window.innerHeight / 2}px`
                : `${userScreenPosition.y}px`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            {/* Professional directional viewing cone */}
            <svg
              width="300"
              height="300" 
              viewBox="0 0 300 300"
              className="absolute"
              style={{
                transform: `rotate(${deviceHeading || 0}deg) translate(-50%, -50%)`,
                transition: 'transform 0.3s ease-out'
              }}
            >
              {/* 45-degree viewing cone with professional styling */}
              <path
                d="M150,150 
                   L150,30
                   A120,120 0 0,1 244.264,94.264
                   Z"
                fill="rgba(0, 123, 255, 0.25)"
                stroke="rgba(0, 123, 255, 0.7)"
                strokeWidth="2"
                strokeDasharray="5,3"
              />
              
              {/* Center direction line */}
              <line
                x1="150"
                y1="150"
                x2="150"
                y2="30"
                stroke="rgba(0, 123, 255, 0.8)"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <div 
        className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-6 z-50"
        style={{
          height: '72px',
          backgroundColor: '#EFEDDE'
        }}
      >
        {/* Logo Left */}
        <div className="flex items-center">
          <img 
            src={HuntbaseLogo} 
            alt="Huntbase" 
            className="h-10"
          />
        </div>

        {/* Menu Button Right */}
        <button
          onClick={onMenuOpen}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-black/10 hover:bg-black/20 transition-colors"
          aria-label="Open menu"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>

      {/* Round Navigation Buttons - Bottom Left with safe area padding */}
      <div className="absolute left-6 flex flex-col gap-4 z-50" style={{ bottom: 'max(96px, env(safe-area-inset-bottom) + 96px)' }}>
        {/* Eye Button - Map Options */}
        <div className="relative">
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors relative z-20"
            onClick={() => setShowViewOptions(prev => !prev)}
            title="Map Options"
          >
            <Eye className="w-6 h-6 text-black" />
          </button>
          
          {/* Horizontal Options Bar - Growing from eye center */}
          <div 
            className={`absolute flex items-center bg-white shadow-lg transition-all duration-500 ease-out overflow-hidden ${
              showViewOptions 
                ? 'opacity-100 translate-x-0 scale-100' 
                : 'opacity-0 translate-x-8 scale-95 pointer-events-none'
            }`}
            style={{
              top: '50%',
              left: '50%',
              transform: showViewOptions ? 'translate(0, -50%)' : 'translate(-8px, -50%)',
              width: showViewOptions ? '150px' : '0px',
              height: '46px',
              zIndex: 9,
              borderTopRightRadius: '23px',
              borderBottomRightRadius: '23px'
            }}
          >
            <div className="flex items-center justify-end w-full px-3 gap-2 ml-4">
              {/* Text labels toggle */}
              <button
                onClick={() => setShowTextLabels(!showTextLabels)}
                className={`rounded-full w-11 h-11 flex items-center justify-center transition-colors ${
                  showTextLabels ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
                }`}
                title="Toggle text labels"
              >
                <Type className="w-5 h-5" />
              </button>

              {/* Map style toggle */}
              <button
                onClick={() => {
                  const styles = ['outdoors', 'terrain', 'light'] as const;
                  const currentIndex = styles.indexOf(mapStyleType);
                  const nextIndex = (currentIndex + 1) % styles.length;
                  setMapStyleType(styles[nextIndex]);
                }}
                className="rounded-full w-11 h-11 flex items-center justify-center bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                title={`Current: ${mapStyleType.charAt(0).toUpperCase() + mapStyleType.slice(1)}`}
              >
                {mapStyleType === 'outdoors' && <Mountain className="w-5 h-5" />}
                {mapStyleType === 'terrain' && <Satellite className="w-5 h-5" />}
                {mapStyleType === 'light' && <Map className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
        
        {/* Find My Location Button */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
          onClick={() => findMyLocation(true)}
          title="Find My Location"
        >
          <MapPin className="w-6 h-6 text-black" />
        </button>

        {/* Development Button - Test Close to Pass */}
        {distanceToPass > 100 && !arrivalNotified && (
          <button
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold mt-4 pointer-events-auto"
            onClick={() => {
              console.log('Development: Simulating close to pass');
              setDistanceToPass(80); // Set distance to trigger Pass visibility check
            }}
            style={{ fontFamily: 'Rockwell, serif', fontSize: '12px' }}
          >
            anlänt
          </button>
        )}

        {/* Development button to simulate hunt start - Moved to bottom */}
        {arrivalNotified && huntMode === 'waiting' && (
          <button
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm pointer-events-auto mt-4"
            onClick={() => {
              console.log('Hunt leader started the hunt');
              setHuntMode('started');
              setStatusPulseCount(0);
              // Pulse 4 times
              const pulseInterval = setInterval(() => {
                setStatusPulseCount(prev => {
                  if (prev >= 3) {
                    clearInterval(pulseInterval);
                    return 4;
                  }
                  return prev + 1;
                });
              }, 800);
            }}
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            [DEV] Jaktledare startar
          </button>
        )}
      </div>

      {/* Wind Particle Animation - Only during hunt */}
      {huntStarted && userScreenPosition && (
        <div className="fixed inset-0 pointer-events-none z-[5]">
          {windParticles.map(particle => {
            // Use individual particle direction for realistic wind spread
            const maxDistance = 180 + (windSpeed * 8); // Particles die before reaching 200m
            const currentDistance = particle.progress * maxDistance;
            
            const x = particle.x + Math.cos(particle.direction) * currentDistance;
            const y = particle.y + Math.sin(particle.direction) * currentDistance;
            
            // Fade out particles before they reach 200m
            const fadeRate = 1.2; // Faster fade to ensure particles die early
            const opacity = Math.max(0, 1 - (particle.progress * fadeRate));
            
            return (
              <div
                key={particle.id}
                className="absolute bg-yellow-300 rounded-full"
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  width: '1.5px',
                  height: '1.5px',
                  opacity: opacity,
                  transform: 'translate(-50%, -50%)',
                  boxShadow: '0 0 2px rgba(255, 255, 0, 0.7)'
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}