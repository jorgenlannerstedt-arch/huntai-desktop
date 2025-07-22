import { ChevronUp, Eye, MapPin, Type, Mountain, Sun, Map, Satellite, MessageCircle } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import WelcomeOverlay from './WelcomeOverlay';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [mapViewType, setMapViewType] = useState<'street' | 'satellite'>('street');
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [mapStyleType, setMapStyleType] = useState<'outdoors' | 'terrain' | 'light'>('light');
  const [shouldCenterOnUser, setShouldCenterOnUser] = useState(false);
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntStarted, setHuntStarted] = useState(false);
  const [arrivalNotified, setArrivalNotified] = useState(false);
  const [huntMode, setHuntMode] = useState<'waiting' | 'started'>('waiting');
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [buttonChoice, setButtonChoice] = useState<'sleep' | 'active' | 'waiting_active' | 'waiting_sleep' | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [statusPulseCount, setStatusPulseCount] = useState(0);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [progressPercentage, setProgressPercentage] = useState<number>(0);
  const [userScreenPosition, setUserScreenPosition] = useState<{x: number, y: number} | null>(null);
  const [showHuntStartedStatus, setShowHuntStartedStatus] = useState(false);

  const [rangeCircleSizes, setRangeCircleSizes] = useState<{radius50m: number, radius100m: number, radius200m: number}>({ radius50m: 50, radius100m: 100, radius200m: 200 });
  
  // Wind data states
  const [windDirection, setWindDirection] = useState(45);
  const [windSpeed, setWindSpeed] = useState(3.2);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Mock hunt data
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson", 
    currentSat: 1,
    totalSats: 2,
    passName: "S1"
  };

  const handleNavigateToPass = () => {
    console.log('Navigate to pass S1 clicked - entering navigation mode');
    setIsNavigatingToPass(true);
    setShouldCenterOnUser(true);
    
    if (mapInstance && userLocation && selectedMode !== 'active') {
      mapInstance.easeTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 17,
        duration: 1000
      });
    }
  };

  const findMyLocation = (centerMap = true) => {
    console.log('Find My Location button clicked, centerMap:', centerMap);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          console.log('Got new location:', newLocation);
          setUserLocation(newLocation);
          
          if (centerMap && mapInstance) {
            console.log('Centering map on user location');
            setShouldCenterOnUser(true);
            
            mapInstance.easeTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 16,
              duration: 1000
            });
          }
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  // Basic component structure for now
  return (
    <div className="relative h-full bg-gray-900 overflow-hidden">
      {/* Map Component */}
      <MapboxHuntingMap 
        userLocation={userLocation}
        onMapReady={setMapInstance}
        deviceOrientation={deviceHeading}
        showLabels={showTextLabels}
        mapStyle={mapStyleType}
      />
      
      {/* Welcome Overlay */}
      <WelcomeOverlay 
        huntName={currentHunt.name}
        userName={currentHunt.userName}
        currentSat={currentHunt.currentSat}
        totalSats={currentHunt.totalSats}
        passName={currentHunt.passName}
        onNavigateToPass={handleNavigateToPass}
      />

      {/* Simple status overlay for now */}
      <div className="absolute top-4 left-4 right-4 z-50">
        <div className="bg-black/80 text-white p-4 rounded-lg">
          <div className="text-sm">Hunt Mode: {huntMode}</div>
          <div className="text-sm">Selected Mode: {selectedMode || 'none'}</div>
          <div className="text-sm">Button Choice: {buttonChoice || 'none'}</div>
        </div>
      </div>

      {/* Dev button to test hunt start */}
      <div className="absolute bottom-20 left-4 right-4 z-50">
        <button
          className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded font-bold w-full"
          onClick={() => {
            console.log('Starting hunt for testing');
            setHuntMode('started');
            setButtonChoice(null);
            setSelectedMode(null);
          }}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          [DEV] Start Hunt
        </button>
      </div>
    </div>
  );
}