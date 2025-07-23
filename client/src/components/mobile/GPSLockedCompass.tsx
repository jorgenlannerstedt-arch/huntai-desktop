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
}

function GPSLockedCompassComponent({ 
  userLocation, 
  mapInstance, 
  showRings, 
  deviceHeading,
  isNavigatingToPass = false,
  passLocation,
  distanceToPass = 0,
  directionToPass = 0
}: GPSLockedCompassProps) {
  const [screenPosition, setScreenPosition] = useState<{ x: number; y: number } | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);
  const lastUpdateTime = useRef<number>(0);
  
  // Component render tracking removed

  // Update screen position when map moves or user location changes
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

        // Convert GPS coordinates to screen coordinates
        const point = mapInstance.project([userLocation.lng, userLocation.lat]);
        setScreenPosition({ x: point.x, y: point.y });
      } catch (error) {
        console.error('GPS compass positioning error:', error);
      }
    };

    // Update position immediately
    updatePosition();

    // Update position when map moves (throttled)
    mapInstance.on('move', updatePosition);
    mapInstance.on('zoom', updatePosition);

    return () => {
      mapInstance.off('move', updatePosition);
      mapInstance.off('zoom', updatePosition);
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
    <div className="absolute inset-0 pointer-events-none z-20">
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
        
        {/* Distance labels */}
        <div 
          className="absolute text-white/60 text-sm font-bold pointer-events-none transform -translate-x-1/2"
          style={{
            top: -ring200Size - 20,
            left: 0,
          }}
        >
          200m
        </div>
        <div 
          className="absolute text-white/60 text-sm font-bold pointer-events-none transform -translate-x-1/2"
          style={{
            top: -ring100Size - 20,
            left: 0,
          }}
        >
          100m
        </div>

        {/* Cardinal directions (N, E, S, W) around 200m ring */}
        <div 
          className="absolute text-white/80 text-lg font-bold pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: -ring200Size - 8,
            left: 0,
          }}
        >
          N
        </div>
        <div 
          className="absolute text-white/80 text-lg font-bold pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: 0,
            left: ring200Size + 8,
          }}
        >
          E
        </div>
        <div 
          className="absolute text-white/80 text-lg font-bold pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: ring200Size + 8,
            left: 0,
          }}
        >
          S
        </div>
        <div 
          className="absolute text-white/80 text-lg font-bold pointer-events-none transform -translate-x-1/2 -translate-y-1/2"
          style={{
            top: 0,
            left: -ring200Size - 8,
          }}
        >
          W
        </div>

        {/* Direction cone extending to 120m with fade-out tip */}
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `rotate(${deviceHeading}deg)`,
            // Remove transition to eliminate flickering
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
                <stop offset="0%" stopColor="rgba(239, 68, 68, 0.4)" stopOpacity="1" />
                <stop offset="70%" stopColor="rgba(239, 68, 68, 0.3)" stopOpacity="1" />
                <stop offset="100%" stopColor="rgba(239, 68, 68, 0.1)" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {/* Red directional cone extending to 120m with fade-out */}
            <path
              d={`M${ring120Size} ${ring120Size} L${ring120Size - 18} 5 L${ring120Size + 18} 5 Z`}
              fill="url(#coneGradient)"
            />
          </svg>
        </div>

        {/* Navigation Arrow to S1 Pass */}
        {isNavigatingToPass && passLocation && (
          <div
            className="absolute pointer-events-none"
            style={{
              transform: `rotate(${directionToPass}deg)`,
              transition: 'transform 0.3s ease-out'
            }}
          >
            <svg 
              width="120" 
              height="120" 
              viewBox="0 0 120 120" 
              className="absolute"
              style={{
                left: -60,
                top: -60,
              }}
            >
              <defs>
                {/* Gradient for navigation arrow */}
                <linearGradient id="navArrowGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="rgba(34, 197, 94, 0.9)" stopOpacity="1" />
                  <stop offset="50%" stopColor="rgba(34, 197, 94, 0.8)" stopOpacity="1" />
                  <stop offset="100%" stopColor="rgba(34, 197, 94, 0.6)" stopOpacity="1" />
                </linearGradient>
              </defs>
              {/* Green navigation arrow pointing to S1 */}
              <path
                d="M60 60 L50 10 L60 5 L70 10 Z"
                fill="url(#navArrowGradient)"
                stroke="rgba(34, 197, 94, 1)"
                strokeWidth="2"
              />
            </svg>
          </div>
        )}

        {/* Distance Display to S1 Pass */}
        {isNavigatingToPass && passLocation && (
          <div 
            className="absolute text-green-500 font-bold text-lg bg-black/70 px-3 py-1 rounded-full border-2 border-green-500 shadow-lg"
            style={{
              left: '50%',
              top: '-40px',
              transform: 'translateX(-50%)',
              whiteSpace: 'nowrap'
            }}
          >
            S1: {distanceToPass >= 1000 
              ? `${(distanceToPass / 1000).toFixed(1)}km` 
              : `${Math.round(distanceToPass)}m`}
          </div>
        )}
      </div>
    </div>
  );
}

// Memoize component to prevent unnecessary re-renders
export const GPSLockedCompass = memo(GPSLockedCompassComponent, (prevProps, nextProps) => {
  // Only re-render if significant changes occur
  const significantHeadingChange = Math.abs(nextProps.deviceHeading - prevProps.deviceHeading) > 10;
  const otherPropsChanged = 
    prevProps.showRings !== nextProps.showRings ||
    prevProps.mapInstance !== nextProps.mapInstance ||
    prevProps.userLocation?.lat !== nextProps.userLocation?.lat ||
    prevProps.userLocation?.lng !== nextProps.userLocation?.lng;
  
  // Re-render only if significant heading change or other props changed
  return !significantHeadingChange && !otherPropsChanged;
});