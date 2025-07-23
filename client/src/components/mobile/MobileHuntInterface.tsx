import React, { useState, useEffect } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MobileHuntInterfaceProps {
  huntName: string;
  userName: string;
  currentSat: number;
  totalSats: number;
  passName: string;
}

export default function MobileHuntInterface({
  huntName,
  userName, 
  currentSat,
  totalSats,
  passName
}: MobileHuntInterfaceProps) {
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [buttonChoice, setButtonChoice] = useState<'sleep' | 'active' | null>(null);
  const [showModeChoice, setShowModeChoice] = useState(false);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [windDirection, setWindDirection] = useState(45);
  const [windSpeed, setWindSpeed] = useState(3.2);

  // Initialize GPS
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('GPS error:', error);
          // Fallback to Bergvik coordinates
          setUserLocation({ lat: 59.290707, lng: 18.388554 });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  // Initialize Mapbox
  useEffect(() => {
    if (!userLocation) return;

    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!mapboxToken) {
      console.error('Mapbox token not found');
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    const map = new mapboxgl.Map({
      container: 'mapbox-hunt-map',
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [userLocation.lng, userLocation.lat],
      zoom: 16,
      bearing: 0,
      pitch: 0
    });

    map.on('load', () => {
      // Add user marker
      new mapboxgl.Marker({ color: '#3b82f6' })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);

      // Add S1 pass marker 
      new mapboxgl.Marker({ color: '#f97316' })
        .setLngLat([18.395489, 59.285876])
        .addTo(map);

      setMapInstance(map);
    });

    return () => map.remove();
  }, [userLocation]);

  // Handle device orientation for compass
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setDeviceHeading(360 - event.alpha);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation);
      return () => window.removeEventListener('deviceorientation', handleOrientation);
    }
  }, []);

  const handleNavigateToPass = () => {
    console.log('Navigate to pass clicked');
    setShowModeChoice(true);
  };

  const handleModeChoice = (mode: 'sleep' | 'active') => {
    setSelectedMode(mode);
    setButtonChoice(mode);
    setShowModeChoice(false);
  };

  const startHunt = () => {
    setHuntMode('started');
    setButtonChoice(null);
    setSelectedMode(null);
    if (mapInstance) {
      mapInstance.setStyle('mapbox://styles/mapbox/outdoors-v12');
    }
  };

  return (
    <div className="relative w-full bg-gray-900 overflow-hidden" style={{ height: 'calc(100vh - 80px)', marginTop: '80px' }}>
      {/* Mapbox Map */}
      <div id="mapbox-hunt-map" className="absolute inset-0" />
      
      {/* Welcome Overlay */}
      {huntMode === 'waiting' && !selectedMode && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg text-center max-w-sm mx-4">
            <h2 className="text-xl font-bold mb-2">{huntName}</h2>
            <p className="text-gray-600 mb-1">{userName}</p>
            <p className="text-gray-600 mb-4">Såt {currentSat}/{totalSats}</p>
            <p className="text-lg font-semibold mb-6">Pass: {passName}</p>
            
            <button
              onClick={handleNavigateToPass}
              className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded font-bold w-full"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Navigera till {passName}
            </button>
          </div>
        </div>
      )}

      {/* Mode Choice Dialog */}
      {showModeChoice && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg text-center max-w-sm mx-4">
            <h3 className="text-lg font-bold mb-6">Välj läge</h3>
            
            <button
              onClick={() => handleModeChoice('sleep')}
              className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded font-bold w-full mb-3"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Stör ej
            </button>
            
            <button
              onClick={() => handleModeChoice('active')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded font-bold w-full"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Visa aktivitet
            </button>
          </div>
        </div>
      )}

      {/* Hunt Status */}
      {huntMode === 'waiting' && selectedMode && (
        <div className="absolute top-4 left-4 right-4 z-40">
          <div className="bg-black/80 text-white p-3 rounded text-center">
            <p className="font-semibold">Inväntar jaktstart</p>
            <p className="text-sm opacity-80">Läge: {selectedMode === 'sleep' ? 'Stör ej' : 'Visa aktivitet'}</p>
          </div>
        </div>
      )}

      {huntMode === 'started' && (
        <div className="absolute top-4 left-4 right-4 z-40">
          <div className="bg-green-600 text-white p-3 rounded text-center animate-pulse">
            <p className="font-bold">Jakten har startat</p>
          </div>
        </div>
      )}

      {/* Wind Cone - Show when hunt started and not in sleep mode */}
      {huntMode === 'started' && selectedMode !== 'sleep' && userLocation && (
        <div 
          className="absolute pointer-events-none z-30"
          style={{
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) rotate(${windDirection}deg)`
          }}
        >
          <div className="relative">
            <div 
              className="bg-yellow-400 opacity-60"
              style={{
                width: '4px',
                height: '80px',
                transformOrigin: 'bottom center',
                borderRadius: '2px'
              }}
            />
            <div 
              className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0"
              style={{
                borderLeft: '8px solid transparent',
                borderRight: '8px solid transparent', 
                borderTop: '12px solid rgba(250, 204, 21, 0.6)'
              }}
            />
          </div>
        </div>
      )}

      {/* Camo Overlay for Sleep Mode */}
      {selectedMode === 'sleep' && (
        <div 
          className="absolute inset-0 z-20 flex items-center justify-center"
          style={{
            backgroundImage: 'url(/attached_assets/Figma/cammoResurs 1.svg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="bg-black/60 text-white p-4 rounded text-center">
            <p className="font-semibold">Stör ej-läge aktivt</p>
            <p className="text-sm opacity-80">GPS pausad för batterisparande</p>
          </div>
        </div>
      )}

      {/* Compass circles for distance reference */}
      {huntMode === 'started' && selectedMode !== 'sleep' && userLocation && (
        <div className="absolute inset-0 pointer-events-none z-10">
          {/* 50m circle */}
          <div 
            className="absolute border-2 border-green-400 border-opacity-50 rounded-full"
            style={{
              left: '50%',
              top: '50%',
              width: '100px',
              height: '100px',
              transform: 'translate(-50%, -50%)'
            }}
          />
          {/* 100m circle */}
          <div 
            className="absolute border-2 border-yellow-400 border-opacity-50 rounded-full"
            style={{
              left: '50%',
              top: '50%',
              width: '200px',
              height: '200px',
              transform: 'translate(-50%, -50%)'
            }}
          />
          {/* 200m circle */}
          <div 
            className="absolute border-2 border-red-400 border-opacity-50 rounded-full"
            style={{
              left: '50%',
              top: '50%',
              width: '400px',
              height: '400px',
              transform: 'translate(-50%, -50%)'
            }}
          />
        </div>
      )}

      {/* DEV Button for testing */}
      <div className="absolute bottom-4 left-4 right-4 z-50">
        <button
          onClick={startHunt}
          className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded font-bold w-full"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          [DEV] Start Hunt
        </button>
      </div>
    </div>
  );
}