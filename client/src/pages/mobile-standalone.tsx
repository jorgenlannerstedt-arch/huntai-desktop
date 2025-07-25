import { useState } from 'react';

export default function MobileStandalone() {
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

  // After button press - show simple map placeholder
  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center text-white">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Navigation Started</h1>
          <p className="text-lg">Loading map and GPS...</p>
        </div>
      </div>
    </div>
  );
}