import React, { useState } from 'react';

export default function MobileDirect() {
  const [hasStartedNavigation, setHasStartedNavigation] = useState(false);

  // Show initial "Navigera till S2" screen when not yet started
  if (!hasStartedNavigation) {
    return (
      <div className="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
        <div className="text-center text-white space-y-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Navigera till S2</h1>
            <p className="text-lg text-gray-300">Pass: S2 • Dag 1</p>
          </div>
          
          <button
            onClick={() => {
              console.log('🎯 Starting navigation to S2');
              setHasStartedNavigation(true);
            }}
            className="px-8 py-4 bg-orange-500 text-white font-bold text-xl rounded-lg hover:bg-orange-600 transition-colors"
          >
            Navigera till S2
          </button>
          
          <div className="text-sm text-gray-400 max-w-md mx-auto">
            Tryck för att starta GPS-navigation till din tilldelade pass
          </div>
        </div>
      </div>
    );
  }

  // After button press - show map loading message
  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
      <div className="text-center text-white">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500 mx-auto mb-4"></div>
        <p className="text-lg font-medium mb-2">Startar GPS och karta...</p>
        <p className="text-sm text-gray-300">Pass: S2 • Dag 1</p>
      </div>
    </div>
  );
}