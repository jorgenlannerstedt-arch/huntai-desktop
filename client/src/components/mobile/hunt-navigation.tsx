import React, { useState, useEffect } from 'react';
import { ChevronUp, Wifi, WifiOff, MapPin, Navigation } from 'lucide-react';
import HuntbaseHorizontal from '@assets/Figma/Huntbase_liggande.svg';
import { MapContainer, TileLayer, Marker, Popup, Polygon } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface HuntNavigationProps {
  user: {
    firstName: string;
    lastName: string;
  };
  huntData: {
    title: string;
    assignedPass: string;
    currentSat: number;
    totalSats: number;
    location: {
      latitude: number;
      longitude: number;
    };
    address?: string;
    boundary?: number[][];
    huntingStands: Array<{
      id: string;
      name: string;
      latitude: number;
      longitude: number;
    }>;
  };
  onMenuToggle: () => void;
  onNavigateToPass: () => void;
}

export default function HuntNavigation({
  user,
  huntData,
  onMenuToggle,
  onNavigateToPass
}: HuntNavigationProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOverlay, setShowOverlay] = useState(true);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);

  // Debug logging
  console.log('HuntNavigation component rendered', { user, huntData });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Auto-trigger location finding for desktop testing
    findMyLocation();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const findMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          // For desktop testing, use Bergvik center as fallback
          setUserLocation({
            lat: 59.290707,
            lng: 18.388554
          });
        }
      );
    } else {
      // For desktop testing, use Bergvik center as fallback
      setUserLocation({
        lat: 59.290707,
        lng: 18.388554
      });
    }
  };

  const handleSwipeUp = () => {
    setShowOverlay(false);
  };

  try {
    return (
      <div className="fixed inset-0 bg-white overflow-hidden">
        {/* Real Map Background with Leaflet */}
        <div className="absolute inset-0 z-0">
          {huntData?.location?.latitude && huntData?.location?.longitude ? (
            <MapContainer
              center={userLocation ? [userLocation.lat, userLocation.lng] : [huntData.location.latitude, huntData.location.longitude]}
              zoom={16}
              className="w-full h-full"
              zoomControl={false}
              attributionControl={false}
              style={{ height: '100vh', width: '100vw' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              
              {/* Jaktmark boundary */}
              {huntData?.boundary && (
                <Polygon
                  positions={huntData.boundary}
                  color="#f97316"
                  weight={2}
                  fillOpacity={0.1}
                  dashArray="5, 5"
                />
              )}

              {/* User location marker with direction indicator */}
              {userLocation && (
                <Marker 
                  position={[userLocation.lat, userLocation.lng]}
                  icon={L.divIcon({
                    className: 'user-location-marker',
                    html: `<div style="
                      position: relative;
                      width: 20px; 
                      height: 20px;
                    ">
                      <div style="
                        background-color: rgba(59, 130, 246, 0.2);
                        width: 40px; 
                        height: 40px; 
                        border-radius: 50%; 
                        position: absolute;
                        top: -10px;
                        left: -10px;
                        box-shadow: 0 0 10px rgba(59, 130, 246, 0.3);
                      "></div>
                      <div style="
                        background-color: #3b82f6; 
                        width: 16px; 
                        height: 16px; 
                        border-radius: 50%; 
                        border: 3px solid white; 
                        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                        position: absolute;
                        top: 2px;
                        left: 2px;
                      "></div>
                    </div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                  })}
                >
                  <Popup>Din position</Popup>
                </Marker>
              )}

              {/* Show only the assigned hunting stand */}
              {huntData.huntingStands?.filter(stand => stand.name === huntData.assignedPass).map((stand) => (
                <Marker
                  key={stand.id}
                  position={[stand.latitude, stand.longitude]}
                  icon={L.divIcon({
                    className: 'hunting-stand-marker',
                    html: `<div style="
                      background-color: #ea580c; 
                      width: 24px; 
                      height: 24px; 
                      border-radius: 50%; 
                      border: 3px solid white; 
                      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
                    "></div>`,
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                  })}
                >
                  <Popup>Ditt pass: {stand.name}</Popup>
                </Marker>
              ))}
              
              {/* Show all hunting stands for reference with smaller markers */}
              {huntData.huntingStands?.filter(stand => stand.name !== huntData.assignedPass).map((stand) => (
                <Marker
                  key={`ref-${stand.id}`}
                  position={[stand.latitude, stand.longitude]}
                  icon={L.divIcon({
                    className: 'hunting-stand-marker-ref',
                    html: `<div style="
                      background-color: #94a3b8; 
                      width: 16px; 
                      height: 16px; 
                      border-radius: 50%; 
                      border: 2px solid white; 
                      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
                    "></div>`,
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                  })}
                >
                  <Popup>Pass: {stand.name}</Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full bg-green-200">
              <div className="text-center text-green-800">
                <MapPin className="w-16 h-16 mx-auto mb-2" />
                <p className="text-lg font-medium">Laddar karta...</p>
              </div>
            </div>
          )}
        </div>

      {/* Fold-down Overlay from Top - Full Width */}
      <div 
        className={`absolute top-0 left-0 right-0 z-20 transition-transform duration-300 ${
          showOverlay ? 'translate-y-0' : '-translate-y-full'
        }`}
        style={{
          background: 'rgba(121, 102, 79, 0.8)',
          backdropFilter: 'blur(2px)'
        }}
      >
        <div className="p-6 pt-16">
          <div className="text-left">
            <h2 className="text-base font-semibold mb-1 text-white" style={{ fontFamily: 'Rockwell, serif' }}>
              Välkommen till {huntData?.title || 'Jakten'}
            </h2>
            {huntData?.address && (
              <p className="text-xs text-white/80 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                {huntData.address}
              </p>
            )}
            <div className="flex justify-between items-center mb-3">
              <p className="text-sm text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                {user?.firstName || 'Användare'} {user?.lastName || ''}
              </p>
              <p className="text-sm text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                Såt {huntData?.currentSat || 1} av {huntData?.totalSats || 1}
              </p>
            </div>
            
            <button
              onClick={onNavigateToPass}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-6 rounded-lg transition-colors duration-200 mb-1"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '16px',
                height: '56px',
                fontSize: '16px'
              }}
            >
              {huntData?.assignedPass || 'Ditt pass'}
            </button>
            
            <div className="text-sm text-white text-center" style={{ 
              fontFamily: 'Rockwell, serif',
              paddingTop: '4px'
            }}>
              Klicka för att hitta till ditt pass
            </div>
          </div>
        </div>
        
        {/* Pull handle to hide overlay - 36px total space */}
        <div className="flex justify-center items-center" style={{ height: '36px' }}>
          <button
            onClick={() => setShowOverlay(false)}
            className="py-2"
          >
            <div className="w-8 h-0.5 bg-white/30 rounded-full"></div>
          </button>
        </div>
      </div>

      {/* Control Buttons - Lower Left */}
      <div className="absolute bottom-0 left-4 z-20 flex flex-col" style={{ gap: '35px', marginBottom: '120px' }}>
        {/* Online/Offline Status */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center"
          onClick={() => {/* Handle connection status */}}
        >
          {isOnline ? (
            <Wifi className="w-6 h-6 text-black" />
          ) : (
            <WifiOff className="w-6 h-6 text-black" />
          )}
        </button>

        {/* Find My Location */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center"
          onClick={findMyLocation}
        >
          <Navigation className="w-6 h-6 text-black" />
        </button>
      </div>

      {/* Bottom Menu Bar - Made slightly bigger */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        {/* Logo */}
        <div className="flex items-center">
          <img 
            src={HuntbaseHorizontal}
            alt="Huntbase"
            className="h-10 w-auto"
          />
        </div>

        {/* Menu Toggle */}
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>
    </div>
  );
  } catch (error) {
    console.error('HuntNavigation render error:', error);
    return (
      <div className="fixed inset-0 bg-red-100 flex items-center justify-center">
        <div className="text-center text-red-800">
          <p className="text-lg font-bold">Error loading hunt navigation</p>
          <p className="text-sm">{error instanceof Error ? error.message : 'Unknown error'}</p>
        </div>
      </div>
    );
  }
}