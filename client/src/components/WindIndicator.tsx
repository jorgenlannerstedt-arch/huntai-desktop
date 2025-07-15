import React, { useEffect, useState } from 'react';

interface WindIndicatorProps {
  windSpeed: number;
  windDirection: number;
  huntDate: string;
}



const WindIndicator: React.FC<WindIndicatorProps> = ({ windSpeed, windDirection, huntDate }) => {
  const [currentRotation, setCurrentRotation] = useState(0); // Start at North (0 degrees)
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Calculate target rotation (wind flow direction)
    const targetRotation = windDirection + 180;
    
    // Start animation
    setIsAnimating(true);
    
    // Animate to target rotation with ease-in at the end
    const startTime = Date.now();
    const duration = 2000; // 2 seconds
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease-in-out with stronger ease-in at the end
      const easeProgress = progress < 0.5 
        ? 2 * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      
      const rotation = easeProgress * targetRotation;
      setCurrentRotation(rotation);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    };
    
    animate();
  }, [windDirection]);
  // Convert wind direction to compass direction
  const getCompassDirection = (degrees: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(degrees / 45) % 8;
    return directions[index];
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('sv-SE', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="absolute top-4 right-4 z-50 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-gray-600">
      <div className="flex flex-col items-center gap-2">
        {/* Compass with wind direction arrow */}
        <div className="relative w-16 h-16">
          {/* Compass circle */}
          <div className="absolute inset-0 rounded-full border-2 border-gray-300 bg-gray-50">
            {/* Cardinal directions */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-700">N</div>
            <div className="absolute right-0 top-1/2 transform translate-x-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-700">E</div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 text-[10px] font-bold text-gray-700">S</div>
            <div className="absolute left-0 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-700">W</div>
          </div>
          
          {/* Center circle */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-blue-600 rounded-full z-10"></div>
          
          {/* Wind direction arrow - animated rotation from North to wind flow direction */}
          <div 
            className="absolute inset-0 flex items-center justify-center"
            style={{ transform: `rotate(${currentRotation}deg)` }}
          >
            <svg width="64" height="64" viewBox="0 0 64 64" className="absolute">
              {/* Arrow line from center to edge */}
              <line 
                x1="32" 
                y1="32" 
                x2="32" 
                y2="6" 
                stroke="#2563eb" 
                strokeWidth="2"
              />
              {/* Arrow head */}
              <polygon 
                points="32,6 28,12 36,12" 
                fill="#2563eb"
              />
            </svg>
          </div>
        </div>
        
        {/* Wind speed and info */}
        <div className="text-center">
          <div className="text-sm font-medium text-gray-900">
            {windSpeed.toFixed(1)} m/s
          </div>
          <div className="text-xs text-gray-600">
            {getCompassDirection(windDirection)} • {formatDate(huntDate)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WindIndicator;