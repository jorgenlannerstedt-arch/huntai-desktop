import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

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
  currentSat: number;
  totalSats: number;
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
  onModeSelect,
  currentSat,
  totalSats
}: TheBoxProps) {
  const [isMinimized, setIsMinimized] = useState(false);

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  if (isMinimized) {
    // When minimized, show only a small round button with chevron down
    return (
      <div className="absolute top-0 left-0 right-0 z-40">
        <div className="flex justify-end px-4 pt-12"> {/* Align to right side like the close button */}
          <button
            onClick={toggleMinimize}
            className="w-12 h-12 bg-gray-600 bg-opacity-90 rounded-full flex items-center justify-center hover:bg-opacity-100 transition-all shadow-lg"
          >
            <ChevronDown className="w-6 h-6 text-gray-800" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute top-0 left-0 right-0 z-40">
      {/* Full-width box that spans edge to edge */}
      <div 
        className="w-full text-white transition-all duration-300"
        style={{
          backgroundColor: '#452f19', // Brown background color
          paddingTop: '48px', // Safe spacing from dynamic island
          minHeight: isNavigatingToPass ? '140px' : '180px' // Smaller when navigating
        }}
      >
        {/* Top bar with minimize button */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex-1">
            <h2 className="text-lg font-bold">{huntName}</h2>
            <p className="text-sm text-gray-300">{userName} • Såt {currentSat} av {totalSats} • {passName}</p>
          </div>
          
          {/* Minimize button - aligned with header middle */}
          <button
            onClick={toggleMinimize}
            className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors self-center"
          >
            <ChevronUp className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="px-4 pb-4">
          {/* Distance display - compact single line when navigating */}
          {isNavigatingToPass && (
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-300">Avstånd till {passName}:</span>
              <span className="text-2xl font-bold">{distanceToPass.toFixed(0)}m</span>
            </div>
          )}

          {/* Navigation button or mode selection */}
          {!isNavigatingToPass ? (
            <button
              onClick={onNavigateToPass}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 px-4 rounded-lg font-bold transition-colors"
              style={{ paddingTop: '15px', paddingBottom: '9px' }}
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
      </div>
    </div>
  );
}