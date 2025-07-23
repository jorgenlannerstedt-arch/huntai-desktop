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
  console.log('NavigateToStand: Component starting to render');
  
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

  console.log('NavigateToStand: About to render, currentHunt:', currentHunt);
  
  // Test render first to isolate issues
  return (
    <div className="relative h-screen w-screen bg-green-600 overflow-hidden" style={{ position: 'fixed', top: 0, left: 0, zIndex: 1000 }}>
      {/* Test content to verify component loads */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <h1 className="text-2xl font-bold text-green-800 mb-4">🎯 Mobile Hunt Interface</h1>
          <p className="text-gray-700 mb-4">{currentHunt.name}</p>
          <p className="text-sm text-gray-600">User: {currentHunt.userName}</p>
          <p className="text-sm text-gray-600">Pass: {currentHunt.passName}</p>
          <p className="text-sm text-gray-600">Såt: {currentHunt.currentSat}/{currentHunt.totalSats}</p>
        </div>
      </div>
      
      {/* Simple status overlay for debugging */}
      <div className="absolute top-4 left-4 right-4 z-50">
        <div className="bg-black/80 text-white p-4 rounded-lg">
          <div className="text-sm">Hunt Mode: {huntMode}</div>
          <div className="text-sm">Component Loaded: ✅</div>
        </div>
      </div>
    </div>
  );
}