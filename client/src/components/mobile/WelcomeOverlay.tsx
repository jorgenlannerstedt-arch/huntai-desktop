import React, { useEffect, useState } from 'react';
import CammoResource from '@assets/Figma/cammoResurs 1.svg';
import { ChevronDown } from 'lucide-react';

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
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    // Trigger slide-down animation after mount
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const toggleDrawer = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <>
      <div 
        className={`absolute top-0 z-50 transition-all duration-500 ease-in-out ${
          isVisible 
            ? 'transform translate-y-0 opacity-100' 
            : 'transform -translate-y-full opacity-0'
        }`}
        style={{ 
          width: '100vw',
          left: '0',
          marginLeft: '-1px',
          marginRight: '-1px'
        }}
      >
        {/* Background Container with SVG - Full Viewport Width */}
        <div className={`relative transition-all duration-500 ease-in-out ${
          isExpanded ? 'transform translate-y-0 opacity-100' : 'transform -translate-y-full opacity-0'
        }`}>
          {/* Camouflage Background - Full Viewport Width, No Rounded Corners */}
          <img 
            src={CammoResource} 
            alt="Camouflage background"
            className="object-cover shadow-lg h-auto max-h-48"
            style={{ 
              width: 'calc(100vw + 2px)',
              minWidth: 'calc(100vw + 2px)',
              marginLeft: '-1px'
            }}
          />
          
          {/* Content Overlay - Only show when expanded with safe area padding */}
          {isExpanded && (
            <div className="absolute inset-0 flex flex-col justify-center px-6 py-4" style={{ 
              paddingTop: 'max(48px, calc(env(safe-area-inset-top) + 32px))',
              paddingLeft: 'max(24px, calc(env(safe-area-inset-left) + 24px))',
              paddingRight: 'max(24px, calc(env(safe-area-inset-right) + 24px))'
            }}>
              {/* Welcome Text - Regular weight "Välkommen till:", Magnus and Såt in opposite corners */}
              <div className="text-white mb-1 text-left" style={{ fontFamily: 'Rockwell, serif' }}>
                <div className="text-sm mb-1">
                  <span className="font-normal">Välkommen till:</span> <span className="font-bold">{huntName}</span>
                </div>
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="font-bold">{userName}</span>
                  <span className="font-bold">Såt {currentSat} av {totalSats}</span>
                </div>
              </div>

              {/* Help Text - Closer to user info with opacity pulsing animation */}
              <div 
                className="text-white font-bold text-base mb-1 text-left"
                style={{ 
                  fontFamily: 'Rockwell, serif',
                  animation: 'opacity-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                }}
              >
                Klicka nedan för att navigera till ditt pass
              </div>

              {/* Navigation Button - Closer to help text, leave room for drawer line */}
              <button
                onClick={onNavigateToPass}
                className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-lg transition-colors shadow-lg self-start mb-8"
                style={{ 
                  fontFamily: 'Rockwell, serif',
                  fontSize: '20px',
                  borderRadius: '10px',
                  paddingTop: '18px', // Move S1 text down 1px more
                  paddingBottom: '14px',
                  paddingLeft: '12px',
                  paddingRight: '12px',
                  width: '100%', // Same width as help text container
                  maxWidth: '400px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                {passName}
              </button>
            </div>
          )}

          {/* Drawer indicator line at bottom with more space from button */}
          <div 
            className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-20 h-8 bg-transparent cursor-pointer flex items-center justify-center"
            onClick={toggleDrawer}
          >
            <div className="w-12 h-0.5 bg-white bg-opacity-50" />
          </div>
        </div>
      </div>

      {/* Collapsed state - White circle with chevron in right corner */}
      {!isExpanded && (
        <div 
          className="absolute top-4 right-6 z-50"
        >
          <button
            onClick={toggleDrawer}
            className="bg-white rounded-full w-10 h-10 flex items-center justify-center shadow-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronDown className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      )}

      {/* Collapsed drawer toggle area */}
      {isExpanded && (
        <div 
          className="absolute top-0 left-0 right-0 z-40 h-48 cursor-pointer"
          onClick={toggleDrawer}
        />
      )}
    </>
  );
}