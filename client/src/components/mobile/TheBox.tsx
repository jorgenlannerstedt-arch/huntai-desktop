import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import CammoResource from '@assets/Figma/cammoResurs 1.svg';

interface TheBoxProps {
  huntName: string;
  passName: string;
  userName: string;
  distanceToPass: number;
  isNavigatingToPass: boolean;
  onNavigateToPass: () => void;
  huntMode: 'waiting' | 'started';
  selectedMode: 'sleep' | 'active' | null;
  onModeSelect: (mode: 'sleep' | 'active') => void;
}

export default function TheBox({
  huntName,
  passName,
  userName,
  distanceToPass,
  isNavigatingToPass,
  onNavigateToPass,
  huntMode,
  selectedMode,
  onModeSelect
}: TheBoxProps) {
  const [isMinimized, setIsMinimized] = useState(false);

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  return (
    <div className="absolute top-0 left-0 right-0 z-40">
      {/* Full-width box that spans edge to edge */}
      <div 
        className="w-full text-white transition-all duration-300"
        style={{
          backgroundImage: `url(${CammoResource})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          height: isMinimized ? '60px' : '160px'
        }}
      >
        {/* Top bar with minimize button - always visible */}
        <div className="flex items-center justify-between p-4">
          <div className="flex-1">
            <h2 className="text-lg font-bold">{huntName}</h2>
            <p className="text-sm text-gray-300">{userName} • {passName}</p>
          </div>
          
          {/* Minimize/Maximize button */}
          <button
            onClick={toggleMinimize}
            className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors"
          >
            {isMinimized ? (
              <ChevronDown className="w-6 h-6" />
            ) : (
              <ChevronUp className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Expandable content - only visible when not minimized */}
        {!isMinimized && (
          <div className="px-4 pb-4">
            {/* Distance display */}
            {isNavigatingToPass && (
              <div className="mb-4">
                <p className="text-sm text-gray-300">Avstånd till {passName}:</p>
                <p className="text-xl font-bold">{distanceToPass.toFixed(0)}m</p>
              </div>
            )}

            {/* Navigation button or mode selection */}
            {!isNavigatingToPass ? (
              <button
                onClick={onNavigateToPass}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-lg font-bold transition-colors"
              >
                Navigera till {passName}
              </button>
            ) : huntMode === 'waiting' ? (
              selectedMode ? (
                <div className="text-center">
                  <p className="text-sm text-gray-300 mb-2">Valt läge:</p>
                  <p className="text-lg font-bold">
                    {selectedMode === 'sleep' ? 'Stör ej' : 'Visa aktivitet'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300 text-center mb-3">Välj läge:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onModeSelect('sleep')}
                      className="bg-gray-700 hover:bg-gray-600 text-white py-2 px-3 rounded font-bold transition-colors"
                    >
                      Stör ej
                    </button>
                    <button
                      onClick={() => onModeSelect('active')}
                      className="bg-blue-600 hover:bg-blue-500 text-white py-2 px-3 rounded font-bold transition-colors"
                    >
                      Visa aktivitet
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="text-center">
                <p className="text-lg font-bold text-green-400">Jakten har startat</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}