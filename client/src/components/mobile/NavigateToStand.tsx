import { ChevronUp, Eye, EyeOff, MapPin, Type, Mountain, Sun, Map, Satellite, MessageCircle, Moon, Activity, AlertTriangle, X } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import TheBox from './TheBox';
import { ErrorBoundary } from './ErrorBoundary';
import { GPSLockedCompass } from './GPSLockedCompass';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [mapStyleType, setMapStyleType] = useState<'light' | 'outdoors' | 'satellite'>('light');
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [buttonChoice, setButtonChoice] = useState<'sleep' | 'active' | 'waiting_active' | 'waiting_sleep' | null>(null);
  const [sleepMode, setSleepMode] = useState(false);
  const [activeMode, setActiveMode] = useState(false);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [showHundforareAlert, setShowHundforareAlert] = useState(false);
  const [nearbyHundforare, setNearbyHundforare] = useState<string>('');
  const [alertDismissed, setAlertDismissed] = useState(false);

  // Mock hunt data
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    passName: "S1",
    userName: "Magnus Svensson"
  };

  // S1 pass location
  const s1PassLocation = { lat: 59.285876, lng: 18.395489 };

  // Device orientation detection
  const detectMobileOS = () => {
    const userAgent = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS';
    if (/Android/i.test(userAgent)) {
      if (/SamsungBrowser/i.test(userAgent)) return 'Android-Samsung';
      if (/Chrome/i.test(userAgent)) return 'Android-Chrome'; 
      if (/Firefox/i.test(userAgent)) return 'Android-Firefox';
      return 'Android-Generic';
    }
    return 'Other';
  };

  // Set up device orientation tracking with reduced jitter
  useEffect(() => {
    const mobileOS = detectMobileOS();
    setDebugInfo(`${mobileOS} Device`);

    const handleOrientation = (event: DeviceOrientationEvent) => {
      let heading = 0;
      
      if (mobileOS === 'iOS') {
        if (typeof (event as any).webkitCompassHeading === 'number') {
          heading = (event as any).webkitCompassHeading;
        } else if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = 360 - event.alpha;
        } else {
          return;
        }
      } else if (mobileOS.startsWith('Android')) {
        if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = event.alpha;
        } else {
          return;
        }
      } else {
        if (typeof event.alpha === 'number') {
          heading = 360 - event.alpha;
        }
      }
      
      // Normalize heading
      heading = ((heading % 360) + 360) % 360;
      
      // Reduce jitter with 15-degree threshold
      if (Math.abs(heading - deviceHeading) > 15) {
        setDeviceHeading(heading);
      }
    };

    // Set up orientation listeners
    if (mobileOS === 'iOS' && typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      setCompassPermissionNeeded(true);
    } else {
      window.addEventListener('deviceorientation', handleOrientation, true);
      if (mobileOS.startsWith('Android')) {
        window.addEventListener('deviceorientationabsolute', handleOrientation, true);
      }
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('deviceorientationabsolute', handleOrientation);
    };
  }, [deviceHeading]);

  // GPS tracking with continuous updates
  const findMyLocation = useCallback(() => {
    if (sleepMode) return;
    
    if (!navigator.geolocation) {
      console.error('Geolocation not supported');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        if (typeof lat === 'number' && typeof lng === 'number' && 
            isFinite(lat) && isFinite(lng) &&
            Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          
          const newLocation = { lat, lng };
          setUserLocation(newLocation);
          
          if (mapInstance) {
            try {
              mapInstance.easeTo({
                center: [lng, lat],
                zoom: 16,
                duration: 1000
              });
            } catch (error) {
              console.error('Error centering map:', error);
            }
          }
        }
      },
      (error) => {
        console.error('GPS error:', error);
        // Fallback test location
        const testLocation = { lat: 59.290707, lng: 18.388554 };
        setUserLocation(testLocation);
      },
      { 
        enableHighAccuracy: true, 
        timeout: 20000,
        maximumAge: 300000 
      }
    );
  }, [mapInstance, sleepMode]);

  // Auto-start GPS and set up continuous tracking
  useEffect(() => {
    findMyLocation();
    
    const gpsInterval = setInterval(() => {
      if (!sleepMode) {
        findMyLocation();
      }
    }, 5000);
    
    return () => clearInterval(gpsInterval);
  }, [findMyLocation, sleepMode]);

  return (
    <ErrorBoundary>
      <div className="relative w-full bg-gray-900 overflow-hidden" style={{ height: '100vh' }}>
        {/* Mapbox Hunt Map Component */}
        <MapboxHuntingMap 
          userLocation={userLocation}
          onMapReady={setMapInstance}
          deviceOrientation={deviceHeading}
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
          className="absolute inset-0"
          isNavigatingToPass={isNavigatingToPass}
          hideCurrentStand={activeMode}
          passLocation={s1PassLocation}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          activeMode={activeMode}
          showCompassElements={false}
        />
        
        {/* GPS-Locked Distance Rings and Direction Cone */}
        <GPSLockedCompass 
          userLocation={userLocation}
          mapInstance={mapInstance}
          showRings={showTextLabels}
          deviceHeading={deviceHeading}
        />

        {/* Pass indicator in active mode */}
        {activeMode && (
          <div className="absolute top-16 left-4 bg-black bg-opacity-60 text-white px-3 py-2 rounded-lg z-[1000]">
            <span className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
              Pass: {currentHunt.passName}
            </span>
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
            onNavigateToPass={() => setIsNavigatingToPass(true)}
            huntMode={huntMode}
            selectedMode={selectedMode}
            onModeSelect={(mode: 'sleep' | 'active') => {
              setSelectedMode(mode);
              setButtonChoice(mode);
              if (mode === 'sleep') {
                setSleepMode(true);
              } else if (mode === 'active') {
                setSleepMode(false);
                setActiveMode(true);
                setMapStyleType('outdoors');
              }
            }}
            onHuntStart={() => {
              setHuntMode('started');
              setActiveMode(true);
              setMapStyleType('outdoors');
            }}
          />
        )}

        {/* iOS Compass Permission Button */}
        {compassPermissionNeeded && (
          <div className="absolute top-4 right-4 z-50">
            <button
              onClick={async () => {
                try {
                  const permission = await (DeviceOrientationEvent as any).requestPermission();
                  if (permission === 'granted') {
                    setCompassPermissionNeeded(false);
                    const handleOrientation = (event: DeviceOrientationEvent) => {
                      if (typeof (event as any).webkitCompassHeading === 'number') {
                        const heading = (event as any).webkitCompassHeading;
                        if (Math.abs(heading - deviceHeading) > 15) {
                          setDeviceHeading(heading);
                        }
                      }
                    };
                    window.addEventListener('deviceorientation', handleOrientation, true);
                  }
                } catch (error) {
                  console.error('Compass permission error:', error);
                }
              }}
              className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center shadow-lg animate-pulse"
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12,6 12,12 16,14"/>
              </svg>
            </button>
          </div>
        )}

        {/* Bottom Menu Bar */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
          style={{ backgroundColor: '#EFEDDE' }}
        >
          <div className="flex items-center">
            <img 
              src={HuntbaseLogo}
              alt="Huntbase"
              className="h-10 w-auto"
            />
          </div>

          <button
            onClick={() => console.log('Menu button clicked')}
            className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
          >
            <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
        </div>

        {/* Debug Info */}
        {debugInfo && (
          <div className="absolute top-4 left-4 bg-black bg-opacity-80 text-white text-xs p-2 rounded z-50 max-w-xs">
            <div>📱 {debugInfo}</div>
            <div>🧭 Heading: {Math.round(deviceHeading)}°</div>
            <div>📍 GPS: {userLocation ? 'Active' : 'Searching...'}</div>
          </div>
        )}

        {/* Sleep mode overlay */}
        {sleepMode && (
          <div 
            className="absolute z-[9999] flex flex-col items-center justify-center"
            style={{
              background: '#452f19',
              height: 'calc(100vh - 80px)',
              width: '100vw',
              top: 0,
              left: 0
            }}
          >
            <div 
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `url(${CammoBackground})`,
                backgroundSize: 'cover',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center'
              }}
            />
            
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
                Tryck för att visa aktivitet
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}