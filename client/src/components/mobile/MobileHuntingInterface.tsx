import { useState, useEffect } from 'react';
import CammoResource from '@assets/Figma/cammoResurs 1.svg';
import { ChevronUp, ChevronDown } from 'lucide-react';

interface MobileHuntingInterfaceProps {
  isNavigatingToPass: boolean;
  huntMode: 'waiting' | 'started';
  selectedMode: 'sleep' | 'active' | null;
  buttonChoice: 'sleep' | 'active' | 'waiting_active' | 'waiting_sleep' | null;
  distanceToPass: number;
  passName: string;
  userName: string;
  huntName: string;
  onModeSelect: (mode: 'sleep' | 'active') => void;
  onNavigateToPass: () => void;
}

export default function MobileHuntingInterface({
  isNavigatingToPass,
  huntMode,
  selectedMode,
  buttonChoice,
  distanceToPass,
  passName,
  userName,
  huntName,
  onModeSelect,
  onNavigateToPass
}: MobileHuntingInterfaceProps) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [camoBoxVisible, setCamoBoxVisible] = useState(false);

  // Show different interface states based on navigation progress
  const getStatusText = () => {
    if (!isNavigatingToPass) {
      return `${userName} - ${passName}`;
    }
    
    if (huntMode === 'waiting' && !selectedMode) {
      return "Inväntar jaktstart";
    }
    
    if (huntMode === 'waiting' && selectedMode === 'sleep') {
      return "Stör ej - Inväntar jaktstart";
    }
    
    if (huntMode === 'waiting' && selectedMode === 'active') {
      return "Visa aktivitet - Inväntar jaktstart";
    }
    
    if (huntMode === 'started') {
      return "Jakten har startat";
    }
    
    return "Redo för jakt";
  };

  // Calculate if user is close to pass (within 50m)
  const isAtPass = distanceToPass <= 50 && distanceToPass > 0;
  const shouldShowModeButtons = isNavigatingToPass && isAtPass && !selectedMode;

  return (
    <>
      {/* Initial Navigation Button - Show until navigation starts */}
      {!isNavigatingToPass && (
        <div className="absolute top-16 left-4 right-4 z-50">
          <div 
            className="relative w-full"
            style={{
              backgroundImage: `url(${CammoResource})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              borderRadius: '12px',
              overflow: 'hidden'
            }}
          >
            <div className="bg-black bg-opacity-40 p-6 text-center">
              <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                {huntName}
              </h2>
              <p className="text-white mb-4" style={{ fontFamily: 'Rockwell, serif' }}>
                {userName} - {passName}
              </p>
              <button
                onClick={onNavigateToPass}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-bold"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                Navigera till {passName}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camo Box - Your sophisticated interface from yesterday */}
      {isNavigatingToPass && (
        <div className="absolute top-16 left-4 right-4 z-50">
          <div 
            className="relative w-full transition-all duration-300"
            style={{
              backgroundImage: `url(${CammoResource})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              borderRadius: '12px',
              overflow: 'hidden'
            }}
          >
            <div className="bg-black bg-opacity-50 p-4">
              {/* Status and Distance Display */}
              <div className="text-center mb-4">
                <div className="text-white text-lg font-bold mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                  {getStatusText()}
                </div>
                {distanceToPass > 0 && (
                  <div className="text-orange-300 text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
                    {distanceToPass.toFixed(0)}m till {passName}
                  </div>
                )}
              </div>

              {/* Mode Selection Buttons - Show when at pass */}
              {shouldShowModeButtons && (
                <div className="space-y-3 mb-4">
                  <button
                    onClick={() => onModeSelect('sleep')}
                    className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Stör ej
                  </button>
                  <button
                    onClick={() => onModeSelect('active')}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Visa aktivitet
                  </button>
                </div>
              )}

              {/* Toggle Button */}
              <div className="flex justify-center">
                <button
                  onClick={() => setShowOverlay(!showOverlay)}
                  className="text-white hover:text-orange-300 transition-colors"
                >
                  {showOverlay ? (
                    <ChevronUp className="w-6 h-6" />
                  ) : (
                    <ChevronDown className="w-6 h-6" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-screen "Stör ej" overlay */}
      {selectedMode === 'sleep' && huntMode === 'waiting' && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-90 flex items-center justify-center">
          <div className="text-center text-white p-8">
            <div className="text-2xl font-bold mb-4" style={{ fontFamily: 'Rockwell, serif' }}>
              Stör ej läge
            </div>
            <div className="text-lg mb-6" style={{ fontFamily: 'Rockwell, serif' }}>
              Inväntar jaktstart...
            </div>
            <button
              onClick={() => onModeSelect('active')}
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-medium"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Visa aktivitet
            </button>
          </div>
        </div>
      )}
    </>
  );
}