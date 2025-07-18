import React, { useState, useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown, Wifi, WifiOff, MapPin, Navigation, MessageCircle } from 'lucide-react';
import HuntbaseHorizontal from '@assets/Figma/Huntbase_liggande.svg';
import { MapContainer, TileLayer, Marker, Popup, Polygon, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface HuntNavigationProps {
  user: {
    firstName: string;
    lastName: string;
  };
  huntData: {
    title: string;
    assignedPass: string;
    currentSat: number;
    totalSats: number;
    location: {
      latitude: number;
      longitude: number;
    };
    address?: string;
    boundary?: number[][];
    huntingStands: Array<{
      id: string;
      name: string;
      latitude: number;
      longitude: number;
    }>;
  };
  onMenuToggle: () => void;
  onNavigateToPass: () => void;
}

export default function HuntNavigation({
  user,
  huntData,
  onMenuToggle,
  onNavigateToPass
}: HuntNavigationProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOverlay, setShowOverlay] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [showWifiLabel, setShowWifiLabel] = useState(false);
  const [isAnimated, setIsAnimated] = useState(true);
  const [navigationMode, setNavigationMode] = useState(false);
  const [distanceToPass, setDistanceToPass] = useState(0);
  const [previousDistance, setPreviousDistance] = useState(0);
  const [headingToPass, setHeadingToPass] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);
  const [arrivalTime, setArrivalTime] = useState<Date | null>(null);
  const [huntStarted, setHuntStarted] = useState(false);
  const [huntOfficiallyStarted, setHuntOfficiallyStarted] = useState(false);
  const [showHuntbaseOptions, setShowHuntbaseOptions] = useState(false);
  const [huntbaseMode, setHuntbaseMode] = useState<'none' | 'minimal' | 'full'>('none');
  const [lastGPSUpdate, setLastGPSUpdate] = useState<Date | null>(null);
  const [gpsUpdateInterval, setGpsUpdateInterval] = useState<NodeJS.Timeout | null>(null);
  const [showHuntStartPulse, setShowHuntStartPulse] = useState(false);
  const [showSignalFrame, setShowSignalFrame] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number; y: number} | null>(null);
  const [currentZoom, setCurrentZoom] = useState(16);
  const [compassSize, setCompassSize] = useState(320);
  const [hunterLabelTimeout, setHunterLabelTimeout] = useState<NodeJS.Timeout | null>(null);
  const [activeHunterLabel, setActiveHunterLabel] = useState<{id: string, text: string, position: {x: number, y: number}} | null>(null);
  const [windDirection, setWindDirection] = useState(45); // Wind direction in degrees (0 = North)
  const [windSpeed, setWindSpeed] = useState(3.2); // Wind speed in m/s
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [windParticles, setWindParticles] = useState<Array<{id: string, x: number, y: number, progress: number, direction: number}>>([]);
  const mapRef = useRef<L.Map | null>(null);
  const windAnimationRef = useRef<number | null>(null);

  // Debug logging
  console.log('HuntNavigation component rendered', { 
    user, 
    huntData, 
    navigationMode, 
    distanceToPass, 
    headingToPass, 
    huntbaseMode, 
    showOverlay, 
    hasArrived,
    standsCount: huntData?.stands?.length || 0,
    assignedPass: huntData?.assignedPass
  });

  // Fetch real weather data for wind information
  const fetchWeatherData = async (lat: number, lng: number) => {
    if (weatherLoading) return;
    
    setWeatherLoading(true);
    try {
      const response = await fetch(`/api/weather?lat=${lat}&lng=${lng}`);
      if (response.ok) {
        const weatherData = await response.json();
        if (weatherData.wind) {
          // OpenWeather API provides wind direction in degrees (0-360)
          // and wind speed in m/s
          setWindDirection(weatherData.wind.deg || 45);
          setWindSpeed(weatherData.wind.speed || 3.2);
          console.log('Updated wind data:', {
            direction: weatherData.wind.deg,
            speed: weatherData.wind.speed,
            speedKmh: (weatherData.wind.speed * 3.6).toFixed(1)
          });
        }
      }
    } catch (error) {
      console.error('Failed to fetch weather data:', error);
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Auto-trigger initial location finding with initial centering
    setTimeout(() => {
      findMyLocation(false); // Use false for initial centering on first entry
      // Note: GPS tracking removed to prevent automatic map centering
      // Auto-start navigation mode for testing
      setNavigationMode(true);
      
      // For development: set a simulated location near Bergvik
      if (!navigator.geolocation) {
        console.log('Setting simulated location for development');
        setUserLocation({
          lat: 60.2619,
          lng: 18.5906
        });
      }
    }, 1000);

    // Animate content in from top
    setTimeout(() => {
      setIsAnimated(true);
    }, 300);

    // Add device orientation listener for compass
    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        // Convert to 0-360 degrees and adjust for compass heading
        let heading = event.alpha;
        if (heading < 0) heading += 360;
        setDeviceHeading(heading);
        console.log('Device heading:', heading);
      }
    };

    // Setup device orientation for all devices
    if (typeof DeviceOrientationEvent !== 'undefined') {
      // Check if permission is needed (iOS 13+ Safari)
      if ('requestPermission' in DeviceOrientationEvent) {
        (DeviceOrientationEvent as any).requestPermission()
          .then((permissionState: string) => {
            if (permissionState === 'granted') {
              window.addEventListener('deviceorientation', handleDeviceOrientation);
              console.log('Device orientation permission granted (iOS)');
            } else {
              console.log('Device orientation permission denied');
            }
          })
          .catch((error: any) => {
            console.error('Error requesting device orientation permission:', error);
            // Fallback: try to add listener anyway
            window.addEventListener('deviceorientation', handleDeviceOrientation);
          });
      } else {
        // For all other devices (Android, desktop, older iOS)
        window.addEventListener('deviceorientation', handleDeviceOrientation);
        console.log('Device orientation listener added (non-iOS)');
      }
    } else {
      console.log('DeviceOrientationEvent not supported');
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (gpsUpdateInterval) {
        clearInterval(gpsUpdateInterval);
      }
      if (hunterLabelTimeout) {
        clearTimeout(hunterLabelTimeout);
      }
      if (windAnimationRef.current) {
        cancelAnimationFrame(windAnimationRef.current);
      }
    };
  }, []);

  // Note: Removed all automatic zoom and centering behaviors per user request
  // Users will use "Find my location" button to center map when needed

  // Calculate compass size based on zoom level for accurate 200m representation
  const calculateCompassSize = (zoom: number) => {
    // Base size calculation: at zoom 16, 320px = 200m radius
    // Each zoom level change doubles/halves the scale
    const baseZoom = 16;
    const baseSize = 320;
    const zoomDiff = zoom - baseZoom;
    return Math.round(baseSize * Math.pow(2, zoomDiff));
  };

  // Calculate user's screen position for compass overlay
  const updateUserScreenPosition = () => {
    if (mapRef.current && userLocation) {
      const map = mapRef.current;
      const point = map.latLngToContainerPoint([userLocation.lat, userLocation.lng]);
      setUserScreenPosition({ x: point.x, y: point.y });
      
      // Update zoom and compass size
      const zoom = map.getZoom();
      setCurrentZoom(zoom);
      setCompassSize(calculateCompassSize(zoom));
    }
  };

  // Update screen position and fetch weather when user location changes
  useEffect(() => {
    if (mapRef.current && userLocation) {
      updateUserScreenPosition();
      
      // Fetch real weather data for wind particles
      fetchWeatherData(userLocation.lat, userLocation.lng);
      
      // Listen for map movements
      const map = mapRef.current;
      const onMove = () => {
        updateUserScreenPosition();
        updateHunterLabelPosition();
      };
      
      map.on('move', onMove);
      map.on('zoom', onMove);
      
      // Close hunter label when clicking on map (outside markers)
      const onMapClick = () => {
        if (activeHunterLabel) {
          setActiveHunterLabel(null);
          if (hunterLabelTimeout) {
            clearTimeout(hunterLabelTimeout);
            setHunterLabelTimeout(null);
          }
        }
      };
      
      map.on('click', onMapClick);
      
      return () => {
        map.off('move', onMove);
        map.off('zoom', onMove);
        map.off('click', onMapClick);
      };
    }
  }, [userLocation]);

  // Wind particle animation system
  useEffect(() => {
    if (!huntStarted || !userScreenPosition) return;

    const createWindParticle = () => {
      const id = Math.random().toString(36).substr(2, 9);
      
      // Create wind spread based on wind speed - much bigger cone
      const baseSpread = 30; // Base spread in degrees
      const speedMultiplier = Math.min(windSpeed / 15, 1); // Normalize wind speed more conservatively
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
    };

    const animateWindParticles = () => {
      setWindParticles(prev => {
        const updated = prev.map(particle => ({
          ...particle,
          progress: particle.progress + Math.max(0.0002 * windSpeed, 0.0001) // Speed based on actual wind - very slow for light winds
        })).filter(particle => particle.progress < 1); // Remove particles that have traveled full distance

        // Add new particles based on actual wind speed - much fewer for light winds
        const spawnRate = Math.max(0.05 + (windSpeed / 30), 0.08); // 5-40% chance, very low for light winds
        if (Math.random() < spawnRate) {
          updated.push(createWindParticle());
        }

        return updated;
      });

      windAnimationRef.current = requestAnimationFrame(animateWindParticles);
    };

    windAnimationRef.current = requestAnimationFrame(animateWindParticles);

    return () => {
      if (windAnimationRef.current) {
        cancelAnimationFrame(windAnimationRef.current);
      }
    };
  }, [huntStarted, userScreenPosition, windDirection, windSpeed]);

  // Handle hunter marker clicks with timeout
  const handleHunterClick = (hunterId: string, text: string, lat: number, lng: number) => {
    if (mapRef.current) {
      const map = mapRef.current;
      const point = map.latLngToContainerPoint([lat, lng]);
      
      // Clear existing timeout
      if (hunterLabelTimeout) {
        clearTimeout(hunterLabelTimeout);
      }
      
      // Show label
      setActiveHunterLabel({
        id: hunterId,
        text: text,
        position: { x: point.x, y: point.y }
      });
      
      // Set timeout to hide label after 3 seconds
      const timeout = setTimeout(() => {
        setActiveHunterLabel(null);
        setHunterLabelTimeout(null);
      }, 3000);
      
      setHunterLabelTimeout(timeout);
    }
  };

  // Update hunter label position when map moves
  const updateHunterLabelPosition = () => {
    if (activeHunterLabel && mapRef.current) {
      const map = mapRef.current;
      // Find the hunter marker position from the huntData
      const hunterMarker = huntData?.stands?.find(stand => stand.id === activeHunterLabel.id);
      if (hunterMarker) {
        const point = map.latLngToContainerPoint([hunterMarker.latitude, hunterMarker.longitude]);
        setActiveHunterLabel(prev => prev ? {
          ...prev,
          position: { x: point.x, y: point.y }
        } : null);
      }
    }
  };

  const findMyLocation = (isInitial = false) => {
    console.log('findMyLocation called:', { isInitial, huntbaseMode });
    if (navigator.geolocation) {
      // GPS settings based on Huntbase mode
      const isPowerSave = huntbaseMode === 'minimal';
      const isHighFrequency = huntbaseMode === 'full';
      
      const options = {
        enableHighAccuracy: isHighFrequency || (!isPowerSave && !isInitial),
        timeout: isPowerSave ? 20000 : (isHighFrequency ? 8000 : 10000),
        maximumAge: isPowerSave ? 60000 : (isHighFrequency ? 0 : 10000)
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(newLocation);
          setLastGPSUpdate(new Date());
          
          const modeText = isPowerSave ? '[Stör ej - Minimal GPS]' : (isHighFrequency ? '[Live Mode - Hög GPS]' : '[Standard GPS]');
          console.log('GPS updated:', modeText, new Date().toLocaleTimeString());
          
          // Only center map when user explicitly clicks "Find My Location" button
          if (mapRef.current && !isInitial) {
            // Manual "Find My Location" button - center on user
            mapRef.current.setView([newLocation.lat, newLocation.lng], 16);
            console.log('Manual location centering:', newLocation);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          // For desktop testing, use Bergvik center as fallback
          const fallbackLocation = {
            lat: 59.290707,
            lng: 18.388554
          };
          setUserLocation(fallbackLocation);
          setLastGPSUpdate(new Date());
          
          // Only center map when user explicitly clicks "Find My Location" button
          if (mapRef.current && !isInitial) {
            // Manual "Find My Location" button - center on user
            mapRef.current.setView([fallbackLocation.lat, fallbackLocation.lng], 16);
            console.log('Manual location centering (fallback):', fallbackLocation);
          }
        },
        options
      );
    } else {
      // For desktop testing, use Bergvik center as fallback
      const fallbackLocation = {
        lat: 59.290707,
        lng: 18.388554
      };
      setUserLocation(fallbackLocation);
      setLastGPSUpdate(new Date());
      
      // Only center map when user explicitly clicks "Find My Location" button
      if (mapRef.current && !isInitial) {
        // Manual "Find My Location" button - center on user
        mapRef.current.setView([fallbackLocation.lat, fallbackLocation.lng], 16);
        console.log('Manual location centering (desktop fallback):', fallbackLocation);
      }
    }
  };

  const startGPSTracking = () => {
    // Clear existing interval
    if (gpsUpdateInterval) {
      clearInterval(gpsUpdateInterval);
    }

    // Set update frequency based on Huntbase mode
    let updateFrequency;
    let description;
    
    switch (huntbaseMode) {
      case 'minimal': // "Stör ej" - Only essential updates
        updateFrequency = 60000; // 1 minute - minimal battery use
        description = '60s intervals (Stör ej)';
        break;
      case 'full': // "Visa alla aktiviteter" - High frequency for live tracking
        updateFrequency = 3000; // 3 seconds - live dog/hunter tracking
        description = '3s intervals (Live tracking)';
        break;
      default: // Navigation mode - balanced
        updateFrequency = 5000; // 5 seconds - standard navigation
        description = '5s intervals (Navigation)';
    }
    
    const interval = setInterval(() => {
      findMyLocation(true); // Use true to prevent map centering during GPS tracking
    }, updateFrequency);
    
    setGpsUpdateInterval(interval);
    console.log('GPS tracking started:', description);
  };

  const handleHuntbaseChoice = (mode: 'minimal' | 'full') => {
    console.log('handleHuntbaseChoice called with mode:', mode);
    setHuntbaseMode(mode);
    setShowHuntbaseOptions(false);
    
    // Hide overlay when selecting any mode
    setShowOverlay(false);
    
    const modeText = mode === 'minimal' ? 'Stör ej (Minimal GPS)' : 'Visa alla aktiviteter (Live GPS)';
    console.log('Huntbase mode selected:', modeText);
    console.log('huntbaseMode after setting:', mode);
    
    // Note: User will use "Find my location" button for centering, no auto-zoom
    // Note: GPS tracking removed to prevent automatic map centering
  };

  const toggleHuntbaseMode = () => {
    const newMode = huntbaseMode === 'minimal' ? 'full' : 'minimal';
    console.log('toggleHuntbaseMode called, switching from', huntbaseMode, 'to', newMode);
    setHuntbaseMode(newMode);
    
    // Log state change for debugging
    console.log('Mode changed to:', newMode);
    console.log('Dimming should be:', newMode === 'minimal' ? 'visible' : 'hidden');
    
    // Note: GPS tracking removed to prevent automatic map centering
  };

  const fitMapToShowBothPoints = (userPos: {lat: number, lng: number}, huntingStand: {latitude: number, longitude: number}) => {
    if (!mapRef.current) return;

    // Calculate center point between user and hunting stand
    const centerLat = (userPos.lat + huntingStand.latitude) / 2;
    const centerLng = (userPos.lng + huntingStand.longitude) / 2;

    // Calculate distance between points to determine appropriate zoom
    const latDiff = Math.abs(userPos.lat - huntingStand.latitude);
    const lngDiff = Math.abs(userPos.lng - huntingStand.longitude);
    const maxDiff = Math.max(latDiff, lngDiff);

    // Determine zoom level based on distance
    let zoom = 16;
    if (maxDiff > 0.01) zoom = 14;
    else if (maxDiff > 0.005) zoom = 15;
    else if (maxDiff > 0.002) zoom = 16;
    else zoom = 17;

    mapRef.current.setView([centerLat, centerLng], zoom);
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const calculateHeading = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    
    let heading = Math.atan2(y, x) * 180 / Math.PI;
    return (heading + 360) % 360; // Normalize to 0-360
  };

  const handlePassClick = () => {
    console.log('handlePassClick called', { userLocation, huntData: huntData?.huntingStands });
    if (!userLocation || !huntData?.huntingStands) {
      console.log('Missing userLocation or huntingStands');
      return;
    }
    
    const assignedStand = huntData.huntingStands.find(stand => stand.name === huntData.assignedPass);
    console.log('Found assigned stand:', assignedStand);
    if (!assignedStand) {
      console.log('No assigned stand found');
      return;
    }

    // Calculate distance and heading
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      assignedStand.latitude,
      assignedStand.longitude
    );
    const heading = calculateHeading(
      userLocation.lat,
      userLocation.lng,
      assignedStand.latitude,
      assignedStand.longitude
    );

    console.log('Calculated distance:', distance, 'heading:', heading);
    setPreviousDistance(distanceToPass);
    const roundedDistance = Math.round(distance);
    setDistanceToPass(roundedDistance);
    setHeadingToPass(heading);
    
    // Check for arrival (within 10 meters of assigned pass)
    if (roundedDistance <= 10 && !hasArrived) {
      console.log('User has arrived at assigned pass!');
      setHasArrived(true);
      setArrivalTime(new Date());
      
      // Simulate hunt leader notification and hunt start after delay
      setTimeout(() => {
        setHuntStarted(true);
        console.log('Hunt leader notified, hunt starting soon');
        
        // Show Huntbase options after another delay
        setTimeout(() => {
          setShowHuntbaseOptions(true);
          console.log('Showing Huntbase usage options');
        }, 3000);
        
        // Start hunt officially after 5 seconds and trigger pulse animation + signal frame
        setTimeout(() => {
          setHuntOfficiallyStarted(true);
          setShowHuntStartPulse(true);
          setShowSignalFrame(true);
          
          // Stop pulsing after 5 pulses (5 seconds, 1 pulse per second)
          setTimeout(() => {
            setShowHuntStartPulse(false);
          }, 5000);
          
          // Keep signal frame for 10 seconds total
          setTimeout(() => {
            setShowSignalFrame(false);
          }, 10000);
        }, 5000);
      }, 2000);
    } else if (roundedDistance > 20 && hasArrived) {
      // Reset if user moves away significantly
      console.log('User has moved away from pass');
      setHasArrived(false);
      setArrivalTime(null);
      setHuntStarted(false);
      setShowHuntbaseOptions(false);
    }
    
    // Animate to navigation mode with full slide effect
    console.log('Activating navigation mode');
    
    // First slide out the current content completely
    setIsAnimated(false);
    
    // After slide out animation completes, switch to navigation mode
    setTimeout(() => {
      setNavigationMode(true);
      
      // Small delay to ensure DOM updates, then slide in
      requestAnimationFrame(() => {
        setTimeout(() => {
          setIsAnimated(true);
          console.log('Navigation mode activated with full slide effect');
        }, 50);
      });
    }, 550);
  };

  const handleWifiClick = () => {
    console.log('WiFi button clicked, isOnline:', isOnline, 'showWifiLabel:', showWifiLabel);
    setShowWifiLabel(true);
    setTimeout(() => {
      setShowWifiLabel(false);
      console.log('WiFi label hidden');
    }, 2000);
  };

  const handleSwipeUp = () => {
    setShowOverlay(false);
  };

  try {
    return (
      <div className="fixed inset-0 bg-white overflow-hidden">
        {/* Signal Frame - Orange border around entire interface for important events */}
        {showSignalFrame && (
          <div 
            className="absolute inset-0 z-[100] pointer-events-none"
            style={{
              border: '6px solid #ea580c',
              borderRadius: '0px',
              boxShadow: '0 0 20px rgba(234, 88, 12, 0.5), inset 0 0 20px rgba(234, 88, 12, 0.2)',
              animation: 'pulse 2s infinite'
            }}
          />
        )}
        {/* Dimming overlay for "Stör ej" mode - excludes nav bar but dims behind toggle button */}
        {(() => {
          const shouldDim = huntbaseMode === 'minimal';
          console.log('Dimming overlay - huntbaseMode:', huntbaseMode, 'shouldDim:', shouldDim);
          return shouldDim && (
            <div 
              className="absolute bg-black bg-opacity-30 z-50 pointer-events-none transition-opacity duration-500"
              style={{ 
                top: '0',
                left: '0',
                right: '0',
                bottom: '80px', // End above the nav bar
                backdropFilter: 'brightness(0.7)',
                WebkitBackdropFilter: 'brightness(0.7)'
              }}
            />
          );
        })()}
        
        {/* Real Map Background with Leaflet */}
        <div className="absolute inset-0 z-0">
          {huntData?.location?.latitude && huntData?.location?.longitude ? (
            <MapContainer
              center={[huntData.location.latitude, huntData.location.longitude]}
              zoom={huntbaseMode === 'full' ? 16 : 14}
              className="w-full h-full"
              zoomControl={false}
              attributionControl={false}
              style={{ 
                height: '100vh', 
                width: '100vw'
              }}
              ref={mapRef}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              
              {/* Jaktmark boundary */}
              {huntData?.boundary && (
                <Polygon
                  positions={huntData.boundary}
                  color="#f97316"
                  weight={2}
                  fillOpacity={0.1}
                  dashArray="5, 5"
                />
              )}

              {/* User location marker with direction indicator */}
              {userLocation && (
                <Marker 
                  position={[userLocation.lat, userLocation.lng]}
                  icon={L.divIcon({
                    className: 'user-location-marker',
                    html: `<div style="
                      position: relative;
                      width: 20px; 
                      height: 20px;
                    ">
                      <div style="
                        background-color: rgba(59, 130, 246, 0.2);
                        width: 40px; 
                        height: 40px; 
                        border-radius: 50%; 
                        position: absolute;
                        top: -10px;
                        left: -10px;
                        box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
                      "></div>
                      <div style="
                        background-color: #3b82f6; 
                        width: 16px; 
                        height: 16px; 
                        border-radius: 50%; 
                        border: 3px solid white; 
                        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                        position: absolute;
                        top: 2px;
                        left: 2px;
                      "></div>
                    </div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                  })}
                >
                  <Popup>Din position</Popup>
                </Marker>
              )}

              {/* Navigation line disabled for circular compass mode */}

              {/* Show hunting stands based on arrival status and huntbase mode */}
              {huntData.stands?.map((stand) => {
                const isUserStand = stand.name === huntData.assignedPass;
                const isUserArrived = isUserStand && hasArrived;
                const isHuntLeader = user?.role === 'jaktledare' || user?.isAdmin;
                
                console.log('Stand visibility check:', {
                  standName: stand.name,
                  isUserStand,
                  hasArrived,
                  huntbaseMode,
                  isHuntLeader,
                  userRole: user?.role,
                  isAdmin: user?.isAdmin
                });
                
                // Show user's stand always
                // Show other hunters based on arrival status and role
                if (!isUserStand) {
                  // Hide other hunters in minimal mode
                  if (huntbaseMode === 'minimal') {
                    console.log('Hiding', stand.name, 'due to minimal mode');
                    return null;
                  }
                  
                  // Show other hunters if:
                  // - User is hunt leader (always visible for coordination)
                  // - User has arrived at their stand (can see other hunters)
                  // - Hunt has started and user chose full mode
                  if (!isHuntLeader && !hasArrived && huntbaseMode !== 'full') {
                    console.log('Hiding', stand.name, 'because not hunt leader, not arrived, and not full mode');
                    return null;
                  }
                  
                  console.log('Showing other hunter:', stand.name);
                }
                
                console.log('Showing stand:', stand.name, 'isUserStand:', isUserStand);
                
                return (
                  <Marker
                    key={stand.id}
                    position={[stand.latitude, stand.longitude]}
                    icon={L.divIcon({
                      className: 'hunting-stand-marker',
                      html: isUserStand ? 
                        `<div style="
                          background-color: ${isUserArrived ? '#22c55e' : '#ea580c'}; 
                          width: 24px; 
                          height: 24px; 
                          border-radius: 50%; 
                          border: 3px solid white; 
                          box-shadow: 0 2px 6px rgba(0,0,0,0.4);
                        "></div>` :
                        `<div style="
                          background-color: #000000; 
                          width: 24px; 
                          height: 24px; 
                          border-radius: 50%; 
                          border: 3px solid white; 
                          box-shadow: 0 2px 6px rgba(0,0,0,0.4);
                          display: flex;
                          align-items: center;
                          justify-content: center;
                          cursor: pointer;
                        ">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="white">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                          </svg>
                        </div>`,
                      iconSize: [24, 24],
                      iconAnchor: [12, 12]
                    })}
                    eventHandlers={{
                      click: () => {
                        const labelText = isUserStand ? 
                          `Ditt pass: ${stand.name}${isUserArrived ? ' (Du är här)' : ''}` :
                          `Erik Johansson, ${stand.name}`;
                        handleHunterClick(stand.id, labelText, stand.latitude, stand.longitude);
                      }
                    }}
                  />
                );
              })}


            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full bg-green-200">
              <div className="text-center text-green-800">
                <MapPin className="w-16 h-16 mx-auto mb-2" />
                <p className="text-lg font-medium">Laddar karta...</p>
              </div>
            </div>
          )}
        </div>

      {/* Fold-down Overlay from Top - Full Width */}
      <div 
        className={`absolute top-0 left-0 right-0 z-[90] transition-all duration-500 ease-in-out ${
          showOverlay && isAnimated ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        }`}
        style={{
          background: 'rgba(100, 82, 59, 0.85)',
          backdropFilter: 'blur(4px)'
        }}
      >
        <div className="p-4 pt-16">
          <div className="text-left">
            {!navigationMode ? (
              <>
                <h2 className="text-base font-semibold mb-1 text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                  Välkommen till {huntData?.title || 'Jakten'}
                </h2>
                {huntData?.address && (
                  <p className="text-xs text-white/80 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                    {huntData.address}
                  </p>
                )}
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                    {user?.firstName || 'Användare'} {user?.lastName || ''}
                  </p>
                  <p className="text-sm text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                    Såt {huntData?.currentSat || 1} av {huntData?.totalSats || 1}
                  </p>
                </div>
                
                <button
                  onClick={handlePassClick}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200 mb-1"
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '20px',
                    paddingBottom: '16px',
                    height: '56px',
                    fontSize: '16px'
                  }}
                >
                  {huntData?.assignedPass || 'Ditt pass'}
                </button>
                
                <div className="text-sm text-white text-center" style={{ 
                  fontFamily: 'Rockwell, serif',
                  paddingTop: '4px'
                }}>
                  (Klicka för att hitta till ditt pass)
                </div>
              </>
            ) : (
              <>
                {/* Navigation Mode Content - Redesigned layout */}
                <div className="mb-2">
                  {/* Development Buttons */}
                  <div className="mb-2 flex gap-2">
                    {/* Arrival Button - Only show before arrival */}
                    {!hasArrived && (
                      <button
                        onClick={() => {
                          console.log('Development: Simulating arrival at hunting pass');
                          setHasArrived(true);
                          setArrivalTime(new Date());
                          
                          // Simulate hunt leader notification and hunt start after delay
                          setTimeout(() => {
                            setHuntStarted(true);
                            console.log('Hunt leader notified, hunt starting soon');
                            
                            // Show Huntbase options after another delay
                            setTimeout(() => {
                              setShowHuntbaseOptions(true);
                              console.log('Showing Huntbase usage options');
                            }, 3000);
                          }, 2000);
                        }}
                        className="bg-red-500 hover:bg-red-600 text-white text-xs px-2 py-1 rounded"
                        style={{ fontFamily: 'Rockwell, serif' }}
                      >
                        Anlänt
                      </button>
                    )}
                    
                    {/* Hunt Leader Start Button - Only show after hunt started but not officially started */}
                    {huntStarted && !huntOfficiallyStarted && (
                      <button
                        onClick={() => {
                          console.log('Development: Hunt leader officially starting hunt');
                          setHuntOfficiallyStarted(true);
                        }}
                        className="bg-green-500 hover:bg-green-600 text-white text-xs px-2 py-1 rounded"
                        style={{ fontFamily: 'Rockwell, serif' }}
                      >
                        Jaktledare startar
                      </button>
                    )}
                  </div>
                  
                  {/* Pass name line - different layout for arrived vs navigating */}
                  {hasArrived ? (
                    <div className="flex items-baseline space-x-2 mb-1">
                      <span className="text-xs text-white/80" style={{ fontFamily: 'Rockwell, serif' }}>
                        Framme vid pass:
                      </span>
                      <span className="text-lg font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                        {huntData?.assignedPass || 'Ditt pass'}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="text-xs text-white/80 mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                        Navigerar till:
                      </div>
                      <div className="flex justify-between items-baseline">
                        <div className="text-lg font-bold text-white z-10" style={{ fontFamily: 'Rockwell, serif' }}>
                          {huntData?.assignedPass || 'Hangaren'}
                        </div>
                        <div className="text-2xl font-bold text-white z-10" style={{ fontFamily: 'Rockwell, serif' }}>
                          {distanceToPass}m
                        </div>
                      </div>
                    </>
                  )}
                  
                  {/* Status when arrived */}
                  {hasArrived && (
                    <div>
                      <div className={`flex items-center text-lg text-white/80 mt-1 ${
                        huntOfficiallyStarted && showHuntStartPulse ? 'animate-pulse' : ''
                      }`} style={{ fontFamily: 'Rockwell, serif' }}>
                        <MessageCircle className="w-5 h-5 mr-2" />
                        {huntOfficiallyStarted ? 'Jakten har startat' : 
                         huntStarted ? 'Jakten startar inom kort' : 'Anmäler ankomst...'}
                      </div>
                      {/* Show Huntbase question after hunt starts */}
                      {huntStarted && (
                        <>
                          <div className="text-center mt-2">
                            <div className="text-lg text-white font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
                              Hur vill du använda Huntbase?
                            </div>
                          </div>
                          {/* Huntbase buttons directly under question */}
                          <div className="flex space-x-3 mt-3">
                            <button
                              onClick={() => handleHuntbaseChoice('minimal')}
                              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200"
                              style={{ 
                                fontFamily: 'Rockwell, serif',
                                paddingTop: '15px',
                                paddingBottom: '12px',
                                height: '48px',
                                fontSize: '18px'
                              }}
                            >
                              Stör ej
                            </button>
                            
                            <button
                              onClick={() => handleHuntbaseChoice('full')}
                              className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200"
                              style={{ 
                                fontFamily: 'Rockwell, serif',
                                paddingTop: '15px',
                                paddingBottom: '12px',
                                height: '48px',
                                fontSize: '18px'
                              }}
                            >
                              Visa aktivitet
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
                
                
                {/* Compass Navigation Bar - only show when navigating (not arrived yet) */}
                {!hasArrived && (
                  <div className="relative mb-0">
                    {/* Compass strip */}
                    <div className="bg-gray-800 flex items-center justify-center relative rounded-sm overflow-hidden" style={{ height: '35px' }}>
                      {/* Thin grey compass lines that move like digital compass - covering entire strip */}
                      <div 
                        className="absolute transition-transform duration-300"
                        style={{
                          width: '500%',
                          height: '100%',
                          left: '-200%',
                          transform: `translateX(${(headingToPass / 360) * 50}%)`,
                          backgroundImage: `repeating-linear-gradient(90deg, 
                            rgba(156, 163, 175, 0.15) 0px, 
                            rgba(156, 163, 175, 0.15) 1px, 
                            transparent 1px, 
                            transparent 19px)`
                        }}
                      ></div>
                      
                      {/* Red triangle - positioned based on heading offset */}
                      <div 
                        className="absolute transition-transform duration-300 z-10"
                        style={{
                          left: '50%',
                          bottom: '0px',
                          transform: `translateX(calc(-50% + ${Math.max(-40, Math.min(40, (headingToPass / 360) * 50))}%))`
                        }}
                      >
                        <svg width="22" height="35" viewBox="0 0 22 35" style={{ display: 'block' }}>
                          <path 
                            d="M11 2 C10 2 9 2.5 8 4 L0 35 L22 35 L14 4 C13 2.5 12 2 11 2 Z"
                            fill="#dc2626"
                            stroke="none"
                          />
                        </svg>
                      </div>

                      {/* White center line - grows when triangle is near - in front of triangle */}
                      <div 
                        className="absolute bg-white left-1/2 transform -translate-x-1/2 z-20 transition-all duration-200" 
                        style={{ 
                          width: Math.abs(headingToPass) < 20 ? '4px' : '1px',
                          height: Math.abs(headingToPass) < 20 ? '35px' : '25px',
                          top: Math.abs(headingToPass) < 20 ? '0px' : '5px'
                        }}
                      ></div>
                    </div>
                  
                    {/* Destination text under compass center line - moved outside compass container */}
                    <div className="text-center mt-1">
                      <div className="text-xs text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                        {huntData?.assignedPass || 'Hangaren'}
                      </div>
                    </div>
                  </div>
                )}

              </>
            )}
          </div>
        </div>
        
        {/* Pull handle to hide overlay - 36px total space */}
        <div className="flex justify-center items-center" style={{ height: '36px' }}>
          <button
            onClick={() => setShowOverlay(false)}
            className="py-2 w-full flex justify-center"
          >
            <div className="w-8 h-0.5 bg-white/30 rounded-full"></div>
          </button>
        </div>
      </div>



      {/* Persistent Navigation Distance - Only visible when overlay is hidden and in navigation mode and not in Stör ej mode */}
      {(() => {
        const shouldShow = !showOverlay && navigationMode && !hasArrived && (huntbaseMode === 'none' || huntbaseMode === 'full');
        console.log('Navigation Distance visibility:', { showOverlay, navigationMode, hasArrived, huntbaseMode, shouldShow });
        return shouldShow;
      })() && (
        <div className="absolute top-4 left-4 z-20">
          <div 
            className="rounded-lg px-3 py-2 text-white"
            style={{ 
              fontFamily: 'Rockwell, serif',
              background: 'rgba(80, 62, 39, 0.9)',
              backdropFilter: 'blur(4px)',
              filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.4))'
            }}
          >
            <div className="text-xs text-white/80 text-center">
              Navigerar till:
            </div>
            <div className="flex items-baseline justify-center space-x-2">
              <div className="text-lg font-bold">
                {huntData?.assignedPass || 'Ditt pass'}
              </div>
              <div className="text-lg font-bold">
                {distanceToPass}m
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Circular Compass - Positioned at user's GPS location on screen */}
      {huntbaseMode === 'full' && userScreenPosition && (
        <div 
          className="fixed z-30 pointer-events-none"
          style={{
            left: `${userScreenPosition.x}px`,
            top: `${userScreenPosition.y}px`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="relative">
            {/* Compass Circle - Dynamically sized for accurate 200m radius at current zoom */}
            <div 
              className="relative bg-black/20 rounded-full border-2 border-white/40 pointer-events-none"
              style={{ 
                width: `${compassSize}px`, 
                height: `${compassSize}px`
              }}
            >
              {/* Range circles - 100m (50% of radius) and 200m (100% of radius) */}
              <div className="absolute inset-[25%] rounded-full border border-white/20 pointer-events-none"></div>
              <div className="absolute inset-1 rounded-full border border-white/20 pointer-events-none"></div>
              
              {/* Cardinal directions */}
              <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white text-sm font-bold pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>N</div>
              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-white text-sm font-bold pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>S</div>
              <div className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white text-sm font-bold pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>W</div>
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white text-sm font-bold pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>E</div>
              
              {/* User position at center */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
                <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-lg"></div>
                <div className="absolute -top-1 -left-1 w-5 h-5 bg-blue-500/30 rounded-full animate-pulse"></div>
              </div>
              
              {/* Phone orientation indicator - red line showing where phone is pointing */}
              <div 
                className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
                style={{
                  transform: `translate(-50%, -50%) rotate(${deviceHeading}deg)`
                }}
              >
                {/* Direction line - starts from center and goes to edge of circle */}
                <div className="w-0.5 bg-red-500 origin-bottom pointer-events-none" style={{ height: `${compassSize / 2}px`, marginTop: '4px' }}></div>
                {/* Arrow at end - positioned at tip of line */}
                <div className="absolute -top-1 -left-1 w-2 h-2 bg-red-500 transform rotate-45 pointer-events-none"></div>
              </div>
              
              {/* Distance rings labels */}
              <div className="absolute top-[25%] left-1/2 transform -translate-x-1/2 -translate-y-full text-white/60 text-xs pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>100m</div>
              <div className="absolute top-1 left-1/2 transform -translate-x-1/2 text-white/60 text-xs pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>200m</div>
            </div>
            

          </div>
        </div>
      )}

      {/* Wind Particle Animation - Temporarily disabled for debugging */}
      {false && huntStarted && userScreenPosition && (
        <div className="fixed inset-0 pointer-events-none z-[40]">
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

      {/* Hunter Label Tooltip */}
      {activeHunterLabel && (
        <div 
          className="fixed z-[300] pointer-events-none"
          style={{
            left: `${activeHunterLabel.position.x}px`,
            top: `${activeHunterLabel.position.y - 40}px`,
            transform: 'translate(-50%, 0)'
          }}
        >
          <div className="bg-black/80 text-white px-3 py-2 rounded-lg text-sm font-medium shadow-lg">
            {activeHunterLabel.text}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/80"></div>
          </div>
        </div>
      )}

      {/* Arrival Notification - When user has arrived and overlay is hidden and not in any Huntbase mode */}
      {(() => {
        const shouldShow = !showOverlay && hasArrived && huntbaseMode === 'none';
        console.log('Arrival Notification visibility:', { showOverlay, hasArrived, huntbaseMode, shouldShow });
        return shouldShow;
      })() && (
        <div className="absolute top-4 left-4 z-20">
          <div 
            className="rounded-lg px-3 py-2 text-white"
            style={{ 
              fontFamily: 'Rockwell, serif',
              background: 'rgba(34, 197, 94, 0.9)',
              backdropFilter: 'blur(4px)',
              filter: 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.4))'
            }}
          >
            <div className="flex items-center justify-center space-x-2">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"></path>
              </svg>
              <div className="text-sm font-bold">
                Du har anlänt!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Show Content Button - Only visible when overlay is hidden and not in full mode or Stör ej mode */}
      {(() => {
        const shouldShow = !showOverlay && huntbaseMode === 'none';
        console.log('Show Content Button visibility:', { showOverlay, huntbaseMode, shouldShow });
        return shouldShow;
      })() && (
        <div className="absolute top-4 right-4 z-20">
          <button
            onClick={() => setShowOverlay(true)}
            className="w-12 h-12 bg-white/80 rounded-full shadow-lg flex items-center justify-center backdrop-blur-sm hover:bg-white/90 transition-colors"
          >
            <ChevronDown className="w-6 h-6 text-black" />
          </button>
        </div>
      )}

      {/* Toggle Button - Top center for switching between modes - only show in minimal mode */}
      {huntbaseMode === 'minimal' && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[70]">
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Toggle button clicked, current mode:', huntbaseMode);
              toggleHuntbaseMode(); // Go to full mode
            }}
            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-full shadow-lg transition-colors duration-200 cursor-pointer relative"
            style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '14px',
              fontWeight: 'bold',
              paddingTop: '12px', // Move text down 4px (from default 8px to 12px)
              paddingBottom: '8px'
            }}
          >
            Visa aktivitet
          </button>
        </div>
      )}

      {/* Control Buttons - Lower Left */}
      <div className="absolute bottom-0 left-4 z-20 flex flex-col" style={{ gap: '35px', marginBottom: '120px' }}>
        {/* Online/Offline Status */}
        <div className="relative">
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            onClick={handleWifiClick}
            type="button"
          >
            {isOnline ? (
              <Wifi className="w-6 h-6 text-black" />
            ) : (
              <WifiOff className="w-6 h-6 text-black" />
            )}
          </button>
          
          {/* WiFi Status Label */}
          <div className={`absolute left-14 top-2 transform transition-all duration-300 ${
            showWifiLabel ? 'translate-x-0 opacity-100 visible' : '-translate-x-full opacity-0 invisible'
          }`}>
            <div className="bg-black/80 text-white px-3 py-1 rounded-lg text-sm whitespace-nowrap">
              {isOnline ? 'Online' : 'Off-line läge'}
              {huntbaseMode === 'minimal' && <span className="ml-2 text-gray-300">• Stör ej</span>}
              {huntbaseMode === 'full' && <span className="ml-2 text-green-300">• Live tracking</span>}
            </div>
          </div>
        </div>



        {/* Find My Location / Manual GPS Refresh */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
          onClick={() => findMyLocation(false)}
        >
          <Navigation className="w-6 h-6 text-black" />
        </button>
      </div>

      {/* Bottom Menu Bar - Made slightly bigger */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        {/* Logo */}
        <div className="flex items-center">
          <img 
            src={HuntbaseHorizontal}
            alt="Huntbase"
            className="h-10 w-auto"
          />
        </div>

        {/* Menu Toggle */}
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>
    </div>
  );
  } catch (error) {
    console.error('HuntNavigation render error:', error);
    return (
      <div className="fixed inset-0 bg-red-100 flex items-center justify-center">
        <div className="text-center text-red-800">
          <p className="text-lg font-bold">Error loading hunt navigation</p>
          <p className="text-sm">{error instanceof Error ? error.message : 'Unknown error'}</p>
        </div>
      </div>
    );
  }
}