import React from 'react';
import { Wind } from 'lucide-react';

interface WindIndicatorProps {
  windSpeed: number;
  windDirection: number;
  huntDate: string;
}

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
    <div className="absolute top-4 left-4 z-50 bg-white bg-opacity-90 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-gray-200">
      <div className="flex items-center gap-2 mb-1">
        <Wind 
          className="h-4 w-4 text-blue-600" 
          style={{ transform: `rotate(${windDirection}deg)` }}
        />
        <span className="text-sm font-medium text-gray-900">
          {windSpeed.toFixed(1)} m/s
        </span>
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-600">
        <span>{getCompassDirection(windDirection)}</span>
        <span>•</span>
        <span>{formatDate(huntDate)}</span>
      </div>
    </div>
  );
};

export default WindIndicator;