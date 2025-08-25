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
      }, 200); // Increased to 200ms throttle to reduce map updates and blinking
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
            className="absolute text-[10px] text-white font-medium pointer-events-none"
            style={{
              left: `${radius100m * 0.6}px`,
              top: `-${radius100m * 0.6}px`,
              zIndex: 29,
              textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.7)',
              transform: 'translate(-50%, -50%)'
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
            className="absolute text-[10px] text-white font-medium pointer-events-none"
            style={{
              left: `${radius200m * 0.6}px`,
              top: `-${radius200m * 0.6}px`,
              zIndex: 29,
              textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.7)',
              transform: 'translate(-50%, -50%)'
            }}
          >
            200m
          </div>
        )}

        {/* Compass directions outside 100m ring - only in active mode and when showCompassElements is true */}
        {activeMode && showCompassElements && (
          <>
            {/* North - Red dot for Pass navigation */}
            <div 
              className="absolute pointer-events-none"
              style={{
                left: `-4px`, // Half width of dot for centering
                top: `-${radius100m + 25}px`,
                zIndex: 31,
                width: '8px',
                textAlign: 'center'
              }}
            >
              <div 
                className="w-2 h-2 bg-red-500 rounded-full mx-auto"
                style={{
                  boxShadow: '0 0 4px rgba(239, 68, 68, 0.6)'
                }}
              />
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

        {/* Orange navigation arrow pointing to current pass - only show when navigating */}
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

        {/* Central GPS marker removed - using Mapbox marker instead */}
      </div>
    </div>
  );
}

// Get Mapbox token from environment
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

// Enhanced token debugging
console.log('🔧 MAPBOX TOKEN DEBUG:');
console.log('   Token exists:', !!MAPBOX_TOKEN);
console.log('   Token length:', MAPBOX_TOKEN?.length || 0);
console.log('   Token prefix:', MAPBOX_TOKEN?.substring(0, 10) || 'none');

if (!MAPBOX_TOKEN || MAPBOX_TOKEN.length < 50) {
  console.error('❌ MAPBOX TOKEN INVALID - Length:', MAPBOX_TOKEN?.length || 0);
  console.error('   Expected length: ~89 characters starting with pk.');
} else {

}

// Bergvik coordinates (actual from database)
const BERGVIK_COORDS: [number, number] = [18.388554, 59.290707];

interface MapboxHuntingMapProps {
  className?: string;
  propertyId?: number;
  userLocation?: {lat: number; lng: number} | null;
  deviceOrientation?: number;
  hundforareData?: Array<{id: number; name: string; lat: number; lng: number; role: string}>;
  onMapReady?: (map: mapboxgl.Map) => void;
  onPassClick?: (passId: number, passName: string) => void;
  showLabels?: boolean;
  mapStyle?: 'outdoors' | 'satellite' | 'light';
  isNavigatingToPass?: boolean;
  passLocation?: {lat: number; lng: number};
  distanceToPass?: number;
  directionToPass?: number;
  showCompassElements?: boolean;
  passName?: string;
  allAssignedPasses?: Array<{ standName: string; description: string; lat: number; lng: number; isSelected?: boolean }>;
  allHuntingStands?: Array<{ id: number; name: string; latitude: number; longitude: number; description?: string }>;
  hideAllPasses?: boolean;
  hideCurrentStand?: boolean;
  targetPassName?: string | null;
  selectedPassName?: string;
  selectedAreaName?: string | null;
  huntMode?: 'briefing' | 'waiting' | 'started';
  hasProperties?: boolean;
}

export default function MapboxHuntingMap({ 
  className = "", 
  propertyId = 1, 
  userLocation, 
  deviceOrientation = 0,
  onMapReady,
  onPassClick,
  showLabels: externalShowLabels = true,
  mapStyle: externalMapStyle = 'light',
  isNavigatingToPass = false,
  passLocation,
  distanceToPass = 0,
  directionToPass = 0,
  showCompassElements = true,
  passName = "S2", // Will be overridden by props
  allAssignedPasses = [], // All assigned passes for the hunter
  allHuntingStands = [], // All hunting stands at the property
  hundforareData = [], // Hundförare data
  hideAllPasses = false,
  hideCurrentStand: propsHideCurrentStand = false,
  targetPassName: propsTargetPassName = null,
  selectedPassName = "",
  selectedAreaName = null,
  huntMode = 'waiting',
  hasProperties = true
}: MapboxHuntingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const userLocationMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const lastMapRotation = useRef<number>(0);
  const [hideCurrentStand, setHideCurrentStand] = useState(false);
  const [targetPassName, setTargetPassName] = useState<string | null>(null);

  

  // Weather API disabled - wind functionality removed per user request
  // const { data: weatherData } = useQuery(...);
  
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
    participants: hasProperties ? [
      // Don't include Magnus as participant marker - he's only shown when "Find my location" is pressed
      { 
        name: "Erik Johansson", 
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
    ] : []
  };

  // Current user's assigned pass - dynamically based on props  
  const userAssignedPass = { 
    name: "Magnus Svensson", 
    assignedPass: passLocation ? "Current Pass" : "S1", 
    latitude: passLocation?.lat || 59.285876, 
    longitude: passLocation?.lng || 18.395489 
  };



  // Add hunters and Hundförare to map
  const addHuntersToMap = useCallback(() => {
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

    // Don't add new markers if no data
    if (!map.current || !currentHunt.participants) return;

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
      
      // Set z-index for all hunters below mobile interface elements
      const markerDomElement = marker.getElement();
      if (participant.role === 'Hundförare') {
        markerDomElement.style.zIndex = '4'; // Higher than hunters but well below interface
      } else {
        markerDomElement.style.zIndex = '3'; // Standard hunter z-index well below interface
      }

      // Add text label below hunter marker (controlled by showLabels - same as rings)
      if (showLabels) {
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
        
        // Set z-index for labels below mobile interface elements
        const labelDomElement = labelMarker.getElement();
        if (participant.role === 'Hundförare') {
          labelDomElement.style.zIndex = '6'; // Higher than hunter labels but below interface
        } else {
          labelDomElement.style.zIndex = '5'; // Standard hunter label z-index below interface
        }
      }
    });
  }, [currentHunt, showLabels]);

  // Add user location marker when location is available
  useEffect(() => {
    if (!map.current || !userLocation) return;

    // Remove existing user marker if any
    const existingMarkers = document.querySelectorAll('.user-location-marker');
    existingMarkers.forEach(marker => marker.remove());

    // Create user marker (blue dot for Magnus)
    const userMarkerElement = document.createElement('div');
    userMarkerElement.className = 'user-location-marker';
    userMarkerElement.style.zIndex = '8'; // Explicit z-index below mobile interface
    userMarkerElement.innerHTML = `
      <div style="
        background-color: #3b82f6;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      "></div>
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
    
    // Set user marker z-index below mobile interface but above other markers
    const userMarkerDomElement = userMarker.getElement();
    userMarkerDomElement.style.zIndex = '8'; // Highest marker but well below interface elements
  }, [userLocation]);

  // Zoom to selected area when selectedAreaName changes - BUT NOT during briefing or waiting
  useEffect(() => {
    if (!map.current || !mapLoaded || !selectedAreaName || huntMode === 'briefing' || huntMode === 'waiting') return;

    // Find the selected area in bergvikProperty huntingAreas
    const selectedArea = bergvikProperty.huntingAreas.find((area: any) => area.name === selectedAreaName);
    if (!selectedArea) {
      console.log('🎯 Area not found for zoom:', selectedAreaName);
      return;
    }

    console.log('🎯 Zooming to selected area:', selectedAreaName);

    // Calculate bounds for the selected area
    const bounds = new mapboxgl.LngLatBounds();
    selectedArea.coordinates.forEach((coord: any) => {
      bounds.extend([coord.longitude, coord.latitude]);
    });

    // Zoom to the selected area with smooth animation
    map.current.fitBounds(bounds, {
      padding: 50,
      duration: 1500,
      maxZoom: 16
    });
  }, [selectedAreaName, mapLoaded, huntMode]);

  // Actual Bergvik property data from database (complete boundary) - only show if user has properties
  const bergvikProperty = hasProperties ? {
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
      // Legacy stands disabled when using passLocation - prevents duplicate markers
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
  } : { boundaries: [], huntingStands: [], huntingAreas: [] };

  useEffect(() => {
    if (!mapContainer.current) return;
    
    // Check token availability
    if (!MAPBOX_TOKEN) {
      console.error('❌ MAPBOX TOKEN MISSING - Check .env file for VITE_MAPBOX_ACCESS_TOKEN');
      setError('Mapbox access token not found. Please check environment variables.');
      return;
    }
    
    // Set token ONCE - clear any conflicts from other components
    console.log('🔧 MapboxHuntingMap setting token, length:', MAPBOX_TOKEN.length);
    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      // Initialize map - always start with Bergvik center to show entire area first
      const initialCenter: [number, number] = [BERGVIK_COORDS[0], BERGVIK_COORDS[1]];
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: getStyleUrl(mapStyle),
        center: initialCenter,
        zoom: 12, // Start wider to show entire area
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
        // console.log('Map loaded - adding initial data');
        setMapLoaded(true);
        
        // Close popup when clicking on empty map areas (not on markers)
        map.current!.on('click', (e) => {
          // Only close popup if not clicking on a marker
          if (currentPopupRef.current && !(e.originalEvent.target as HTMLElement)?.closest('.mapboxgl-marker')) {
            currentPopupRef.current.remove();
            currentPopupRef.current = null;
          }
        });
        
        // Add Bergvik property data ONCE on load
        if (map.current) {
          addPropertyToMap(bergvikProperty);
          addHuntersToMap(); // Only add hunters once on initial load
          
          // Initial startup: Show entire hunting area first, then navigate to pass
          zoomToEntireHuntingArea();
        }

        // Notify parent component that map is ready
        if (onMapReady && map.current) {
          onMapReady(map.current);
        }
      });

      map.current.on('error', (e) => {
        console.error('❌ Mapbox error:', e);
        console.error('❌ Error details:', e.error);
        console.error('❌ Error type:', e.type);
        console.error('❌ Full error object:', JSON.stringify(e, null, 2));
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

  // Function to zoom to entire hunting area on startup
  const zoomToEntireHuntingArea = () => {
    if (!map.current) return;
    
    console.log('🎯 Starting zoom sequence: showing entire hunting area first');
    console.log('🎯 ZOOM SAFETY CHECK - huntMode:', huntMode, 'passLocation:', passLocation);
    console.log('🎯 ZOOM SAFETY CHECK - bergvikProperty.boundaries:', bergvikProperty.boundaries);
    
    // Calculate bounds of entire Bergvik property using boundary coordinates
    const coordinates = bergvikProperty.boundaries;
    if (!coordinates || !Array.isArray(coordinates) || coordinates.length === 0) {
      console.log('🎯 No boundary coordinates - using S2 center point for mobile');
      // Use S2 coordinates as fallback center point with appropriate zoom - BUT NOT during briefing or waiting
      if (passLocation && huntMode !== 'briefing' && huntMode !== 'waiting') {
        map.current.jumpTo({
          center: [passLocation.lng, passLocation.lat],
          zoom: 15
        });
        console.log('🎯 Centered on pass location for mobile');
      } else {
        // Use known Bergvik center coordinates (default for briefing mode and when no pass location)
        map.current.jumpTo({
          center: [18.385824, 59.2788], // S2 coordinates as center
          zoom: 14
        });
        console.log('🎯 Centered on default Bergvik location for mobile');
      }
      return;
    }
    
    const bounds = new mapboxgl.LngLatBounds();
    coordinates.forEach(coord => {
      bounds.extend([coord.longitude, coord.latitude]);
    });
    
    // Add padding and zoom to show entire hunting area
    map.current.fitBounds(bounds, {
      padding: 50,
      duration: 2000, // 2 second smooth animation to show entire area
    });
    
    console.log('🎯 Showing entire jaktområde for 3 seconds...');
    
    // After showing entire area, zoom to specific pass if available - BUT NOT during briefing or waiting
    if (passLocation && huntMode !== 'briefing' && huntMode !== 'waiting') {
      setTimeout(() => {
        // CRITICAL: Re-check huntMode inside timeout to prevent delayed zoom during briefing or waiting
        if (map.current && huntMode !== 'briefing' && huntMode !== 'waiting' && passLocation) {
          console.log('🎯 Now transitioning to specific pass:', passLocation);
          map.current.flyTo({
            center: [passLocation.lng, passLocation.lat],
            zoom: 15,
            duration: 2000 // 2 second transition to specific pass
          });
        } else {
          console.log('🎯 Skipping delayed zoom - huntMode:', huntMode, 'passLocation:', passLocation);
        }
      }, 3000); // Wait 3 seconds to show entire area first
    }
  };

  // Restore property and hunters - minimal approach without re-renders
  useEffect(() => {
    if (map.current && mapLoaded) {
      addPropertyToMap(bergvikProperty);
      addHuntersToMap(); // Re-enabled with stable approach
    }
  }, [mapLoaded]); // Removed addAllAssignedPasses from here - will be called separately







  // Duplicate marker useEffect removed - using the middle marker instead

  // Device orientation - direct compass update without state changes
  useEffect(() => {
    if (typeof deviceOrientation === 'number') {
      // Update compass rotation directly without triggering re-renders
      setDeviceHeading(deviceOrientation);
    }
  }, [deviceOrientation]);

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

      // Re-enabled map style changes with optimized approach
      const newStyleUrl = getStyleUrl(mapStyle);
      const currentStyleUrl = map.current.getStyle().sprite;
      
      // Only change style if it's actually different
      if (!currentStyleUrl || !currentStyleUrl.includes(mapStyle)) {
        map.current.setStyle(newStyleUrl);
        
        // Re-add data when style loads
        map.current.once('style.load', () => {
          if (map.current) {
            addPropertyToMap(bergvikProperty);
            setTimeout(() => {
              addHuntersToMap();
              updateAllPassMarkers();
            }, 100);
          }
        });
      }
    }
  }, [mapStyle, mapLoaded]);

  // DISABLED: This was causing frequent re-renders during hunting mode changes
  // Re-add property data when hideCurrentStand changes to handle S1 visibility
  useEffect(() => {
    if (map.current && mapLoaded) {
      // console.log('Property data re-add triggered - DISABLED to prevent flickering');
      // addPropertyToMap(bergvikProperty); // DISABLED
      // addHuntersToMap(); // DISABLED
    }
  }, [hideCurrentStand, mapLoaded]);



  // Add target pass marker when navigating via "Visa pass"
  const addTargetPassMarker = useCallback((targetLat: number, targetLng: number, targetPassName?: string) => {
    if (!map.current) return;

    // Remove any existing target pass markers
    const existingTargetMarkers = document.querySelectorAll('.target-pass-marker');
    existingTargetMarkers.forEach(marker => {
      let element = marker as Element;
      while (element && !element.classList.contains('mapboxgl-marker')) {
        element = element.parentElement!;
      }
      if (element) {
        element.remove();
      }
    });

    // Create distinctive target pass marker (larger, red color)
    const targetMarkerElement = document.createElement('div');
    targetMarkerElement.className = 'target-pass-marker';
    targetMarkerElement.style.zIndex = '7'; // Explicit z-index below mobile interface
    targetMarkerElement.innerHTML = `
      <div style="
        width: 24px;
        height: 24px;
        background-color: #ef4444;
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        position: relative;
      ">
        <div style="
          position: absolute;
          top: -35px;
          left: 50%;
          transform: translateX(-50%);
          background-color: rgba(239, 68, 68, 0.9);
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: bold;
          white-space: nowrap;
          pointer-events: none;
        ">${targetPassName || 'Target'}</div>
      </div>
    `;

    const targetMarker = new mapboxgl.Marker(targetMarkerElement)
      .setLngLat([targetLng, targetLat])
      .setPopup(new mapboxgl.Popup().setHTML(`
        <div class="p-2">
          <div class="font-bold">${targetPassName || 'Target Pass'}</div>
          <div class="text-sm text-gray-600">Navigation target</div>
        </div>
      `))
      .addTo(map.current!);
    
    // Set z-index for target marker below mobile interface
    const targetMarkerDomElement = targetMarker.getElement();
    targetMarkerDomElement.style.zIndex = '7'; // High priority but well below interface elements
    
    console.log('🎯 Added target pass marker for:', targetPassName, 'at', targetLat, targetLng);
  }, []);

  // DISABLED: Old addAllAssignedPasses system - replaced by unified updateAllPassMarkers
  // This was creating conflicts with the target pass marker system

  // Helper function to check if hunter at pass is ready - placeholder for future implementation
  const checkHunterReadyStatus = useCallback((passName: string): boolean => {
    // TODO: Connect to real hunter readiness data from hunt leader system
    // This will check the database for hunters who have pressed "I am ready for the hunt"
    // For now, return false (no hunters ready)
    return false;
  }, []);

  // Store markers to avoid recreating them all
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const previousStandCount = useRef<number>(0);
  const currentPopupRef = useRef<mapboxgl.Popup | null>(null);

  // Optimized pass marker system - update only what changed
  const updateAllPassMarkers = useCallback(() => {
    if (!map.current || !mapLoaded) return;

    // BRIEFING/WAITING MODE: Show other passes but NOT the user's assigned pass
    const isBriefingMode = huntMode === 'briefing' || huntMode === 'waiting';
    if (isBriefingMode) {
      console.log('🎯 BRIEFING/WAITING MODE: Showing other passes but hiding user assigned pass:', passName, 'huntMode:', huntMode);
    }

    // ALWAYS clean up all existing markers first to prevent duplicates
    const allExistingMarkers = document.querySelectorAll('.assigned-pass-marker, .pass-marker, .pass-label, .target-pass-marker');
    console.log('🧹 Cleaning up all existing markers:', allExistingMarkers.length);
    allExistingMarkers.forEach(marker => {
      let element = marker as Element;
      while (element && !element.classList.contains('mapboxgl-marker')) {
        element = element.parentElement!;
      }
      if (element) {
        element.remove();
      }
    });
    markersRef.current.clear();

    // DISABLED: Target pass marker system to prevent double markers
    // The unified hunting stands system now handles all markers including navigation targets
    
    // DISABLED: Individual current user pass marker - now handled by unified hunting stands system
    // This prevents double markers when the hunting stands system is active
    if (false && passLocation && passName && !targetPassName && (!allHuntingStands || !allHuntingStands.some(stand => stand.name === passName))) {
      // Find the current user's pass in the hunting stands data
      const currentUserStand = allHuntingStands?.find(stand => stand.name === passName);
      if (currentUserStand) {
        const passMarkerElement = document.createElement('div');
        passMarkerElement.className = 'assigned-pass-marker current-user-pass';
        passMarkerElement.style.cursor = 'pointer';
        passMarkerElement.style.zIndex = '1001'; // Higher than other passes
        
        passMarkerElement.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center;">
            <svg width="32" height="40" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
              <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2Z" fill="#f97316" stroke="white" stroke-width="2"/>
              <circle cx="12" cy="9" r="3" fill="white"/>
            </svg>
            <div style="
              color: white;
              font-family: 'Rockwell', serif;
              font-size: 12px;
              font-weight: bold;
              text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
              white-space: nowrap;
              text-align: center;
              margin-top: -2px;
            ">${passName}</div>
          </div>
        `;

        new mapboxgl.Marker(passMarkerElement)
          .setLngLat([currentUserStand?.longitude || 0, currentUserStand?.latitude || 0])
          .setPopup(new mapboxgl.Popup().setHTML(`
            <div class="p-2">
              <div class="font-bold">${passName}</div>
              <div class="text-sm text-gray-600">Your current pass</div>
            </div>
          `))
          .addTo(map.current!);
        
        console.log('🎯 Showing current user pass marker:', passName);
      }
    }

    // Always show current user's assigned pass for navigation (even when labels hidden)
    if (allHuntingStands && allHuntingStands.length > 0) {
      // Filter to show hunting stands intelligently - performance optimized
      const standsToShow = allHuntingStands.filter(stand => {
        // During briefing/waiting: HIDE user's assigned pass but show everything else
        if (isBriefingMode) {
          if (stand.name === passName) return false; // Hide user's assigned pass
          // Show all other hunting stands during briefing/waiting for situational awareness
          return true;
        }
        
        // ALWAYS show current user's assigned pass for navigation (regardless of showLabels) - BUT NOT during briefing/waiting
        if (stand.name === passName && huntMode !== 'briefing' && huntMode !== 'waiting') return true;
        
        // Show other markers only when eye button is enabled
        if (!showLabels) return false;
        
        // Show assigned passes from hunt invitation
        if (allAssignedPasses?.some(pass => pass.standName === stand.name)) return true;
        
        // Show waypoint types (parking, gathering places, sub areas)
        if ((stand as any).standType && ['parking', 'gathering_place', 'sub_area'].includes((stand as any).standType)) return true;
        
        // Show selected pass in pass selection mode
        if (selectedPassName && stand.name === selectedPassName) return true;
        
        // Show all regular hunting stands (no limits)
        if (!(stand as any).standType || ((stand as any).standType && (stand as any).standType === 'pass')) {
          return true; // Show all hunting stands when eye button is enabled
        }
        
        return false;
      });
      
      // Performance: Reduced logging - only log when count changes significantly
      if (standsToShow.length !== previousStandCount.current) {
        console.log('🎯 Showing', standsToShow.length, 'markers (', 
          standsToShow.filter(s => s.name === passName).length, 'navigation,',
          standsToShow.filter(s => allAssignedPasses?.some(p => p.standName === s.name)).length, 'assigned,',
          standsToShow.filter(s => (s as any).standType).length, 'waypoints,',
          standsToShow.filter(s => !(s as any).standType).length, 'regular)'
        );
        previousStandCount.current = standsToShow.length;
      }
      
      standsToShow.forEach(stand => {
        // CRITICAL: "S2" !== "2" - these are different hunting stands
        const isCurrentPass = stand.name === passName;
        const isSelectedPass = selectedPassName && stand.name === selectedPassName;
        
        let markerColor = '#6b7280'; // Default grey for all passes
        let markerSize = 24; // Default size
        
        if (isSelectedPass) {
          markerColor = '#f97316'; // Orange for selected pass in pass selection
          markerSize = 32; // Larger size for selected pass
        } else if (isCurrentPass && passName) {
          markerColor = '#f97316'; // Orange ONLY for Magnus's current navigation target when there's a specific passName
        }
        
        // Check if this pass is selected in pass selection mode
        if (isSelectedPass) {
          markerColor = '#f97316'; // Orange for selected pass
          console.log('🎯 Highlighting selected pass:', stand.name, 'with orange color');
        }
        
        // Reduced logging for performance
        
        const passMarkerElement = document.createElement('div');
        passMarkerElement.className = 'assigned-pass-marker hunting-stand-marker';
        passMarkerElement.setAttribute('data-stand-id', stand.id.toString());
        passMarkerElement.style.cursor = 'pointer';
        passMarkerElement.style.zIndex = '1000'; // High z-index to ensure visibility above map layers
        
        // Make navigation target pass bigger than other markers
        const markerSizeObj = isCurrentPass && passName ? { width: 36, height: 45, fontSize: '14px' } : 
                              isSelectedPass ? { width: 32, height: 40, fontSize: '12px' } : 
                              { width: 24, height: 30, fontSize: '10px' };
        
        // Create different marker types based on standType
        let markerContent = '';
        
        if ((stand as any).standType && (stand as any).standType === 'parking') {
          // Blue parking marker with white "P"
          markerContent = `
            <div style="display: flex; flex-direction: column; align-items: center;">
              <div style="
                width: 20px;
                height: 20px;
                background: #2563eb;
                border: 2px solid white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                color: white;
                font-size: 12px;
                font-weight: bold;
                font-family: Arial, sans-serif;
              ">P</div>
              <div style="
                color: white;
                font-family: 'Rockwell', serif;
                font-size: ${markerSizeObj.fontSize};
                font-weight: bold;
                text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
                white-space: nowrap;
                text-align: center;
                margin-top: 2px;
              ">${stand.name}</div>
            </div>
          `;
        } else if ((stand as any).standType && (stand as any).standType === 'gathering_place') {
          // Brown gathering place marker with house icon
          markerContent = `
            <div style="display: flex; flex-direction: column; align-items: center;">
              <div style="
                width: 20px;
                height: 20px;
                background: #8b6f47;
                border: 2px solid white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                color: white;
                font-size: 10px;
              ">🏠</div>
              <div style="
                color: white;
                font-family: 'Rockwell', serif;
                font-size: ${markerSizeObj.fontSize};
                font-weight: bold;
                text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
                white-space: nowrap;
                text-align: center;
                margin-top: 2px;
              ">${stand.name}</div>
            </div>
          `;
        } else if ((stand as any).standType && (stand as any).standType === 'sub_area') {
          // Såt area label
          markerContent = `
            <div style="
              background: rgba(255, 255, 255, 0.9);
              border: 1px solid #ccc;
              border-radius: 8px;
              padding: 4px 8px;
              font-size: 12px;
              font-weight: 500;
              color: #666;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              white-space: nowrap;
            ">${stand.name}</div>
          `;
        } else {
          // Default hunting stand marker
          markerContent = `
            <div style="display: flex; flex-direction: column; align-items: center;">
              <svg width="${markerSizeObj.width}" height="${markerSizeObj.height}" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
                <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2Z" fill="${markerColor}" stroke="white" stroke-width="2"/>
                <circle cx="12" cy="9" r="3" fill="white"/>
              </svg>
              <div style="
                color: white;
                font-family: 'Rockwell', serif;
                font-size: ${markerSizeObj.fontSize};
                font-weight: bold;
                text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
                white-space: nowrap;
                text-align: center;
                margin-top: -2px;
              ">${stand.name}</div>
            </div>
          `;
        }
        
        passMarkerElement.innerHTML = markerContent;

        // Add click handler for pass selection
        if (onPassClick) {
          passMarkerElement.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            onPassClick(stand.id, stand.name);
          });
        }

        // Create popup with improved content only if not in pass selection mode
        let marker;
        if (!onPassClick) {
          const popup = new mapboxgl.Popup({ 
            offset: 25,
            closeButton: false,
            closeOnClick: false,
            className: 'hunting-stand-popup'
          }).setHTML(`
            <div class="p-2">
              <div class="font-bold">${stand.name}</div>
              ${stand.description ? `<div class="text-sm text-gray-600">${stand.description}</div>` : ''}
              ${(stand as any).standType === 'parking' ? '<div class="text-xs text-blue-600 font-bold">🅿️ Parking</div>' : ''}
              ${(stand as any).standType === 'gathering_place' ? '<div class="text-xs text-brown-600 font-bold">🏠 Gathering Place</div>' : ''}
              ${(stand as any).standType === 'sub_area' ? '<div class="text-xs text-gray-600 font-bold">📍 Såt Area</div>' : ''}
              ${isCurrentPass ? '<div class="text-xs text-orange-600 font-bold">Magnus Navigation Target</div>' : ''}
            </div>
          `);

          marker = new mapboxgl.Marker(passMarkerElement)
            .setLngLat([stand.longitude, stand.latitude])
            .setPopup(popup)
            .addTo(map.current!);

          // Close previous popup when opening new one
          marker.getElement().addEventListener('click', () => {
            if (currentPopupRef.current && currentPopupRef.current !== popup) {
              currentPopupRef.current.remove();
            }
            currentPopupRef.current = popup;
          });
        } else {
          // No popup when in pass selection mode
          marker = new mapboxgl.Marker(passMarkerElement)
            .setLngLat([stand.longitude, stand.latitude])
            .addTo(map.current!);
        }
        
        // Set z-index to ensure markers are visible above map but below navigation
        const markerDomElement = marker.getElement();
        markerDomElement.style.zIndex = '1000';
        markerDomElement.style.position = 'absolute';
        markerDomElement.style.display = 'block';
      });
      console.log('🎯 All hunting stands processed - total markers added:', allHuntingStands.length);
    } else {
      console.log('❌ No hunting stands data available - allHuntingStands:', allHuntingStands);
    }
  }, [mapLoaded, passLocation, passName, targetPassName, showLabels, allAssignedPasses, allHuntingStands, addTargetPassMarker]);
  
  // Simplified dependency logging
  useEffect(() => {
    console.log('🔧 MapboxHuntingMap updating with', allHuntingStands?.length || 0, 'stands');
  }, [mapLoaded, allHuntingStands, selectedPassName]);

  // Update markers when any relevant state changes
  useEffect(() => {
    updateAllPassMarkers();
  }, [updateAllPassMarkers]);

  // DISABLED: Individual pass marker system - now using addAllAssignedPasses() exclusively to prevent duplicates
  // This was creating duplicate S2 markers with separate black labels
  // useEffect(() => {
  //   // Individual pass marker creation disabled - addAllAssignedPasses() handles all pass markers
  // }, [mapLoaded, passName, passLocation]);

  const addPropertyToMap = (property: any) => {
    if (!map.current) return;

    try {
      console.log('🗺️ addPropertyToMap called - SKIPPING hunting stands creation to prevent duplicates with updateAllPassMarkers');
      
      // DISABLED: Hunting stands creation to prevent duplicates with updateAllPassMarkers()
      // The unified updateAllPassMarkers() system now handles all hunting stand markers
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

        // Fit map to boundary only on initial load, not on style changes - BUT NOT during briefing or waiting
        if ((!map.current.getZoom() || map.current.getZoom() < 10) && huntMode !== 'briefing' && huntMode !== 'waiting') {
          const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => bounds.extend(coord), new mapboxgl.LngLatBounds());
          map.current.fitBounds(bounds, { padding: 50 });
        }


      }

      // DISABLED: Duplicate pass marker creation - using addAllAssignedPasses() exclusively
      // This was creating the second S2 marker with black label below it
      console.log('🎯 Pass marker creation in addPropertyToMap - DISABLED (using assigned passes system)');
      // if (passLocation && passLocation.lat && passLocation.lng) { ... } - DISABLED

      // Legacy hunting stands - COMPLETELY DISABLED when using assigned passes system
      // This was causing duplicate S2 markers - now fully disabled
      console.log('🎯 Legacy hunting stands section - SKIPPED (assigned passes system active)');

      // Skip adding Såt areas during pass navigation - not needed for hunting stand navigation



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





  return (
    <div className={`relative w-full h-full ${className}`} style={{ backgroundColor: '#1f2937' }}>
      {/* Map container */}
      <div 
        ref={mapContainer} 
        className="w-full h-full"
        style={{ width: '100vw', height: '100vh', minHeight: '100vh', minWidth: '100vw' }}
      />
      
      {/* CompassOverlay disabled to prevent duplicate GPS markers - handled in NavigateToStand */}
      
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