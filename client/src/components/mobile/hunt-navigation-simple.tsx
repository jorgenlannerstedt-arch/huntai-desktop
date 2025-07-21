import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Wifi, WifiOff, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Polygon } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface HuntNavigationSimpleProps {
  user: {
    firstName: string;
    lastName: string;
  };
  huntData: {
    title: string;
    assignedPass: string;
    currentSat: number;
    totalSats: number;
    location?: {
      latitude: number;
      longitude: number;
    };
    boundary?: number[][];
    huntingStands?: Array<{
      id: string;
      name: string;
      latitude: number;
      longitude: number;
    }>;
  };
}

export default function HuntNavigationSimple({
  user,
  huntData
}: HuntNavigationSimpleProps) {
  console.log('HuntNavigationSimple: Component starting with props:', { user, huntData });
  
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [mapReady, setMapReady] = useState(false);

  // Setup geolocation tracking
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Geolocation error:', error);
          // Fallback to hunt location if available
          if (huntData.location) {
            setUserLocation({
              lat: huntData.location.latitude,
              lng: huntData.location.longitude
            });
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [huntData.location]);

  // Setup device orientation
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

  // Online/offline status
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

  // Custom marker icons
  const userIcon = new L.DivIcon({
    html: `<div style="
      width: 20px; 
      height: 20px; 
      background: #3b82f6; 
      border: 3px solid white; 
      border-radius: 50%; 
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    "></div>`,
    className: 'custom-div-icon',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });

  const standIcon = new L.DivIcon({
    html: `<div style="
      width: 16px; 
      height: 16px; 
      background: #22c55e; 
      border: 2px solid white; 
      border-radius: 50%;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
    "></div>`,
    className: 'custom-div-icon',
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });

  const mapCenter = userLocation || 
    (huntData.location ? { lat: huntData.location.latitude, lng: huntData.location.longitude } : null) || 
    { lat: 59.290707, lng: 18.388554 };

  console.log('HuntNavigationSimple: Rendering with mapCenter:', mapCenter);

  // Simple fallback if map fails to load
  if (!mapReady) {
    setTimeout(() => setMapReady(true), 1000);
    return (
      <div className="fixed inset-0 bg-green-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-500 rounded-full mx-auto mb-4 flex items-center justify-center">
            <MapPin className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-bold text-green-800 mb-2">{huntData.title}</h1>
          <p className="text-green-700">Laddar karta...</p>
          <p className="text-sm text-green-600 mt-2">Välkommen {user.firstName}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Map Container */}
      <div className="absolute inset-0 z-0">
        <MapContainer
          center={[mapCenter.lat, mapCenter.lng]}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
          attributionControl={false}
          whenCreated={() => {
            console.log('HuntNavigationSimple: Map created successfully');
          }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            onLoad={() => console.log('HuntNavigationSimple: Tiles loaded')}
          />
          
          {/* Boundary polygon */}
          {huntData.boundary && (
            <Polygon
              positions={huntData.boundary.map(([lat, lng]) => [lat, lng])}
              pathOptions={{
                color: '#f97316',
                weight: 3,
                opacity: 0.8,
                fillColor: '#f97316',
                fillOpacity: 0.1
              }}
            />
          )}
          
          {/* User location marker */}
          {userLocation && (
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={userIcon}
            />
          )}
          
          {/* Hunting stands */}
          {huntData.huntingStands?.map((stand) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
              icon={standIcon}
            />
          ))}
        </MapContainer>
      </div>

      {/* Status bar */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-black/20 backdrop-blur-sm">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-2">
            {isOnline ? (
              <Wifi className="w-5 h-5 text-green-400" />
            ) : (
              <WifiOff className="w-5 h-5 text-red-400" />
            )}
            <span className="text-white text-sm font-medium">
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          
          <button
            onClick={() => setShowOverlay(!showOverlay)}
            className="flex items-center space-x-1 bg-white/20 rounded-full px-3 py-1"
          >
            {showOverlay ? (
              <EyeOff className="w-4 h-4 text-white" />
            ) : (
              <Eye className="w-4 h-4 text-white" />
            )}
          </button>
        </div>
      </div>

      {/* Main overlay */}
      {showOverlay && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4 pointer-events-none">
          <div 
            className="w-full max-w-sm mx-auto rounded-lg shadow-lg p-6 pointer-events-auto"
            style={{ 
              backgroundColor: 'rgba(128, 0, 32, 0.9)',
              backdropFilter: 'blur(10px)'
            }}
          >
            <h1 className="text-white text-lg font-bold mb-2">
              {huntData.title}
            </h1>
            <p className="text-white/90 mb-2">
              Välkommen {user.firstName}
            </p>
            <p className="text-white/80 text-sm mb-4">
              Såt {huntData.currentSat}/{huntData.totalSats}
            </p>
            
            {/* Compass indicator */}
            <div className="flex items-center justify-center mb-4">
              <div className="relative w-16 h-16 rounded-full border-2 border-white/50">
                <Navigation 
                  className="absolute w-6 h-6 text-white top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
                  style={{ transform: `translate(-50%, -50%) rotate(${deviceHeading}deg)` }}
                />
                <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 text-white text-xs font-bold">
                  N
                </div>
              </div>
            </div>
            
            <button
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg py-3 transition-colors"
              onClick={() => {
                console.log('Navigate to pass:', huntData.assignedPass);
                if (userLocation && huntData.huntingStands) {
                  const assignedStand = huntData.huntingStands.find(s => s.name === huntData.assignedPass);
                  if (assignedStand) {
                    console.log('Stand location:', assignedStand.latitude, assignedStand.longitude);
                  }
                }
              }}
            >
              Navigera till {huntData.assignedPass}
            </button>
          </div>
        </div>
      )}

      {/* Bottom controls */}
      <div className="absolute bottom-4 left-4 right-4 z-20">
        <div className="flex justify-center">
          <button
            onClick={() => setShowOverlay(!showOverlay)}
            className="bg-white/20 backdrop-blur-sm rounded-full p-3"
          >
            {showOverlay ? (
              <ChevronDown className="w-6 h-6 text-white" />
            ) : (
              <ChevronUp className="w-6 h-6 text-white" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}