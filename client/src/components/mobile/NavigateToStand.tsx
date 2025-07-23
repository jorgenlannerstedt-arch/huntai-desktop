import { ChevronUp, Eye, EyeOff, MapPin, Type, Mountain, Sun, Map, Satellite, MessageCircle, Moon, Activity, AlertTriangle, X } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import TheBox from './TheBox';
import { ErrorBoundary } from './ErrorBoundary';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  console.log('NavigateToStand: Component starting to render');
  

  
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [mapViewType, setMapViewType] = useState<'street' | 'satellite'>('street');
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [mapStyleType, setMapStyleType] = useState<'light' | 'outdoors' | 'satellite'>('light');
  const [shouldCenterOnUser, setShouldCenterOnUser] = useState(false);
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntStarted, setHuntStarted] = useState(false);
  const [arrivalNotified, setArrivalNotified] = useState(false);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [buttonChoice, setButtonChoice] = useState<'sleep' | 'active' | 'waiting_active' | 'waiting_sleep' | null>(null);
  const [sleepMode, setSleepMode] = useState(false);
  const [activeMode, setActiveMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [statusPulseCount, setStatusPulseCount] = useState(0);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [progressPercentage, setProgressPercentage] = useState<number>(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number, y: number} | null>(null);
  const [showHuntStartedStatus, setShowHuntStartedStatus] = useState(false);
  const [isNearPass, setIsNearPass] = useState(false);
  const [hasConfirmedArrival, setHasConfirmedArrival] = useState(false);
  const [simulateNearPass, setSimulateNearPass] = useState(false);
  const [huntLeaderStarted, setHuntLeaderStarted] = useState(false);
  const [showModeSelection, setShowModeSelection] = useState(false);

  const [rangeCircleSizes, setRangeCircleSizes] = useState<{radius50m: number, radius100m: number, radius200m: number}>({ radius50m: 50, radius100m: 100, radius200m: 200 });
  
  // Wind data states
  const [windDirection, setWindDirection] = useState(45);
  const [windSpeed, setWindSpeed] = useState(3.2);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Hundförare proximity states
  const [showHundforareAlert, setShowHundforareAlert] = useState(false);
  const [nearbyHundforare, setNearbyHundforare] = useState<string | null>(null);
  const [alertDismissed, setAlertDismissed] = useState(false);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [showCompassCalibration, setShowCompassCalibration] = useState(false);

  // Initialize GPS location on component mount - always get location for marker display
  useEffect(() => {
    if (!sleepMode) {
      console.log('📍 Initializing GPS location for immediate marker display...');
      findMyLocation(false); // Get initial location without centering map - ensures red cone appears immediately
    }
  }, [sleepMode]);

  // Automatically switch to outdoors map style when active mode is enabled
  useEffect(() => {
    if (activeMode && mapStyleType !== 'outdoors') {
      console.log('🗺️ Switching to outdoors terrain map for active hunt mode');
      setMapStyleType('outdoors');
    }
  }, [activeMode, mapStyleType]);

  // Universal device orientation tracking for all mobile platforms
  useEffect(() => {
    let orientationSupported = false;
    let orientationHandler: ((event: DeviceOrientationEvent) => void) | null = null;
    
    const detectMobileOS = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      
      if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
        return 'iOS';
      }
      
      if (/android/i.test(userAgent)) {
        // Detect specific Android browsers for better handling
        if (userAgent.includes('Chrome') && !userAgent.includes('Edge')) {
          return 'Android-Chrome';
        } else if (userAgent.includes('Samsung')) {
          return 'Android-Samsung';
        } else if (userAgent.includes('Firefox')) {
          return 'Android-Firefox';
        }
        return 'Android';
      }
      
      return 'Other';
    };

    const requestPermission = async () => {
      const mobileOS = detectMobileOS();
      const browserInfo = `${navigator.userAgent.split(' ').find(x => x.includes('Chrome')) || navigator.userAgent.split(' ').find(x => x.includes('Safari')) || 'Unknown'}`;
      const debugMsg = `${mobileOS} - ${browserInfo}`;
      
      console.log(`🧭 Detected: ${debugMsg}`);
      setDebugInfo(debugMsg);
      
      // For iOS, we need explicit permission
      if (mobileOS === 'iOS') {
        // Check if permission API exists (iOS 13+)
        if (typeof (DeviceOrientationEvent as any)?.requestPermission === 'function') {
          console.log('🧭 iOS 13+ detected - permission required');
          setCompassPermissionNeeded(true);
          setDebugInfo(prev => prev + ' - Tap Orange Button');
          return; // Wait for user to tap the button
        } else {
          // Older iOS versions - try without permission
          console.log('🧭 Older iOS detected - trying without permission');
          orientationSupported = true;
          setCompassPermissionNeeded(false);
          setDebugInfo(prev => prev + ' - Legacy iOS');
        }
      } else {
        // Android and other browsers - no permission needed
        orientationSupported = true;
        setCompassPermissionNeeded(false);
        console.log(`🧭 ${mobileOS} - no permission required`);
        setDebugInfo(prev => prev + ' - Ready');
      }
    };

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (!orientationSupported) return;
      
      let heading = 0;
      const mobileOS = detectMobileOS();
      
      // Platform-specific compass heading calculation
      if (mobileOS === 'iOS') {
        // iOS Safari - use webkitCompassHeading if available (most accurate)
        if (typeof (event as any).webkitCompassHeading === 'number' && (event as any).webkitCompassHeading !== null) {
          heading = (event as any).webkitCompassHeading;
          console.log(`🧭 iOS webkitCompassHeading: ${heading}°`);
        }
        // iOS fallback to alpha (must check for null explicitly)
        else if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = 360 - event.alpha;
          console.log(`🧭 iOS alpha fallback: ${heading}°`);
        }
        else {
          console.warn('🧭 iOS: No compass data available', {
            webkitCompassHeading: (event as any).webkitCompassHeading,
            alpha: event.alpha,
            beta: event.beta,
            gamma: event.gamma
          });
          return;
        }
      } else if (mobileOS.startsWith('Android')) {
        // Android - handle different browser implementations
        const hasAlpha = typeof event.alpha === 'number' && event.alpha !== null;
        const hasWebkitHeading = typeof (event as any).webkitCompassHeading === 'number';
        
        if (hasAlpha) {
          // Most Android browsers use alpha as compass heading
          if (mobileOS === 'Android-Chrome') {
            // Chrome on Android typically needs no conversion
            heading = event.alpha;
          } else if (mobileOS === 'Android-Samsung') {
            // Samsung Internet browser may need different handling
            heading = event.alpha;
          } else {
            // Generic Android browser
            heading = event.alpha;
          }
          console.log(`🧭 ${mobileOS} alpha: ${heading}° (beta: ${event.beta}, gamma: ${event.gamma})`);
        } else if (hasWebkitHeading) {
          // Some Android browsers support webkit heading
          heading = (event as any).webkitCompassHeading;
          console.log(`🧭 ${mobileOS} webkitCompassHeading: ${heading}°`);
        } else {
          console.warn(`🧭 ${mobileOS}: No valid compass data available`, {
            alpha: event.alpha,
            beta: event.beta,
            gamma: event.gamma,
            webkitCompassHeading: (event as any).webkitCompassHeading,
            absolute: event.absolute
          });
          return;
        }
      } else {
        // Other browsers - standard alpha handling
        if (typeof event.alpha === 'number') {
          heading = 360 - event.alpha;
          console.log(`🧭 Generic alpha: ${heading}°`);
        }
      }
      
      // Normalize heading to 0-360 range
      heading = ((heading % 360) + 360) % 360;
      
      // Smooth heading changes to reduce jitter (only update if change > 10 degrees)
      const headingDiff = Math.abs(heading - deviceHeading);
      const normalizedDiff = Math.min(headingDiff, 360 - headingDiff);
      
      if (normalizedDiff > 10) {
        setDeviceHeading(heading);
        console.log(`🧭 ${mobileOS} heading updated: ${Math.round(heading)}°`);
      }
    };

    // Alternative orientation handler for browsers that support absoluteorientation
    const handleAbsoluteOrientation = (event: DeviceOrientationEvent) => {
      if (!orientationSupported) return;
      
      const mobileOS = detectMobileOS();
      
      if (typeof event.alpha === 'number' && event.alpha !== null) {
        let heading = event.alpha;
        
        // For absolute orientation, heading is typically already corrected
        console.log(`🧭 ${mobileOS} absolute orientation: ${heading}° (absolute: ${event.absolute})`);
        
        // Normalize heading
        heading = ((heading % 360) + 360) % 360;
        
        const headingDiff = Math.abs(heading - deviceHeading);
        const normalizedDiff = Math.min(headingDiff, 360 - headingDiff);
        
        if (normalizedDiff > 10) {
          setDeviceHeading(heading);
          console.log(`🧭 ${mobileOS} absolute heading updated: ${Math.round(heading)}°`);
        }
      }
    };

    // Request permission and set up orientation listeners
    requestPermission().then(() => {
      if (orientationSupported) {
        // Set up primary orientation handler
        orientationHandler = handleOrientation;
        window.addEventListener('deviceorientation', orientationHandler, true);
        
        // Add multiple event listeners for maximum Android compatibility
        const mobileOS = detectMobileOS();
        
        // Try absolute orientation for better Android support
        if ('ondeviceorientationabsolute' in window) {
          window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
          console.log(`🧭 Added absolute orientation listener for ${mobileOS}`);
        }
        
        // For Android Chrome, also try compass event if available
        if (mobileOS.startsWith('Android') && 'oncompass' in window) {
          const compassHandler = (event: any) => {
            if (typeof event.webkitCompassHeading === 'number') {
              const heading = event.webkitCompassHeading;
              const headingDiff = Math.abs(heading - deviceHeading);
              const normalizedDiff = Math.min(headingDiff, 360 - headingDiff);
              
              if (normalizedDiff > 3) {
                setDeviceHeading(heading);
                console.log(`🧭 ${mobileOS} compass event: ${Math.round(heading)}°`);
              }
            }
          };
          window.addEventListener('compass', compassHandler, true);
          console.log(`🧭 Added compass event listener for ${mobileOS}`);
        }
        
        console.log('🧭 Universal device orientation listeners added');
      }
    });

    // Cleanup
    return () => {
      if (orientationHandler) {
        window.removeEventListener('deviceorientation', orientationHandler, true);
        window.removeEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
        console.log('🧭 Device orientation listeners removed');
      }
    };
  }, [deviceHeading]);

  // Check for Hundförare proximity during active hunt mode
  useEffect(() => {
    if (!userLocation || !activeMode) {
      setShowHundforareAlert(false);
      setNearbyHundforare(null);
      setAlertDismissed(false); // Reset dismissal when leaving active mode
      return;
    }

    try {
      // Calculate distance to test Hundförare using Haversine formula
      const R = 6371000; // Earth's radius in meters
      const φ1 = userLocation.lat * Math.PI/180;
      const φ2 = testHundforare.lat * Math.PI/180;
      const Δφ = (testHundforare.lat - userLocation.lat) * Math.PI/180;
      const Δλ = (testHundforare.lng - userLocation.lng) * Math.PI/180;

      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

      const distance = R * c; // Distance in meters

      // Check if Hundförare is within 100m and alert hasn't been dismissed
      if (distance <= 100 && !alertDismissed) {
        console.log(`⚠️ Hundförare "${testHundforare.name}" detected within 100m (${distance.toFixed(0)}m)`);
        setShowHundforareAlert(true);
        setNearbyHundforare(testHundforare.name);
      } else if (distance > 100) {
        // Reset dismissal when Hundförare moves away
        setShowHundforareAlert(false);
        setNearbyHundforare(null);
        setAlertDismissed(false);
      } else {
        setShowHundforareAlert(false);
        setNearbyHundforare(null);
      }
    } catch (error) {
      console.error('Error calculating Hundförare proximity:', error);
    }
  }, [userLocation, activeMode, alertDismissed]);

  // S1 pass coordinates (user's assigned hunting stand)
  const s1PassLocation = { lat: 59.285876, lng: 18.395489 };

  // Test Hundförare within 100m for development - positioned ~80m from typical user location
  const testHundforare = {
    name: "Lars Andersson",
    lat: 59.276400, // ~80m from typical user GPS position  
    lng: 18.398500,
    role: "Hundförare"
  };

  // Mock hunt data
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson", 
    currentSat: 1,
    totalSats: 2,
    passName: "S1"
  };

  const handleNavigateToPass = () => {
    console.log('🎯 Navigate to pass S1 clicked - entering navigation mode');
    setIsNavigatingToPass(true);
    setShouldCenterOnUser(true);
    
    // SAFETY: Validate map instance before operations
    if (!mapInstance || typeof mapInstance.easeTo !== 'function') {
      console.warn('Map not ready for navigation');
      return;
    }

    try {
      // Center map on S1 pass location first, then show navigation route
      mapInstance.easeTo({
        center: [s1PassLocation.lng, s1PassLocation.lat],
        zoom: 17,
        duration: 1500
      });
      
      // After a moment, center on user to show navigation with higher zoom
      setTimeout(() => {
        if (userLocation && mapInstance && typeof mapInstance.easeTo === 'function') {
          try {
            mapInstance.easeTo({
              center: [userLocation.lng, userLocation.lat],
              zoom: 16.5, // Balanced zoom to keep 200m ring visible
              duration: 1000
            });
          } catch (error) {
            console.error('Error centering on user location:', error);
          }
        }
      }, 2000);
    } catch (error) {
      console.error('Error in navigation setup:', error);
    }
  };

  // SAFETY: Calculate distance and direction with comprehensive error handling (disabled in sleep mode)
  useEffect(() => {
    if (!isNavigatingToPass || sleepMode) {
      setDistanceToPass(0);
      setDirectionToPass(0);
      return;
    }

    try {
      // SAFETY: Validate GPS coordinates before calculations
      if (!userLocation || !s1PassLocation ||
          typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number' ||
          typeof s1PassLocation.lat !== 'number' || typeof s1PassLocation.lng !== 'number' ||
          !isFinite(userLocation.lat) || !isFinite(userLocation.lng) ||
          !isFinite(s1PassLocation.lat) || !isFinite(s1PassLocation.lng) ||
          Math.abs(userLocation.lat) > 90 || Math.abs(userLocation.lng) > 180 ||
          Math.abs(s1PassLocation.lat) > 90 || Math.abs(s1PassLocation.lng) > 180) {
        console.warn('Invalid GPS coordinates for distance calculation');
        return;
      }

      // Calculate distance using Haversine formula with safety bounds
      const R = 6371e3; // Earth's radius in meters
      const φ1 = Math.max(Math.min(userLocation.lat, 85), -85) * Math.PI/180; // Clamp latitude
      const φ2 = Math.max(Math.min(s1PassLocation.lat, 85), -85) * Math.PI/180;
      const Δφ = (s1PassLocation.lat - userLocation.lat) * Math.PI/180;
      const Δλ = (s1PassLocation.lng - userLocation.lng) * Math.PI/180;

      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(Math.max(a, 0)), Math.sqrt(Math.max(1-a, 0)));

      const distance = R * c; // Distance in meters
      
      // SAFETY: Validate calculated distance
      if (!isFinite(distance) || distance < 0 || distance > 20000000) { // 20,000km max reasonable
        console.warn('Invalid calculated distance:', distance);
        return;
      }
      
      setDistanceToPass(distance);

      // Check proximity (10m threshold or simulated)
      const nearPass = distance <= 10 || simulateNearPass;
      setIsNearPass(nearPass);

      // Calculate bearing (direction) with safety checks
      const y = Math.sin(Δλ) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
      let bearing = (Math.atan2(y, x) * 180/Math.PI + 360) % 360;
      
      // SAFETY: Validate bearing
      if (!isFinite(bearing)) {
        bearing = 0; // Default to North if calculation fails
      }
      
      setDirectionToPass(bearing);

      console.log(`📍 Navigation: Distance to S1: ${distance.toFixed(0)}m, Direction: ${bearing.toFixed(0)}°`);
    } catch (error) {
      console.error('Distance calculation error:', error);
      // Keep previous values rather than crashing
    }
  }, [isNavigatingToPass, userLocation, s1PassLocation, sleepMode, simulateNearPass]);

  const findMyLocation = (centerMap = true) => {
    // Don't update GPS location when in sleep mode
    if (sleepMode) {
      console.log('GPS disabled in sleep mode');
      return;
    }
    
    console.log('Find My Location button clicked, centerMap:', centerMap);
    
    // SAFETY: Check geolocation availability
    if (!navigator.geolocation) {
      console.error('Geolocation not supported by this browser');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        try {
          // SAFETY: Validate GPS coordinates
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          if (typeof lat !== 'number' || typeof lng !== 'number' ||
              !isFinite(lat) || !isFinite(lng) ||
              Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            console.error('Invalid GPS coordinates received:', { lat, lng });
            return;
          }

          const newLocation = { lat, lng };
          console.log('Got new location:', newLocation);
          setUserLocation(newLocation);
          
          if (centerMap && mapInstance && typeof mapInstance.easeTo === 'function') {
            console.log('Centering map on user location');
            setShouldCenterOnUser(true);
            
            try {
              mapInstance.easeTo({
                center: [newLocation.lng, newLocation.lat],
                zoom: isNavigatingToPass ? 16.5 : 16, // Balanced zoom to keep rings visible during navigation
                duration: 1000
              });
            } catch (error) {
              console.error('Error centering map:', error);
            }
          }
        } catch (error) {
          console.error('Error processing GPS location:', error);
        }
      },
      (error) => {
        console.error('📍 GPS error:', error);
        // SAFETY: Use test location near Bergvik for development/fallback
        const testLocation = { lat: 59.290707, lng: 18.388554 };
        console.log('📍 Using fallback test location:', testLocation);
        setUserLocation(testLocation);
      },
      { 
        enableHighAccuracy: true, 
        timeout: 20000,  // Increased timeout for hunting conditions
        maximumAge: 300000 
      }
    );
  };

  console.log('NavigateToStand: About to render with full interface, currentHunt:', currentHunt);
  
  // Full mobile hunting interface wrapped in safety boundary
  return (
    <ErrorBoundary>
    <div className="relative w-full bg-gray-900 overflow-hidden" style={{ height: '100vh' }}>
      {/* Mapbox Hunt Map Component - always present */}
      <MapboxHuntingMap 
        userLocation={userLocation}
        onMapReady={setMapInstance}
        deviceOrientation={deviceHeading}
        showLabels={showTextLabels}
        mapStyle={mapStyleType}
        className={activeMode ? "absolute inset-0 show-rings" : "absolute inset-0"}
        isNavigatingToPass={activeMode ? false : isNavigatingToPass}
        hideCurrentStand={activeMode}
        passLocation={s1PassLocation}
        distanceToPass={distanceToPass}
        directionToPass={directionToPass}
        activeMode={activeMode}
        showCompassElements={false} // Disabled to prevent duplicate GPS markers
      />
      
      {/* Pass indicator in active mode - positioned below status bar */}
      {activeMode && (
        <div className="absolute top-16 left-4 bg-black bg-opacity-60 text-white px-3 py-2 rounded-lg z-[1000]">
          <span className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
            Pass: {currentHunt.passName}
          </span>
        </div>
      )}

      {/* Hundförare proximity alert - appears under Pass indicator */}
      {activeMode && showHundforareAlert && nearbyHundforare && (
        <div 
          className="absolute top-28 left-4 text-white px-3 py-2 rounded-lg z-[1000] flex items-center space-x-2 shadow-lg h-10"
          style={{ backgroundColor: 'rgba(220, 38, 38, 0.9)' }}
        >
          <AlertTriangle className="w-4 h-4 text-yellow-300" />
          <span className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif', paddingTop: '2px' }}>
            Hundförare i din närhet
          </span>
          <button 
            onClick={() => {
              setAlertDismissed(true);
              setShowHundforareAlert(false);
            }}
            className="ml-2 hover:bg-red-700 hover:bg-opacity-50 rounded-full w-6 h-6 flex items-center justify-center transition-colors"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      )}
      
      {/* TheBox - only show when not in active mode */}
      {!activeMode && (
        <TheBox 
          huntName={currentHunt.name}
          passName={currentHunt.passName}
          userName={currentHunt.userName}
          distanceToPass={distanceToPass}
          isNavigatingToPass={isNavigatingToPass}
          onNavigateToPass={handleNavigateToPass}
          huntMode={huntMode}
          selectedMode={selectedMode}
          onModeSelect={(mode) => {
            setSelectedMode(mode);
            setButtonChoice(mode);
            // Enter sleep mode if "Stör ej" is selected
            if (mode === 'sleep') {
              setSleepMode(true);
            } else if (mode === 'active') {
              setActiveMode(true);
            }
          }}
          currentSat={currentHunt.currentSat}
          totalSats={currentHunt.totalSats}
          hasConfirmedArrival={hasConfirmedArrival}
          isNearPass={isNearPass}
          showModeSelection={showModeSelection}
          onConfirmArrival={() => {
            console.log('User confirmed arrival at pass');
            setHasConfirmedArrival(true);
            // Keep navigation mode active to stay on current screen
            // setIsNavigatingToPass(false); // Commented out to prevent screen change
          }}
        />
      )}





      {/* Dev button to test hunt leader starting hunt - only show after arrival confirmation and not in active mode */}
      {hasConfirmedArrival && !huntLeaderStarted && !activeMode && (
        <div className="absolute bottom-24 left-4 right-4 z-50">
          <button
            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded font-bold w-full"
            onClick={() => {
              console.log('[DEV] Hunt leader starting hunt');
              setHuntLeaderStarted(true);
              setHuntMode('started');
              // Wait for blink animation to complete (2 seconds) before showing mode selection
              setTimeout(() => {
                setShowModeSelection(true);
              }, 2000);
            }}
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            [DEV] Jaktledare startar jakten
          </button>
        </div>
      )}

      {/* DEV buttons - placed at bottom of map with higher z-index - hidden in active mode */}
      {!activeMode && (
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex gap-2">
        <button
          className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-1 rounded text-xs font-bold shadow-lg"
          onClick={() => {
            setSimulateNearPass(!simulateNearPass);
            console.log('DEV: Simulate near pass toggled:', !simulateNearPass);
          }}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          [DEV] {simulateNearPass ? 'Stop' : 'Near Pass'}
        </button>
        <button
          className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1 rounded text-xs font-bold shadow-lg"
          onClick={() => {
            console.log('[DEV] Quick Active Hunt - simulating full flow');
            // Simulate near pass, arrival, and hunt start in one click
            setSimulateNearPass(true);
            setHasConfirmedArrival(true);
            setHuntLeaderStarted(true);
            setHuntMode('started');
            setShowModeSelection(true);
            setActiveMode(true);
            setSelectedMode('active');
            setButtonChoice('active');
          }}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          [DEV] Active Hunt
        </button>
      </div>
      )}

      {/* Circular Navigation Controls - Left aligned above logo - always visible and clickable */}
      <div className="absolute bottom-24 left-4 z-[9000] flex flex-col space-y-6">
        {/* Labels Toggle Button - moved to top */}
        <button
          onClick={() => {
            console.log('Labels toggle clicked, current state:', showTextLabels);
            setShowTextLabels(!showTextLabels);
            console.log('Labels toggle switched to:', !showTextLabels);
          }}
          className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
          title="Toggle labels"
        >
          {showTextLabels ? (
            <Eye className="w-6 h-6 text-gray-700" />
          ) : (
            <EyeOff className="w-6 h-6 text-gray-700" />
          )}
        </button>

        {/* Map Style Toggle Button - stays in middle */}
        <button
          onClick={() => {
            console.log('Map style toggle clicked, current style:', mapStyleType);
            // Cycle through: light -> outdoors -> satellite -> light
            if (mapStyleType === 'light') {
              console.log('Switching to outdoors');
              setMapStyleType('outdoors');
            } else if (mapStyleType === 'outdoors') {
              console.log('Switching to satellite');
              setMapStyleType('satellite');
            } else {
              console.log('Switching to light');
              setMapStyleType('light');
            }
          }}
          className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
          title="Toggle map style"
        >
          {mapStyleType === 'light' ? (
            <Mountain className="w-6 h-6 text-gray-700" />
          ) : mapStyleType === 'outdoors' ? (
            <Satellite className="w-6 h-6 text-gray-700" />
          ) : (
            <Sun className="w-6 h-6 text-gray-700" />
          )}
        </button>

        {/* Find My Location Button - moved to bottom */}
        <button
          onClick={() => findMyLocation(true)}
          className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
          title="Find my location"
        >
          <MapPin className="w-6 h-6 text-gray-700" />
        </button>

        {/* Compass Permission Button for iOS */}
        {compassPermissionNeeded && (
          <button
            onClick={async () => {
              console.log('🧭 Permission button clicked');
              
              try {
                // Must be called in direct user interaction context
                if (typeof (DeviceOrientationEvent as any)?.requestPermission === 'function') {
                  console.log('🧭 Requesting iOS permission in user gesture...');
                  
                  const permission = await (DeviceOrientationEvent as any).requestPermission();
                  console.log('🧭 Permission result:', permission);
                  
                  if (permission === 'granted') {
                    setCompassPermissionNeeded(false);
                    setDebugInfo(prev => prev.replace('Tap Orange Button', 'Permission Granted'));
                    console.log('🧭 iOS compass permission granted!');
                    
                    // Set up compass listeners immediately without reload
                    const orientationHandler = (event: DeviceOrientationEvent) => {
                      let heading = 0;
                      
                      // iOS Safari - use webkitCompassHeading if available (most accurate)
                      if (typeof (event as any).webkitCompassHeading === 'number' && (event as any).webkitCompassHeading !== null) {
                        heading = (event as any).webkitCompassHeading;
                        console.log(`🧭 iOS webkitCompassHeading: ${heading}°`);
                      }
                      // iOS fallback to alpha
                      else if (typeof event.alpha === 'number' && event.alpha !== null) {
                        heading = 360 - event.alpha;
                        console.log(`🧭 iOS alpha fallback: ${heading}°`);
                      } else {
                        return; // No valid compass data
                      }
                      
                      // Normalize and update heading
                      heading = ((heading % 360) + 360) % 360;
                      const headingDiff = Math.abs(heading - deviceHeading);
                      const normalizedDiff = Math.min(headingDiff, 360 - headingDiff);
                      
                      if (normalizedDiff > 10) {
                        setDeviceHeading(heading);
                        setDebugInfo(prev => prev.replace('Permission Granted', `Heading: ${Math.round(heading)}°`));
                        console.log(`🧭 iOS heading updated: ${Math.round(heading)}°`);
                      }
                    };
                    
                    // Add orientation listener immediately
                    window.addEventListener('deviceorientation', orientationHandler, true);
                    console.log('🧭 iOS orientation listener added after permission grant - no reload needed');
                    
                  } else if (permission === 'denied') {
                    console.log('🧭 Permission explicitly denied');
                    setDebugInfo(prev => prev.replace('Tap Orange Button', 'Permission Denied'));
                    alert('🧭 Kompass nekas. Gå till Safari Inställningar > Sekretess & Säkerhet > Rörelse & Orientering och aktivera för denna webbplats.');
                  } else {
                    console.log('🧭 Permission not determined:', permission);
                    setDebugInfo(prev => prev.replace('Tap Orange Button', 'Try Again'));
                  }
                  
                } else {
                  console.log('🧭 No permission API - older iOS');
                  setCompassPermissionNeeded(false);
                  setDebugInfo(prev => prev.replace('Tap Orange Button', 'Legacy Mode'));
                  
                  // Try to set up listeners anyway for older iOS
                  const orientationHandler = (event: DeviceOrientationEvent) => {
                    if (typeof event.alpha === 'number' && event.alpha !== null) {
                      const heading = 360 - event.alpha;
                      if (Math.abs(heading - deviceHeading) > 3) {
                        setDeviceHeading(heading);
                        console.log(`🧭 Legacy iOS heading: ${Math.round(heading)}°`);
                      }
                    }
                  };
                  
                  window.addEventListener('deviceorientation', orientationHandler);
                }
                
              } catch (error) {
                console.error('🧭 Permission error:', error);
                const errorMsg = error instanceof Error ? error.message : String(error);
                setDebugInfo(prev => prev.replace('Tap Orange Button', 'Error: ' + errorMsg));
                
                // Show specific error guidance
                if (errorMsg.includes('must be handling a user gesture')) {
                  alert('🧭 Safari kräver användarinteraktion. Tryck på knappen igen.');
                } else {
                  alert('🧭 Kompassfel: ' + errorMsg + '\n\nPröva att gå till Safari Inställningar och aktivera "Rörelse & Orientering".');
                }
              }
            }}
            className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center shadow-lg hover:bg-orange-600 transition-all animate-pulse border-2 border-orange-300"
            title="Aktivera kompass för iPhone"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12,6 12,12 16,14"/>
            </svg>
          </button>
        )}

        {/* Compass Calibration Button for Android */}
        {debugInfo.includes('Android') && deviceHeading === 0 && (
          <button
            onClick={() => {
              setShowCompassCalibration(true);
              // Prompt user to calibrate compass
              alert('📱 För bästa kompassnoggrannhet:\n\n1. Håll telefonen horisontellt\n2. Rotera telefonen i en figur-8 rörelse\n3. Upprepa 3 gånger\n\nTryck OK och prova igen.');
            }}
            className="w-12 h-12 bg-blue-500 bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
            title="Calibrate compass (Android)"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L13.09 8.26L12 9L10.91 8.26L12 2Z"/>
              <path d="M12 22L13.09 15.74L12 15L10.91 15.74L12 22Z"/>
              <path d="M22 12L15.74 13.09L15 12L15.74 10.91L22 12Z"/>
              <path d="M2 12L8.26 13.09L9 12L8.26 10.91L2 12Z"/>
            </svg>
          </button>
        )}
      </div>

      {/* GPS-Locked Distance Rings - Follow user location on screen */}
      {userLocation && mapInstance && showTextLabels && (
        <div className="absolute inset-0 pointer-events-none z-20">
          <div
            className="absolute pointer-events-none"
            style={{
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: '400px',
              height: '400px'
            }}
          >
            {/* 100m ring (inner) */}
            <div className="absolute inset-[25%] rounded-full border-2 border-white/40 pointer-events-none"></div>
            {/* 200m ring (outer) */}
            <div className="absolute inset-1 rounded-full border-2 border-white/60 pointer-events-none"></div>
            
            {/* Distance labels */}
            <div className="absolute top-[12.5%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/60 text-sm font-bold pointer-events-none">
              200m
            </div>
            <div className="absolute top-[37.5%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/60 text-sm font-bold pointer-events-none">
              100m
            </div>
          </div>
        </div>
      )}

      {/* Bottom Menu Bar - Your original navigation */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        {/* Logo */}
        <div className="flex items-center">
          <img 
            src={HuntbaseLogo}
            alt="Huntbase"
            className="h-10 w-auto"
            onError={(e) => {
              console.error('Logo failed to load:', e);
              // Fallback to text if image fails
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement!.innerHTML = '<div class="text-black font-bold text-lg">Huntbase</div>';
            }}
          />
        </div>

        {/* Menu Toggle */}
        <button
          onClick={() => console.log('Menu button clicked - slide up menu to be implemented')}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>

      {/* Debug Info Display - Only show for 30 seconds after load */}
      {debugInfo && (
        <div className="absolute top-4 left-4 bg-black bg-opacity-80 text-white text-xs p-2 rounded z-50 max-w-xs">
          <div>📱 {debugInfo}</div>
          <div>🧭 Heading: {Math.round(deviceHeading)}°</div>
          <div>📍 GPS: {userLocation ? 'Active' : 'Searching...'}</div>
        </div>
      )}

      {/* Sleep mode overlay - covers everything except nav bar */}
      {sleepMode && (
        <div 
          className="absolute z-[9999] flex flex-col items-center justify-center"
          style={{
            background: '#452f19',
            height: 'calc(100vh - 80px)', // Exclude nav bar height (80px)
            width: '100vw',
            top: 0,
            left: 0
          }}
        >
          {/* Camo background pattern */}
          <div 
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `url(${CammoBackground})`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center'
            }}
          />
          
          {/* Wake up button at bottom center */}
          <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 flex flex-col items-center space-y-2">
            <button
              onClick={() => setSleepMode(false)}
              className="p-4 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <ChevronUp className="w-8 h-8 text-white" />
            </button>
            <div 
              className="text-white text-sm text-center"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Väck skärmen
            </div>
          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}