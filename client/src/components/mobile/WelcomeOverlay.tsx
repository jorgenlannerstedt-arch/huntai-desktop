import React, { useEffect, useState } from 'react';
import CammoResource from '@assets/Figma/cammoResurs 1.svg';

interface WelcomeOverlayProps {
  huntName: string;
  userName: string;
  currentSat: number;
  totalSats: number;
  passName: string;
  onNavigateToPass: () => void;
}

export default function WelcomeOverlay({
  huntName,
  userName,
  currentSat,
  totalSats,
  passName,
  onNavigateToPass
}: WelcomeOverlayProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger slide-down animation after mount
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div 
      className={`absolute top-6 left-6 right-6 z-50 transition-all duration-700 ease-out ${
        isVisible 
          ? 'transform translate-y-0 opacity-100' 
          : 'transform -translate-y-full opacity-0'
      }`}
    >
      {/* Background Container with SVG */}
      <div className="relative">
        {/* Camouflage Background */}
        <img 
          src={CammoResource} 
          alt="Camouflage background"
          className="w-full h-auto max-h-48 object-cover rounded-lg shadow-lg"
        />
        
        {/* Content Overlay */}
        <div className="absolute inset-0 flex flex-col justify-center items-center p-6 text-center">
          {/* Welcome Text */}
          <div className="text-white mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
            <div className="font-bold text-lg mb-1">
              Välkommen till: {huntName}
            </div>
            
            {/* User info and Såt info on same line */}
            <div className="flex justify-between items-center w-full text-base font-normal mb-3">
              <span>{userName}</span>
              <span>Såt {currentSat} av {totalSats}</span>
            </div>
          </div>

          {/* Help Text */}
          <div 
            className="text-white font-bold text-base mb-4"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Klicka nedan för att navigera till ditt pass
          </div>

          {/* Navigation Button */}
          <button
            onClick={onNavigateToPass}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-lg transition-colors shadow-lg"
            style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '18px',
              borderRadius: '8px'
            }}
          >
            {passName}
          </button>
        </div>
      </div>
    </div>
  );
}