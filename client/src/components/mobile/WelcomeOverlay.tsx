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
      className={`absolute top-0 left-0 right-0 z-50 transition-all duration-700 ease-out ${
        isVisible 
          ? 'transform translate-y-0 opacity-100' 
          : 'transform -translate-y-full opacity-0'
      }`}
      style={{ width: '100vw' }}
    >
      {/* Background Container with SVG - Full Viewport Width */}
      <div className="relative">
        {/* Camouflage Background - Full Viewport Width, No Rounded Corners */}
        <img 
          src={CammoResource} 
          alt="Camouflage background"
          className="w-full h-auto max-h-48 object-cover shadow-lg"
          style={{ 
            width: '100vw',
            minWidth: '100vw'
          }}
        />
        
        {/* Content Overlay */}
        <div className="absolute inset-0 flex flex-col justify-center px-6 py-4">
          {/* Welcome Text - Left aligned, same size as user name */}
          <div className="text-white mb-2 text-left" style={{ fontFamily: 'Rockwell, serif' }}>
            <div className="font-bold text-base mb-1">
              Välkommen till: {huntName}
            </div>
            
            {/* User info and Såt info - Left aligned */}
            <div className="flex justify-between items-center w-full text-base font-normal mb-3">
              <span>{userName}</span>
              <span>Såt {currentSat} av {totalSats}</span>
            </div>
          </div>

          {/* Help Text */}
          <div 
            className="text-white font-bold text-base mb-4 text-left"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Klicka nedan för att navigera till ditt pass
          </div>

          {/* Navigation Button - Larger size */}
          <button
            onClick={onNavigateToPass}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-12 rounded-lg transition-colors shadow-lg self-start"
            style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '20px',
              borderRadius: '10px',
              paddingTop: '20px'
            }}
          >
            {passName}
          </button>
        </div>
      </div>
    </div>
  );
}