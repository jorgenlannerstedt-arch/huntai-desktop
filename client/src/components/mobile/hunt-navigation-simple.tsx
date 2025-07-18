import React from 'react';
import { MapPin } from 'lucide-react';

interface HuntNavigationSimpleProps {
  user: {
    firstName: string;
    lastName: string;
  };
  huntData: {
    title: string;
    assignedPass: string;
    currentSat: number;
    totalSats: number;
  };
}

export default function HuntNavigationSimple({
  user,
  huntData
}: HuntNavigationSimpleProps) {
  console.log('HuntNavigationSimple rendered', { user, huntData });
  
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Simple green background */}
      <div className="absolute inset-0 z-0 bg-green-200">
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-green-800">
            <MapPin className="w-16 h-16 mx-auto mb-2" />
            <p className="text-lg font-medium">Kartvy</p>
            <p className="text-sm">Hunt Navigation Test</p>
          </div>
        </div>
      </div>

      {/* Simple overlay */}
      <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
        <div 
          className="w-full max-w-sm mx-auto rounded-lg shadow-lg p-6"
          style={{ 
            backgroundColor: 'rgba(128, 0, 32, 0.85)',
            backdropFilter: 'blur(10px)'
          }}
        >
          <h1 className="text-white text-lg font-bold mb-2">
            Välkommen till {huntData.title}
          </h1>
          <p className="text-white mb-2">{user.firstName}</p>
          <p className="text-white mb-4">
            Såt {huntData.currentSat}/{huntData.totalSats}
          </p>
          <button
            className="w-full bg-orange-500 text-white font-bold rounded-lg py-3"
            onClick={() => console.log('Navigate to pass clicked')}
          >
            {huntData.assignedPass}
          </button>
        </div>
      </div>
    </div>
  );
}