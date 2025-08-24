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
    return null;
  }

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
            className="absolute bg-red-500 rounded-full pointer-events-none"
            style={{
              width: '6px',
              height: '6px',
              left: '-3px',
              top: -ring200Size,
              transform: 'translate(-50%, -50%)',
              boxShadow: '0 0 4px rgba(239, 68, 68, 0.6)'
            }}
          />
        </div>
        
        {/* Distance labels - positioned directly on the rings */}
        <div 
          className="absolute text-white/80 text-[10px] font-medium pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: -ring200Size * 0.707, // √2/2 for 45-degree diagonal on ring
            left: ring200Size * 0.707,
            textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.7)',
          }}
        >
          200m
        </div>
        <div 
          className="absolute text-white/80 text-[10px] font-medium pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: -ring100Size * 0.707, // √2/2 for 45-degree diagonal on ring
            left: ring100Size * 0.707,
            textShadow: '1px 1px 3px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.7)',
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

        {/* Navigation Line to Pass - 200m directional line - hide after arrival confirmation */}
        {isNavigatingToPass && passLocation && !hasConfirmedArrival && (
          console.log('🎯 COMPASS: Rendering navigation arrow - isNavigatingToPass:', isNavigatingToPass, 'passLocation:', passLocation, 'direction:', directionToPass),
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
                // Dynamic arrow length: short when close, long when far
                width: `${Math.min(distanceToPass < 200 ? Math.max(distanceToPass / 200 * ring200Size, 30) : ring200Size, 200)}px`,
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
                // Position arrowhead at end of dynamic length arrow
                left: `${Math.min(distanceToPass < 200 ? Math.max(distanceToPass / 200 * ring200Size, 30) : ring200Size, 200) - 12}px`,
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
    prevProps.userLocation?.lng !== nextProps.userLocation?.lng ||
    prevProps.isNavigatingToPass !== nextProps.isNavigatingToPass ||
    prevProps.passLocation?.lat !== nextProps.passLocation?.lat ||
    prevProps.passLocation?.lng !== nextProps.passLocation?.lng ||
    prevProps.distanceToPass !== nextProps.distanceToPass ||
    prevProps.directionToPass !== nextProps.directionToPass ||
    prevProps.hasConfirmedArrival !== nextProps.hasConfirmedArrival;
  
  // Re-render only if significant heading change or other props changed
  return !significantHeadingChange && !otherPropsChanged;
});