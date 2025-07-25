import { useEffect, useState, useRef, memo } from 'react';

interface GPSLockedCompassProps {
  userLocation: { lat: number; lng: number } | null;
  mapInstance: any;
  showRings: boolean;
  deviceHeading: number;
  isNavigatingToPass?: boolean;
  passLocation?: { lat: number; lng: number };
  distanceToPass?: number;
  directionToPass?: number;
  hasConfirmedArrival?: boolean;
}

function GPSLockedCompassComponent({ 
  userLocation, 
  mapInstance, 
  showRings, 
  deviceHeading,
  isNavigatingToPass = false,
  passLocation,
  distanceToPass = 0,
  directionToPass = 0,
  hasConfirmedArrival = false
}: GPSLockedCompassProps) {
  const [screenPosition, setScreenPosition] = useState<{ x: number; y: number } | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const lastUpdateTime = useRef<number>(0);
  
  // Component render tracking removed

  // Track map bearing for tilt compensation
  const [mapBearing, setMapBearing] = useState(0);

  // Update screen position and map bearing when map moves or user location changes
  useEffect(() => {
    if (!mapInstance || !userLocation || !showRings) {
      setScreenPosition(null);
      return;
    }

    const updatePosition = () => {
      try {
        // Throttle updates to prevent flickering - only update every 100ms
        const now = Date.now();
        if (lastUpdateTime.current && (now - lastUpdateTime.current) < 100) {
          return;
        }
        lastUpdateTime.current = now;

        // Convert GPS coordinates to screen coordinates - center on user location
        const point = mapInstance.project([userLocation.lng, userLocation.lat]);
        
        // Use actual user GPS position without constraints for accurate compass centering
        setScreenPosition({ x: point.x, y: point.y });
        
        // Get map bearing for tilt compensation
        setMapBearing(mapInstance.getBearing());
      } catch (error) {
        console.error('GPS compass positioning error:', error);
      }
    };

    // Update position immediately
    updatePosition();

    // Update position when map moves, zooms, or rotates (throttled)
    mapInstance.on('move', updatePosition);
    mapInstance.on('zoom', updatePosition);
    mapInstance.on('rotate', updatePosition);

    return () => {
      mapInstance.off('move', updatePosition);
      mapInstance.off('zoom', updatePosition);
      mapInstance.off('rotate', updatePosition);
    };
  }, [mapInstance, userLocation, showRings]);

  if (!showRings || !screenPosition || !userLocation) {
    console.log('🧭 Compass hidden - showRings:', showRings, 'screenPosition:', !!screenPosition, 'userLocation:', !!userLocation);
    return null;
  }
  
  console.log('🧭 Compass rendering - showRings:', showRings, 'screenPosition:', screenPosition, 'userLocation:', userLocation);

  // Calculate zoom-based ring sizes (meters to pixels)
  const zoom = mapInstance.getZoom();
  const metersPerPixel = 40075016.686 * Math.abs(Math.cos(userLocation.lat * Math.PI / 180)) / Math.pow(2, zoom + 8);
  
  const ring100Size = Math.max(20, 100 / metersPerPixel); // 100m ring, min 20px
  const ring120Size = Math.max(24, 120 / metersPerPixel); // 120m cone, min 24px
  const ring200Size = Math.max(40, 200 / metersPerPixel); // 200m ring, min 40px

  return (
    <div className="absolute inset-0 pointer-events-none z-[5]">
      {/* GPS-locked compass rings */}
      <div
        ref={compassRef}
        className="absolute pointer-events-none"
        style={{
          left: screenPosition.x,
          top: screenPosition.y,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {/* 100m ring (inner) */}
        <div 
          className="absolute rounded-full border-2 border-white/40 pointer-events-none"
          style={{
            width: ring100Size * 2,
            height: ring100Size * 2,
            left: -ring100Size,
            top: -ring100Size,
          }}
        />
        
        {/* 200m ring (outer) */}
        <div 
          className="absolute rounded-full border-2 border-white/60 pointer-events-none"
          style={{
            width: ring200Size * 2,
            height: ring200Size * 2,
            left: -ring200Size,
            top: -ring200Size,
          }}
        />

        {/* Red north marker dot on compass ring - rotates with device and compensates for map tilt */}
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `rotate(${-deviceHeading - mapBearing}deg)`,
            transition: 'transform 0.15s cubic-bezier(0.4, 0.0, 0.2, 1)',
          }}
        >
          <div 
            className="absolute bg-white rounded-full pointer-events-none"
            style={{
              width: '6px',
              height: '6px',
              left: '-3px',
              top: -ring200Size,
              transform: 'translate(-50%, -50%)',
            }}
          />
        </div>
        
        {/* Distance labels - smaller diagonal text as requested */}
        <div 
          className="absolute text-white font-bold pointer-events-none transform -translate-x-1/2"
          style={{
            top: -ring200Size * 0.7, // Position diagonally
            left: ring200Size * 0.7,
            fontSize: '12px', // Smaller size as requested
            color: 'white',
            textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
            zIndex: 100,
          }}
        >
          200m
        </div>
        <div 
          className="absolute text-white font-bold pointer-events-none transform -translate-x-1/2"
          style={{
            top: -ring100Size * 0.7, // Position diagonally  
            left: ring100Size * 0.7,
            fontSize: '10px', // Smaller size as requested
            color: 'white', 
            textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
            zIndex: 100,
          }}
        >
          100m
        </div>

        {/* Cardinal directions (N, E, S, W) around 200m ring - rotates with device and compensates for map tilt */}
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `rotate(${-deviceHeading - mapBearing}deg)`,
            transition: 'transform 0.15s cubic-bezier(0.4, 0.0, 0.2, 1)',
          }}
        >
          <div 
            className="absolute text-white/80 text-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
            style={{
              top: -ring200Size - 25,
              left: 0,
            }}
          >
            N
          </div>
          <div 
            className="absolute text-white/80 text-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
            style={{
              top: 0,
              left: ring200Size + 25,
            }}
          >
            E
          </div>
          <div 
            className="absolute text-white/80 text-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
            style={{
              top: ring200Size + 25,
              left: 0,
            }}
          >
            S
          </div>
          <div 
            className="absolute text-white/80 text-lg pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
            style={{
              top: 0,
              left: -ring200Size - 25,
            }}
          >
            W
          </div>
        </div>

        {/* Direction cone extending to 120m with fade-out tip - wider cone, smoother movement */}
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `rotate(${deviceHeading + mapBearing}deg)`,
            transition: 'transform 0.25s cubic-bezier(0.4, 0.0, 0.2, 1)',
          }}
        >
          <svg 
            width={ring120Size * 2} 
            height={ring120Size * 2} 
            viewBox={`0 0 ${ring120Size * 2} ${ring120Size * 2}`}
            className="absolute"
            style={{
              left: -ring120Size,
              top: -ring120Size,
            }}
          >
            <defs>
              {/* Gradient for fade-out effect */}
              <linearGradient id="coneGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="rgba(59, 130, 246, 0.4)" stopOpacity="1" />
                <stop offset="70%" stopColor="rgba(59, 130, 246, 0.3)" stopOpacity="1" />
                <stop offset="100%" stopColor="rgba(59, 130, 246, 0.1)" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {/* Blue directional cone extending to 120m with much wider angle */}
            <path
              d={`M${ring120Size} ${ring120Size} L${ring120Size - 35} 5 L${ring120Size + 35} 5 Z`}
              fill="url(#coneGradient)"
            />
            {/* White outline for cone sides only - not the tip or front edge */}
            <path
              d={`M${ring120Size} ${ring120Size} L${ring120Size - 35} 5`}
              fill="none"
              stroke="rgba(255, 255, 255, 0.8)"
              strokeWidth="2"
              strokeLinecap="butt"
            />
            <path
              d={`M${ring120Size} ${ring120Size} L${ring120Size + 35} 5`}
              fill="none"
              stroke="rgba(255, 255, 255, 0.8)"
              strokeWidth="2"
              strokeLinecap="butt"
            />
          </svg>
        </div>

        {/* Navigation Arrow to Current Pass - green arrow pointing to pass location - FORCE VISIBLE FOR DEBUG */}
        {!hasConfirmedArrival && (
          <div
            className="absolute pointer-events-none"
            style={{
              transform: `rotate(${directionToPass}deg)`,
              transition: 'transform 0.3s ease-out',
            }}
          >
            {/* Green navigation arrow */}
            <svg 
              width="40" 
              height="40" 
              viewBox="0 0 40 40"
              className="absolute"
              style={{
                left: -20,
                top: -ring200Size - 10, // Position outside 200m ring
              }}
            >
              <path
                d="M20 5 L15 15 L20 12 L25 15 Z"
                fill="#22c55e"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </svg>
            
            {/* Distance display - force show even with 0 distance for debug */}
            <div 
              className="absolute text-white font-bold text-sm"
              style={{
                left: -15,
                top: -ring200Size - 35,
                textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
              }}
            >
              {distanceToPass > 0 ? (
                distanceToPass < 1000 ? `${distanceToPass}m` : `${(distanceToPass/1000).toFixed(1)}km`
              ) : (
                "S2" // Show target pass when no distance calculated
              )}
            </div>
          </div>
        )}
        
        {/* Legacy line to pass - keeping for reference */}
        {false && isNavigatingToPass && passLocation && !hasConfirmedArrival && (
          <div
            className="absolute pointer-events-none"
            style={{
              // Convert geographic bearing to CSS rotation and compensate for map tilt (North = -90°, East = 0°, South = 90°, West = 180°)
              transform: `rotate(${directionToPass - 90 + mapBearing}deg)`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s cubic-bezier(0.4, 0.0, 0.2, 1)',
            }}
          >
            <div
              className="absolute"
              style={{
                width: `${Math.min(ring200Size, 200)}px`, // Line extends to 200m or ring size, whichever is smaller
                height: '6px', // Thicker arrow line
                backgroundColor: 'rgba(249, 115, 22, 0.8)',
                borderRadius: '3px',
                left: '0px',
                top: '-3px',
                boxShadow: '0 0 8px rgba(249, 115, 22, 0.4)',
              }}
            />
            {/* Larger arrowhead at the end of the line */}
            <div
              className="absolute"
              style={{
                left: `${Math.min(ring200Size, 200) - 12}px`, // Moved back for larger arrow
                top: '-9px', // Adjusted for larger arrow
                width: '0',
                height: '0',
                borderLeft: '12px solid rgba(249, 115, 22, 0.8)', // Larger arrow
                borderTop: '9px solid transparent', // Larger arrow
                borderBottom: '9px solid transparent', // Larger arrow
                filter: 'drop-shadow(0 0 4px rgba(249, 115, 22, 0.4))',
              }}
            />
          </div>
        )}


      </div>
    </div>
  );
}

// Memoize component to prevent unnecessary re-renders
export const GPSLockedCompass = memo(GPSLockedCompassComponent, (prevProps, nextProps) => {
  // Only re-render if significant changes occur (ultra-low threshold for smoothest motion)
  const significantHeadingChange = Math.abs(nextProps.deviceHeading - prevProps.deviceHeading) > 1;
  const otherPropsChanged = 
    prevProps.showRings !== nextProps.showRings ||
    prevProps.mapInstance !== nextProps.mapInstance ||
    prevProps.userLocation?.lat !== nextProps.userLocation?.lat ||
    prevProps.userLocation?.lng !== nextProps.userLocation?.lng;
  
  // Re-render only if significant heading change or other props changed
  return !significantHeadingChange && !otherPropsChanged;
});