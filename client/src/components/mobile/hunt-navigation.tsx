import React, { useState, useEffect } from 'react';
import { ChevronUp, Wifi, WifiOff, MapPin, Navigation } from 'lucide-react';
import HuntbaseHorizontal from '@assets/Figma/Huntbase_liggande.svg';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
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

  try {
    return (
      <div className="fixed inset-0 bg-white overflow-hidden">
        {/* Real Map Background with Leaflet */}
        <div className="absolute inset-0 z-0">
          {huntData?.location?.latitude && huntData?.location?.longitude ? (
            <MapContainer
              center={[huntData.location.latitude, huntData.location.longitude]}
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
              
              {/* Hunt location marker */}
              <Marker 
                position={[huntData.location.latitude, huntData.location.longitude]}
                icon={L.divIcon({
                  className: 'hunt-location-marker',
                  html: `<div style="
                    background-color: #16a34a; 
                    width: 20px; 
                    height: 20px; 
                    border-radius: 50%; 
                    border: 2px solid white; 
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                  "></div>`,
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                })}
              >
                <Popup>Jaktområde: {huntData.title}</Popup>
              </Marker>

              {/* User location marker if available */}
              {userLocation && (
                <Marker 
                  position={[userLocation.lat, userLocation.lng]}
                  icon={L.divIcon({
                    className: 'user-location-marker',
                    html: `<div style="
                      background-color: #3b82f6; 
                      width: 16px; 
                      height: 16px; 
                      border-radius: 50%; 
                      border: 2px solid white; 
                      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                    "></div>`,
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                  })}
                >
                  <Popup>Din position</Popup>
                </Marker>
              )}

              {/* Hunting stands markers */}
              {huntData.huntingStands?.map((stand) => (
                <Marker
                  key={stand.id}
                  position={[stand.latitude, stand.longitude]}
                  icon={L.divIcon({
                    className: 'hunting-stand-marker',
                    html: `<div style="
                      background-color: #ea580c; 
                      width: 18px; 
                      height: 18px; 
                      border-radius: 50%; 
                      border: 2px solid white; 
                      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                    "></div>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9]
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