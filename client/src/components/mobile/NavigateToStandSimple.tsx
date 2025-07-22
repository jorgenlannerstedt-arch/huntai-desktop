import { useState, useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import { MessageCircle } from 'lucide-react';

export default function NavigateToStandSimple() {
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [huntStarted, setHuntStarted] = useState(false);
  const [sleepMode, setSleepMode] = useState(false);
  const mapContainer = useRef<HTMLDivElement>(null);

  // Initialize Mapbox
  useEffect(() => {
    if (!mapContainer.current) return;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [18.395489, 59.285876], // Bergvik S1 coordinates
      zoom: 16,
      accessToken: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN
    });

    map.on('load', () => {
      setMapInstance(map);
      console.log('Map loaded successfully');
    });

    return () => map.remove();
  }, []);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(location);
          console.log('User location obtained:', location);
        },
        (error) => {
          console.error('Error getting location:', error);
          // Use default location if GPS fails
          setUserLocation({ lat: 59.285876, lng: 18.395489 });
        }
      );
    }
  }, []);

  const toggleSleepMode = () => {
    setSleepMode(!sleepMode);
    if (mapInstance) {
      // Switch map style based on mode
      const style = sleepMode ? 'mapbox://styles/mapbox/outdoors-v12' : 'mapbox://styles/mapbox/light-v11';
      mapInstance.setStyle(style);
    }
  };

  const startHunt = () => {
    setHuntStarted(true);
  };

  return (
    <div className="min-h-screen bg-gray-900 relative overflow-hidden">
      {/* Map Container */}
      <div ref={mapContainer} className="absolute inset-0" />
      
      {/* Overlay Controls */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="flex flex-col h-full">
          {/* Top Status */}
          <div className="flex items-center justify-center p-4 pointer-events-auto">
            <div className="flex items-center text-white bg-black/50 rounded-lg px-4 py-2">
              <MessageCircle className="w-5 h-5 mr-2" />
              <span className="font-bold">
                {huntStarted ? 'Jakt pågår' : 'Inväntar jaktstart'}
              </span>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="mt-auto p-4 pointer-events-auto">
            <div className="flex gap-3">
              <button
                onClick={toggleSleepMode}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold flex-1"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                {sleepMode ? 'Visa aktivitet' : 'Stör ej'}
              </button>
              
              {!huntStarted && (
                <button
                  onClick={startHunt}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded font-bold flex-1"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  Starta jakt (test)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sleep Mode Overlay */}
      {sleepMode && (
        <div 
          className="absolute inset-0 z-50 flex items-center justify-center"
          style={{
            backgroundImage: 'url("/src/assets/Figma/cammoResurs 1.svg")',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="text-center text-white">
            <div className="flex items-center justify-center mb-4">
              <MessageCircle className="w-6 h-6 mr-2" />
              <span 
                className="text-xl font-bold"
                style={{ 
                  fontFamily: 'Rockwell, serif',
                  animation: 'pulse 2s ease-in-out infinite'
                }}
              >
                {huntStarted ? 'Jakt pågår' : 'Inväntar jaktstart'}
              </span>
            </div>
            <p className="text-lg mb-6" style={{ fontFamily: 'Rockwell, serif' }}>
              Du är i "Stör ej"-läge
            </p>
            <button
              onClick={toggleSleepMode}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded font-bold"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Visa aktivitet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}