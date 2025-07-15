import React from 'react';

interface WindIndicatorProps {
  windSpeed: number;
  windDirection: number;
  huntDate: string;
}

// Add wind flow animation styles
const windFlowStyles = `
  @keyframes windFlow {
    0% {
      transform: scaleY(1);
      opacity: 1;
    }
    50% {
      transform: scaleY(0.7);
      opacity: 0.8;
    }
    100% {
      transform: scaleY(1);
      opacity: 1;
    }
  }
  
  .wind-arrow {
    animation: windFlow 3s ease-in-out infinite;
    transform-origin: 50% 100%;
  }
`;

const WindIndicator: React.FC<WindIndicatorProps> = ({ windSpeed, windDirection, huntDate }) => {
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
    <>
      <style>{windFlowStyles}</style>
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
          
          {/* Wind direction arrow - pointing where wind flows (add 180° to meteorological direction) */}
          <div 
            className="absolute inset-0 flex items-center justify-center"
            style={{ transform: `rotate(${windDirection + 180}deg)` }}
          >
            <svg width="64" height="64" viewBox="0 0 64 64" className="absolute">
              {/* Arrow line from center to edge - animated length */}
              <line 
                x1="32" 
                y1="32" 
                x2="32" 
                y2="6" 
                stroke="#2563eb" 
                strokeWidth="2"
                className="wind-arrow"
              />
              {/* Arrow head - animated with line */}
              <polygon 
                points="32,6 28,12 36,12" 
                fill="#2563eb"
                className="wind-arrow"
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
    </>
  );
};

export default WindIndicator;