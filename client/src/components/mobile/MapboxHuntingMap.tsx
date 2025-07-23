import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Eye, Type, Mountain, Sun } from 'lucide-react';

// GPS-locked compass overlay component - your original sophisticated system
interface CompassOverlayProps {
  map: mapboxgl.Map;
  userLocation: {lat: number; lng: number};
  passLocation: {lat: number; lng: number};
  directionToPass: number;
  isNavigatingToPass?: boolean;
  activeMode?: boolean;
  deviceHeading?: number;
  showCompassElements?: boolean;
}

function CompassOverlay({ map, userLocation, passLocation, directionToPass, isNavigatingToPass = true, activeMode = false, deviceHeading = 0, showCompassElements = true }: CompassOverlayProps) {
  const [screenPosition, setScreenPosition] = useState<{x: number, y: number} | null>(null);
  const [zoom, setZoom] = useState(15);

  useEffect(() => {
    let updateTimeout: NodeJS.Timeout | null = null;
    
    const updatePosition = () => {
      // Clear any pending updates to throttle for performance
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
      
      updateTimeout = setTimeout(() => {
        try {
          // SAFETY: Validate GPS coordinates before projection
          if (!userLocation || 
              typeof userLocation.lat !== 'number' || 
              typeof userLocation.lng !== 'number' ||
              !isFinite(userLocation.lat) || 
              !isFinite(userLocation.lng) ||
              Math.abs(userLocation.lat) > 90 ||
              Math.abs(userLocation.lng) > 180) {
            console.warn('Invalid GPS coordinates for compass overlay');
            setScreenPosition(null);
            return;
          }

          // SAFETY: Validate map state before projection
          if (!map || typeof map.project !== 'function') {
            console.warn('Map not ready for coordinate projection');
            return;
          }

          const point = map.project([userLocation.lng, userLocation.lat]);
          const currentZoom = map.getZoom();
          
          // SAFETY: Validate projection results
          if (!point || typeof point.x !== 'number' || typeof point.y !== 'number' ||
              !isFinite(point.x) || !isFinite(point.y)) {
            console.warn('Invalid map projection result');
            return;
          }

          setScreenPosition({ x: point.x, y: point.y });
          setZoom(Math.max(Math.min(currentZoom, 20), 1)); // Clamp zoom to safe range
        } catch (error) {
          console.error('GPS compass positioning error:', error);
          // Keep last known position rather than crashing
        }
      }, 50); // 50ms throttle for performance
    };

    // Update position when map moves or user location changes
    map.on('move', updatePosition);
    map.on('zoom', updatePosition);
    updatePosition(); // Initial calculation

    return () => {
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
      map.off('move', updatePosition);
      map.off('zoom', updatePosition);
    };
  }, [map, userLocation]);

  if (!screenPosition) return null;

  // SAFETY: Calculate ring sizes with comprehensive error handling
  let radius50m = 25, radius100m = 50, radius200m = 100; // Safe fallback values
  
  try {
    // Validate latitude for cosine calculation
    if (userLocation && typeof userLocation.lat === 'number' && isFinite(userLocation.lat)) {
      const latRad = Math.max(Math.min(userLocation.lat, 85), -85) * Math.PI / 180; // Clamp to prevent projection issues
      const metersPerPixel = Math.max(156543.03392 * Math.cos(latRad) / Math.pow(2, zoom), 0.1); // Prevent division by zero
      
      // Calculate with safety bounds
      radius50m = Math.max(Math.min(50 / metersPerPixel, 500), 15); // 15-500px bounds
      radius100m = Math.max(Math.min(100 / metersPerPixel, 800), 25); // 25-800px bounds  
      radius200m = Math.max(Math.min(200 / metersPerPixel, 1200), 50); // 50-1200px bounds
    }
  } catch (error) {
    console.error('Ring calculation error, using fallback values:', error);
    // Keep safe fallback values
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {/* GPS-locked compass rings positioned at user's actual location */}
      <div 
        className="absolute"
        style={{
          left: `${screenPosition.x}px`,
          top: `${screenPosition.y}px`,
          transform: 'translate(-50%, -50%)',
          zIndex: 25
        }}
      >
        {/* 50m safety ring - yellow */}
        <div 
          className="absolute border-2 border-yellow-400 rounded-full opacity-80"
          style={{
            width: `${radius50m * 2}px`,
            height: `${radius50m * 2}px`,
            left: `-${radius50m}px`,
            top: `-${radius50m}px`
          }}
        />
        
        {/* 100m warning ring - orange */}
        <div 
          className="absolute border-2 border-orange-400 rounded-full opacity-70"
          style={{
            width: `${radius100m * 2}px`,
            height: `${radius100m * 2}px`,
            left: `-${radius100m}px`,
            top: `-${radius100m}px`
          }}
        />
        
        {/* 100m label - only show when showCompassElements is true */}
        {showCompassElements && (
          <div 
            className="absolute text-xs text-white font-bold pointer-events-none"
            style={{
              left: `${radius100m * 0.7}px`,
              top: `-${radius100m * 0.7}px`,
              zIndex: 29,
              textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.8), 1px -1px 2px rgba(0,0,0,0.8), -1px 1px 2px rgba(0,0,0,0.8)'
            }}
          >
            100m
          </div>
        )}
        
        {/* 200m danger ring - red (critical safety zone) */}
        <div 
          className="absolute border-2 border-red-500 rounded-full opacity-80"
          style={{
            width: `${radius200m * 2}px`,
            height: `${radius200m * 2}px`,
            left: `-${radius200m}px`,
            top: `-${radius200m}px`
          }}
        />
        
        {/* 200m label - only show when showCompassElements is true */}
        {showCompassElements && (
          <div 
            className="absolute text-xs text-white font-bold pointer-events-none"
            style={{
              left: `${radius200m * 0.7}px`,
              top: `-${radius200m * 0.7}px`,
              zIndex: 29,
              textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.8), 1px -1px 2px rgba(0,0,0,0.8), -1px 1px 2px rgba(0,0,0,0.8)'
            }}
          >
            200m
          </div>
        )}

        {/* Compass directions outside 100m ring - only in active mode and when showCompassElements is true */}
        {activeMode && showCompassElements && (
          <>
            {/* North */}
            <div 
              className="absolute text-sm text-white font-medium pointer-events-none"
              style={{
                left: `-6px`, // Half width of text for centering
                top: `-${radius100m + 25}px`,
                zIndex: 31,
                textShadow: '1px 1px 2px rgba(0,0,0,0.6)',
                width: '12px',
                textAlign: 'center'
              }}
            >
              N
            </div>
            
            {/* East */}
            <div 
              className="absolute text-sm text-white font-medium pointer-events-none"
              style={{
                left: `${radius100m + 15}px`,
                top: `-6px`, // Half height of text for centering
                zIndex: 31,
                textShadow: '1px 1px 2px rgba(0,0,0,0.6)',
                width: '12px',
                textAlign: 'center'
              }}
            >
              E
            </div>
            
            {/* South */}
            <div 
              className="absolute text-sm text-white font-medium pointer-events-none"
              style={{
                left: `-6px`, // Half width of text for centering
                top: `${radius100m + 15}px`,
                zIndex: 31,
                textShadow: '1px 1px 2px rgba(0,0,0,0.6)',
                width: '12px',
                textAlign: 'center'
              }}
            >
              S
            </div>
            
            {/* West */}
            <div 
              className="absolute text-sm text-white font-medium pointer-events-none"
              style={{
                left: `-${radius100m + 25}px`,
                top: `-6px`, // Half height of text for centering
                zIndex: 31,
                textShadow: '1px 1px 2px rgba(0,0,0,0.6)',
                width: '12px',
                textAlign: 'center'
              }}
            >
              W
            </div>
          </>
        )}

        {/* Orange navigation arrow pointing to S1 pass - only show when navigating */}
        {isNavigatingToPass && (
          <div 
            className="absolute"
            style={{
              transform: `rotate(${directionToPass}deg)`,
              transformOrigin: 'center',
              zIndex: 28
            }}
          >
            <div 
              className="bg-orange-500 opacity-90"
              style={{
                width: '4px',
                height: `${Math.min(radius200m * 0.8, 120)}px`,
                position: 'absolute',
                left: '-2px',
                top: `-${Math.min(radius200m * 0.8, 120)}px`
              }}
            />
            <div 
              className="absolute"
              style={{
                left: '-16px',
                top: `-${Math.min(radius200m * 0.8, 120) + 16}px`
              }}
            >
              <svg width="32" height="32" viewBox="0 0 32 32" className="text-orange-500">
                <path 
                  d="M16 2L24 16L16 13L8 16L16 2Z" 
                  fill="currentColor" 
                  stroke="white"
                  strokeWidth="1"
                />
              </svg>
            </div>
          </div>
        )}

        {/* Device viewing direction cone (scales with zoom) */}
        <div 
          className="absolute"
          style={{
            left: activeMode ? `-${radius100m}px` : `-${radius50m}px`,
            top: activeMode ? `-${radius100m}px` : `-${radius50m}px`,
            width: activeMode ? `${radius100m * 2}px` : `${radius50m * 2}px`,
            height: activeMode ? `${radius100m * 2}px` : `${radius50m * 2}px`,
            background: `conic-gradient(from ${deviceHeading - 22.5}deg, ${activeMode 
              ? 'rgba(239, 68, 68, 0.4) 0deg, rgba(239, 68, 68, 0.4) 45deg, transparent 45deg'
              : 'rgba(59, 130, 246, 0.4) 0deg, rgba(59, 130, 246, 0.4) 45deg, transparent 45deg'})`,
            borderRadius: '50%',
            zIndex: 27
          }}
        />

        {/* Central GPS marker */}
        <div 
          className="absolute w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-lg"
          style={{
            left: '-8px',
            top: '-8px',
            zIndex: 30
          }}
        />
      </div>
    </div>
  );
}

// Get Mapbox token from environment
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

// Debug token availability
if (!MAPBOX_TOKEN) {
  console.error('❌ MAPBOX TOKEN MISSING - Check .env file for VITE_MAPBOX_ACCESS_TOKEN');
} else {
  console.log('✅ Mapbox token available, length:', MAPBOX_TOKEN.length);
}

// Bergvik coordinates (actual from database)
const BERGVIK_COORDS: [number, number] = [18.388554, 59.290707];

interface MapboxHuntingMapProps {
  className?: string;
  propertyId?: number;
  userLocation?: {lat: number; lng: number} | null;
  deviceOrientation?: number;
  onMapReady?: (map: mapboxgl.Map) => void;
  showLabels?: boolean;
  mapStyle?: 'outdoors' | 'satellite' | 'light';
  isNavigatingToPass?: boolean;
  passLocation?: {lat: number; lng: number};
  distanceToPass?: number;
  directionToPass?: number;
  activeMode?: boolean;
  hideCurrentStand?: boolean;
  showCompassElements?: boolean;
}

export default function MapboxHuntingMap({ 
  className = "", 
  propertyId = 1, 
  userLocation, 
  deviceOrientation = 0,
  onMapReady,
  showLabels: externalShowLabels = true,
  mapStyle: externalMapStyle = 'light',
  isNavigatingToPass = false,
  passLocation,
  distanceToPass = 0,
  directionToPass = 0,
  activeMode = false,
  hideCurrentStand = false,
  showCompassElements = true
}: MapboxHuntingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [windDirection, setWindDirection] = useState<number>(180); // Default southwest wind
  const [isWindConeFirstTime, setIsWindConeFirstTime] = useState(true); // Track first wind cone appearance
  const [animatedWindDirection, setAnimatedWindDirection] = useState<number>(0); // Start animation from 0 degrees
  
  // Fetch live weather data for wind direction
  const { data: weatherData } = useQuery({
    queryKey: ['/api/weather', userLocation?.lat, userLocation?.lng],
    queryFn: async () => {
      if (!userLocation) return null;
      console.log('🌬️ Fetching weather for:', userLocation.lat, userLocation.lng);
      const response = await fetch(`/api/weather?lat=${userLocation.lat}&lng=${userLocation.lng}`);
      if (!response.ok) {
        console.error('🌬️ Weather API error:', response.status, response.statusText);
        throw new Error('Weather fetch failed');
      }
      const data = await response.json();
      console.log('🌬️ Weather API response:', data);
      return data;
    },
    enabled: !!userLocation && activeMode, // Only fetch when in active mode
    refetchInterval: 30000, // Update every 30 seconds
  });
  
  // Use external props for label visibility and map style
  const showLabels = externalShowLabels;
  const mapStyle = externalMapStyle;

  // Get current style URL based on mapStyle prop
  const getStyleUrl = (style: 'outdoors' | 'satellite' | 'light') => {
    const styleMap = {
      outdoors: 'mapbox://styles/mapbox/outdoors-v12',
      satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
      light: 'mapbox://styles/mapbox/light-v11'
    };
    return styleMap[style];
  };

  // Mock hunt data
  const currentHunt = {
    id: 18,
    name: "Morgonjakten vid Bergvik",
    date: "2025-07-21",
    participants: [
      // Don't include Magnus as participant marker - he's only shown when "Find my location" is pressed
      { 
        name: "Lars Andersson", 
        role: "Hundförare",
        assignedPass: "T1",
        latitude: 59.290029, 
        longitude: 18.388554
      },
      { 
        name: "Erik Johansson", 
        role: "Skytt",
        assignedPass: "S54",
        latitude: 59.295873, 
        longitude: 18.390347
      }
    ]
  };

  // Current user's assigned pass (S1) - Magnus is not in participants list
  const userAssignedPass = { name: "Magnus Svensson", assignedPass: "S1", latitude: 59.285876, longitude: 18.395489 };



  // Add hunters and Hundförare to map
  const addHuntersToMap = useCallback(() => {
    if (!map.current || !currentHunt.participants) return;

    // Clear existing hunter markers and labels first
    const existingMarkers = document.querySelectorAll('[class*="hunter-marker"], .hunter-label');
    existingMarkers.forEach(marker => {
      // Find the mapbox marker container and remove it
      let element = marker as Element;
      while (element && !element.classList.contains('mapboxgl-marker')) {
        element = element.parentElement!;
      }
      if (element) {
        element.remove();
      }
    });

    // Add hunters as individual markers
    currentHunt.participants.forEach((participant, index) => {
      
      // Create marker element
      const markerElement = document.createElement('div');
      markerElement.className = `hunter-marker-${index}`;
      
      if (participant.role === 'Hundförare') {
        // Hundförare: Red marker with thin white outline, bigger circle
        markerElement.innerHTML = `
          <div style="
            background-color: #dc2626;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: white;
            font-weight: bold;
          ">
            H
          </div>
        `;
      } else {
        // Other hunters: Black with pure white avatar symbol, bigger circle to avoid clipping
        markerElement.innerHTML = `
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
            font-size: 12px;
            color: rgb(255, 255, 255);
            font-weight: bold;
          ">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
        `;
      }

      // Add marker to map with role-specific z-index
      const marker = new mapboxgl.Marker(markerElement)
        .setLngLat([participant.longitude, participant.latitude])
        .setPopup(new mapboxgl.Popup().setHTML(`
          <div class="p-2">
            <div class="font-bold">${participant.name}</div>
            <div class="text-sm text-gray-600">${participant.role}</div>
            <div class="text-sm text-gray-600">Pass: ${participant.assignedPass}</div>
          </div>
        `))
        .addTo(map.current!);
      
      // Set z-index for Hundförare to be above regular hunters but below overlays
      const markerDomElement = marker.getElement();
      if (participant.role === 'Hundförare') {
        markerDomElement.style.zIndex = '2'; // Higher than hunters
      } else {
        markerDomElement.style.zIndex = '1'; // Standard hunter z-index
      }

      // Add text label below hunter marker (if showLabels is true AND showCompassElements is true)
      if (showLabels && showCompassElements) {
        const labelElement = document.createElement('div');
        labelElement.className = 'hunter-label';
        
        // Different content for Hundförare (no pass) vs others
        const labelContent = participant.role === 'Hundförare' 
          ? `<div style="font-size: 12px; font-weight: 500; line-height: 1.1;">${participant.name.split(' ')[0]}</div>`
          : `<div style="font-size: 12px; font-weight: 500; line-height: 1.1;">${participant.name}</div>
             <div style="font-size: 10px; opacity: 0.8; line-height: 1.1;">${participant.assignedPass}</div>`;
        
        labelElement.innerHTML = `
          <div style="
            position: absolute;
            top: 15px;
            left: 50%;
            transform: translateX(-50%);
            background-color: rgba(0, 0, 0, 0.4);
            color: white;
            padding: 1px 4px;
            border-radius: 3px;
            font-size: 11px;
            white-space: nowrap;
            text-align: center;
            border: 1px solid rgba(255, 255, 255, 0.3);
            z-index: 1000;
            pointer-events: none;
          ">
            ${labelContent}
          </div>
        `;

        const labelMarker = new mapboxgl.Marker({ element: labelElement })
          .setLngLat([participant.longitude, participant.latitude])
          .addTo(map.current!);
        
        // Set z-index for labels to match their corresponding markers
        const labelDomElement = labelMarker.getElement();
        if (participant.role === 'Hundförare') {
          labelDomElement.style.zIndex = '4'; // Higher than hunter labels
        } else {
          labelDomElement.style.zIndex = '3'; // Standard hunter label z-index
        }
      }
    });
  }, [currentHunt, showLabels, showCompassElements]);

  // Add user location marker when location is available
  useEffect(() => {
    if (!map.current || !userLocation) return;

    console.log('Adding user location marker:', userLocation);
    
    // Remove existing user marker if any
    const existingMarkers = document.querySelectorAll('.user-location-marker');
    existingMarkers.forEach(marker => marker.remove());

    // Create user marker (blue dot for Magnus)
    const userMarkerElement = document.createElement('div');
    userMarkerElement.className = 'user-location-marker';
    userMarkerElement.innerHTML = `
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

    const userMarker = new mapboxgl.Marker(userMarkerElement)
      .setLngLat([userLocation.lng, userLocation.lat])
      .setPopup(new mapboxgl.Popup().setHTML(`
        <div class="p-2">
          <div class="font-bold">Magnus Svensson</div>
          <div class="text-sm text-gray-600">You are here</div>
        </div>
      `))
      .addTo(map.current!);
    
    // Set highest z-index for user position to always be on top
    const userMarkerDomElement = userMarker.getElement();
    userMarkerDomElement.style.zIndex = '10'; // Higher than all hunter markers
  }, [userLocation]);

  // Actual Bergvik property data from database (complete boundary)
  const bergvikProperty = {
    id: 1,
    name: "Bergvik",
    boundaries: [
      { latitude: 59.303507, longitude: 18.380636 },
      { latitude: 59.305106, longitude: 18.355539 },
      { latitude: 59.304366, longitude: 18.355449 },
      { latitude: 59.30426, longitude: 18.353856 },
      { latitude: 59.303699, longitude: 18.354234 },
      { latitude: 59.301831, longitude: 18.352114 },
      { latitude: 59.301551, longitude: 18.350085 },
      { latitude: 59.302056, longitude: 18.348304 },
      { latitude: 59.301323, longitude: 18.347735 },
      { latitude: 59.300913, longitude: 18.347794 },
      { latitude: 59.300653, longitude: 18.348446 },
      { latitude: 59.299548, longitude: 18.346369 },
      { latitude: 59.298941, longitude: 18.348055 },
      { latitude: 59.298311, longitude: 18.348282 },
      { latitude: 59.297811, longitude: 18.343991 },
      { latitude: 59.295774, longitude: 18.344125 },
      { latitude: 59.291985, longitude: 18.355904 },
      { latitude: 59.289257, longitude: 18.371277 },
      { latitude: 59.287521, longitude: 18.370553 },
      { latitude: 59.286638, longitude: 18.362024 },
      { latitude: 59.285111, longitude: 18.362288 },
      { latitude: 59.282313, longitude: 18.363496 },
      { latitude: 59.280337, longitude: 18.366996 },
      { latitude: 59.276189, longitude: 18.371597 },
      { latitude: 59.275691, longitude: 18.37152 },
      { latitude: 59.272657, longitude: 18.377073 },
      { latitude: 59.274321, longitude: 18.381822 },
      { latitude: 59.271535, longitude: 18.393523 },
      { latitude: 59.269114, longitude: 18.401525 },
      { latitude: 59.268638, longitude: 18.408079 },
      { latitude: 59.269917, longitude: 18.411029 },
      { latitude: 59.268254, longitude: 18.416881 },
      { latitude: 59.270079, longitude: 18.423635 },
      { latitude: 59.27605560064646, longitude: 18.42716217041016 },
      { latitude: 59.27956350704184, longitude: 18.421840667724613 },
      { latitude: 59.28272031381474, longitude: 18.422012329101566 },
      { latitude: 59.28473700934552, longitude: 18.42063903808594 },
      { latitude: 59.285876827885154, longitude: 18.415489196777347 },
      { latitude: 59.286282, longitude: 18.409639 },
      { latitude: 59.287162, longitude: 18.406069 },
      { latitude: 59.288635, longitude: 18.404837 },
      { latitude: 59.289196, longitude: 18.400788 },
      { latitude: 59.289937, longitude: 18.400823 },
      { latitude: 59.289626, longitude: 18.405751 },
      { latitude: 59.290029, longitude: 18.410325 },
      { latitude: 59.289652, longitude: 18.413035 },
      { latitude: 59.289723, longitude: 18.431087 },
      { latitude: 59.292921, longitude: 18.430896 },
      { latitude: 59.29374, longitude: 18.435493 },
      { latitude: 59.295873, longitude: 18.440347 },
      { latitude: 59.297746, longitude: 18.439293 },
      { latitude: 59.299821, longitude: 18.423001 },
      { latitude: 59.301516, longitude: 18.420348 },
      { latitude: 59.301137, longitude: 18.419022 },
      { latitude: 59.301634, longitude: 18.417695 },
      { latitude: 59.303901, longitude: 18.403221 },
      { latitude: 59.305105, longitude: 18.402971 },
      { latitude: 59.306354, longitude: 18.387959 }
    ],
    huntingStands: [
      // Only show user's assigned pass (S1) during this development session
      { name: "S1", latitude: 59.285876, longitude: 18.395489 }
    ],
    huntingAreas: [
      {
        name: "Storängsudde",
        coordinates: [
          { latitude: 59.298127, longitude: 18.355021 },
          { latitude: 59.296133, longitude: 18.358798 },
          { latitude: 59.294972, longitude: 18.351846 },
          { latitude: 59.29514, longitude: 18.346095 },
          { latitude: 59.295488, longitude: 18.345013 },
          { latitude: 59.297755, longitude: 18.344336 },
          { latitude: 59.299475, longitude: 18.353992 }
        ]
      },
      {
        name: "Herrskapsdrevet", 
        coordinates: [
          { latitude: 59.278117, longitude: 18.376393 },
          { latitude: 59.276626, longitude: 18.380342 },
          { latitude: 59.274367, longitude: 18.38165 },
          { latitude: 59.272679, longitude: 18.377059 },
          { latitude: 59.275546, longitude: 18.371984 },
          { latitude: 59.277733, longitude: 18.370042 },
          { latitude: 59.277508, longitude: 18.373818 }
        ]
      },
      {
        name: "Vinterkärret",
        coordinates: [
          { latitude: 59.287543, longitude: 18.391929 },
          { latitude: 59.286162, longitude: 18.392808 },
          { latitude: 59.27895, longitude: 18.386006 },
          { latitude: 59.277941, longitude: 18.3706 },
          { latitude: 59.284321, longitude: 18.362746 },
          { latitude: 59.289537, longitude: 18.376694 }
        ]
      },
      {
        name: "Bergvik-Askarvik",
        coordinates: [
          { latitude: 59.279125, longitude: 18.386049 },
          { latitude: 59.287828, longitude: 18.392487 },
          { latitude: 59.285899, longitude: 18.395662 },
          { latitude: 59.279191, longitude: 18.397121 },
          { latitude: 59.272218, longitude: 18.392401 },
          { latitude: 59.274564, longitude: 18.381887 },
          { latitude: 59.277525, longitude: 18.380384 },
          { latitude: 59.278851, longitude: 18.381886 }
        ]
      },
      {
        name: "Södersved",
        coordinates: [
          { latitude: 59.296221, longitude: 18.403495 },
          { latitude: 59.297613, longitude: 18.41257 },
          { latitude: 59.296309, longitude: 18.419352 },
          { latitude: 59.294819, longitude: 18.419266 },
          { latitude: 59.290874, longitude: 18.422012 },
          { latitude: 59.290085, longitude: 18.407292 },
          { latitude: 59.290392, longitude: 18.402014 },
          { latitude: 59.294106, longitude: 18.40342 }
        ]
      },
      {
        name: "Ponystallet",
        coordinates: [
          { latitude: 59.301279, longitude: 18.390259 },
          { latitude: 59.299779, longitude: 18.398499 },
          { latitude: 59.299669, longitude: 18.40794 },
          { latitude: 59.302057, longitude: 18.405988 },
          { latitude: 59.305289, longitude: 18.399786 },
          { latitude: 59.306198, longitude: 18.388135 },
          { latitude: 59.304927, longitude: 18.386161 }
        ]
      },
      {
        name: "Soptippen",
        coordinates: [
          { latitude: 59.297711, longitude: 18.368626 },
          { latitude: 59.296451, longitude: 18.369827 },
          { latitude: 59.293619, longitude: 18.369216 },
          { latitude: 59.292792, longitude: 18.367274 },
          { latitude: 59.292967, longitude: 18.361802 },
          { latitude: 59.295739, longitude: 18.3606 }
        ]
      },
      {
        name: "Långdalen",
        coordinates: [
          { latitude: 59.27816, longitude: 18.396778 },
          { latitude: 59.269828, longitude: 18.410597 },
          { latitude: 59.26769, longitude: 18.406005 },
          { latitude: 59.268946, longitude: 18.404181 },
          { latitude: 59.269236, longitude: 18.404117 },
          { latitude: 59.269378, longitude: 18.403656 },
          { latitude: 59.269225, longitude: 18.402835 },
          { latitude: 59.268468, longitude: 18.403176 },
          { latitude: 59.268408, longitude: 18.402166 },
          { latitude: 59.268652, longitude: 18.401854 },
          { latitude: 59.269137, longitude: 18.401542 },
          { latitude: 59.269444, longitude: 18.400984 },
          { latitude: 59.269357, longitude: 18.400791 },
          { latitude: 59.271199, longitude: 18.394675 }
        ]
      },
      {
        name: "Vidsjöbergen",
        coordinates: [
          { latitude: 59.289471, longitude: 18.393774 },
          { latitude: 59.288794, longitude: 18.402825 },
          { latitude: 59.286189, longitude: 18.409473 },
          { latitude: 59.277995, longitude: 18.424657 },
          { latitude: 59.277743, longitude: 18.425124 },
          { latitude: 59.270146, longitude: 18.423525 },
          { latitude: 59.268276, longitude: 18.416804 },
          { latitude: 59.270004, longitude: 18.410769 },
          { latitude: 59.278555, longitude: 18.397121 },
          { latitude: 59.285789, longitude: 18.395748 },
          { latitude: 59.287893, longitude: 18.392572 }
        ]
      },
      {
        name: "Bovikshage",
        coordinates: [
          { latitude: 59.299001, longitude: 18.407801 },
          { latitude: 59.299275, longitude: 18.414968 },
          { latitude: 59.300852, longitude: 18.421319 },
          { latitude: 59.30335, longitude: 18.406342 },
          { latitude: 59.301893, longitude: 18.404496 }
        ]
      },
      {
        name: "Våtängen",
        coordinates: [
          { latitude: 59.301315, longitude: 18.35691 },
          { latitude: 59.301951, longitude: 18.36324 },
          { latitude: 59.298971, longitude: 18.365064 },
          { latitude: 59.297947, longitude: 18.363143 },
          { latitude: 59.29712, longitude: 18.358605 },
          { latitude: 59.298215, longitude: 18.354764 },
          { latitude: 59.299511, longitude: 18.354023 },
          { latitude: 59.299513, longitude: 18.354033 },
          { latitude: 59.299608, longitude: 18.353968 },
          { latitude: 59.300242, longitude: 18.353605 }
        ]
      }
    ]
  };

  useEffect(() => {
    if (!mapContainer.current) return;
    
    // Check token availability
    if (!MAPBOX_TOKEN) {
      console.error('❌ MAPBOX TOKEN MISSING - Check .env file for VITE_MAPBOX_ACCESS_TOKEN');
      setError('Mapbox access token not found. Please check environment variables.');
      return;
    }
    
    // Set token
    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      // Initialize map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: getStyleUrl(mapStyle),
        center: BERGVIK_COORDS,
        zoom: 12,
        minZoom: 1,
        maxZoom: 20,
        attributionControl: false // Disable default attribution to avoid overlap
      });

      // Add attribution in a custom position
      map.current.addControl(new mapboxgl.AttributionControl({
        compact: true,
        customAttribution: ''
      }), 'bottom-left');

      // Add event listeners
      map.current.on('load', () => {
        console.log('✅ Mapbox map loaded successfully!');
        setMapLoaded(true);
        
        // Add Bergvik property data
        if (map.current) {
          addPropertyToMap(bergvikProperty);
          addHuntersToMap();
        }

        // Notify parent component that map is ready
        if (onMapReady && map.current) {
          onMapReady(map.current);
        }
      });

      map.current.on('error', (e) => {
        console.error('❌ Mapbox error:', e);
        setError(`Map error: ${e.error?.message || 'Unknown error'}`);
        // Force set as loaded even with errors to show something
        setTimeout(() => setMapLoaded(true), 2000);
      });

    } catch (err) {
      console.error('❌ Failed to initialize Mapbox:', err);
      setError(`Initialization error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, []);

  // Add property data when it loads
  useEffect(() => {
    if (map.current && mapLoaded) {
      addPropertyToMap(bergvikProperty);
      addHuntersToMap();
    }
  }, [mapLoaded, addHuntersToMap]);

  // Update wind direction from live weather data with spinning animation
  useEffect(() => {
    console.log('🌬️ Weather data received:', weatherData, 'activeMode:', activeMode);
    if (weatherData?.windDirection !== undefined && activeMode) {
      // Convert wind direction to scent direction (add 180 degrees to show where scent goes)
      const scentDirection = (weatherData.windDirection + 180) % 360;
      
      if (isWindConeFirstTime) {
        // First time showing wind cone - animate from 0 to target direction like an hour hand
        console.log('🌬️ First wind cone - animating from 0° to', scentDirection, '°');
        setIsWindConeFirstTime(false);
        
        // Start animation from 0 degrees
        setAnimatedWindDirection(0);
        
        // Animate to target direction over 2 seconds
        const startTime = Date.now();
        const duration = 2000; // 2 seconds
        const startAngle = 0;
        const targetAngle = scentDirection;
        
        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          
          // Easing function for smooth hour-hand like motion
          const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
          
          const currentAngle = startAngle + (targetAngle - startAngle) * easeProgress;
          setAnimatedWindDirection(currentAngle);
          
          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            // Animation complete - set final direction
            setWindDirection(scentDirection);
            setAnimatedWindDirection(scentDirection);
          }
        };
        
        requestAnimationFrame(animate);
      } else {
        // Subsequent updates - no animation, direct update
        setWindDirection(scentDirection);
        setAnimatedWindDirection(scentDirection);
      }
      
      console.log('🌬️ Wind from:', weatherData.windDirection, '° → Scent travels to:', scentDirection, '°');
    }
  }, [weatherData, activeMode, isWindConeFirstTime]);

  // Function to update wind cone scaling
  const updateWindCone = useCallback(() => {
    if (!map.current || !userLocation || !activeMode) return;
    
    const existingWindCone = document.querySelector('.wind-cone-overlay');
    if (existingWindCone) {
      existingWindCone.remove();
    }

    try {
      const zoomLevel = map.current.getZoom() || 16;
      const metersPerPixel = 156543.03392 * Math.cos(userLocation.lat * Math.PI / 180) / Math.pow(2, zoomLevel);
      
      const windConeLength = Math.max(50 / metersPerPixel, 30);
      const windConeWidth = windConeLength * 0.4;
      const containerSize = Math.max(windConeLength * 2.2, 120);
      
      const windConeElement = document.createElement('div');
      windConeElement.className = 'wind-cone-overlay';
      windConeElement.innerHTML = `
        <div style="
          position: absolute;
          top: 12px;
          left: 12px;
          width: ${containerSize}px;
          height: ${containerSize}px;
          transform: translate(-50%, -50%) rotate(${animatedWindDirection}deg);
          transition: ${isWindConeFirstTime ? 'none' : 'transform 0.3s ease'};  /* Smooth transitions after initial animation */
          z-index: 10;
          pointer-events: none;
        ">
          <svg width="${containerSize}" height="${containerSize}" viewBox="0 0 ${containerSize} ${containerSize}" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="windConeGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.4"/>
                <stop offset="80%" stop-color="#fbbf24" stop-opacity="0.2"/>
                <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
              </linearGradient>
              <linearGradient id="windConeStroke" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.8"/>
                <stop offset="80%" stop-color="#fbbf24" stop-opacity="0.4"/>
                <stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path 
              d="M${containerSize/2} ${containerSize/2} 
                 L${containerSize/2 - windConeWidth/2} ${containerSize/2 - windConeLength}
                 Q${containerSize/2} ${containerSize/2 - windConeLength - 4} ${containerSize/2 + windConeWidth/2} ${containerSize/2 - windConeLength}
                 Z" 
              fill="url(#windConeGradient)" 
              stroke="url(#windConeStroke)"
              stroke-width="1"
            />
          </svg>
        </div>
      `;
      
      const userMarker = document.querySelector('.user-location-marker');
      if (userMarker) {
        userMarker.appendChild(windConeElement);
      }
    } catch (error) {
      console.warn('Wind cone update failed:', error);
    }
  }, [userLocation, activeMode, animatedWindDirection, isWindConeFirstTime]);

  // Add zoom event listener for wind cone scaling
  useEffect(() => {
    if (map.current && mapLoaded) {
      const handleZoom = () => {
        updateWindCone();
      };
      
      map.current.on('zoom', handleZoom);
      return () => {
        if (map.current) {
          map.current.off('zoom', handleZoom);
        }
      };
    }
  }, [mapLoaded, updateWindCone]);

  // Update user location marker - always show when location is available
  useEffect(() => {
    if (map.current && mapLoaded && userLocation) {
      // Remove existing user marker
      const existingMarker = document.querySelector('.user-location-marker');
      if (existingMarker) {
        existingMarker.remove();
      }

      // Add new user location marker with direction indicator
      const markerElement = document.createElement('div');
      markerElement.className = 'user-location-marker';
      
      console.log('MapboxHuntingMap: activeMode =', activeMode, 'windDirection =', windDirection);
      
      markerElement.innerHTML = `
        <div style="
          position: relative;
          width: 24px; 
          height: 24px;
        ">
          <!-- Blue accuracy circle -->
          <div style="
            background-color: rgba(59, 130, 246, 0.2);
            width: 48px; 
            height: 48px; 
            border-radius: 50%; 
            position: absolute;
            top: -12px;
            left: -12px;
            box-shadow: 0 0 12px rgba(59, 130, 246, 0.3);
          "></div>
          
          <!-- Center blue dot -->
          <div style="
            background-color: #3b82f6; 
            width: 18px; 
            height: 18px; 
            border-radius: 50%; 
            border: 3px solid white; 
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            position: absolute;
            top: 3px;
            left: 3px;
            z-index: 2;
          "></div>
          

        </div>
      `;

      new mapboxgl.Marker(markerElement)
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map.current);
      
      // Update wind cone after marker is added
      setTimeout(() => updateWindCone(), 100);
    }
  }, [userLocation, deviceHeading, mapLoaded, activeMode, updateWindCone]);

  // Device orientation tracking for map rotation
  useEffect(() => {
    let orientationHandler: ((event: DeviceOrientationEvent) => void) | null = null;

    const startOrientationTracking = () => {
      orientationHandler = (event: DeviceOrientationEvent) => {
        if (event.alpha !== null) {
          // Convert compass heading to map bearing (compass heading is clockwise from North)
          const heading = event.alpha;
          setDeviceHeading(heading);
          
          // Rotate map to match device orientation with smooth animation
          if (map.current && mapLoaded) {
            map.current.easeTo({
              bearing: -heading, // Negative because map bearing is counter-clockwise
              duration: 200 // Smooth 200ms animation
            });
          }
        }
      };

      // Request permission for iOS 13+
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        (DeviceOrientationEvent as any).requestPermission()
          .then((response: string) => {
            if (response === 'granted') {
              window.addEventListener('deviceorientation', orientationHandler!);
              console.log('✅ Device orientation tracking enabled');
            } else {
              console.warn('❌ Device orientation permission denied');
            }
          })
          .catch((error: any) => {
            console.warn('Device orientation permission error:', error);
          });
      } else {
        // For other browsers, add listener directly
        window.addEventListener('deviceorientation', orientationHandler!);
        console.log('✅ Device orientation tracking enabled (no permission required)');
      }
    };

    // Start orientation tracking when map is loaded
    if (mapLoaded) {
      startOrientationTracking();
    }

    return () => {
      if (orientationHandler) {
        window.removeEventListener('deviceorientation', orientationHandler);
        console.log('🔄 Device orientation tracking disabled');
      }
    };
  }, [mapLoaded]);

  // Update map style when external prop changes
  useEffect(() => {
    if (map.current && mapLoaded) {
      const getStyleUrl = (style: 'outdoors' | 'satellite' | 'light') => {
        const styleMap = {
          outdoors: 'mapbox://styles/mapbox/outdoors-v12',
          satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
          light: 'mapbox://styles/mapbox/light-v11'
        };
        return styleMap[style];
      };

      const newStyleUrl = getStyleUrl(mapStyle);
      const currentStyleUrl = map.current.getStyle().sprite;
      if (!currentStyleUrl || !currentStyleUrl.includes(mapStyle)) {
        map.current.setStyle(newStyleUrl);
        
        // Re-add all data when style changes - ensure boundaries are always restored
        map.current.once('style.load', () => {
          if (map.current) {
            console.log('🔄 Re-adding property and hunters after style change for style:', mapStyle);
            // Always restore property boundaries first
            addPropertyToMap(bergvikProperty);
            // Add hunters back after style change
            setTimeout(() => {
              addHuntersToMap();
            }, 100);
            console.log('✅ Property boundaries restored after style change');
          }
        });
      }
    }
  }, [mapStyle, mapLoaded]);

  // Re-add property data when hideCurrentStand changes to handle S1 visibility
  useEffect(() => {
    if (map.current && mapLoaded) {
      console.log('🔄 Updating property display due to hideCurrentStand change:', hideCurrentStand);
      addPropertyToMap(bergvikProperty);
      // Re-add hunters to ensure they're still visible
      setTimeout(() => {
        addHuntersToMap();
      }, 100);
    }
  }, [hideCurrentStand, mapLoaded]);



  const addPropertyToMap = (property: any) => {
    if (!map.current) return;

    try {
      // Clean up existing S1 markers and labels when hideCurrentStand changes
      const existingS1Markers = document.querySelectorAll('.s1-marker, .jaktpass-label');
      existingS1Markers.forEach(marker => {
        // Find the mapbox marker container and remove it
        let element = marker as Element;
        while (element && !element.classList.contains('mapboxgl-marker')) {
          element = element.parentElement!;
        }
        if (element) {
          element.remove();
        }
      });
      // Add property boundary if available
      if (property.boundaries && property.boundaries.length > 0) {
        const coordinates = property.boundaries.map((point: any) => [point.longitude, point.latitude]);
        
        // Close the polygon
        coordinates.push(coordinates[0]);

        // Remove existing boundary layers if they exist (for style changes)
        if (map.current.getLayer('property-boundary-line')) {
          map.current.removeLayer('property-boundary-line');
        }
        if (map.current.getLayer('property-boundary-fill')) {
          map.current.removeLayer('property-boundary-fill');
        }
        if (map.current.getSource('property-boundary')) {
          map.current.removeSource('property-boundary');
        }

        // Add boundary source and layer
        map.current.addSource('property-boundary', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: { name: property.name },
              geometry: {
                type: 'Polygon',
                coordinates: [coordinates]
              }
            }
        });

        // Add boundary fill with darker grey color
        map.current.addLayer({
            id: 'property-boundary-fill',
            type: 'fill',
            source: 'property-boundary',
            paint: {
              'fill-color': '#6b7280',
              'fill-opacity': 0.15
            }
        });

        // Add boundary outline
        map.current.addLayer({
            id: 'property-boundary-line',
            type: 'line',
            source: 'property-boundary',
            paint: {
              'line-color': '#f97315',
              'line-width': 3
            }
        });

        // Fit map to boundary only on initial load, not on style changes
        if (!map.current.getZoom() || map.current.getZoom() < 10) {
          const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => bounds.extend(coord), new mapboxgl.LngLatBounds());
          map.current.fitBounds(bounds, { padding: 50 });
        }

        console.log('✅ Added property boundary layers to map');
        console.log('🔍 Current map layers:', map.current.getStyle().layers?.map(l => l.id) || 'none');
      }

      // Add hunting stands if available - only show S1 with orange color (unless hideCurrentStand is true)
      if (property.huntingStands && !hideCurrentStand) {
        property.huntingStands.forEach((stand: any) => {
          // Only show S1 stand with orange marker matching button color
          if (stand.name === 'S1') {
            const s1MarkerElement = document.createElement('div');
            s1MarkerElement.className = 's1-marker';
            s1MarkerElement.innerHTML = `
              <div style="display: flex; flex-direction: column; align-items: center;">
                <svg width="32" height="40" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
                  <!-- Location pin -->
                  <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2Z" fill="#f97316" stroke="white" stroke-width="2"/>
                  <!-- Inner circle -->
                  <circle cx="12" cy="9" r="3" fill="white"/>
                </svg>
                <div style="
                  color: white;
                  font-family: 'Rockwell', serif;
                  font-size: 10px;
                  font-weight: bold;
                  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
                  white-space: nowrap;
                  text-align: center;
                  margin-top: -2px;
                ">${stand.name}</div>
              </div>
            `;
            s1MarkerElement.style.display = 'flex';
            s1MarkerElement.style.alignItems = 'center';
            s1MarkerElement.style.justifyContent = 'center';

            new mapboxgl.Marker({ element: s1MarkerElement })
              .setLngLat([stand.longitude, stand.latitude])
              .setPopup(new mapboxgl.Popup().setHTML(`
                <div class="p-2">
                  <div class="font-bold">${stand.name}</div>
                  <div class="text-sm text-gray-600">Your assigned pass</div>
                </div>
              `))
              .addTo(map.current!);

            // No separate label needed - flagpole includes S1 text
          }
        });
      }

      // Skip adding Såt areas during pass navigation - not needed for hunting stand navigation

      console.log(`✅ Added ${property.name} property to map with boundaries and stands`);

    } catch (error) {
      console.error('Error adding property to map:', error);
    }
  };



  if (error) {
    return (
      <div className={`bg-red-100 border border-red-400 rounded p-4 ${className}`}>
        <h3 className="font-bold text-red-800">Map Error</h3>
        <p className="text-red-700 text-sm">{error}</p>
        <p className="text-red-600 text-xs mt-2">Token: {MAPBOX_TOKEN.substring(0, 20)}...</p>
      </div>
    );
  }



  // Debug render state
  console.log('🗺️ MapboxHuntingMap rendering:', {
    mapLoaded,
    error,
    hasToken: !!MAPBOX_TOKEN,
    tokenLength: MAPBOX_TOKEN?.length || 0,
    mapInstance: !!map.current,
    containerRef: !!mapContainer.current
  });

  return (
    <div className={`relative ${className}`} style={{ backgroundColor: '#1f2937' }}>
      {/* Map container */}
      <div 
        ref={mapContainer} 
        className="w-full h-full"
        style={{ minHeight: '100vh' }}
      />
      
      {/* GPS-Locked Compass Rings - Show in navigation mode OR when explicitly requested */}
      {userLocation && passLocation && map.current && (isNavigatingToPass || className?.includes('show-rings')) && (
        <CompassOverlay 
          map={map.current}
          userLocation={userLocation}
          passLocation={passLocation}
          directionToPass={directionToPass}
          isNavigatingToPass={isNavigatingToPass}
          activeMode={activeMode}
          deviceHeading={deviceHeading}
          showCompassElements={showCompassElements}
        />
      )}
      
      {/* Loading indicator */}
      {!mapLoaded && (
        <div className="absolute inset-0 bg-gray-800 bg-opacity-90 flex items-center justify-center z-40">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
            <p className="text-lg font-bold mb-2">Loading Hunt Map</p>
            <p className="text-sm opacity-75">Initializing map...</p>
          </div>
        </div>
      )}
      
      {error && <div className="text-red-400">Error!</div>}
    </div>
  );
}