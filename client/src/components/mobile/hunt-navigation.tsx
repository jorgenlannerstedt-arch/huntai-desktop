import React, { useState, useEffect } from 'react';
import { ChevronUp, Wifi, WifiOff, MapPin, Navigation } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import HuntbaseHorizontal from '@assets/Figma/Huntbase_liggande.svg';

// Fix Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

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

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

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
        }
      );
    }
  };

  const handleSwipeUp = () => {
    setShowOverlay(false);
  };

  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Map Background */}
      <div className="absolute inset-0 z-0">
        <MapContainer
          center={[huntData.location.latitude, huntData.location.longitude]}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
          attributionControl={false}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© OpenStreetMap contributors'
          />
          
          {/* Hunting Stands */}
          {huntData.huntingStands.map((stand) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
            >
              <Popup>{stand.name}</Popup>
            </Marker>
          ))}
          
          {/* User Location */}
          {userLocation && (
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={L.divIcon({
                className: 'user-location-marker',
                html: `<div style="background: #3B82F6; border: 3px solid white; border-radius: 50%; width: 20px; height: 20px; box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);"></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
              })}
            >
              <Popup>Din position</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Semi-transparent Overlay */}
      {showOverlay && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
          <div 
            className="w-full max-w-sm mx-auto rounded-lg shadow-lg relative"
            style={{ 
              backgroundColor: 'rgba(128, 0, 32, 0.85)', // Warm burgundy with transparency
              backdropFilter: 'blur(10px)'
            }}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h1 
                    className="text-white text-left mb-1"
                    style={{
                      fontFamily: 'Rockwell, serif',
                      fontSize: '18px',
                      lineHeight: '1.2'
                    }}
                  >
                    Välkommen till {huntData.title}
                  </h1>
                  <p 
                    className="text-white text-opacity-90 text-left"
                    style={{
                      fontSize: '14px',
                      fontFamily: 'Inter, sans-serif'
                    }}
                  >
                    {user.firstName}
                  </p>
                </div>
                <div className="text-right">
                  <span 
                    className="text-white font-medium"
                    style={{
                      fontSize: '16px',
                      fontFamily: 'Inter, sans-serif'
                    }}
                  >
                    Såt {huntData.currentSat}/{huntData.totalSats}
                  </span>
                </div>
              </div>

              {/* Navigation Instruction */}
              <div className="mb-6">
                <p 
                  className="text-white text-center font-bold"
                  style={{
                    fontSize: '16px',
                    fontFamily: 'Inter, sans-serif'
                  }}
                >
                  Klicka för att navigera till ditt pass
                </p>
              </div>

              {/* Navigation Button */}
              <button
                onClick={onNavigateToPass}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg transition-colors mb-4"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '18px',
                  height: '52px',
                  paddingTop: '4px'
                }}
              >
                {huntData.assignedPass}
              </button>

              {/* Swipe Indicator */}
              <div className="flex justify-center">
                <div 
                  className="w-12 h-1 bg-white bg-opacity-50 rounded-full cursor-pointer"
                  onClick={handleSwipeUp}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Control Buttons - Lower Left */}
      <div className="absolute bottom-20 left-4 z-20 flex flex-col space-y-2">
        {/* Online/Offline Status */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center"
          onClick={() => {/* Handle connection status */}}
        >
          {isOnline ? (
            <Wifi className="w-6 h-6 text-green-600" />
          ) : (
            <WifiOff className="w-6 h-6 text-red-600" />
          )}
        </button>

        {/* Find My Location */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center"
          onClick={findMyLocation}
        >
          <Navigation className="w-6 h-6 text-blue-600" />
        </button>
      </div>

      {/* Bottom Menu Bar */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-16 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        {/* Logo */}
        <div className="flex items-center">
          <img 
            src={HuntbaseHorizontal}
            alt="Huntbase"
            className="h-8 w-auto"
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
}