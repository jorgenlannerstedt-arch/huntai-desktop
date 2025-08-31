import React, { useState } from 'react';
import { Target, MapPin, QrCode, Camera, MessageCircle, ChevronLeft } from 'lucide-react';

interface SimpleHuntingInterfaceProps {
  hasActiveHunt?: boolean;
  user?: any;
  selectedProperty?: any;
  huntData?: any;
  onBack?: () => void;
}

export default function SimpleHuntingInterface({ 
  hasActiveHunt = false, 
  user, 
  selectedProperty,
  huntData,
  onBack
}: SimpleHuntingInterfaceProps) {
  
  console.log('🔍 SIMPLE HUNTING INTERFACE - iPhone Compatible Version');
  console.log('🔍 Props:', { hasActiveHunt, hasUser: !!user, hasProperty: !!selectedProperty });

  return (
    <div className="min-h-screen relative" style={{ 
      backgroundColor: '#2d5a3d', // Dark green hunting theme
      paddingTop: '80px'
    }}>
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4" style={{
        paddingTop: '24px' // Account for iPhone notch
      }}>
        <button
          onClick={onBack || (() => window.location.href = '/mobile')}
          className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        <h1 
          className="text-xl font-semibold text-white text-center flex-1"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          {hasActiveHunt ? 'Aktivt jakt' : 'Jaktmarkskarta'}
        </h1>
        <div className="w-10" />
      </div>

      {/* Content */}
      <div className="px-6 py-8 space-y-6">
        
        {/* Property Info Card */}
        {selectedProperty && (
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="text-center space-y-2">
              <h2 
                className="text-xl font-bold text-gray-800"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                {selectedProperty.name}
              </h2>
              <p className="text-gray-600">
                {hasActiveHunt ? 'Jakt pågår' : 'Redo för jakt'}
              </p>
            </div>
          </div>
        )}

        {/* User Info */}
        {user && (
          <div className="bg-black bg-opacity-20 rounded-xl p-4">
            <div className="text-white text-center">
              <p className="font-semibold">{user.firstName} {user.lastName}</p>
              <p className="text-sm opacity-80">{user.email}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-4">
          <button
            onClick={() => window.location.href = '/mobile/hunt-qr-code'}
            className="w-full bg-white text-gray-800 rounded-xl p-4 flex items-center space-x-3 shadow-lg hover:bg-gray-50 transition-colors"
          >
            <QrCode className="w-6 h-6 text-blue-600" />
            <div className="text-left">
              <div className="font-semibold">QR-kod för jakten</div>
              <div className="text-sm text-gray-600">Visa QR-kod för gästjägare</div>
            </div>
          </button>

          <button
            onClick={() => window.location.href = '/mobile/hunt-memory'}
            className="w-full bg-white text-gray-800 rounded-xl p-4 flex items-center space-x-3 shadow-lg hover:bg-gray-50 transition-colors"
          >
            <Camera className="w-6 h-6 text-green-600" />
            <div className="text-left">
              <div className="font-semibold">Jaktminnen</div>
              <div className="text-sm text-gray-600">Dokumentera dagens jakt</div>
            </div>
          </button>

          <button
            onClick={() => window.location.href = '/mobile/contact-hunt-leader'}
            className="w-full bg-white text-gray-800 rounded-xl p-4 flex items-center space-x-3 shadow-lg hover:bg-gray-50 transition-colors"
          >
            <MessageCircle className="w-6 h-6 text-orange-600" />
            <div className="text-left">
              <div className="font-semibold">Kontakta jaktledare</div>
              <div className="text-sm text-gray-600">Skicka meddelande till ledaren</div>
            </div>
          </button>

          {hasActiveHunt && (
            <button
              onClick={() => {
                // For now, show alert - full map will be in native app
                alert('Kartan laddas bäst i den riktiga HuntAi appen. Ladda ner från App Store!');
              }}
              className="w-full bg-orange-500 text-white rounded-xl p-4 flex items-center space-x-3 shadow-lg hover:bg-orange-600 transition-colors"
            >
              <Target className="w-6 h-6" />
              <div className="text-left">
                <div className="font-semibold">Navigera till pass</div>
                <div className="text-sm opacity-90">GPS-navigation till jaktpass</div>
              </div>
            </button>
          )}
        </div>

        {/* Status Info */}
        <div className="bg-black bg-opacity-20 rounded-xl p-4 text-white text-center">
          <p className="text-sm opacity-80">
            iPhone Safari kompatibel version
          </p>
          <p className="text-xs opacity-60 mt-1">
            För full funktionalitet, ladda ner HuntAi appen
          </p>
        </div>
      </div>
    </div>
  );
}