import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronUp, ChevronDown, Wifi, WifiOff, MapPin, Navigation, MessageCircle, Eye, EyeOff, Map, Satellite, Users, User } from 'lucide-react';
import HuntbaseHorizontal from '@assets/Figma/Huntbase_liggande.svg';
import { MapContainer, TileLayer, Marker, Popup, Polygon, Polyline } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useParticipantTracking } from '../../hooks/use-participant-tracking';

interface HuntParticipant {
  id: number;
  name: string;
  email: string;
  role: 'Skytt' | 'Hundförare' | 'Drev';
  assignedStands?: any[];
}

interface HuntNavigationProps {
  huntId?: number;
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
  huntId = 25, // Default to active hunt for testing
  user,
  huntData,
  onMenuToggle,
  onNavigateToPass
}: HuntNavigationProps) {
  // DISABLED: Live participant tracking system - using MapboxHuntNavigation instead
  // const participantTracking = useParticipantTracking(huntId, user.firstName + user.lastName);

  // DISABLED: Fetch hunt participants (including Hundförare) - using MapboxHuntNavigation instead
  // const { data: participants = [] } = useQuery<HuntParticipant[]>({
  //   queryKey: [`/api/mobile-hunt/${huntId}/participants`],
  //   enabled: !!huntId
  // });

  // Mock data for legacy component fallback
  const participants: HuntParticipant[] = [];
  const participantTracking = {
    getParticipantLocation: () => null,
    isConnected: false,
    getConnectionInfo: () => ({ activeConnections: 0 })
  };

  // Get Hundförare from participants
  const hundForare = participants.filter(p => p.role === 'Hundförare');

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOverlay, setShowOverlay] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [showWifiLabel, setShowWifiLabel] = useState(false);
  const [isAnimated, setIsAnimated] = useState(true);
  const [navigationMode, setNavigationMode] = useState(false);
  const [distanceToPass, setDistanceToPass] = useState(0);
  const [previousDistance, setPreviousDistance] = useState(0);
  const [headingToPass, setHeadingToPass] = useState(0);
  const [hasArrived, setHasArrived] = useState(true); // Show as arrived for demo
  const [arrivalTime, setArrivalTime] = useState<Date | null>(new Date());
  const [mapType, setMapType] = useState<'leaflet' | 'mapbox'>('leaflet');
  const [huntStarted, setHuntStarted] = useState(false);
  const [huntOfficiallyStarted, setHuntOfficiallyStarted] = useState(false);
  const [showPassConfirmation, setShowPassConfirmation] = useState(true); // Show dialog immediately for demo
  const [passConfirmed, setPassConfirmed] = useState(false);
  const [showHuntbaseOptions, setShowHuntbaseOptions] = useState(false);
  const [dialogSlideOut, setDialogSlideOut] = useState(false);
  const [huntbaseMode, setHuntbaseMode] = useState<'none' | 'minimal' | 'full'>('none');
  const [lastGPSUpdate, setLastGPSUpdate] = useState<Date | null>(null);
  const [gpsUpdateInterval, setGpsUpdateInterval] = useState<NodeJS.Timeout | null>(null);
  const [huntStartBlink, setHuntStartBlink] = useState(0);
  const [showAnkomstMessage, setShowAnkomstMessage] = useState(false);


  const [deviceHeading, setDeviceHeading] = useState(0);
  const [lastHeadingUpdate, setLastHeadingUpdate] = useState(0);
  const [hundForareWarning, setHundForareWarning] = useState<{show: boolean; name: string} | null>(null);
  const [warningBlink, setWarningBlink] = useState(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number; y: number} | null>(null);
  const [currentZoom, setCurrentZoom] = useState(16);
  const [compassSize, setCompassSize] = useState(320);
  const [activeHunterLabel, setActiveHunterLabel] = useState<{id: string, text: string, position: {x: number, y: number}} | null>(null);
  const [hunterLabelTimeout, setHunterLabelTimeout] = useState<NodeJS.Timeout | null>(null);
  const [showHunterLabels, setShowHunterLabels] = useState(true);
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [mapViewType, setMapViewType] = useState<'street' | 'satellite'>('street');
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [compassEnabled, setCompassEnabled] = useState(false);

  const [windDirection, setWindDirection] = useState(45); // Wind direction in degrees (0 = North)
  const [windSpeed, setWindSpeed] = useState(3.2); // Wind speed in m/s
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [windParticles, setWindParticles] = useState<Array<{id: string, x: number, y: number, progress: number, direction: number}>>([]);
  const mapRef = useRef<L.Map | null>(null);
  const windAnimationRef = useRef<number | null>(null);

  // Fetch real weather data for wind information (throttled)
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
      setWeatherLoading(false);
    }
  }, [weatherLoading]);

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
        // Setting simulated location for development
        setUserLocation({
          lat: 59.290707, // Use Bergvik center coordinates
          lng: 18.388554
        });
      } else {
        // Start continuous location tracking for compass position updates
        const watchId = navigator.geolocation.watchPosition(
          (position) => {
            const newLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setUserLocation(newLocation);
          },
          (error) => console.error('Location tracking error:', error),
          { 
            enableHighAccuracy: true, 
            timeout: 10000, 
            maximumAge: 5000 
          }
        );
        
        // Store watchId for cleanup
        return () => {
          navigator.geolocation.clearWatch(watchId);
        };
      }
      
      // Auto-trigger Hundförare warning for demonstration after hunt starts
      setTimeout(() => {
        if (hundForare.length > 0 && huntStarted) {
          setHundForareWarning({ show: true, name: hundForare[0].name || 'Magnus Svensson' });
          setWarningBlink(3);
          
          // Hide warning after 5 seconds
          setTimeout(() => {
            setHundForareWarning(null);
          }, 5000);
        }
      }, 8000); // Trigger after hunt starts (which happens at 5 seconds)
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
        
        // Cross-platform compass calibration
        const isIOS = navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad');
        const isSafari = navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome');
        
        // Invert heading for correct needle direction (needle points where you're looking)
        let adjustedHeading = 360 - heading;
        
        // Ultra-aggressive smoothing to eliminate flickering
        const now = Date.now();
        if (now - lastHeadingUpdate > 500) { // Slower updates
          // Only update if change is significant (>5 degrees) to reduce jitter
          setDeviceHeading(prev => {
            const diff = Math.abs(adjustedHeading - prev);
            const normalizedDiff = Math.min(diff, 360 - diff); // Handle wrap-around
            if (normalizedDiff > 5) {
              setLastHeadingUpdate(now);
              return adjustedHeading;
            }
            return prev;
          });
        }
        
        // Enhanced cross-platform compass debugging
        const timestamp = new Date().toLocaleTimeString();
        const deviceInfo = {
          iOS: navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad'),
          Android: navigator.userAgent.includes('Android'),
          browser: navigator.userAgent.includes('Safari') ? 'Safari' : 
                  navigator.userAgent.includes('Chrome') ? 'Chrome' :
                  navigator.userAgent.includes('Firefox') ? 'Firefox' : 'Other'
        };
        
        console.log(`[COMPASS-${timestamp}] Device Orientation:`, {
          rawHeading: heading,
          adjustedHeading: 360 - heading,
          deviceInfo: deviceInfo,
          compassAccuracy: (event as any).webkitCompassAccuracy || 'N/A',
          magneticHeading: event.alpha,
          trueHeading: event.alpha, // Platform-specific calibration may be needed
          beta: event.beta, // Front-to-back tilt
          gamma: event.gamma, // Left-to-right tilt
          absolute: (event as any).absolute || false
        });
      }
    };

    // Auto-enable compass immediately for safety
    const setupDeviceOrientation = async () => {
      console.log('[COMPASS-SETUP] Auto-enabling compass for safety');
      
      if (typeof DeviceOrientationEvent !== 'undefined') {
        // Check if permission is needed (iOS 13+ Safari)
        if ('requestPermission' in DeviceOrientationEvent) {
          try {
            const permission = await (DeviceOrientationEvent as any).requestPermission();
            if (permission === 'granted') {
              window.addEventListener('deviceorientation', handleDeviceOrientation);
              setCompassEnabled(true);
              setCompassPermissionNeeded(false);
            } else {
              setCompassPermissionNeeded(true);
            }
          } catch (error) {
            // Fall back to showing permission button
            setCompassPermissionNeeded(true);
          }
        } else {
          // For all other devices (Android, desktop, older iOS)
          window.addEventListener('deviceorientation', handleDeviceOrientation);
          setCompassEnabled(true);
          console.log('[COMPASS-SETUP] Compass auto-enabled');
        }
      }
    };

    // Also try deviceorientationabsolute for better accuracy on some devices
    const handleDeviceOrientationAbsolute = (event: any) => {
      if (event.alpha !== null) {
        let heading = event.alpha;
        if (heading < 0) heading += 360;
        setDeviceHeading(heading); // Use direct heading for absolute
        console.log('Device orientation absolute:', heading);
      }
    };

    if ('ondeviceorientationabsolute' in window) {
      window.addEventListener('deviceorientationabsolute', handleDeviceOrientationAbsolute);
    }

    setupDeviceOrientation();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      window.removeEventListener('deviceorientationabsolute', handleDeviceOrientationAbsolute);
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

  // Function to handle compass permission request for iOS
  const requestCompassPermission = async () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && 'requestPermission' in DeviceOrientationEvent) {
      try {
        console.log('[COMPASS-MANUAL] Requesting iOS compass permission');
        const permissionState = await (DeviceOrientationEvent as any).requestPermission();
        console.log('[COMPASS-MANUAL] Permission result:', permissionState);
        
        if (permissionState === 'granted') {
          const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
            if (event.alpha !== null) {
              let heading = event.alpha;
              if (heading < 0) heading += 360;
              const isIOS = navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad');
              const isSafari = navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome');
              
              let adjustedHeading;
              if (isIOS && isSafari) {
                adjustedHeading = heading;
              } else {
                adjustedHeading = 360 - heading;
              }
              
              setDeviceHeading(adjustedHeading);
              
              const timestamp = new Date().toLocaleTimeString();
              console.log(`[COMPASS-MANUAL-${timestamp}] iOS compass working:`, {
                rawHeading: heading,
                adjustedHeading: adjustedHeading,
                compassEnabled: true
              });
            }
          };
          
          window.addEventListener('deviceorientation', handleDeviceOrientation);
          setCompassEnabled(true);
          setCompassPermissionNeeded(false);
          console.log('[COMPASS-MANUAL] iOS compass activated');
        } else {
          console.log('[COMPASS-MANUAL] iOS compass permission denied');
        }
      } catch (error) {
        console.error('[COMPASS-MANUAL] Error requesting compass permission:', error);
      }
    }
  };

  // Hundförare warning blinking effect
  useEffect(() => {
    if (warningBlink > 0) {
      const blinkInterval = setInterval(() => {
        // Toggle orange border
        document.body.classList.toggle('hundforare-warning-blink');
        
        setWarningBlink(prev => {
          if (prev <= 1) {
            clearInterval(blinkInterval);
            document.body.classList.remove('hundforare-warning-blink');
            return 0;
          }
          return prev - 1;
        });
      }, 500); // Blink every 500ms
      
      return () => {
        clearInterval(blinkInterval);
        document.body.classList.remove('hundforare-warning-blink');
      };
    }
  }, [warningBlink]);

  // Note: Removed all automatic zoom and centering behaviors per user request
  // Users will use "Find my location" button to center map when needed

  // Calculate compass size based on zoom level for accurate 200m representation
  const calculateCompassSize = (zoom: number) => {
    // Base size calculation: at zoom 16, 320px = 200m radius
    // Each zoom level change doubles/halves the scale
    const baseZoom = 16;
    const baseSize = 320;
    const zoomDiff = zoom - baseZoom;
    const calculatedSize = Math.round(baseSize * Math.pow(2, zoomDiff));
    
    // Enhanced compass accuracy debugging for iPhone testing
    const timestamp = new Date().toLocaleTimeString();
    console.log(`[COMPASS-ACCURACY-${timestamp}] 200m Radius Calculation:`, {
      currentZoom: zoom,
      baseZoom: baseZoom,
      zoomDifference: zoomDiff,
      basePixelSize: baseSize,
      calculatedPixelRadius: calculatedSize,
      expectedRealWorldRadius: '200m',
      scaleRatio: `1px = ${(200 / calculatedSize * 2).toFixed(2)}m`,
      compassAccuracyTest: calculatedSize === 320 ? 'PERFECT (at zoom 16)' : 'SCALED'
    });
    
    return calculatedSize;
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

  // Update hunter label position when map moves - use useCallback to handle dependencies
  const updateHunterLabelPosition = useCallback(() => {
    if (mapRef.current && activeHunterLabel && activeHunterLabel.coordinates) {
      const map = mapRef.current;
      const labelPoint = map.latLngToContainerPoint([
        activeHunterLabel.coordinates.lat, 
        activeHunterLabel.coordinates.lng
      ]);
      setActiveHunterLabel(prev => prev ? {
        ...prev,
        position: { x: labelPoint.x, y: labelPoint.y }
      } : null);
    }
  }, [activeHunterLabel]);

  // Handle map click to close labels - use useCallback to avoid stale closures
  const handleMapClick = useCallback(() => {
    if (activeHunterLabel) {
      setActiveHunterLabel(null);
      if (hunterLabelTimeout) {
        clearTimeout(hunterLabelTimeout);
        setHunterLabelTimeout(null);
      }
    }
  }, [activeHunterLabel, hunterLabelTimeout]);



  // Update screen position and fetch weather when user location changes
  useEffect(() => {
    if (mapRef.current && userLocation) {
      updateUserScreenPosition();
      
      // Weather data fetching disabled for debugging
      
      // Listen for map movements to update compass position
      const map = mapRef.current;
      const onMove = () => {
        updateUserScreenPosition();
        updateHunterLabelPosition();
      };
      
      // Update compass position when map moves or user location changes
      const onLocationUpdate = () => {
        updateUserScreenPosition();
      };
      
      map.on('move', onMove);
      map.on('zoom', onMove);
      map.on('moveend', onLocationUpdate);
      map.on('zoomend', onLocationUpdate);
      map.on('click', handleMapClick);
      
      return () => {
        map.off('move', onMove);
        map.off('zoom', onMove);
        map.off('moveend', onLocationUpdate);
        map.off('zoomend', onLocationUpdate);
        map.off('click', handleMapClick);
      };
    }
  }, [userLocation, updateHunterLabelPosition, handleMapClick]);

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

  const findMyLocation = (isInitial = false) => {
    if (navigator.geolocation) {
      // Enhanced cross-platform GPS settings
      const isPowerSave = huntbaseMode === 'minimal';
      const isHighFrequency = huntbaseMode === 'full';
      const isIOS = navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad');
      
      const options = {
        enableHighAccuracy: true, // Always use high accuracy for hunting safety
        timeout: isIOS ? 30000 : (isPowerSave ? 20000 : (isHighFrequency ? 8000 : 10000)),
        maximumAge: isIOS ? 5000 : (isPowerSave ? 60000 : (isHighFrequency ? 0 : 10000))
      };

      console.log(`[GPS-REQUEST] Starting location request with options:`, {
        device: isIOS ? 'iOS' : 'Other',
        options: options,
        huntbaseMode: huntbaseMode,
        isInitial: isInitial
      });

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(newLocation);
          setLastGPSUpdate(new Date());

          // Enhanced cross-platform GPS debugging
          const timestamp = new Date().toLocaleTimeString();
          const deviceInfo = {
            iOS: navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad'),
            Android: navigator.userAgent.includes('Android'),
            Safari: navigator.userAgent.includes('Safari') && !navigator.userAgent.includes('Chrome'),
            Chrome: navigator.userAgent.includes('Chrome'),
            Firefox: navigator.userAgent.includes('Firefox'),
            Edge: navigator.userAgent.includes('Edge')
          };
          
          console.log(`[GPS-${timestamp}] Position Update:`, {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: `${position.coords.accuracy}m`,
            heading: position.coords.heading || 'N/A',
            speed: position.coords.speed ? `${position.coords.speed}m/s` : 'N/A',
            altitude: position.coords.altitude ? `${position.coords.altitude}m` : 'N/A',
            deviceInfo: deviceInfo,
            huntbaseMode: huntbaseMode,
            isInitial: isInitial,
            timestamp: position.timestamp
          });

          // Send live location update to other participants with auth check
          try {
            participantTracking.sendLocationUpdate(
              position.coords.latitude,
              position.coords.longitude,
              position.coords.accuracy
            );
          } catch (error) {
            console.log(`[MULTIUSER-ERROR-${timestamp}] Failed to send location:`, error);
          }

          // Log participant tracking status for multi-user testing
          console.log(`[MULTIUSER-${timestamp}] Sent location to ${participantTracking.connectedParticipants?.length || 0} participants:`, {
            huntId: huntId,
            userId: user.firstName + user.lastName,
            activeConnections: participantTracking.connectedParticipants,
            sentData: { lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy }
          });
          
          // Check for Hundförare proximity using live GPS positions
          if (hundForare.length > 0) {
            hundForare.forEach((hundforare, index) => {
              // Get real-time location for this Hundförare
              const liveLocation = participantTracking.getParticipantLocation(hundforare.name);
              let hundforarePosition;
              
              if (liveLocation) {
                // Use live GPS data from participant tracking
                hundforarePosition = { 
                  lat: liveLocation.latitude, 
                  lng: liveLocation.longitude 
                };
              } else if (hundforare.name.includes('Magnus')) {
                // Fallback: For Magnus, use test position near user for demonstration
                const offsetLat = 0.0005; // 60m north
                const offsetLng = 0.0005; // 60m east  
                hundforarePosition = { 
                  lat: newLocation.lat + offsetLat, 
                  lng: newLocation.lng + offsetLng 
                };
              } else {
                // Fallback: Use assigned stand position
                const assignedStand = huntData.huntingStands?.find(stand => 
                  hundforare.assignedStands && hundforare.assignedStands.includes(stand.name)
                );
                
                if (!assignedStand) return; // Skip if no position available
                hundforarePosition = { lat: assignedStand.latitude, lng: assignedStand.longitude };
              }
              
              const distanceToHundForare = calculateDistance(
                newLocation.lat, 
                newLocation.lng, 
                hundforarePosition.lat, 
                hundforarePosition.lng
              );
              
              // Log Hundförare proximity for testing
              console.log(`[SAFETY-${timestamp}] Hundförare ${hundforare.name} distance: ${distanceToHundForare.toFixed(1)}m`, {
                hundforareName: hundforare.name,
                distance: distanceToHundForare,
                userPosition: newLocation,
                hundforarePosition: hundforarePosition,
                huntStarted: huntStarted,
                warningTriggered: distanceToHundForare <= 100
              });

              if (distanceToHundForare <= 100 && !hundForareWarning?.show && huntStarted) {
                // Trigger Hundförare proximity warning only during active hunt
                const firstName = hundforare.name.split(' ')[0]; // Extract first name
                setHundForareWarning({ show: true, name: firstName });
                setWarningBlink(3); // Blink orange border 3 times
                
                console.log(`[SAFETY-ALERT-${timestamp}] Proximity warning triggered for ${firstName} at ${distanceToHundForare.toFixed(1)}m`);
                
                // Hide warning after 5 seconds
                setTimeout(() => {
                  setHundForareWarning(null);
                }, 5000);
              }
            });
          }
          
          // Only center map when user explicitly clicks "Find My Location" button
          if (mapRef.current && !isInitial) {
            // Manual "Find My Location" button - center on user
            mapRef.current.setView([newLocation.lat, newLocation.lng], 16);
          }
        },
        (error) => {
          const timestamp = new Date().toLocaleTimeString();
          console.error(`[GPS-ERROR-${timestamp}] Location error:`, {
            code: error.code,
            message: error.message,
            timeout: error.code === 3,
            permissionDenied: error.code === 1,
            positionUnavailable: error.code === 2,
            deviceInfo: {
              iOS: navigator.userAgent.includes('iPhone') || navigator.userAgent.includes('iPad'),
              Android: navigator.userAgent.includes('Android'),
              browser: navigator.userAgent.includes('Safari') ? 'Safari' : 
                      navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Other'
            }
          });

          // Try backup location service for iOS
          if (navigator.userAgent.includes('iPhone') && error.code === 3) {
            console.log('[GPS-FALLBACK] Trying iOS backup location with lower accuracy');
            navigator.geolocation.getCurrentPosition(
              (position) => {
                const newLocation = {
                  lat: position.coords.latitude,
                  lng: position.coords.longitude
                };
                setUserLocation(newLocation);
                setLastGPSUpdate(new Date());
                console.log('[GPS-FALLBACK] iOS backup location successful:', newLocation);
              },
              () => {
                console.log('[GPS-FALLBACK] iOS backup also failed, using test location');
                const fallbackLocation = { lat: 59.290707, lng: 18.388554 };
                setUserLocation(fallbackLocation);
                setLastGPSUpdate(new Date());
              },
              { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
            );
          } else {
            // Use test location for development
            const fallbackLocation = { lat: 59.290707, lng: 18.388554 };
            setUserLocation(fallbackLocation);
            setLastGPSUpdate(new Date());
          }
          
          // Only center map when user explicitly clicks "Find My Location" button
          if (mapRef.current && !isInitial) {
            mapRef.current.setView([userLocation?.lat || 59.290707, userLocation?.lng || 18.388554], 16);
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
        // Manual location centering (desktop fallback)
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
    // GPS tracking started
  };

  const handlePassConfirmation = (confirmed: boolean) => {
    // Start slide out animation
    setDialogSlideOut(true);
    
    // After animation completes, handle the confirmation
    setTimeout(() => {
      if (confirmed) {
        setPassConfirmed(true);
        setShowPassConfirmation(false);
        setDialogSlideOut(false);
        
        // Show "Anmäler ankomst..." briefly after pass confirmation
        setShowAnkomstMessage(true);
        
        // After 2 seconds, show "Jakten startar inom kort"
        setTimeout(() => {
          setShowAnkomstMessage(false);
          setHuntStarted(true);
          // Hunt leader notified, hunt starting soon
          
          // Show Huntbase options after another delay
          setTimeout(() => {
            setShowHuntbaseOptions(true);
            // Showing Huntbase usage options
          }, 3000);
          
          // Start hunt officially after 5 seconds and trigger text blinking
          setTimeout(() => {
            setHuntOfficiallyStarted(true);
            
            // Start blinking animation - 5 blinks
            setHuntStartBlink(1);
            
            // Blink pattern: on->off->on->off->on->off->on->off->on->off (5 blinks total)
            setTimeout(() => setHuntStartBlink(2), 400);  // Off after 0.4s
            setTimeout(() => setHuntStartBlink(3), 800);  // On after 0.8s
            setTimeout(() => setHuntStartBlink(4), 1200); // Off after 1.2s
            setTimeout(() => setHuntStartBlink(5), 1600); // On after 1.6s
            setTimeout(() => setHuntStartBlink(6), 2000); // Off after 2.0s
            setTimeout(() => setHuntStartBlink(7), 2400); // On after 2.4s
            setTimeout(() => setHuntStartBlink(8), 2800); // Off after 2.8s
            setTimeout(() => setHuntStartBlink(9), 3200); // On after 3.2s
            setTimeout(() => setHuntStartBlink(10), 3600); // Off after 3.6s
            setTimeout(() => setHuntStartBlink(0), 4000); // End after 4.0s
          }, 5000);
        }, 2000);
      } else {
        // User said "No" - reset arrival status and hide confirmation
        setHasArrived(false);
        setShowPassConfirmation(false);
        setPassConfirmed(false);
        setShowAnkomstMessage(false);
        setDialogSlideOut(false);
      }
    }, 300); // Wait for slide animation to complete
  };

  const handleHuntbaseChoice = (mode: 'minimal' | 'full') => {
    setHuntbaseMode(mode);
    setShowHuntbaseOptions(false);
    
    // Hide overlay when selecting any mode
    setShowOverlay(false);
    
    // Now implement mode-specific functionality based on user's choice
    if (mode === 'minimal') {
      // "Stör ej" mode - minimal functionality, reduce distractions
      // Start minimal GPS tracking (less frequent updates)
      startGPSTracking();
    } else if (mode === 'full') {
      // "Visa aktivitet" mode - full functionality with all features
      // Start enhanced GPS tracking for live tracking
      startGPSTracking();
      // Simulate hunt start after user chooses full mode
      setTimeout(() => {
        setHuntStarted(true);
        setTimeout(() => {
          setHuntOfficiallyStarted(true);
        }, 3000);
      }, 2000);
    }
  };

  // No toggle functionality - mode choices are permanent from initial selection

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
    if (!userLocation || !huntData?.huntingStands) {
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
      console.log('User detected near assigned pass - showing confirmation dialog');
      setHasArrived(true);
      setArrivalTime(new Date());
      // Show pass confirmation dialog for security
      setShowPassConfirmation(true);
    } else if (roundedDistance > 20 && hasArrived) {
      // Reset if user moves away significantly
      // User has moved away from pass
      setHasArrived(false);
      setArrivalTime(null);
      setHuntStarted(false);
      setShowHuntbaseOptions(false);
    }
    
    // Animate to navigation mode with full slide effect
    // Activating navigation mode
    
    // First slide out the current content completely
    setIsAnimated(false);
    
    // After slide out animation completes, switch to navigation mode
    setTimeout(() => {
      setNavigationMode(true);
      
      // Small delay to ensure DOM updates, then slide in
      requestAnimationFrame(() => {
        setTimeout(() => {
          setIsAnimated(true);
          // Navigation mode activated with full slide effect
        }, 50);
      });
    }, 550);
  };

  const handleWifiClick = () => {
    setShowWifiLabel(true);
    setTimeout(() => {
      setShowWifiLabel(false);
    }, 2000);
  };

  const handleSwipeUp = () => {
    setShowOverlay(false);
  };

  return (
    <div className={`fixed inset-0 bg-white overflow-hidden ${warningBlink > 0 ? 'orange-frame-blink' : ''}`}>

      {/* Persistent Connection Status - Always visible in top-right corner */}
      <div className="connection-status-persistent">
        <div className="bg-black text-white px-2 py-1 rounded text-xs border border-green-500" style={{ backgroundColor: 'rgba(0, 0, 0, 0.9)' }}>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span style={{ color: 'white', fontWeight: 'bold' }}>HTTP Polling</span>
          </div>
        </div>
      </div>

      {/* Backup Connection Status - Additional safeguard for mobile */}
      <div style={{ 
        position: 'fixed', 
        top: '8px', 
        right: '8px', 
        zIndex: 1000000,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '10px',
        border: '1px solid #22c55e',
        pointerEvents: 'none',
        display: 'block',
        visibility: 'visible',
        opacity: 1
      }}>
        <span style={{ color: '#22c55e' }}>●</span> HTTP Polling
      </div>

      {/* Dimming overlay for "Stör ej" mode - excludes nav bar but dims behind toggle button */}
      {huntbaseMode === 'minimal' && (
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
      )}
      
      {/* Map Type Toggle Buttons */}
      <div className="absolute top-2 left-2 z-30 flex gap-2">
        <button 
          onClick={() => setMapType('leaflet')}
          className={`px-3 py-1 text-xs rounded font-bold transition-colors ${
            mapType === 'leaflet' ? 'bg-green-600 text-white' : 'bg-white/80 text-black'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Standard
        </button>
        <button 
          onClick={() => setMapType('mapbox')}
          className={`px-3 py-1 text-xs rounded font-bold transition-colors ${
            mapType === 'mapbox' ? 'bg-green-600 text-white' : 'bg-white/80 text-black'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Kompass
        </button>
      </div>

      {/* Real Map Background - Choose between Leaflet and Mapbox */}
      <div className="absolute inset-0 z-0">
        {mapType === 'leaflet' ? (
          huntData?.location?.latitude && huntData?.location?.longitude ? (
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
                url={mapViewType === 'satellite' 
                  ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                }
                attribution={mapViewType === 'satellite'
                  ? '&copy; <a href="https://www.esri.com/">Esri</a>'
                  : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }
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

              {/* Hundförare markers from hunt invitation data */}
              {hundForare.map((hundforare, index) => {
                // Get real-time location for this Hundförare
                const liveLocation = participantTracking.getParticipantLocation(hundforare.name);
                let position;
                
                if (liveLocation) {
                  // Use live GPS data from participant tracking
                  position = { 
                    lat: liveLocation.latitude, 
                    lng: liveLocation.longitude 
                  };
                } else if (hundforare.name.includes('Magnus') && userLocation) {
                  // Fallback: For Magnus, place him within compass range for demonstration
                  const offsetLat = 0.0005; // approximately 60m north
                  const offsetLng = 0.0005; // approximately 60m east
                  position = { 
                    lat: userLocation.lat + offsetLat, 
                    lng: userLocation.lng + offsetLng 
                  };
                } else {
                  // Fallback: Use actual assigned hunting stand positions for other Hundförare
                  const assignedStand = huntData.huntingStands?.find(stand => 
                    hundforare.assignedStands && hundforare.assignedStands.includes(stand.name)
                  );
                  
                  if (!assignedStand) return null;
                  position = { lat: assignedStand.latitude, lng: assignedStand.longitude };
                }
                
                return (
                  <Marker
                    key={`hundforare-${hundforare.id}`}
                    position={[position.lat, position.lng]}
                    icon={L.divIcon({
                      className: 'hundforare-marker-with-label',
                      html: `
                        <div style="
                          display: flex;
                          flex-direction: column;
                          align-items: center;
                          pointer-events: auto;
                          z-index: 50 !important;
                          position: relative;
                          cursor: pointer;
                        ">
                          <!-- Hundförare marker circle -->
                          <div style="
                            background: red; 
                            color: white; 
                            width: 24px; 
                            height: 24px; 
                            border-radius: 50%; 
                            display: flex; 
                            align-items: center; 
                            justify-content: center; 
                            font-weight: bold; 
                            border: 2px solid white; 
                            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                            font-size: 12px;
                            padding-top: 1px;
                          ">H</div>
                          
                          <!-- Hundförare label - ALWAYS VISIBLE for safety -->
                          <div style="
                            color: white;
                            padding: 4px 8px;
                            font-size: 11px;
                            font-weight: normal;
                            margin-top: 4px;
                            font-family: 'Rockwell', serif;
                            line-height: 1.2;
                            text-align: center;
                            white-space: nowrap;
                            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
                            min-width: 80px;
                            display: block !important;
                          ">
                            <div>${hundforare.name.split(' ')[0]}</div>
                          </div>
                        </div>
                      `,
                      iconSize: [90, 60],
                      iconAnchor: [45, 30]
                    })}
                  >
                    <Popup>Hundförare: {hundforare.name}</Popup>
                  </Marker>
                );
              })}

              {/* Navigation line disabled for circular compass mode */}

              {/* Show all hunting stands at all times for safety and coordination */}
              {huntData.huntingStands?.map((stand) => {
                const isUserStand = stand.name === huntData.assignedPass;
                const isUserArrived = isUserStand && hasArrived;
                
                // Find if there's a participant assigned to this stand
                const assignedParticipant = participants.find(p => 
                  p.assignedStands && p.assignedStands.some((s: any) => s.standName === stand.name)
                );
                
                const hunterName = isUserStand ? 'Du' : (assignedParticipant?.name || 'Erik Johansson');
                
                // Skip user's own marker to prevent compass blocking
                if (isUserStand) return null;
                
                // Check if we have live location for this participant
                let markerPosition = [stand.latitude, stand.longitude];
                if (assignedParticipant) {
                  const liveLocation = participantTracking.getParticipantLocation(assignedParticipant.name);
                  if (liveLocation) {
                    markerPosition = [liveLocation.latitude, liveLocation.longitude];
                  }
                }
                
                // Determine pass text based on arrival status
                const passText = stand.name; // Other hunters always show their assigned pass
                
                return (
                  <Marker
                    key={stand.id}
                    position={markerPosition}
                    icon={L.divIcon({
                      className: 'hunting-stand-marker-with-label',
                      html: `
                        <div style="
                          display: flex;
                          flex-direction: column;
                          align-items: center;
                          pointer-events: auto;
                          z-index: 10000 !important;
                          cursor: pointer;
                        ">
                          <!-- Hunter marker circle -->
                          <div style="
                            background-color: #000000; 
                            width: 24px; 
                            height: 24px; 
                            border-radius: 50%; 
                            border: 2px solid white; 
                            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            position: relative;
                            margin-bottom: 2px;
                          ">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="white" style="pointer-events: none;">
                              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                            </svg>
                          </div>
                          
                          <!-- Toggleable label with arrival-aware text -->
                          <div style="
                            background: rgba(0, 0, 0, 0.85);
                            color: white;
                            padding: 4px 8px;
                            border-radius: 6px;
                            border: 1px solid white;
                            font-family: 'Rockwell', serif;
                            font-size: 11px;
                            font-weight: bold;
                            line-height: 1.2;
                            text-align: center;
                            white-space: nowrap;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                            min-width: 80px;
                            display: ${showHunterLabels ? 'block' : 'none'};
                          ">
                            <div>${hunterName}</div>
                            <div style="font-size: 10px; opacity: 0.9;">${passText}</div>
                          </div>
                        </div>
                      `,
                      iconSize: [90, 60], // Slightly wider to accommodate "Påväg till:" text
                      iconAnchor: [45, 30]
                    })}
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
          )
        ) : (
          /* Compass mode not available in legacy component */
          <div className="flex items-center justify-center h-full bg-gray-800">
            <div className="text-center text-white">
              <Navigation className="w-16 h-16 mx-auto mb-2" />
              <p className="text-lg font-medium">Kompassläge</p>
              <p className="text-sm opacity-75">Använd den nya mappkomponenten</p>
            </div>
          </div>
        )}
      </div>

      {/* Hundförare Proximity Warning - Subtle top message bar */}
      {hundForareWarning?.show && (
        <div className="fixed top-0 left-0 right-0 z-[99999] bg-red-600/90 text-white px-4 py-2 text-center">
          <div 
            className="text-sm font-bold"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            ⚠️ Hundförare i närheten: {hundForareWarning.name.split(' ')[0]}
          </div>
        </div>
      )}

      {/* Fold-down Overlay from Top - Full Width */}
      <div 
        className={`absolute top-0 left-0 right-0 z-[90] transition-all duration-500 ease-in-out pointer-events-none ${
          showOverlay && isAnimated ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        }`}
        style={{
          background: 'rgba(100, 82, 59, 0.85)',
          backdropFilter: 'blur(4px)',
          pointerEvents: showOverlay && isAnimated ? 'auto' : 'none'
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
                          setHasArrived(true);
                          setArrivalTime(new Date());
                          // Wait for user's mode choice - don't start hunt or show options automatically
                        }}
                        className="bg-red-500 hover:bg-red-600 text-white text-xs px-2 py-1 rounded"
                        style={{ fontFamily: 'Rockwell, serif' }}
                      >
                        Anlänt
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
                      <div className="flex items-center text-lg text-white/80 mt-1" style={{ fontFamily: 'Rockwell, serif' }}>
                        <MessageCircle className="w-5 h-5 mr-2" style={{ transform: 'translateY(-2px)' }} />
                        <span className={huntOfficiallyStarted && huntStartBlink > 0 && huntStartBlink % 2 === 0 ? 'opacity-30' : 'opacity-100'}>
                          {huntOfficiallyStarted ? 'Jakten har startat' : 
                           huntStarted ? 'Jakten startar inom kort' : 
                           showAnkomstMessage ? 'Anmäler ankomst...' :
                           passConfirmed ? 'Du har anlänt!' : 
                           'Inväntar bekräftelse'}
                        </span>
                      </div>
                      {/* Show pass confirmation dialog first for security */}
                      {showPassConfirmation && (
                        <div className={`transition-all duration-300 ease-in-out ${
                          dialogSlideOut ? 'transform translate-x-full opacity-0' : 'transform translate-x-0 opacity-100'
                        }`}>
                          <div className="text-center mt-2">
                            <div className="text-lg text-white font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
                              Är du framme vid ditt pass?
                            </div>
                          </div>
                          {/* Pass confirmation buttons */}
                          <div className="flex space-x-3 mt-3">
                            <button
                              onClick={() => handlePassConfirmation(true)}
                              className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200"
                              style={{ 
                                fontFamily: 'Rockwell, serif',
                                paddingTop: '15px',
                                paddingBottom: '12px',
                                height: '48px',
                                fontSize: '18px'
                              }}
                            >
                              Ja
                            </button>
                            
                            <button
                              onClick={() => handlePassConfirmation(false)}
                              className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-200"
                              style={{ 
                                fontFamily: 'Rockwell, serif',
                                paddingTop: '15px',
                                paddingBottom: '12px',
                                height: '48px',
                                fontSize: '18px'
                              }}
                            >
                              Nej
                            </button>
                          </div>
                        </div>
                      )}
                      
                      {/* Show Huntbase question only after pass confirmation, but only if no mode chosen */}
                      {!showPassConfirmation && passConfirmed && huntbaseMode === 'none' && (
                        <div className="transition-all duration-300 ease-in-out transform translate-x-0 opacity-100 animate-in slide-in-from-right">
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
                        </div>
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
      {!showOverlay && navigationMode && !hasArrived && (huntbaseMode === 'none' || huntbaseMode === 'full') && (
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
          className="fixed z-[5] pointer-events-none"
          style={{
            left: `${userScreenPosition.x}px`,
            top: `${userScreenPosition.y}px`,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none' // Force no pointer events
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
              
              {/* Distance markers positioned on compass circles */}
              <div className="absolute top-[25%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/40 text-xs pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>100m</div>
              <div className="absolute top-1 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/40 text-xs pointer-events-none" style={{ fontFamily: 'Rockwell, serif' }}>200m</div>
              
              {/* Cardinal directions - fixed to true compass heading, above needle */}
              <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white text-sm font-bold pointer-events-none z-[15]" style={{ fontFamily: 'Rockwell, serif', textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>N</div>
              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 text-white text-sm font-bold pointer-events-none z-[15]" style={{ fontFamily: 'Rockwell, serif', textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>S</div>
              <div className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white text-sm font-bold pointer-events-none z-[15]" style={{ fontFamily: 'Rockwell, serif', textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>W</div>
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white text-sm font-bold pointer-events-none z-[15]" style={{ fontFamily: 'Rockwell, serif', textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>E</div>
              
              {/* User position at center */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
                <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-lg"></div>
                <div className="absolute -top-1 -left-1 w-5 h-5 bg-blue-500/30 rounded-full animate-pulse"></div>
              </div>
              
              {/* Safety-critical direction needle - points exactly where user is facing */}
              <div 
                className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[5] pointer-events-none"
                style={{
                  transform: `translate(-50%, -50%) rotate(${deviceHeading}deg)`,
                  transition: 'transform 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)' // Slower, smoother transition
                }}
              >
                {/* Professional compass needle - single polygon, wider at shooting end */}
                <svg 
                  width="18" 
                  height={`${compassSize / 2}`} 
                  viewBox={`0 0 18 ${compassSize / 2}`}
                  className="pointer-events-none"
                  style={{
                    position: 'absolute',
                    top: '0px',
                    left: '-9px',
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                  }}
                >
                  {/* Single unified needle - narrow at center, wider safety zone at end */}
                  <path
                    d={`M 9,0 
                        L 6,${compassSize / 2 - 50} 
                        L 4,${compassSize / 2 - 25}
                        L 6,${compassSize / 2 - 8}
                        L 12,${compassSize / 2 - 8}
                        L 14,${compassSize / 2 - 25}
                        L 12,${compassSize / 2 - 50}
                        Z`}
                    fill="rgba(239, 68, 68, 0.65)"
                    stroke="rgba(220, 38, 38, 0.8)"
                    strokeWidth="1"
                  />
                </svg>
              </div>
              

              

            </div>
            

          </div>
        </div>
      )}

      {/* Wind Particle Animation - Re-enabled now that Hundförare markers are visible */}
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

      {/* Arrival Notification - When user has arrived and overlay is hidden and not in any Huntbase mode */}
      {!showOverlay && hasArrived && huntbaseMode === 'none' && (
        <div className="absolute top-4 left-4 z-[5]">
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
      {!showOverlay && huntbaseMode === 'none' && (
        <div className="absolute top-4 right-4 z-[5]">
          <button
            onClick={() => setShowOverlay(true)}
            className="w-12 h-12 bg-white/80 rounded-full shadow-lg flex items-center justify-center backdrop-blur-sm hover:bg-white/90 transition-colors"
          >
            <ChevronDown className="w-6 h-6 text-black" />
          </button>
        </div>
      )}



      {/* Control Buttons - Lower Left */}
      <div className="absolute bottom-0 left-4 z-20 flex flex-col" style={{ gap: '35px', marginBottom: '120px' }}>
        {/* WiFi Button - Only show when offline */}
        {!isOnline && (
          <div className="relative">
            <button
              className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
              onClick={handleWifiClick}
              type="button"
            >
              <div className="relative">
                <Wifi className="w-6 h-6 text-black" />
                {/* Cross/X overlay for offline indication */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-7 h-0.5 bg-red-500 rotate-45 absolute"></div>
                  <div className="w-7 h-0.5 bg-red-500 -rotate-45 absolute"></div>
                </div>
              </div>
            </button>
          
            {/* WiFi Status Label */}
            <div className={`absolute left-14 top-2 transform transition-all duration-300 ${
              showWifiLabel ? 'translate-x-0 opacity-100 visible' : '-translate-x-full opacity-0 invisible'
            }`}>
              <div className="bg-black/80 text-white px-3 py-1 rounded-lg text-sm whitespace-nowrap">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span>HTTP Polling Mode</span>
                  {huntbaseMode === 'minimal' && <span className="ml-2 text-gray-300">• Stör ej</span>}
                  {huntbaseMode === 'full' && <span className="ml-2 text-green-300">• Live tracking</span>}
                </div>
              </div>
            </div>
          </div>
        )}



        {/* View Options */}
        <div className="relative">
          {/* Eye Button */}
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors relative z-20"
            onClick={() => setShowViewOptions(prev => !prev)}
            title="Vyalternativ"
          >
            <Eye className="w-6 h-6 text-black" />
          </button>
          
          {/* Horizontal Options Bar - Animated stripe extending from eye button center */}
          <div 
            className={`absolute flex items-center gap-3 bg-white rounded-r-lg shadow-lg transition-all duration-300 ease-out overflow-hidden ${
              showViewOptions 
                ? 'opacity-100 max-w-none w-auto pl-8 pr-4 py-3' 
                : 'opacity-0 max-w-0 w-0 p-0'
            }`}
            style={{
              transformOrigin: 'left center',
              height: '48px', // Match the eye button height
              left: '24px', // Start from the center of the eye button (48px / 2)
              top: '0px',
              zIndex: 10 // Ensure it appears above other elements but below the eye button
            }}
          >
            {/* Labels Toggle - Increased to 44px for better touch target */}
            <button
              className="w-11 h-11 rounded-lg flex items-center justify-center transition-colors bg-gray-300 hover:bg-gray-400"
              onClick={() => setShowHunterLabels(prev => !prev)}
              title={showHunterLabels ? 'Dölj jägarnamn' : 'Visa jägarnamn'}
            >
              {showHunterLabels ? (
                <Users className="w-5 h-5 text-black" />
              ) : (
                <User className="w-5 h-5 text-black" />
              )}
            </button>
            
            {/* Map View Toggle - Increased to 44px for better touch target */}
            <button
              className="w-11 h-11 rounded-lg flex items-center justify-center transition-colors bg-gray-300 hover:bg-gray-400"
              onClick={() => setMapViewType(prev => prev === 'street' ? 'satellite' : 'street')}
              title={mapViewType === 'satellite' ? 'Växla till gatuvy' : 'Växla till satellitvy'}
            >
              {mapViewType === 'satellite' ? (
                <Satellite className="w-5 h-5 text-black" />
              ) : (
                <Map className="w-5 h-5 text-black" />
              )}
            </button>
          </div>
        </div>

        {/* Compass Permission Button for iOS - Only show when needed */}
        {compassPermissionNeeded && (
          <button
            onClick={requestCompassPermission}
            className="w-12 h-12 bg-orange-500 rounded-full shadow-lg flex items-center justify-center hover:bg-orange-600 transition-colors text-white"
            title="Aktivera kompass för iOS"
          >
            <Navigation className="w-6 h-6" />
          </button>
        )}

        {/* Find My Location - Single button */}
        {!compassPermissionNeeded && (
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            onClick={() => findMyLocation(false)}
            title="Hitta min position"
          >
            <MapPin className="w-6 h-6 text-black" />
          </button>
        )}
      </div>

      {/* Screen dimming will be implemented when Stör ej menu option is added */}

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

}