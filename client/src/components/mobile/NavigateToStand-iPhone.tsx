import React from 'react';
import { Target, QrCode, Camera } from 'lucide-react';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
  hasActiveHunt?: boolean;
  user?: any;
  selectedProperty?: any;
  huntData?: any;
}

// iPhone Safari compatible version of NavigateToStand
export default function NavigateToStandiPhone({ onMenuOpen, hasActiveHunt = false, user: propUser, selectedProperty, huntData: propHuntData }: NavigateToStandProps) {
  
  console.log('🔍 iPhone NavigateToStand component starting');
  console.log('🔍 Props:', { hasActiveHunt, hasUser: !!propUser, hasProperty: !!selectedProperty });
  
  return (
    <div className="h-screen w-full flex flex-col" style={{ background: 'linear-gradient(135deg, #1a365d 0%, #2d5a3d 100%)' }}>
      {/* Header matching your design */}
      <div className="bg-black bg-opacity-20 p-4 flex items-center justify-between" style={{ paddingTop: '40px' }}>
        <div className="text-white">
          <h1 className="text-lg font-bold">HuntAi</h1>
          <p className="text-sm opacity-80">Jaktmarkskarta</p>
        </div>
        <button 
          onClick={() => window.location.href = '/mobile'}
          className="text-white hover:text-gray-300"
        >
          ← Meny
        </button>
      </div>
      
      {/* Property Info */}
      {selectedProperty && (
        <div className="mx-4 mt-4 bg-white bg-opacity-90 rounded-lg p-4">
          <h2 className="font-semibold text-gray-800">{selectedProperty.name}</h2>
          <p className="text-gray-600 text-sm">
            {hasActiveHunt ? 'Aktivt jakt pågår' : 'Redo för jakt'}
          </p>
        </div>
      )}
      
      {/* User Info */}
      {propUser && (
        <div className="mx-4 mt-2 bg-black bg-opacity-20 rounded-lg p-3">
          <div className="text-white text-sm">
            <p className="font-semibold">{propUser.firstName} {propUser.lastName}</p>
            <p className="opacity-80">{propUser.email}</p>
          </div>
        </div>
      )}
      
      {/* Action buttons */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="space-y-4 w-full max-w-sm">
          <button
            onClick={() => window.location.href = '/mobile/hunt-qr-code'}
            className="w-full bg-orange-500 text-white py-4 px-4 rounded-lg font-medium flex items-center justify-center space-x-2"
          >
            <QrCode className="w-5 h-5" />
            <span>QR-kod för gäster</span>
          </button>
          
          <button
            onClick={() => window.location.href = '/mobile/hunt-memory'}
            className="w-full bg-blue-600 text-white py-4 px-4 rounded-lg font-medium flex items-center justify-center space-x-2"
          >
            <Camera className="w-5 h-5" />
            <span>Jaktminnen</span>
          </button>
          
          <button
            onClick={() => alert('Fullständig karta finns i HuntAi native appen. Ladda ner från App Store!')}
            className="w-full bg-green-600 text-white py-4 px-4 rounded-lg font-medium flex items-center justify-center space-x-2"
          >
            <Target className="w-5 h-5" />
            <span>Navigera till pass</span>
          </button>
          
          <div className="text-center mt-6">
            <p className="text-white text-sm opacity-80">
              iPhone Safari kompatibel version
            </p>
            <p className="text-white text-xs opacity-60 mt-1">
              Fullständig funktionalitet i native appen
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}