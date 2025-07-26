import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStandTest({ onMenuOpen }: NavigateToStandProps) {
  // Wildlife alert state for hunt leader notifications
  const [wildlifeAlert, setWildlifeAlert] = useState<{
    id: string;
    message: string;
    species: string;
    timestamp: string;
    type: string;
  } | null>(null);

  // Handle wildlife alert confirmation
  const confirmWildlifeAlert = () => {
    if (wildlifeAlert) {
      // Trigger confirmation vibration
      if (navigator.vibrate) {
        // Short confirmation vibration: two quick pulses
        navigator.vibrate([100, 50, 100]);
        console.log('🔔 Confirmation vibration triggered');
      }
      
      // Remove the alert for this hunter
      const hunterName = 'Magnus Svensson';
      const alertKey = `wildlifeAlert_${hunterName}`;
      localStorage.removeItem(alertKey);
      
      // Clear the local state
      setWildlifeAlert(null);
      
      console.log(`Wildlife alert confirmed by ${hunterName}: ${wildlifeAlert.message}`);
    }
  };

  // Test function to create a wildlife alert
  const createTestAlert = () => {
    const testAlert = {
      id: '1',
      message: 'Björn har setts i området. Var extra försiktig!',
      species: 'Björn',
      timestamp: new Date().toISOString(),
      type: 'NOT_ALLOWED'
    };
    
    // Trigger vibration for wildlife alert
    if (navigator.vibrate) {
      // Strong vibration pattern for critical wildlife alert: long-short-long-short-long
      navigator.vibrate([800, 200, 800, 200, 800]);
      console.log('🔔 Wildlife alert vibration triggered');
    } else {
      console.log('🔕 Vibration not supported on this device');
    }
    
    setWildlifeAlert(testAlert);
  };

  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      <div className="absolute top-4 left-4 z-10">
        <h1 className="text-white text-xl font-bold">Mobile Hunt Test</h1>
        <button
          onClick={createTestAlert}
          className="mt-4 bg-orange-500 text-white px-4 py-2 rounded"
        >
          Test Wildlife Alert
        </button>
      </div>

      {/* Wildlife Alert Popup from Hunt Leader */}
      {wildlifeAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] px-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800" style={{ fontFamily: 'Rockwell, serif' }}>
                Viktigt meddelande
              </h3>
              <div className="flex items-center">
                <AlertTriangle className="w-5 h-5 text-red-500 mr-1" />
                <span className="text-xs text-gray-500">Jaktledare</span>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 leading-relaxed text-sm">
                {wildlifeAlert.message}
              </p>
              <div className="mt-3 text-xs text-gray-500">
                Tid: {new Date(wildlifeAlert.timestamp).toLocaleTimeString('sv-SE', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
            
            <button
              onClick={confirmWildlifeAlert}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Jag bekräftar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}