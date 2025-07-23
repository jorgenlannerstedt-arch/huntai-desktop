import { useEffect, useState, useRef } from 'react';

interface GPSLockedCompassProps {
  userLocation: { lat: number; lng: number } | null;
  mapInstance: any;
  showRings: boolean;
  deviceHeading: number;
}

export function GPSLockedCompass({ userLocation, mapInstance, showRings, deviceHeading }: GPSLockedCompassProps) {
  const [screenPosition, setScreenPosition] = useState<{ x: number; y: number } | null>(null);
  const compassRef = useRef<HTMLDivElement>(null);

  // Update screen position when map moves or user location changes
  useEffect(() => {
    if (!mapInstance || !userLocation || !showRings) {
      setScreenPosition(null);
      return;
    }

    let throttleTimeout: NodeJS.Timeout | null = null;

    const updatePosition = () => {
      if (throttleTimeout) return; // Skip if already scheduled
      
      throttleTimeout = setTimeout(() => {
        try {
          // Convert GPS coordinates to screen coordinates
          const point = mapInstance.project([userLocation.lng, userLocation.lat]);
          setScreenPosition({ x: point.x, y: point.y });
        } catch (error) {
          console.error('GPS compass positioning error:', error);
        }
        throttleTimeout = null;
      }, 50); // Throttle updates to 50ms to reduce flickering
    };

    // Update position immediately
    updatePosition();

    // Update position when map moves (throttled)
    mapInstance.on('move', updatePosition);
    mapInstance.on('zoom', updatePosition);

    return () => {
      mapInstance.off('move', updatePosition);
      mapInstance.off('zoom', updatePosition);
      if (throttleTimeout) {
        clearTimeout(throttleTimeout);
      }
    };
  }, [mapInstance, userLocation, showRings]);

  if (!showRings || !screenPosition || !userLocation) {
    return null;
  }

  // Calculate zoom-based ring sizes (meters to pixels)
  const zoom = mapInstance.getZoom();
  const metersPerPixel = 40075016.686 * Math.abs(Math.cos(userLocation.lat * Math.PI / 180)) / Math.pow(2, zoom + 8);
  
  const ring100Size = Math.max(20, 100 / metersPerPixel); // 100m ring, min 20px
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

        {/* Direction indicator (looking cone) */}
        <div
          className="absolute pointer-events-none"
          style={{
            transform: `rotate(${deviceHeading}deg)`,
            transition: 'transform 0.2s ease-out', // Faster, smoother transition
          }}
        >
          <svg 
            width="60" 
            height="60" 
            viewBox="0 0 60 60" 
            className="absolute"
            style={{
              left: -30,
              top: -30,
            }}
          >
            {/* Red direction triangle pointing forward */}
            <path
              d="M30 5 L22 25 L38 25 Z"
              fill="rgba(239, 68, 68, 0.8)"
              stroke="rgba(239, 68, 68, 1)"
              strokeWidth="1"
            />
            {/* White tail pointing backward */}
            <path
              d="M30 55 L26 35 L34 35 Z"
              fill="rgba(255, 255, 255, 0.6)"
              stroke="rgba(255, 255, 255, 0.8)"
              strokeWidth="1"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}