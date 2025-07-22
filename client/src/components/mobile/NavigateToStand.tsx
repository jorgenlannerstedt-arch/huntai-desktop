import { ChevronUp, Eye, MapPin, Type, Mountain, Sun, Map, Satellite, MessageCircle } from 'lucide-react';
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
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [buttonChoice, setButtonChoice] = useState<'sleep' | 'active' | 'waiting_active' | 'waiting_sleep' | null>(null);
  const [isPaused, setIsPaused] = useState(false); // Pause GPS and map activity in "Stör ej" mode
  const [statusPulseCount, setStatusPulseCount] = useState(0);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [progressPercentage, setProgressPercentage] = useState<number>(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number, y: number} | null>(null);
  const [showHuntStartedStatus, setShowHuntStartedStatus] = useState(false);

  const [rangeCircleSizes, setRangeCircleSizes] = useState<{radius50m: number, radius100m: number, radius200m: number}>({ radius50m: 50, radius100m: 100, radius200m: 200 });
  
  // Wind data states (for future wind indication design)
  const [windDirection, setWindDirection] = useState(45); // Wind direction in degrees (0 = North)
  const [windSpeed, setWindSpeed] = useState(3.2); // Wind speed in m/s
  const [weatherLoading, setWeatherLoading] = useState(false);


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
            console.log('Centering map on user location and positioning rings at screen center');
            setShouldCenterOnUser(true);
            
            // Center directly on user location when "Find my location" is pressed
            mapInstance.easeTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 16, // Close zoom on user
              duration: 1000
            });
            
            // No need to manually position rings - they will automatically follow GPS marker
            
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

  // Load Magnus's actual GPS position on component mount (pause in "Stör ej" mode)
  useEffect(() => {
    // Skip GPS updates if paused in "Stör ej" mode
    if (isPaused) {
      console.log('GPS tracking paused in "Stör ej" mode');
      return;
    }
    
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
          
          // Only show both positions on initial overview screen (before navigation starts)
          if (mapInstance && !shouldCenterOnUser && selectedMode !== 'active' && !isNavigatingToPass) {
            const s1Location: [number, number] = [18.395489, 59.285876]; // S1 hunting stand coordinates
            const magnusCoords: [number, number] = [magnusActualLocation.lng, magnusActualLocation.lat];
            
            // Create bounds that include both Magnus and S1
            const bounds = new mapboxgl.LngLatBounds()
              .extend(magnusCoords)
              .extend(s1Location);
            
            // Standard padding for overview screen
            mapInstance.fitBounds(bounds, {
              padding: { top: 50, bottom: 50, left: 50, right: 50 }, // Standard padding, no camouflage offset
              maxZoom: 14, // Prevent excessive zooming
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
  }, [mapInstance, shouldCenterOnUser, selectedMode, isNavigatingToPass, isPaused]);

  // Reset centering mode after some time (only on overview screen, not during navigation)
  useEffect(() => {
    if (shouldCenterOnUser && !isNavigatingToPass && selectedMode !== 'active') {
      const timer = setTimeout(() => {
        setShouldCenterOnUser(false);
        console.log('Reset to overview view showing both Magnus and S1');
        // Only trigger bounds reset on overview screen, not during navigation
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

  // Update user screen position and range circle sizes when map moves or zooms (pause in "Stör ej" mode)
  useEffect(() => {
    // Skip map updates if paused in "Stör ej" mode
    if (isPaused || !userLocation || !mapInstance) {
      return;
    }
    
    if (userLocation && mapInstance) {
      const updatePositionAndRanges = () => {
        try {
          // Track user position on screen for circle positioning
          const screenPos = mapInstance.project([userLocation.lng, userLocation.lat]);
          

          
          // Validate screen position coordinates
          if (screenPos && 
              typeof screenPos.x === 'number' && 
              typeof screenPos.y === 'number' && 
              !isNaN(screenPos.x) && 
              !isNaN(screenPos.y) &&
              isFinite(screenPos.x) &&
              isFinite(screenPos.y)) {
            setUserScreenPosition({ x: screenPos.x, y: screenPos.y });
          } else {
            console.warn('Invalid screen position:', screenPos);
            return; // Skip update if position is invalid
          }



          // Calculate accurate circle sizes using Mapbox's built-in distance scaling
          // Get current zoom level for distance calculations  
          const zoom = mapInstance.getZoom();
          
          // Calculate meters per pixel at current zoom and latitude
          // Formula: meters per pixel = (Earth circumference * cos(lat)) / (2^zoom * 256)
          const latRad = (userLocation.lat * Math.PI) / 180;
          const metersPerPixel = (40075016.686 * Math.cos(latRad)) / Math.pow(2, zoom + 8);
          
          // Calculate pixel radii for each distance (no artificial minimums - let them scale naturally)
          const radius50m = 50 / metersPerPixel;
          const radius100m = 100 / metersPerPixel;  
          const radius200m = 200 / metersPerPixel;
          
          console.log(`Zoom: ${zoom.toFixed(1)}, MetersPerPixel: ${metersPerPixel.toFixed(2)}, Radii: 50m=${radius50m.toFixed(0)}px, 100m=${radius100m.toFixed(0)}px, 200m=${radius200m.toFixed(0)}px`);
          
          // Validate calculated radii
          if (!isNaN(radius50m) && !isNaN(radius100m) && !isNaN(radius200m) &&
              isFinite(radius50m) && isFinite(radius100m) && isFinite(radius200m)) {
            setRangeCircleSizes({ radius50m, radius100m, radius200m });
          } else {
            console.warn('Invalid circle radii calculated');
          }
        } catch (error) {
          console.error('Error updating position and ranges:', error);
          // Fallback to prevent crash - but keep tracking GPS position
          setRangeCircleSizes({ radius50m: 50, radius100m: 100, radius200m: 200 });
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
  }, [userLocation, mapInstance, isNavigatingToPass, isPaused]);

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
          {/* Navigation Info Box - Top Center - Hide only when "Behåll Visa allt" is chosen, but show for "Jakt startad" status */}
          {(!(buttonChoice === null && selectedMode === null && huntMode === 'started') || showHuntStartedStatus) && (
            <div 
              className="absolute top-0 left-0 right-0 z-[60]"
            style={{
              backgroundImage: `url(${CammoBackground})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              width: 'calc(100vw + 2px)',
              left: '-1px',
              height: showHuntStartedStatus ? '100px' : // Keep consistent size for "Jakten har startat" status
                distanceToPass <= 100 ? (
                huntMode === 'started' ? 
                  (selectedMode === 'sleep' || (buttonChoice === 'sleep' && huntMode === 'started') ? 'calc(100vh - 72px)' : 
                   selectedMode === 'active' && buttonChoice === 'active' ? '120px' : '200px') : 
                  '160px'
              ) : huntMode === 'started' ? (
                buttonChoice === 'sleep' ? 'calc(100vh - 72px)' : 
                buttonChoice === 'active' && selectedMode === 'active' ? '140px' : '100px'
              ) : '100px', // Navigation mode before hunt starts
              paddingTop: 'max(48px, env(safe-area-inset-top) + 16px)', // Account for Dynamic Island
              paddingBottom: '16px',
              paddingLeft: '24px',
              paddingRight: '24px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              transition: 'height 0.3s ease-in-out'
            }}
          >
            {/* Content based on mode and hunt status */}
            {distanceToPass > 100 ? (
              huntMode === 'started' && buttonChoice === 'sleep' ? (
                // "Stör ej" mode - full screen camo even when far away
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="flex flex-col items-center justify-center space-y-6">
                    <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px', fontWeight: 'bold' }}>
                      Du är i "Stör ej"-läge
                    </div>
                    <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px', opacity: 0.9 }}>
                      GPS och kartaktivitet är pausad för att spara batteri
                    </div>
                    <button
                      className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded font-bold pointer-events-auto"
                      onClick={() => {
                        console.log('Switching from "Stör ej" to "Visa aktivitet" mode');
                        setButtonChoice('active');
                        setSelectedMode('active');
                        setIsPaused(false);
                      }}
                      style={{ 
                        fontFamily: 'Rockwell, serif', 
                        fontSize: '16px', 
                        paddingTop: '16px', 
                        textAlign: 'center'
                      }}
                    >
                      Visa aktivitet
                    </button>
                  </div>
                </div>
              ) : huntMode === 'started' && buttonChoice === 'active' && selectedMode === 'active' ? (
                // Two buttons when user switched from sleep to active
                <div className="flex flex-col items-center justify-center h-full">
                  <div className="flex items-center justify-center gap-3">
                    <button
                      className="bg-orange-400 hover:bg-orange-500 text-white px-6 py-2 rounded font-bold pointer-events-auto opacity-70"
                      onClick={() => {
                        console.log('User chose to keep "Visa aktivitet" mode permanently - removing camo box');
                        setSelectedMode(null); // Clear the temporary state
                        setButtonChoice(null); // Reset button choice to allow normal operation
                        // Ensure correct map style for "Behåll Visa allt" mode
                        if (mapInstance) {
                          mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                        }
                        // This will hide the entire camo box overlay by making the condition false
                      }}
                      style={{ 
                        fontFamily: 'Rockwell, serif', 
                        fontSize: '14px', 
                        paddingTop: '12px', 
                        textAlign: 'center'
                      }}
                    >
                      Behåll Visa allt
                    </button>
                    <button
                      className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded font-bold pointer-events-auto"
                      onClick={() => {
                        console.log('Switching back from "Visa aktivitet" to "Stör ej" mode');
                        setButtonChoice('sleep');
                        setSelectedMode('sleep');
                        setIsPaused(true);
                      }}
                      style={{ 
                        fontFamily: 'Rockwell, serif', 
                        fontSize: '14px', 
                        paddingTop: '12px', 
                        textAlign: 'center'
                      }}
                    >
                      Återgå till Stör ej
                    </button>
                  </div>
                </div>
              ) : (
                // Normal navigation display when not in "Stör ej" mode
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
              )
            ) : huntMode === 'started' ? (
              <>
                {/* Hunt started - show mode-specific interface regardless of distance */}
                {buttonChoice === 'sleep' ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    {/* "Stör ej" mode - show "Visa aktivitet" button centered in full-screen camo */}
                    <div className="flex flex-col items-center justify-center space-y-6">
                      <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px', fontWeight: 'bold' }}>
                        Du är i "Stör ej"-läge
                      </div>
                      <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px', opacity: 0.9 }}>
                        GPS och kartaktivitet är pausad för att spara batteri
                      </div>
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded font-bold pointer-events-auto"
                        onClick={() => {
                          console.log('Switching from "Stör ej" to "Visa aktivitet" mode');
                          setButtonChoice('active');
                          setSelectedMode('active');
                          setIsPaused(false);
                          if (mapInstance && userLocation) {
                            mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                          }
                        }}
                        style={{ 
                          fontFamily: 'Rockwell, serif', 
                          fontSize: '16px', 
                          paddingTop: '16px', 
                          textAlign: 'center'
                        }}
                      >
                        Visa aktivitet
                      </button>
                    </div>
                  </div>
                ) : buttonChoice === 'active' && selectedMode === 'active' ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    {/* Small camo box when user switched from "Stör ej" to "Visa aktivitet" */}
                    <div className="flex items-center justify-center">
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded font-bold pointer-events-auto"
                        onClick={() => {
                          console.log('Switching back from "Visa aktivitet" to "Stör ej" mode');
                          setButtonChoice('sleep');
                          setSelectedMode('sleep');
                          setIsPaused(true);
                        }}
                        style={{ 
                          fontFamily: 'Rockwell, serif', 
                          fontSize: '14px', 
                          paddingTop: '12px', 
                          textAlign: 'center'
                        }}
                      >
                        Återgå till Stör ej
                      </button>
                    </div>
                  </div>
                ) : showHuntStartedStatus ? (
                  // Show "Jakten har startat" status for 5 seconds when hunt leader starts hunt during clean map mode
                  <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                    <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                    <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 1s ease-in-out infinite' }}>Jakten har startat</span>
                  </div>
                ) : null}
              </>
            ) : arrivalNotified ? (
              <div className="flex flex-col h-full px-4 py-2">
                
                {huntMode === 'waiting' && buttonChoice !== 'waiting_sleep' ? (
                  <>
                    {/* Security-Critical Status Text */}
                    <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                      <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                      <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 2s ease-in-out infinite' }}>Inväntar jaktstart</span>
                    </div>
                    
                    {/* Help text */}
                    <div className="text-white mb-3 text-left font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                      Hur vill du använda Huntbase?
                    </div>
                    
                    {/* Two orange buttons side by side */}
                    <div className="flex gap-3">
                      <button
                        className={`${buttonChoice === 'waiting_sleep' || buttonChoice === null ? 'bg-orange-600 hover:bg-orange-700' : 'bg-orange-300'} text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1`}
                        onClick={() => {
                          console.log('User selected "Stör ej" mode - will wait for hunt leader start');
                          setButtonChoice('waiting_sleep');
                          setIsPaused(true); // Pause GPS and map activity immediately
                          // Keep huntMode as 'waiting' - don't go to sleep mode until hunt starts
                        }}
                        style={{ 
                          fontFamily: 'Rockwell, serif', 
                          fontSize: '16px', 
                          paddingTop: '16px', 
                          textAlign: 'center',
                          opacity: buttonChoice === 'active' ? 0.5 : 1
                        }}
                      >
                        Stör ej
                      </button>
                      <button
                        className={`${buttonChoice === 'active' || buttonChoice === null ? 'bg-orange-600 hover:bg-orange-700' : 'bg-orange-300'} text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1`}
                        onClick={() => {
                          console.log('User selected "Visa aktivitet" mode in waiting screen - showing clean map');
                          setButtonChoice('active'); // Set as active to dim the other button
                          setSelectedMode(null); // Clear selected mode to show clean map
                          setIsPaused(false); // Resume GPS and map activity immediately
                          // Set outdoors map style for "Visa aktivitet" mode
                          setMapStyleType('outdoors');
                          if (mapInstance) {
                            mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                          }
                          // Don't change huntMode yet - wait for hunt leader
                        }}
                        style={{ 
                          fontFamily: 'Rockwell, serif', 
                          fontSize: '16px', 
                          paddingTop: '16px', 
                          textAlign: 'center',
                          opacity: buttonChoice === 'waiting_sleep' ? 0.5 : 1
                        }}
                      >
                        Visa aktivitet
                      </button>
                    </div>
                    
                  </>
                ) : huntMode === 'waiting' && buttonChoice === 'waiting_sleep' ? (
                  <>
                    {/* Security-Critical Status Text - same position */}
                    <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                      <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                      <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 2s ease-in-out infinite' }}>Inväntar jaktstart</span>
                    </div>
                    
                    {/* Show "Stör ej" mode text but stay in waiting */}
                    <div className="text-white mb-3 text-left font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                      Du är i "Stör ej"-läge
                    </div>
                    
                    <div className="text-white mb-3 text-left" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px', opacity: 0.9 }}>
                      GPS och kartaktivitet är pausad
                    </div>
                    
                    {/* Single button to switch back to "Visa aktivitet" */}
                    <div className="flex justify-start">
                      <button
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto"
                        onClick={() => {
                          console.log('Switching from "Stör ej" back to choice buttons in waiting');
                          setButtonChoice(null); // Go back to showing both buttons
                          setIsPaused(false); // Resume GPS and map activity
                        }}
                        style={{ 
                          fontFamily: 'Rockwell, serif', 
                          fontSize: '16px', 
                          paddingTop: '16px', 
                          textAlign: 'center'
                        }}
                      >
                        Visa aktivitet
                      </button>
                    </div>
                  </>
                ) : huntMode === 'started' ? (
                  <>
                    {/* Security-Critical Status Text */}
                    <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                      <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                      <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 2s ease-in-out infinite' }}>Jakt startad</span>
                    </div>
                    
                    {/* Hunt started - show mode-specific interface */}
                    {buttonChoice === null ? (
                      // Initial mode selection when hunt just started
                      <div className="flex flex-col items-center justify-center h-full">
                        <div className="text-white mb-3 text-center font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                          Hur vill du använda Huntbase?
                        </div>
                        
                        {/* Two orange buttons side by side */}
                        <div className="flex gap-3 w-full px-4">
                          <button
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                            onClick={() => {
                              console.log('User selected "Stör ej" mode at hunt start');
                              setButtonChoice('sleep');
                              setIsPaused(true); // Pause GPS and map activity immediately
                              // Keep light map style for navigation
                              setMapStyleType('light');
                            }}
                            style={{ 
                              fontFamily: 'Rockwell, serif', 
                              fontSize: '16px', 
                              paddingTop: '16px', 
                              textAlign: 'center'
                            }}
                          >
                            Stör ej
                          </button>
                          <button
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto flex-1"
                            onClick={() => {
                              console.log('User selected "Visa aktivitet" mode at hunt start');
                              setButtonChoice(null); // Clear button choice to remove camo box entirely
                              setSelectedMode(null); // Clear selected mode 
                              setIsPaused(false); // Resume GPS and map activity immediately
                              // Set outdoors map style for "Visa aktivitet" mode
                              setMapStyleType('outdoors');
                              if (mapInstance) {
                                mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                              }
                            }}
                            style={{ 
                              fontFamily: 'Rockwell, serif', 
                              fontSize: '16px', 
                              paddingTop: '16px', 
                              textAlign: 'center'
                            }}
                          >
                            Visa aktivitet
                          </button>
                        </div>
                      </div>
                    ) : buttonChoice === 'waiting_active' ? (
                      // This case is no longer used - using 'active' instead
                      null
                    ) : buttonChoice === 'waiting_sleep' ? (
                      <div className="flex flex-col h-full px-4 py-2">
                        {/* "Stör ej" mode during waiting - still show "Inväntar jaktstart" in same position */}
                        {/* Security-Critical Status Text - keep in same position as before */}
                        <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                          <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                          <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 2s ease-in-out infinite' }}>Inväntar jaktstart</span>
                        </div>
                        
                        {/* Help text */}
                        <div className="text-white mb-3 text-left font-bold" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px' }}>
                          Du är i "Stör ej"-läge
                        </div>
                        
                        <div className="text-white mb-3 text-left" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px', opacity: 0.9 }}>
                          GPS och kartaktivitet är pausad
                        </div>
                        
                        {/* Single button to switch back to "Visa aktivitet" */}
                        <div className="flex justify-start">
                          <button
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold pointer-events-auto"
                            onClick={() => {
                              console.log('Switching from "Stör ej" back to "Visa aktivitet" mode in waiting');
                              setButtonChoice('active'); // Set as active to dim the sleep button
                              setSelectedMode(null); // Clear selected mode to show clean map
                              setIsPaused(false); // Resume GPS and map activity
                              // Set outdoors map style for "Visa aktivitet" mode
                              setMapStyleType('outdoors');
                              if (mapInstance) {
                                mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                              }
                            }}
                            style={{ 
                              fontFamily: 'Rockwell, serif', 
                              fontSize: '16px', 
                              paddingTop: '16px', 
                              textAlign: 'center'
                            }}
                          >
                            Visa aktivitet
                          </button>
                        </div>
                      </div>
                    ) : buttonChoice === 'sleep' && huntMode === 'started' ? (
                      <div className="flex flex-col items-center justify-center h-full">
                        {/* "Stör ej" mode during active hunt - full screen camo */}
                        <div className="flex flex-col items-center justify-center space-y-6">
                          {/* Security-Critical Status Text - visible in sleep mode */}
                          <div className="flex items-center text-lg text-white/80 mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
                            <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(1px)' }} />
                            <span style={{ transform: 'translateY(5px)', animation: 'pulse-opacity 2s ease-in-out infinite' }}>Jakten har startat</span>
                          </div>
                          <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '18px', fontWeight: 'bold' }}>
                            Du är i "Stör ej"-läge
                          </div>
                          <div className="text-white text-center" style={{ fontFamily: 'Rockwell, serif', fontSize: '14px', opacity: 0.9 }}>
                            GPS och kartaktivitet är pausad
                          </div>
                          <button
                            className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded font-bold pointer-events-auto"
                            onClick={() => {
                              console.log('Switching from "Stör ej" to "Visa aktivitet" mode');
                              setButtonChoice(null); // Clear button choice to remove camo box entirely
                              setSelectedMode(null); // Clear selected mode
                              setIsPaused(false); // Resume GPS and map activity
                              // Set outdoors map style when exiting sleep mode
                              setMapStyleType('outdoors');
                              if (mapInstance && userLocation) {
                                mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
                              }
                            }}
                            style={{ 
                              fontFamily: 'Rockwell, serif', 
                              fontSize: '16px', 
                              paddingTop: '16px', 
                              textAlign: 'center'
                            }}
                          >
                            Visa aktivitet
                          </button>
                        </div>
                      </div>
                    ) : buttonChoice === 'active' && selectedMode === 'active' ? (
                      <div className="flex flex-col items-center justify-center h-full">
                        {/* Small camo box when user switched from "Stör ej" to "Visa aktivitet" */}
                        <div className="flex items-center justify-center">
                          <button
                            className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded font-bold pointer-events-auto"
                            onClick={() => {
                              console.log('Switching back from "Visa aktivitet" to "Stör ej" mode');
                              setButtonChoice('sleep');
                              setSelectedMode('sleep');
                              setIsPaused(true); // Pause GPS and map activity
                              // Return to light map style for navigation
                              setMapStyleType('light');
                              if (mapInstance) {
                                mapInstance.setStyle('mapbox://styles/mapbox/light-v11');
                              }
                            }}
                            style={{ 
                              fontFamily: 'Rockwell, serif', 
                              fontSize: '14px', 
                              paddingTop: '12px', 
                              textAlign: 'center'
                            }}
                          >
                            Återgå till Stör ej
                          </button>
                        </div>
                      </div>
                    ) : null}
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
                <div className="flex justify-center px-4">
                  <button
                    className="bg-orange-600 hover:bg-orange-700 text-white px-16 py-4 rounded font-bold pointer-events-auto"
                    onClick={() => {
                      console.log('User confirmed they are at the pass and ready');
                      console.log('Sending arrival notification to hunt leader');
                      setArrivalNotified(true);
                      // TODO: Send actual ping to hunt leader via API
                    }}
                    style={{ fontFamily: 'Rockwell, serif', fontSize: '18px', paddingTop: '18px', textAlign: 'center', whiteSpace: 'nowrap', fontWeight: 'bold' }}
                  >
                    Jag bekräftar, redo för jakt
                  </button>
                </div>
              </div>
            )}
            </div>
          )}

          {/* Wind Cone - Show when hunt has started and not in "Stör ej" mode */}
          {userScreenPosition && 
           typeof userScreenPosition.x === 'number' && 
           typeof userScreenPosition.y === 'number' &&
           !isNaN(userScreenPosition.x) && 
           !isNaN(userScreenPosition.y) &&
           buttonChoice !== 'sleep' && buttonChoice !== 'waiting_sleep' &&
           huntMode === 'started' && (selectedMode === 'active' || buttonChoice === 'active' || buttonChoice === 'waiting_active' || (buttonChoice === null && selectedMode === null)) && (
            <div className="fixed inset-0 pointer-events-none z-[8]">
              {/* Position wind cone at user's GPS position on screen */}
              <div 
                className="absolute"
                style={{
                  left: `${userScreenPosition.x}px`,
                  top: `${userScreenPosition.y}px`,
                  transform: 'translate(-50%, -50%)',
                  transformOrigin: 'center center',
                  pointerEvents: 'none'
                }}
              >
                {/* Wind direction cone - scales with zoom */}
                <svg
                  width={Math.max(80, rangeCircleSizes.radius50m * 2.4)}
                  height={Math.max(80, rangeCircleSizes.radius50m * 2.4)}
                  viewBox="0 0 120 120"
                  className="absolute"
                  style={{
                    transform: `rotate(${windDirection}deg) translate(-50%, -50%)`,
                    transition: 'transform 0.5s ease-out',
                    transformOrigin: 'center center'
                  }}
                >
                  {/* Wind cone showing direction - narrow 30-degree cone */}
                  <path
                    d="M60,60 
                       L60,20
                       A40,40 0 0,1 84.64,44.64
                       Z"
                    fill="rgba(255, 255, 0, 0.3)"
                    stroke="rgba(255, 255, 0, 0.8)"
                    strokeWidth="1.5"
                    strokeDasharray="3,2"
                  />
                  
                  {/* Wind speed indicator - line length based on wind speed */}
                  <line
                    x1="60"
                    y1="60"
                    x2="60"
                    y2={60 - Math.min(windSpeed * 6, 35)} // Scale wind speed to line length
                    stroke="rgba(255, 255, 0, 0.9)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Range Circles - Show during navigation OR in active modes (not in "Stör ej" mode) */}
          {userScreenPosition && 
           typeof userScreenPosition.x === 'number' && 
           typeof userScreenPosition.y === 'number' &&
           !isNaN(userScreenPosition.x) && 
           !isNaN(userScreenPosition.y) &&
           buttonChoice !== 'sleep' && buttonChoice !== 'waiting_sleep' &&
           huntMode === 'started' && (selectedMode === 'active' || buttonChoice === 'active' || buttonChoice === 'waiting_active' || (buttonChoice === null && selectedMode === null)) && (
            <div className="fixed inset-0 pointer-events-none z-[10]">
              {/* Position circles at user's GPS position on screen */}
              <div 
                className="absolute"
                style={{
                  left: `${userScreenPosition.x}px`,
                  top: `${userScreenPosition.y}px`,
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
                  
                  {/* Progress Ring and Arrow - Show during navigation, hide when hunt starts and user is at pass */}
                  {!(huntMode === 'started' && arrivalNotified) && (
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
      {selectedMode === 'active' && 
       userScreenPosition && 
       typeof userScreenPosition.x === 'number' && 
       typeof userScreenPosition.y === 'number' &&
       !isNaN(userScreenPosition.x) && 
       !isNaN(userScreenPosition.y) && (
        <div className="fixed inset-0 pointer-events-none z-[15]">
          <div
            className="absolute"
            style={{
              left: `${userScreenPosition.x}px`,
              top: `${userScreenPosition.y}px`,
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

      {/* Round Navigation Buttons - Bottom Left with safe area padding - Hide in "Stör ej" mode */}
      {!(selectedMode === 'sleep' || (buttonChoice === 'sleep' && huntMode === 'started')) && (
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
              // If user was in "Visa aktivitet" mode (clean map), show "Jakt startad" status for 5 seconds
              if (buttonChoice === null && selectedMode === null) {
                setShowHuntStartedStatus(true);
                // Hide status after 5 seconds
                setTimeout(() => {
                  setShowHuntStartedStatus(false);
                }, 5000);
              }
              setHuntMode('started');
              setStatusPulseCount(0);
              
              // If user was in waiting_sleep mode, transition to full sleep mode
              if (buttonChoice === 'waiting_sleep') {
                setButtonChoice('sleep');
              }
              
              // Don't reset other button choices - preserve user's previous mode selection
              // Don't change map style - keep current terrain/outdoors view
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
      )}


    </div>
  );
}