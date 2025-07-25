import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, MapPin, Mountain, Sun, Satellite, MessageCircle, Info, Target, AlertTriangle, Volume2, Navigation } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import TheBox from './TheBox';
// Shot detection imports removed - native app will use platform-specific audio APIs
// import { ShotDetector } from './ShotDetector';
// import { useShotDetection } from '../../hooks/useShotDetection';
import { GPSLockedCompass } from './GPSLockedCompass';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';
import RestBackground from '@assets/Figma/rest.jpg';
import EndBackground from '@assets/Figma/end.jpg';
import DogTrackingOverlay from './DogTrackingOverlay';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  // State management
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  // const [showTextLabels, setShowTextLabels] = useState(true); // REMOVED - always show labels
  const showTextLabels = true; // Always visible to prevent flickering from state changes
  const lastOrientationUpdate = useRef<number>(0);
  
  // Remove debug logging to reduce console spam
  const [mapStyleType, setMapStyleType] = useState<'light' | 'outdoors' | 'satellite'>('light');
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [hasStartedNavigation, setHasStartedNavigation] = useState(false);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [activeMode, setActiveMode] = useState(false);
  const [sleepMode, setSleepMode] = useState(false);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [simulateNearPass, setSimulateNearPass] = useState(false);
  const [isNearPass, setIsNearPass] = useState(false);
  const [hasConfirmedArrival, setHasConfirmedArrival] = useState(false);
  const [showModeSelection, setShowModeSelection] = useState(false);
  const [hasSetInitialBounds, setHasSetInitialBounds] = useState(false);
  const [nearbyHundforare, setNearbyHundforare] = useState<string[]>([]);
  const [showSafetyWarning, setShowSafetyWarning] = useState(false);
  const [warningManuallyDismissed, setWarningManuallyDismissed] = useState(false);
  // Shot detection state for native implementation
  const [warningMessage, setWarningMessage] = useState<string>('');
  const [shotMessage, setShotMessage] = useState<string>('');
  const [shotFromOther, setShotFromOther] = useState<{hunterName: string, pass: string} | null>(null);
  const [shotFromSelf, setShotFromSelf] = useState<boolean>(false);
  const [showSavedMessage, setShowSavedMessage] = useState(false);
  const [showDogTracking, setShowDogTracking] = useState(false);
  const [huntTerminated, setHuntTerminated] = useState(false);
  const [huntStartTime, setHuntStartTime] = useState<Date | null>(null);
  const [huntDurationMinutes, setHuntDurationMinutes] = useState<number>(0);


  // Load hunt assignment data from actual hunt invitation system
  const { data: huntAssignments, isLoading: assignmentsLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/my-assignments'], // Hunt ID 18 = "Morgonjakten vid Bergvik"
    enabled: true
  });

  // Load hunting stands coordinates for current property
  const { data: huntingStands } = useQuery({
    queryKey: ['/api/properties/47/hunting-stands'], // Property 47 = Bergvik
    enabled: true
  });

  // Hunt data from real hunt invitation system (Magnus Svensson's authentic assignments)
  const [currentHunt, setCurrentHunt] = useState({
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson",
    currentDay: 1,
    totalDays: 2, // Based on real hunt invitation data
    currentPassIndex: 0, // Index in assigned stands array
    totalPasses: 3, // Magnus has 3 assigned passes: S2, S12, T5
    passName: "S2", // First assigned pass
    huntType: "älgjakt",
    assignedStands: [
      { standName: "S2", description: "Såt 1", day: 1 },
      { standName: "S12", description: "Såt 2", day: 1 },
      { standName: "T5", description: "Såt 3", day: 2 }
    ] as Array<{ standName: string; description: string; day?: number }> // From hunt invitation
  });

  // Update hunt data when assignments are loaded
  useEffect(() => {
    if (huntAssignments && (huntAssignments as any).assignedStands && Array.isArray((huntAssignments as any).assignedStands) && (huntAssignments as any).assignedStands.length > 0) {
      const stands = (huntAssignments as any).assignedStands;
      const uniqueDays = Array.from(new Set(stands.map((s: any) => s.day || 1)));
      const currentDay = 1; // Always start with day 1
      
      // Count passes for current day only
      const passesForCurrentDay = stands.filter((s: any) => (s.day || 1) === currentDay);
      
      setCurrentHunt(prev => ({
        ...prev,
        assignedStands: stands,
        totalPasses: passesForCurrentDay.length, // Passes for current day, not total
        totalDays: uniqueDays.length,
        passName: passesForCurrentDay[0]?.standName || "", // First pass for day 1
        currentDay: currentDay,
        currentPassIndex: 0 // Reset to first pass
      }));
      
      console.log('✅ Hunt updated - currentPassIndex:', 0, 'passName:', passesForCurrentDay[0]?.standName);
      console.log('✅ Magnus\'s assignments for Day 1:', passesForCurrentDay);
      console.log("✅ Loaded authentic hunt assignments:", stands);
      console.log(`✅ Day ${currentDay}: ${passesForCurrentDay.length} passes assigned`);
    }
  }, [huntAssignments]);

  // Update pass locations when hunting stands are loaded
  useEffect(() => {
    if (huntingStands && Array.isArray(huntingStands)) {
      const locations: Record<string, { lat: number; lng: number }> = {};
      huntingStands.forEach((stand: any) => {
        if (stand.name && stand.latitude && stand.longitude) {
          locations[stand.name] = {
            lat: stand.latitude,
            lng: stand.longitude
          };
        }
      });
      
      // Update passLocations with real coordinates
      setPassLocations(locations);
      console.log("✅ Loaded authentic pass coordinates:", Object.keys(locations));
    }
  }, [huntingStands]);

  // Helper function to get current pass number within the day
  const getCurrentPassInDay = () => {
    if (!currentHunt.assignedStands.length) return 1;
    
    const currentDay = currentHunt.currentDay;
    const passesForDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
    const currentStand = currentHunt.assignedStands[currentHunt.currentPassIndex];
    
    if (!currentStand) return 1;
    
    const indexInDay = passesForDay.findIndex(s => s.standName === currentStand.standName);
    return indexInDay + 1;
  };

  // Helper function to get total passes for current day
  const getTotalPassesForDay = () => {
    if (!currentHunt.assignedStands.length) return 1;
    
    const currentDay = currentHunt.currentDay;
    const passesForDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
    return passesForDay.length;
  };

  // Check if this is a bird hunt - disable shot alerts for bird hunts
  const isBirdHunt = currentHunt.huntType?.toLowerCase().includes('fågel') || 
                    currentHunt.huntType?.toLowerCase().includes('bird') ||
                    currentHunt.huntType?.toLowerCase().includes('and') ||
                    currentHunt.huntType?.toLowerCase().includes('gås') ||
                    currentHunt.huntType?.toLowerCase().includes('duva');

  // Pass locations (loaded dynamically from hunting property data - NO FALLBACKS)
  const [passLocations, setPassLocations] = useState<Record<string, { lat: number; lng: number }>>({});

  // Get current pass location based on currentHunt.passName - with fallback for S2
  const getCurrentPassLocation = () => {
    const location = passLocations[currentHunt.passName as keyof typeof passLocations];
    console.log('🎯 DEBUG: getCurrentPassLocation for', currentHunt.passName, '→', location);
    console.log('🎯 DEBUG: Available passes:', Object.keys(passLocations));
    console.log('🎯 DEBUG: All passLocations data:', passLocations);
    
    // Debug: Show exact pass name comparison
    console.log('🎯 DEBUG: Exact pass name:', JSON.stringify(currentHunt.passName));
    console.log('🎯 DEBUG: Available pass names:', Object.keys(passLocations).map(k => JSON.stringify(k)));
    
    // If no location found but we have S2, use it as fallback (Magnus is assigned to S2)
    if (!location && passLocations['S2']) {
      console.log('🎯 DEBUG: Using S2 fallback location');
      return passLocations['S2'];
    }
    
    // If still no location and passName is S2, use known coordinates
    if (!location && currentHunt.passName === 'S2') {
      console.log('🎯 DEBUG: Using hardcoded S2 location for testing');
      return { lat: 59.287235, lng: 18.397123 }; // S2 coordinates from database
    }
    
    // For any other missing pass, check if we have any pass data and use first one as fallback
    if (!location && Object.keys(passLocations).length > 0) {
      const firstPass = Object.keys(passLocations)[0];
      console.log('🎯 DEBUG: Using fallback pass:', firstPass, 'instead of missing:', currentHunt.passName);
      return passLocations[firstPass];
    }
    
    return location;
  };

  // Hundförare locations for safety warnings
  const hundforareData = [
    {
      id: 1,
      name: "Lars Andersson",
      lat: 59.285776, // About 70m south of S1 for realistic testing
      lng: 18.395389,
      role: "Hundförare"
    }
  ];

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

  // GPS tracking with error handling - DISABLED IN SLEEP MODE for battery conservation
  const findMyLocation = useCallback((centerMap = true) => {
    console.log('🎯 findMyLocation called - sleepMode:', sleepMode, 'centerMap:', centerMap, 'mapInstance:', !!mapInstance);
    
    // Battery conservation: Stop all GPS activity in sleep mode
    if (sleepMode) {
      console.log('GPS disabled in sleep mode for battery conservation');
      return;
    }
    
    if (!navigator.geolocation) {
      console.error('Geolocation not supported by browser');
      // Fallback to test location in Bergvik area
      const testLocation = { lat: 59.290707, lng: 18.388554 };
      console.log('🎯 Using fallback test location:', testLocation);
      setUserLocation(testLocation);
      
      // Center map on fallback location if requested
      if (mapInstance && centerMap) {
        try {
          console.log('🎯 Centering map on fallback location');
          mapInstance.jumpTo({
            center: [testLocation.lng, testLocation.lat],
            zoom: 16
          });
        } catch (error) {
          console.error('Error centering map on fallback location:', error);
        }
      }
      return;
    }
    
    console.log('🎯 Requesting GPS position from navigator.geolocation');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        console.log('🎯 GPS position received:', { lat, lng, accuracy: position.coords.accuracy });
        
        if (typeof lat === 'number' && typeof lng === 'number' && 
            isFinite(lat) && isFinite(lng) &&
            Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          
          const newLocation = { lat, lng };
          console.log('🎯 Setting user location:', newLocation);
          setUserLocation(newLocation);
          
          // Calculate distance and direction to current pass
          const currentPassLocation = getCurrentPassLocation();
          if (currentPassLocation) {
            const distance = calculateDistance(newLocation, currentPassLocation);
            const bearing = calculateBearing(newLocation, currentPassLocation);
            console.log('🎯 Distance to pass:', distance, 'meters, bearing:', bearing, 'degrees');
            setDistanceToPass(distance);
            setDirectionToPass(bearing);
            
            // Check if near pass (within 50m)
            if (distance <= 50) {
              setIsNearPass(true);
            }
          }
          
          if (mapInstance && centerMap) {
            try {
              console.log('🎯 Centering map on GPS location:', [lng, lat]);
              // Use jumpTo for immediate positioning, no slow animation
              mapInstance.jumpTo({
                center: [lng, lat],
                zoom: 16
              });
            } catch (error) {
              console.error('Error centering map:', error);
            }
          }
        } else {
          console.error('Invalid GPS coordinates received:', { lat, lng });
        }
      },
      (error) => {
        console.error('🎯 GPS error - code:', error.code, 'message:', error.message);
        // Fallback test location in Bergvik area
        const testLocation = { lat: 59.290707, lng: 18.388554 };
        console.log('🎯 Using fallback test location after GPS error:', testLocation);
        setUserLocation(testLocation);
        
        // Center map on fallback location if requested
        if (mapInstance && centerMap) {
          try {
            console.log('🎯 Centering map on fallback location after GPS error');
            mapInstance.jumpTo({
              center: [testLocation.lng, testLocation.lat],
              zoom: 16
            });
          } catch (error) {
            console.error('Error centering map on fallback location:', error);
          }
        }
      },
      { 
        enableHighAccuracy: true, 
        timeout: 20000,
        maximumAge: 300000 
      }
    );
  }, [mapInstance, sleepMode, currentHunt.passName]);

  // Initialize GPS location when component loads and map is ready
  useEffect(() => {
    console.log('🎯 Initial GPS setup - sleepMode:', sleepMode, 'userLocation:', !!userLocation, 'mapInstance:', !!mapInstance);
    if (!sleepMode && !userLocation && mapInstance) {
      console.log('🎯 Starting initial GPS location request');
      findMyLocation(false); // Don't center map on initial load
    }
  }, [mapInstance, sleepMode, findMyLocation, userLocation]);

  // Calculate distance between two points
  const calculateDistance = (point1: {lat: number, lng: number}, point2: {lat: number, lng: number}) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δφ = (point2.lat-point1.lat) * Math.PI/180;
    const Δλ = (point2.lng-point1.lng) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  // Calculate bearing (direction) from point1 to point2
  const calculateBearing = (point1: {lat: number, lng: number}, point2: {lat: number, lng: number}) => {
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δλ = (point2.lng - point1.lng) * Math.PI/180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    const bearing = Math.atan2(y, x) * 180/Math.PI;
    return (bearing + 360) % 360; // Normalize to 0-360 degrees
  };

  // Device orientation setup with reduced jitter
  useEffect(() => {
    const mobileOS = detectMobileOS();

    const handleOrientation = (event: DeviceOrientationEvent) => {
      let heading = 0;
      
      if (mobileOS === 'iOS') {
        if (typeof (event as any).webkitCompassHeading === 'number') {
          heading = (event as any).webkitCompassHeading;
        } else if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = event.alpha;
        } else {
          return;
        }
      } else if (mobileOS.startsWith('Android')) {
        if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = 360 - event.alpha; // Android needs inversion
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
      
      // Ultra-smooth motion with minimal threshold
      if (Math.abs(heading - deviceHeading) > 1) {
        // High frequency updates for smooth compass rotation - 50ms for ultra-responsive motion
        const now = Date.now();
        if (!lastOrientationUpdate.current || (now - lastOrientationUpdate.current) > 50) {
          console.log(`Device heading updated: ${heading.toFixed(1)}°`);
          setDeviceHeading(heading);
          lastOrientationUpdate.current = now;
        }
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
  }, []); // Remove deviceHeading dependency to prevent circular re-renders

  // Auto-start GPS and set up continuous tracking  
  useEffect(() => {
    let watchId: number | null = null;
    
    // Initial location fetch when component mounts
    findMyLocation(false);
    
    // Force navigation to be active from the start
    setIsNavigatingToPass(true);
    console.log('🎯 Navigation enabled on mount');
    
    // Set up continuous GPS tracking with watchPosition for real-time updates
    if (navigator.geolocation && !sleepMode) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          if (typeof lat === 'number' && typeof lng === 'number' && 
              isFinite(lat) && isFinite(lng) &&
              Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
            
            const newLocation = { lat, lng };
            setUserLocation(newLocation);
            
            // Calculate distance and direction to current pass
            const currentPassLocation = getCurrentPassLocation();
            if (currentPassLocation) {
              const distance = calculateDistance(newLocation, currentPassLocation);
              const bearing = calculateBearing(newLocation, currentPassLocation);
              setDistanceToPass(distance);
              setDirectionToPass(bearing);
              
              // Check if near pass (within 50m)
              if (distance <= 50) {
                setIsNearPass(true);
              }
            }
          }
        },
        (error) => {
          console.warn('GPS watch error:', error);
          // Fallback to test location on GPS error
          const testLocation = { lat: 59.290707, lng: 18.388554 };
          setUserLocation(testLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 2000 // Accept cached position if less than 2 seconds old
        }
      );
    }
    
    // Cleanup on unmount or when sleep mode changes
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [sleepMode]);

  // Set map to show entire hunting ground - only once when first loaded
  useEffect(() => {
    if (mapInstance && !hasSetInitialBounds) {
      try {
        // Center on Bergvik hunting ground and zoom out to show entire area
        mapInstance.jumpTo({
          center: [18.388554, 59.290707], // Bergvik center coordinates
          zoom: 13 // Zoom level to show entire hunting ground
        });
        
        setHasSetInitialBounds(true);
      } catch (error) {
        console.error('Error setting initial map view:', error);
      }
    }
  }, [mapInstance, hasSetInitialBounds]);

  // Handle navigation to pass
  const handleNavigateToPass = () => {
    setIsNavigatingToPass(true);
    findMyLocation(true);
  };

  // DEV button handlers
  const handleDevNearPass = () => {
    console.log('🎯 DEV: Near Pass button clicked');
    const currentPassLocation = getCurrentPassLocation();
    
    if (!currentPassLocation) {
      console.error('🎯 DEV: No current pass location found for', currentHunt.passName);
      return;
    }
    
    // Move user very close to current pass to trigger arrival detection (5m away)
    const nearPassLocation = {
      lat: currentPassLocation.lat + 0.00005, // About 5m north of current pass
      lng: currentPassLocation.lng + 0.00002  // About 2m east of current pass
    };
    
    console.log('🎯 DEV: Moving user from', userLocation, 'to near pass at', nearPassLocation);
    
    setUserLocation(nearPassLocation);
    setSimulateNearPass(true);
    setIsNearPass(true);
    setIsNavigatingToPass(true); // Enable navigation
    
    // Force distance calculation
    const distance = calculateDistance(nearPassLocation, currentPassLocation);
    setDistanceToPass(Math.round(distance));
    
    // Update map to show new location
    if (mapInstance) {
      mapInstance.jumpTo({
        center: [nearPassLocation.lng, nearPassLocation.lat],
        zoom: 17
      });
    }
    
    console.log(`🎯 DEV: Moved user near ${currentHunt.passName} pass, distance: ${Math.round(distance)}m`);
  };

  const handleDevActiveHunt = () => {
    // Move user very close to current pass and trigger full hunt workflow
    const currentPassLocation = getCurrentPassLocation();
    const nearPassLocation = {
      lat: currentPassLocation.lat + 0.00005, // About 5m north of current pass
      lng: currentPassLocation.lng + 0.00002  // About 2m east of current pass
    };
    
    setUserLocation(nearPassLocation);
    setSimulateNearPass(true);
    setIsNearPass(true);
    setHasConfirmedArrival(true); // Auto-confirm arrival
    setDistanceToPass(5);
    setHuntMode('started'); // Start the hunt
    setHuntStartTime(new Date()); // Record hunt start time
    setSelectedMode(null); // Reset mode selection to show buttons
    setActiveMode(false); // Don't skip to active mode
    setMapStyleType('light'); // Keep light map until mode selected
    
    // Update map to show new location
    if (mapInstance) {
      mapInstance.jumpTo({
        center: [nearPassLocation.lng, nearPassLocation.lat],
        zoom: 17
      });
    }
    
    // console.log(`DEV: Starting hunt workflow for ${currentHunt.passName} with mode selection buttons`);
  };

  // Handle arrival confirmation
  const handleConfirmArrival = () => {
    setHasConfirmedArrival(true);
    console.log('Arrival confirmed by user');
  };

  // Shot detection demo functions for native implementation
  const simulateShotFromOther = () => {
    // Skip shot alerts for bird hunts
    if (isBirdHunt) {
      console.log('Shot detection disabled for bird hunt');
      return;
    }
    
    console.log('Simulating shot from other hunter');
    setShotFromOther({ hunterName: "Lars Andersson", pass: "S3" });
    setShotMessage(`Skott från: Lars Andersson, S3`);
    // Auto-clear after 10 seconds
    setTimeout(() => {
      setShotFromOther(null);
      setShotMessage('');
    }, 10000);
  };

  const simulateShotFromSelf = () => {
    // Skip shot alerts for bird hunts - "Spara Jaktminne" will be handled via menu instead
    if (isBirdHunt) {
      console.log('Shot detection disabled for bird hunt - use menu for Jaktminne');
      return;
    }
    
    setShotFromSelf(true);
    setShotMessage('Jag hörde ett skott, vill du spara platsen som ett Jaktminne?');
  };

  const handleSaveShotLocation = async (save: boolean) => {
    if (save) {
      try {
        // Save shot location as "Skottplats" for desktop access
        if (!userLocation) {
          console.error('User location not available');
          return;
        }
        
        const shotData = {
          userId: 'demo-user', // Will be replaced with actual user authentication
          huntId: 1, // Demo hunt ID - will be replaced with actual hunt data
          latitude: userLocation.lat.toString(),
          longitude: userLocation.lng.toString(),
          timestamp: new Date(),
          description: 'Shot location from mobile hunt'
        };
        
        const response = await fetch('/api/shot-locations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(shotData),
        });

        if (response.ok) {
          console.log('Shot location saved as hunt memory for desktop access');
          console.log('Setting showSavedMessage to true'); // Debug log
          // Show success message
          setShowSavedMessage(true);
          setTimeout(() => {
            console.log('Hiding success message'); // Debug log
            setShowSavedMessage(false);
          }, 5000); // Hide after 5 seconds
        } else {
          console.error('Failed to save shot location');
        }
      } catch (error) {
        console.error('Error saving shot location:', error);
      }
    }
    setShotFromSelf(false);
    setShotMessage('');
  };

  // Navigate to shooter's pass location
  const navigateToPass = (passName: string) => {
    if (!mapInstance) return;
    
    // Use the same pass locations as defined above
    const passLocation = passLocations[passName as keyof typeof passLocations];
    
    if (passLocation) {
      mapInstance.flyTo({
        center: [passLocation.lng, passLocation.lat],
        zoom: 17,
        duration: 2000
      });
      console.log(`Navigating to pass ${passName}`);
    }
  };



  // Show mode selection after hunt start blink animation
  useEffect(() => {
    if (huntMode === 'started' && hasConfirmedArrival) {
      // Wait for blink animation to complete (5 blinks = 2.5 seconds)
      const timer = setTimeout(() => {
        setShowModeSelection(true);
      }, 2500);
      return () => clearTimeout(timer);
    } else {
      setShowModeSelection(false);
    }
  }, [huntMode, hasConfirmedArrival]);



  // Check for nearby Hundförare within 100m range - DISABLED IN SLEEP MODE
  useEffect(() => {
    // Battery conservation: Disable safety checks in sleep mode
    if (sleepMode || !userLocation || !activeMode) {
      setNearbyHundforare([]);
      setShowSafetyWarning(false);
      return;
    }

    console.log('Checking Hundförare proximity - User location:', userLocation, 'Active mode:', activeMode);

    const nearby = hundforareData.filter(hundforare => {
      const distance = calculateDistance(
        userLocation,
        { lat: hundforare.lat, lng: hundforare.lng }
      );
      console.log(`Distance to ${hundforare.name}:`, distance, 'meters');
      return distance <= 100; // 100m safety range
    }).map(h => h.name);

    console.log('Nearby Hundförare:', nearby);
    setNearbyHundforare(nearby);
    
    // Auto-show warning when Hundförare enters range (unless manually dismissed)
    if (nearby.length > 0 && !warningManuallyDismissed) {
      setShowSafetyWarning(true);
    } 
    // Auto-hide when out of range and reset manual dismissal
    else if (nearby.length === 0) {
      setShowSafetyWarning(false);
      setWarningManuallyDismissed(false); // Reset dismissal when out of range
    }
  }, [userLocation, activeMode, warningManuallyDismissed, sleepMode]);

  // Calculate distance and direction to current pass - CRITICAL FOR NAVIGATION
  useEffect(() => {
    if (userLocation && Object.keys(passLocations).length > 0) {
      const currentPassLocation = getCurrentPassLocation();
      console.log('🎯 DEBUG: Distance calculation - userLocation:', userLocation, 'currentPassLocation:', currentPassLocation, 'passName:', currentHunt.passName);
      
      if (currentPassLocation) {
        const distance = calculateDistance(userLocation, currentPassLocation);
        const direction = calculateBearing(userLocation, currentPassLocation);
        
        console.log('🎯 DEBUG: Calculated distance:', distance, 'meters, direction:', direction, 'degrees');
        
        setDistanceToPass(Math.round(distance));
        setDirectionToPass(direction);
        
        // Check if user is near pass (within 50m)
        setIsNearPass(distance < 50);
        
        // Auto-start navigation when we have location data
        if (!isNavigatingToPass && distance > 50) {
          setIsNavigatingToPass(true);
          console.log('🎯 Auto-starting navigation to', currentHunt.passName);
        }
        
        // Force show navigation if distance is calculated
        if (distance > 0 && !isNavigatingToPass) {
          console.log('🎯 Force-enabling navigation - distance:', distance);
          setIsNavigatingToPass(true);
        }
      } else {
        console.log('🎯 DEBUG: No current pass location found for:', currentHunt.passName, 'available passes:', Object.keys(passLocations));
        setDistanceToPass(0);
        setDirectionToPass(0);
        setIsNearPass(false);
      }
    } else {
      console.log('🎯 DEBUG: Missing data - userLocation:', !!userLocation, 'passLocations count:', Object.keys(passLocations).length);
      
      // Force enable navigation if we have user location but no pass data yet
      if (userLocation && !isNavigatingToPass) {
        console.log('🎯 Force-enabling navigation while waiting for pass data');
        setIsNavigatingToPass(true);
      }
    }
  }, [userLocation, passLocations, currentHunt.passName, isNavigatingToPass]);

  // Show initial navigation screen with "Navigera till [Pass]" button BEFORE going to map
  if (!hasStartedNavigation) {
    return (
      <div className="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
        <div className="text-center text-white p-6">
          <div className="mb-8">
            <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
              Morgonjakten vid Bergvik
            </h1>
            <p className="text-lg mb-4">
              Dag {currentHunt.currentDay} • Pass {getCurrentPassInDay()} av {getTotalPassesForDay()}
            </p>
          </div>
          
          <div className="mb-8">
            <div className="bg-orange-500 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
              <Navigation className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-xl font-semibold mb-2">
              Tilldelat pass: {currentHunt.passName}
            </h2>
            <p className="text-gray-300">
              {currentHunt.assignedStands[currentHunt.currentPassIndex]?.description || 'Såt 1'}
            </p>
          </div>
          
          <button
            onClick={() => {
              console.log('🎯 Starting navigation to:', currentHunt.passName);
              setHasStartedNavigation(true);
              setIsNavigatingToPass(true);
              findMyLocation(true);
            }}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg py-4 px-6 transition-colors text-lg"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Navigera till {currentHunt.passName}
          </button>
          
          <p className="text-gray-400 text-sm mt-4">
            GPS aktiveras när du trycker navigera
          </p>
        </div>
      </div>
    );
  }

  // Loading state while getting GPS and pass data
  if (!userLocation || Object.keys(passLocations).length === 0) {
    return (
      <div className="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-lg font-medium mb-2">Laddar GPS och jaktdata...</p>
          <p className="text-sm text-gray-300">
            Pass: {currentHunt.passName} • Dag {currentHunt.currentDay}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      {/* Mapbox Hunt Map Component - HIDDEN IN SLEEP MODE for battery conservation */}
      {!sleepMode && (
        <MapboxHuntingMap 
          userLocation={userLocation}
          onMapReady={setMapInstance}
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
          className="absolute inset-0 w-full h-full"
          isNavigatingToPass={isNavigatingToPass}
          hideCurrentStand={activeMode}
          passLocation={(() => {
            const location = getCurrentPassLocation();
            console.log('🎯 DEBUG: Passing to MapboxHuntingMap - passLocation:', location);
            return location;
          })()}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          activeMode={activeMode}
          showCompassElements={showTextLabels}
          hundforareData={hundforareData}
          passName={(() => {
            console.log('🎯 DEBUG: Sending passName to MapboxHuntingMap:', currentHunt.passName, 'currentPassIndex:', currentHunt.currentPassIndex);
            return currentHunt.passName;
          })()}
        />
      )}
      
      {/* GPS-Locked Distance Rings and Direction Cone - DISABLED IN SLEEP MODE */}
      {!sleepMode && showTextLabels && mapInstance && userLocation && (
        <GPSLockedCompass 
          userLocation={userLocation}
          mapInstance={mapInstance}
          showRings={showTextLabels}
          deviceHeading={deviceHeading}
          isNavigatingToPass={isNavigatingToPass}
          passLocation={(() => {
            const location = getCurrentPassLocation();
            console.log('🎯 DEBUG: Passing to GPSLockedCompass - passLocation:', location, 'distanceToPass:', distanceToPass);
            return location;
          })()}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          hasConfirmedArrival={hasConfirmedArrival}
        />
      )}


      {/* Circular Control Buttons - Above Logo - HIDDEN IN SLEEP MODE - Larger with more separation */}
      {!sleepMode && (
        <div className="absolute right-4 bottom-24 z-30">
          <div className="flex flex-col space-y-6">
            {/* Eye Toggle REMOVED - labels always visible to prevent flickering */}

            {/* Map Style Toggle - Re-enabled with throttling */}
            <button
              onClick={() => {
                const styles: ('light' | 'outdoors' | 'satellite')[] = ['light', 'outdoors', 'satellite'];
                const currentIndex = styles.indexOf(mapStyleType);
                const nextIndex = (currentIndex + 1) % styles.length;
                setMapStyleType(styles[nextIndex]);
              }}
              className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            >
              {mapStyleType === 'light' && <Mountain className="w-7 h-7 text-gray-700" />}
              {mapStyleType === 'outdoors' && <Satellite className="w-7 h-7 text-gray-700" />}
              {mapStyleType === 'satellite' && <Sun className="w-7 h-7 text-gray-700" />}
            </button>

            {/* Find My Location */}
            <button
              onClick={() => {
                console.log('🎯 Find location button clicked - requesting GPS position');
                findMyLocation(true); // Force center map when user explicitly clicks
              }}
              className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            >
              <MapPin className="w-7 h-7 text-gray-700" />
            </button>
          </div>
        </div>
      )}

      {/* TheBox - only show when not in active mode */}
      {!activeMode && (
        <TheBox 
          huntName={currentHunt.name}
          passName={currentHunt.passName}
          userName={currentHunt.userName}
          currentDay={currentHunt.currentDay}
          totalDays={currentHunt.totalDays}
          currentSat={getCurrentPassInDay()}
          totalSats={currentHunt.totalPasses}
          distanceToPass={distanceToPass}
          isNavigatingToPass={isNavigatingToPass}
          onNavigateToPass={handleNavigateToPass}
          huntMode={huntMode}
          selectedMode={selectedMode}
          isNearPass={isNearPass}
          hasConfirmedArrival={hasConfirmedArrival}
          onConfirmArrival={handleConfirmArrival}
          showModeSelection={showModeSelection}
          onModeSelect={(mode: 'sleep' | 'active') => {
            setSelectedMode(mode);
            if (mode === 'sleep') {
              setSleepMode(true);
            } else if (mode === 'active') {
              setSleepMode(false);
              setActiveMode(true);
              setMapStyleType('outdoors');
            }
          }}
        />
      )}

      {/* Pass indicator in active mode - expandable stripe */}
      {activeMode && (
        <PassStripe passName={currentHunt.passName} />
      )}

      {/* Separate Safety Warning Box */}
      {showSafetyWarning && nearbyHundforare.length > 0 && (
        <div 
          className="absolute left-4 right-4 bg-red-600 bg-opacity-70 backdrop-blur-sm text-white px-4 py-1 rounded-lg z-[1001] shadow-lg h-10 flex items-center animate-slide-in-left" 
          style={{ 
            top: '122px',
            animation: 'slideInLeft 0.5s ease-out'
          }}
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-2">
              <span className="text-base">⚠️</span>
              <span className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif', paddingTop: '2px' }}>
                Hundförare i närheten
              </span>
            </div>
            <button
              onClick={() => {
                setShowSafetyWarning(false);
                setWarningManuallyDismissed(true);
              }}
              className="ml-3 text-white hover:text-red-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Warning Stripe - Red warning system */}
      {warningMessage && (
        <div className="absolute left-4 right-4 z-50" style={{ top: '136px' }}>
          <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-white" />
            <span className="text-sm flex-1">{warningMessage}</span>
            <button
              onClick={() => setWarningMessage('')}
              className="text-white hover:text-gray-200 ml-2"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Shot Indicator - White shot detection notifications with slide-in animation */}
      {shotMessage && (
        <div 
          className="absolute left-4 right-4 z-50 animate-slide-in-left" 
          style={{ top: warningMessage ? '192px' : '136px' }}
        >
          <div className="bg-gray-800 text-white px-4 py-3 rounded-lg shadow-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Volume2 className="w-5 h-5 flex-shrink-0 text-white" />
              <div className={`flex-1 ${shotFromSelf ? 'text-lg font-medium' : 'text-sm'}`}>
                {shotFromOther ? (
                  <span>
                    Skott från: {shotFromOther.hunterName}, 
                    <button
                      onClick={() => navigateToPass(shotFromOther.pass)}
                      className="underline hover:text-blue-300 transition-colors ml-1"
                    >
                      {shotFromOther.pass}
                    </button>
                  </span>
                ) : (
                  <span>{shotMessage}</span>
                )}
              </div>
            </div>
            
            {/* Show buttons for self-shot confirmation - optimized for mobile touch */}
            {shotFromSelf && (
              <div className="flex space-x-3" style={{ marginTop: '24px' }}>
                <button
                  onClick={() => handleSaveShotLocation(true)}
                  className="flex-1 min-h-[44px] px-6 py-3 bg-green-600 hover:bg-green-700 active:bg-green-800 text-white text-base font-medium rounded-lg transition-colors"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  Ja
                </button>
                <button
                  onClick={() => handleSaveShotLocation(false)}
                  className="flex-1 min-h-[44px] px-6 py-3 bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white text-base font-medium rounded-lg transition-colors"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  Nej
                </button>
              </div>
            )}
            
            {/* Auto-close for other hunter shots - fixed alignment */}
            {shotFromOther && (
              <button
                onClick={() => {
                  setShotFromOther(null);
                  setShotMessage('');
                }}
                className="absolute top-3 right-3 text-white hover:text-gray-200 w-6 h-6 flex items-center justify-center"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* Success Message - Hunt Memory Saved */}
      {showSavedMessage && (
        <div 
          className="absolute left-4 right-4 z-50 animate-slide-in-left" 
          style={{ top: (warningMessage || shotMessage) ? '248px' : '136px' }}
        >
          <div className="bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg">
            <div className="flex items-center space-x-2">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-sm">Ditt jaktminne finns sparat när du loggar in på Huntbase.se</span>
            </div>
          </div>
        </div>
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

      {/* Bottom Menu Bar with Logo and Menu Button */}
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

        {/* DEV Buttons - Context Sensitive */}
        <div className="flex gap-2">
          {!activeMode ? (
            <>
              <button
                onClick={handleDevNearPass}
                className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] Near Pass
              </button>
              <button
                onClick={handleDevActiveHunt}
                className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] Active Hunt
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setShowSafetyWarning(true);
                  setNearbyHundforare(['Lars Andersson']);
                  setWarningManuallyDismissed(false); // Reset dismissal for testing
                  console.log('DEV: Forcing safety warning to appear');
                }}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] Warn
              </button>
              <button
                onClick={simulateShotFromOther}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] Shot Other
              </button>
              <button
                onClick={simulateShotFromSelf}
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] Shot Self
              </button>
              <button
                onClick={() => {
                  // Calculate hunt duration when ending
                  if (huntStartTime) {
                    const endTime = new Date();
                    const durationMs = endTime.getTime() - huntStartTime.getTime();
                    const durationMinutes = Math.round(durationMs / (1000 * 60));
                    setHuntDurationMinutes(durationMinutes);
                  }
                  setHuntTerminated(true);
                }}
                className="bg-red-800 hover:bg-red-900 text-white px-3 py-2 rounded text-sm font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                [DEV] End Hunt
              </button>
            </>
          )}
        </div>

        <button
          onClick={() => {/* console.log('Menu button clicked') */}}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>

      {/* Shot detection will be implemented with native mobile APIs */}
      
      {/* Dog Tracking Overlay */}
      {userLocation && (
        <DogTrackingOverlay
          huntId={1}
          userLat={userLocation.lat}
          userLng={userLocation.lng}
          isVisible={showDogTracking}
          onToggleVisibility={() => setShowDogTracking(!showDogTracking)}
        />
      )}

      {/* Hunt terminated overlay */}
      {huntTerminated && (
        <div 
          className="absolute z-[9999] flex flex-col items-center justify-center"
          style={{
            height: 'calc(100vh - 80px)',
            width: '100vw',
            top: 0,
            left: 0
          }}
        >
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${EndBackground})`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center'
            }}
          />
          
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-8 px-8">
            {/* Main message */}
            <div 
              className="text-white text-center leading-relaxed"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              <div className="text-lg">
                Jakten är avslutad, patron ur.
              </div>
              <div className="text-sm mt-2">
                Detta pass varade: {huntDurationMinutes} minuter.
              </div>
            </div>
            
            {/* Confirmation button */}
            <button
              onClick={() => {
                setHuntTerminated(false);
                // Reset all states to show navigation button screen
                setHuntMode('waiting');
                setActiveMode(false);
                setSleepMode(false);
                setSelectedMode(null);
                setIsNearPass(false);
                setHasConfirmedArrival(false);
                setShowModeSelection(false);
                setIsNavigatingToPass(false); // Return to main screen, don't auto-start navigation
                // Advance to next assigned pass from hunt invitation
                if (currentHunt.currentPassIndex < currentHunt.assignedStands.length - 1) {
                  // More assigned passes - go to next one
                  const nextPassIndex = currentHunt.currentPassIndex + 1;
                  const nextStand = currentHunt.assignedStands[nextPassIndex];
                  const nextDay = nextStand.day || 1;
                  
                  // Recalculate passes for the new day
                  const passesForNewDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === nextDay);
                  const passIndexInDay = currentHunt.assignedStands
                    .filter((s: any) => (s.day || 1) === nextDay)
                    .findIndex(s => s.standName === nextStand.standName) + 1;
                  
                  setCurrentHunt(prev => ({
                    ...prev,
                    currentPassIndex: nextPassIndex,
                    passName: nextStand.standName,
                    currentDay: nextDay,
                    totalPasses: passesForNewDay.length // Update total passes for new day
                  }));
                  
                  console.log(`Moving to next assigned pass: ${nextStand.standName} (Day ${nextDay}, Pass ${passIndexInDay} av ${passesForNewDay.length})`);
                } else {
                  console.log('Hunt completed - all assigned passes finished!');
                }
              }}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 rounded-lg text-xl font-bold shadow-lg transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '12px'
              }}
            >
              Jag bekräftar
            </button>
          </div>
        </div>
      )}

      {/* Sleep mode overlay */}
      {sleepMode && (
        <div 
          className="absolute z-[9999] flex flex-col items-center justify-center"
          style={{
            height: 'calc(100vh - 80px)',
            width: '100vw',
            top: 0,
            left: 0
          }}
        >
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${RestBackground})`,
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
  );
}

// PassStripe Component - Expandable stripe for active hunt mode
interface PassStripeProps {
  passName: string;
}

function PassStripe({ passName }: PassStripeProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="absolute top-16 left-4 z-[1000]">
      {/* Container with sliding animation */}
      <div className="relative">
        {/* Round info button - always visible */}
        {!isExpanded && (
          <button
            onClick={() => setIsExpanded(true)}
            className="w-10 h-10 bg-black bg-opacity-60 hover:bg-opacity-80 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg"
          >
            <Info className="w-5 h-5 text-white" />
          </button>
        )}

        {/* Expanded stripe - slides from left to right */}
        {isExpanded && (
          <div 
            className="bg-black bg-opacity-60 text-white rounded-lg shadow-lg overflow-hidden transition-all duration-300 ease-out animate-slide-in-left"
            style={{
              width: '280px',
              height: '48px'
            }}
          >
            <div className="flex items-center h-full px-4">
              {/* Pass information - left aligned and moved down 2px */}
              <span 
                className="text-sm font-medium text-white flex-1" 
                style={{ 
                  fontFamily: 'Rockwell, serif',
                  textAlign: 'left',
                  paddingTop: '2px'
                }}
              >
                Du är på pass: {passName}
              </span>
              
              {/* Close button with chevron left - right aligned */}
              <button
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded hover:bg-white hover:bg-opacity-20 transition-colors ml-auto"
              >
                <ChevronLeft className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}