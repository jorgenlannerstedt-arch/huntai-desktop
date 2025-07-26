import { ChevronLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';

export default function HuntQRCode() {
  const [, setLocation] = useLocation();
  const [qrCodeData, setQrCodeData] = useState<string>('');

  // Fetch current hunt information for QR code generation
  const { data: huntData } = useQuery({
    queryKey: ['/api/mobile-hunt/18/my-assignments'],
    select: (data) => data
  });

  useEffect(() => {
    // Generate QR code data for hunt access
    // This creates a unique code for hunt ID 18 that can be used for:
    // 1. Guest hunter activation
    // 2. Quick login for registered hunters
    // 3. Hunt verification access
    if (huntData) {
      const qrData = {
        huntId: 18,
        huntName: "Morgonjakten vid Bergvik",
        property: "Bergvik",
        accessType: "hunt_access",
        timestamp: Date.now(),
        // Avoid confusion with WeHunt codes - this is Huntbase specific
        provider: "huntbase"
      };
      setQrCodeData(JSON.stringify(qrData));
    }
  }, [huntData]);

  // Query to fetch QR code from server
  const { data: qrCodeUrl, isLoading: isLoadingQR } = useQuery({
    queryKey: ['/api/hunt-qr-code/18'],
    enabled: !!huntData
  });

  return (
    <div className="min-h-screen relative" style={{ 
      backgroundColor: '#8a8a8a', // Lighter grey background matching menu style
      paddingTop: '80px' // Account for navigation bar
    }}>
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4" style={{
        paddingTop: '24px' // Adjust for dynamic island
      }}>
        <button
          onClick={() => setLocation('/mobile?menu=open')}
          className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        <h1 
          className="text-xl font-semibold text-white text-center flex-1"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          QR-kod för jakten
        </h1>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Content */}
      <div className="px-6 py-8 space-y-6">
        {/* QR Code Display */}
        <div className="bg-white rounded-2xl p-8 shadow-lg">
          <div className="text-center space-y-4">
            <h2 
              className="text-2xl font-bold text-gray-800"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Morgonjakten vid Bergvik
            </h2>
            
            {/* QR Code */}
            <div className="flex justify-center my-8">
              <div className="bg-white p-4 rounded-lg shadow-inner border-2 border-gray-200">
                {qrCodeUrl ? (
                  <img 
                    src={qrCodeUrl as string} 
                    alt="Hunt QR Code" 
                    className="w-48 h-48"
                  />
                ) : (
                  <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      {isLoadingQR ? (
                        <>
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-500 mx-auto mb-2"></div>
                          <span className="text-gray-500">Genererar QR-kod...</span>
                        </>
                      ) : (
                        <span className="text-gray-500">QR-kod kunde inte laddas</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <p className="text-gray-600 text-sm leading-relaxed">
              Denna QR-kod kan användas för:
            </p>
            
            <div className="space-y-2 text-sm text-gray-700">
              <div className="flex items-start space-x-2">
                <span className="text-green-600 font-bold">•</span>
                <span>Gästjägare kan verifiera sin åtkomst</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-blue-600 font-bold">•</span>
                <span>Registrerade jägare får snabb inloggning</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-orange-600 font-bold">•</span>
                <span>Fungerar både i webbläsare och mobilapp</span>
              </div>
            </div>
          </div>
        </div>

        {/* Hunt Information */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
          <h3 
            className="text-lg font-semibold text-white mb-4"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Jaktinformation
          </h3>
          
          <div className="space-y-3 text-white">
            <div className="flex justify-between">
              <span className="text-gray-300">Jaktmark:</span>
              <span className="font-medium">Bergvik</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Jakt-ID:</span>
              <span className="font-medium">#18</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Format:</span>
              <span className="font-medium">Universal länk</span>
            </div>
          </div>
        </div>

        {/* Important Note */}
        <div className="bg-orange-100 border-l-4 border-orange-500 p-4 rounded-r-lg">
          <div className="flex items-start">
            <div className="ml-3">
              <p className="text-sm text-orange-700 font-medium">
                Viktigt att veta
              </p>
              <p className="text-sm text-orange-600 mt-1">
                Universal QR-kod som fungerar både nu (webbläsare) och senare (mobilapp). 
                Ska inte förväxlas med WeHunt-koder - detta är specifikt för Huntbase.
              </p>
            </div>
          </div>
        </div>

        {/* Share Instructions */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
          <h3 
            className="text-lg font-semibold text-white mb-3"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Så här delar du koden
          </h3>
          
          <div className="space-y-3 text-sm text-white">
            <p>1. Ta en skärmbild av QR-koden ovan</p>
            <p>2. Skicka till jägare som behöver åtkomst</p>
            <p>3. De skannar med kameran - öppnas i webbläsare</p>
            <p>4. Efter app-lansering: öppnar mobilappen direkt</p>
          </div>
        </div>
      </div>
    </div>
  );
}