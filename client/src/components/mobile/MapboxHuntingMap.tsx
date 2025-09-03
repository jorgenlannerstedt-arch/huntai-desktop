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
  safetyParticipantsData?: Array<{id: number; name: string; lat: number; lng: number; role: string}>;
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
  userProperties?: any[]; // CRITICAL: Add userProperties prop
  user?: any; // CRITICAL: Add user prop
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
  safetyParticipantsData = [], // Safety participants (Hundförare and Drev) data
  hideAllPasses = false,
  hideCurrentStand: propsHideCurrentStand = false,
  targetPassName: propsTargetPassName = null,
  selectedPassName = "",
  selectedAreaName = null,
  huntMode = 'waiting',
  hasProperties = true,
  userProperties = [], // CRITICAL: Add userProperties with default
  user = null // CRITICAL: Add user with default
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

      // Add marker to map with role-specific z-index - Create safe popup
      const popupContainer = document.createElement('div');
      popupContainer.className = 'p-2';
      
      const nameDiv = document.createElement('div');
      nameDiv.className = 'font-bold';
      nameDiv.textContent = participant.name;
      
      const roleDiv = document.createElement('div');
      roleDiv.className = 'text-sm text-gray-600';
      roleDiv.textContent = participant.role;
      
      const passDiv = document.createElement('div');
      passDiv.className = 'text-sm text-gray-600';
      passDiv.textContent = `Pass: ${participant.assignedPass}`;
      
      popupContainer.appendChild(nameDiv);
      popupContainer.appendChild(roleDiv);
      popupContainer.appendChild(passDiv);

      const marker = new mapboxgl.Marker(markerElement)
        .setLngLat([participant.longitude, participant.latitude])
        .setPopup(new mapboxgl.Popup().setDOMContent(popupContainer))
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
        
        // Create safe label container
        const labelContainer = document.createElement('div');
        labelContainer.style.cssText = `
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
        `;
        
        // Different content for Hundförare (no pass) vs others
        if (participant.role === 'Hundförare') {
          const nameDiv = document.createElement('div');
          nameDiv.style.cssText = 'font-size: 12px; font-weight: 500; line-height: 1.1;';
          nameDiv.textContent = participant.name.split(' ')[0];
          labelContainer.appendChild(nameDiv);
        } else {
          const nameDiv = document.createElement('div');
          nameDiv.style.cssText = 'font-size: 12px; font-weight: 500; line-height: 1.1;';
          nameDiv.textContent = participant.name;
          labelContainer.appendChild(nameDiv);
          
          const passDiv = document.createElement('div');
          passDiv.style.cssText = 'font-size: 10px; opacity: 0.8; line-height: 1.1;';
          passDiv.textContent = participant.assignedPass;
          labelContainer.appendChild(passDiv);
        }
        
        labelElement.appendChild(labelContainer);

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

  // Use authenticated user's actual properties from database - NO hardcoded boundaries for security
  const safeUserProperties = Array.isArray(userProperties) ? userProperties : [];
  console.log('🗺️ MapboxHuntingMap DEBUG - hasProperties:', hasProperties, 'userProperties:', safeUserProperties?.length, 'firstProperty:', safeUserProperties?.[0]?.name);
  
  // Debug the actual property structure
  console.log('🗺️ PROPERTY STRUCTURE DEBUG:', safeUserProperties[0]);
  console.log('🗺️ Available property keys:', safeUserProperties[0] ? Object.keys(safeUserProperties[0]) : 'none');
  
  const bergvikProperty = (hasProperties && safeUserProperties.length > 0) ? {
    id: safeUserProperties[0]?.id || 1,
    name: safeUserProperties[0]?.name || "Property",
    boundaries: safeUserProperties[0]?.boundaryCoordinates || [],
    boundaryCoordinates: safeUserProperties[0]?.boundaryCoordinates || [], // Also add this for compatibility
    huntingStands: [
      // Legacy stands disabled when using passLocation - prevents duplicate markers
    ],
    huntingAreas: safeUserProperties[0]?.huntingAreas || []
  } : { 
    id: 0,
    name: "Loading...", 
    boundaries: [], 
    boundaryCoordinates: [], // Add this for compatibility
    huntingStands: [], 
    huntingAreas: [] 
  };
  
  console.log('🗺️ MapboxHuntingMap DEBUG - bergvikProperty:', bergvikProperty.name, 'boundaries:', bergvikProperty.boundaries?.length, 'areas:', bergvikProperty.huntingAreas?.length);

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

      // Simple load event handling
      map.current.on('load', () => {
        console.log('🗺️ Map loaded, adding boundaries immediately');
        setMapLoaded(true);
        
        // Add boundaries right away
        console.log('🗺️ Map load - checking for boundaries:', bergvikProperty.boundaries?.length);
        if (bergvikProperty.boundaries && bergvikProperty.boundaries.length > 0) {
          console.log('🗺️ Map load - calling addPropertyToMap with boundaries');
          addPropertyToMap(bergvikProperty);
          addHuntersToMap();
        } else {
          console.log('🗺️ Map load - no boundaries available yet');
        }
        
        if (onMapReady && map.current) {
          onMapReady(map.current);
        }
      });
      
      // Set up click handler
      map.current.on('click', (e) => {
        if (currentPopupRef.current && !(e.originalEvent.target as HTMLElement)?.closest('.mapboxgl-marker')) {
          currentPopupRef.current.remove();
          currentPopupRef.current = null;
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

      // Remove the backup timer since we're using immediate approach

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

  // Effect to add boundaries when data becomes available - use stable dependency
  useEffect(() => {
    const boundaryLength = bergvikProperty.boundaries?.length || 0;
    if (mapLoaded && boundaryLength > 0) {
      console.log('🗺️ Boundaries data available - adding to map:', boundaryLength, 'coordinates');
      addPropertyToMap(bergvikProperty);
    }
  }, [mapLoaded, bergvikProperty.boundaries?.length]);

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
      // Handle both array format [lng, lat] and object format {longitude, latitude}
      let lng, lat;
      if (Array.isArray(coord)) {
        [lng, lat] = coord;
      } else if (coord && typeof coord === 'object') {
        lng = coord.longitude || coord.lng;
        lat = coord.latitude || coord.lat;
      }
      
      if (typeof lng === 'number' && typeof lat === 'number' && !isNaN(lng) && !isNaN(lat)) {
        bounds.extend([lng, lat]);
      } else {
        console.warn('🔴 Invalid coordinate:', coord);
      }
    });
    
    // Add padding and zoom to show entire hunting area
    map.current.fitBounds(bounds, {
      padding: 50,
      duration: 2000, // 2 second smooth animation to show entire area
    });
    
    console.log('🎯 Showing entire jaktområde for 3 seconds...');
    
    // After showing entire area, zoom to specific pass if available - BUT NOT during briefing or waiting
    if (passLocation && huntMode === 'started') {
      setTimeout(() => {
        // CRITICAL: Re-check huntMode inside timeout to prevent delayed zoom during briefing or waiting
        if (map.current && huntMode === 'started' && passLocation) {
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

  // Removed effect - handling in load event instead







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
            console.log('🔥 STYLE LOAD EVENT - Calling addPropertyToMap with boundaries:', bergvikProperty.boundaries?.length);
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
"></div>
      </div>
    `;

    const targetMarker = new mapboxgl.Marker(targetMarkerElement)
      .setLngLat([targetLng, targetLat])
.setPopup((() => {
        const popupDiv = document.createElement('div');
        popupDiv.className = 'p-2';
        
        const titleDiv = document.createElement('div');
        titleDiv.className = 'font-bold';
        titleDiv.textContent = targetPassName || 'Target Pass';
        
        const descDiv = document.createElement('div');
        descDiv.className = 'text-sm text-gray-600';
        descDiv.textContent = 'Navigation target';
        
        popupDiv.appendChild(titleDiv);
        popupDiv.appendChild(descDiv);
        
        return new mapboxgl.Popup().setDOMContent(popupDiv);
      })())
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
        
        // Create marker content using safe DOM methods
        const container = document.createElement('div');
        container.style.cssText = 'display: flex; flex-direction: column; align-items: center;';
        
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '32');
        svg.setAttribute('height', '40');
        svg.setAttribute('viewBox', '0 0 24 30');
        svg.setAttribute('fill', 'none');
        svg.style.cssText = 'filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));';
        
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2Z');
        path.setAttribute('fill', '#f97316');
        path.setAttribute('stroke', 'white');
        path.setAttribute('stroke-width', '2');
        
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '9');
        circle.setAttribute('r', '3');
        circle.setAttribute('fill', 'white');
        
        svg.appendChild(path);
        svg.appendChild(circle);
        
        const label = document.createElement('div');
        label.style.cssText = `
          color: white;
          font-family: 'Rockwell', serif;
          font-size: 12px;
          font-weight: bold;
          text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
          white-space: nowrap;
          text-align: center;
          margin-top: -2px;
        `;
        label.textContent = passName;
        
        container.appendChild(svg);
        container.appendChild(label);
        passMarkerElement.appendChild(container);

        // Create popup content using safe DOM methods
        const popupContainer = document.createElement('div');
        popupContainer.className = 'p-2';
        
        const nameDiv = document.createElement('div');
        nameDiv.className = 'font-bold';
        nameDiv.textContent = passName;
        
        const descDiv = document.createElement('div');
        descDiv.className = 'text-sm text-gray-600';
        descDiv.textContent = 'Your current pass';
        
        popupContainer.appendChild(nameDiv);
        popupContainer.appendChild(descDiv);

        new mapboxgl.Marker(passMarkerElement)
          .setLngLat([currentUserStand?.longitude || 0, currentUserStand?.latitude || 0])
          .setPopup(new mapboxgl.Popup().setDOMContent(popupContainer))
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
        
        // ALWAYS show current user's assigned pass for navigation (regardless of showLabels) - during started mode
        if (stand.name === passName && huntMode === 'started') return true;
        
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
        
        // Create different marker types based on standType using safe DOM methods
        let markerElement: HTMLElement;
        
        if ((stand as any).standType && (stand as any).standType === 'parking') {
          // Blue parking marker with white "P"
          const container = document.createElement('div');
          container.style.cssText = 'display: flex; flex-direction: column; align-items: center;';
          
          const icon = document.createElement('div');
          icon.style.cssText = `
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
          `;
          icon.textContent = 'P';
          
          const label = document.createElement('div');
          label.style.cssText = `
            color: white;
            font-family: 'Rockwell', serif;
            font-size: ${markerSizeObj.fontSize};
            font-weight: bold;
            text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
            white-space: nowrap;
            text-align: center;
            margin-top: 2px;
          `;
          label.textContent = stand.name;
          
          container.appendChild(icon);
          container.appendChild(label);
          markerElement = container;
        } else if ((stand as any).standType && (stand as any).standType === 'gathering_place') {
          // Brown gathering place marker with house icon
          const container = document.createElement('div');
          container.style.cssText = 'display: flex; flex-direction: column; align-items: center;';
          
          const icon = document.createElement('div');
          icon.style.cssText = `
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
          `;
          icon.textContent = '🏠';
          
          const label = document.createElement('div');
          label.style.cssText = `
            color: white;
            font-family: 'Rockwell', serif;
            font-size: ${markerSizeObj.fontSize};
            font-weight: bold;
            text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
            white-space: nowrap;
            text-align: center;
            margin-top: 2px;
          `;
          label.textContent = stand.name;
          
          container.appendChild(icon);
          container.appendChild(label);
          markerElement = container;
        } else if ((stand as any).standType && (stand as any).standType === 'sub_area') {
          // Såt area label
          const label = document.createElement('div');
          label.style.cssText = `
            background: rgba(255, 255, 255, 0.9);
            border: 1px solid #ccc;
            border-radius: 8px;
            padding: 4px 8px;
            font-size: 12px;
            font-weight: 500;
            color: #666;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            white-space: nowrap;
          `;
          label.textContent = stand.name;
          markerElement = label;
        } else {
          // Default hunting stand marker
          const container = document.createElement('div');
          container.style.cssText = 'display: flex; flex-direction: column; align-items: center;';
          
          // Create SVG element safely
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('width', markerSizeObj.width.toString());
          svg.setAttribute('height', markerSizeObj.height.toString());
          svg.setAttribute('viewBox', '0 0 24 30');
          svg.setAttribute('fill', 'none');
          svg.style.cssText = 'filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));';
          
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', 'M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22S19 14.25 19 9C19 5.13 15.87 2 12 2Z');
          path.setAttribute('fill', markerColor);
          path.setAttribute('stroke', 'white');
          path.setAttribute('stroke-width', '2');
          
          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          circle.setAttribute('cx', '12');
          circle.setAttribute('cy', '9');
          circle.setAttribute('r', '3');
          circle.setAttribute('fill', 'white');
          
          svg.appendChild(path);
          svg.appendChild(circle);
          
          const label = document.createElement('div');
          label.style.cssText = `
            color: white;
            font-family: 'Rockwell', serif;
            font-size: ${markerSizeObj.fontSize};
            font-weight: bold;
            text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
            white-space: nowrap;
            text-align: center;
            margin-top: -2px;
          `;
          label.textContent = stand.name;
          
          container.appendChild(svg);
          container.appendChild(label);
          markerElement = container;
        }
        
        passMarkerElement.appendChild(markerElement);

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
          const popupContent = document.createElement('div');
          popupContent.className = 'p-2';
          
          const nameDiv = document.createElement('div');
          nameDiv.className = 'font-bold';
          nameDiv.textContent = stand.name;
          popupContent.appendChild(nameDiv);
          
          if (stand.description) {
            const descDiv = document.createElement('div');
            descDiv.className = 'text-sm text-gray-600';
            descDiv.textContent = stand.description;
            popupContent.appendChild(descDiv);
          }
          
          if ((stand as any).standType === 'parking') {
            const parkingDiv = document.createElement('div');
            parkingDiv.className = 'text-xs text-blue-600 font-bold';
            parkingDiv.textContent = '🅿️ Parking';
            popupContent.appendChild(parkingDiv);
          }
          
          if ((stand as any).standType === 'gathering_place') {
            const gatheringDiv = document.createElement('div');
            gatheringDiv.className = 'text-xs text-brown-600 font-bold';
            gatheringDiv.textContent = '🏠 Gathering Place';
            popupContent.appendChild(gatheringDiv);
          }
          
          if ((stand as any).standType === 'sub_area') {
            const subAreaDiv = document.createElement('div');
            subAreaDiv.className = 'text-xs text-gray-600 font-bold';
            subAreaDiv.textContent = '📍 Såt Area';
            popupContent.appendChild(subAreaDiv);
          }
          
          if (isCurrentPass) {
            const targetDiv = document.createElement('div');
            targetDiv.className = 'text-xs text-orange-600 font-bold';
            targetDiv.textContent = 'Magnus Navigation Target';
            popupContent.appendChild(targetDiv);
          }

          const popup = new mapboxgl.Popup({ 
            offset: 25,
            closeButton: false,
            closeOnClick: false,
            className: 'hunting-stand-popup'
          }).setDOMContent(popupContent);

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
    console.log('🔥 addPropertyToMap ENTRY - map.current:', !!map.current, 'property:', property?.name);
    if (!map.current) {
      console.log('🔥 addPropertyToMap EARLY RETURN - No map.current');
      return;
    }

    try {
      console.log('🗺️ addPropertyToMap called - SKIPPING hunting stands creation to prevent duplicates with updateAllPassMarkers');
      console.log('🔥 Property object keys:', Object.keys(property || {}));
      console.log('🔥 Property.boundaries:', property?.boundaries?.length);
      console.log('🔥 Property.boundaryCoordinates:', property?.boundaryCoordinates?.length);
      
      // DISABLED: Hunting stands creation to prevent duplicates with updateAllPassMarkers()
      // The unified updateAllPassMarkers() system now handles all hunting stand markers
      // Add property boundary if available - check both boundaries and boundaryCoordinates
      const boundaryData = property.boundaries || property.boundaryCoordinates;
      console.log('🔥 Resolved boundaryData:', boundaryData?.length);
      if (boundaryData && boundaryData.length > 0) {
        
        // Handle both array format [lat, lng] and object format {latitude, longitude}
        const coordinates = boundaryData.map((point: any) => {
          if (Array.isArray(point)) {
            // Array format: [latitude, longitude] -> [longitude, latitude] for MapboxGL
            return [point[1], point[0]];
          } else {
            // Object format: {latitude, longitude} -> [longitude, latitude]
            return [point.longitude, point.latitude];
          }
        });
        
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

        // Simple approach: just try to add it, ignore style loading issues
        try {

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

        } catch (boundaryError) {
          console.warn('Failed to add property boundary:', boundaryError);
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
    <div className={`relative w-full h-screen ${className}`} style={{ backgroundColor: '#1f2937', height: '100dvh', minHeight: '100dvh' }}>
      {/* Map container */}
      <div 
        ref={mapContainer} 
        className="w-full h-full"
        style={{ width: '100%', height: '100%', minHeight: '100%', minWidth: '100%' }}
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