import { ChevronUp, Eye, MapPin, Type, Mountain, Sun, Map, Satellite, MessageCircle } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import MobileHuntingInterface from './MobileHuntingInterface';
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

  // Initialize GPS location on component mount
  useEffect(() => {
    console.log('📍 Initializing GPS location...');
    findMyLocation(false); // Get initial location without centering map
  }, []);

  // S1 pass coordinates (user's assigned hunting stand)
  const s1PassLocation = { lat: 59.285876, lng: 18.395489 };

  // Mock hunt data
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson", 
    currentSat: 1,
    totalSats: 2,
    passName: "S1"
  };

  const handleNavigateToPass = () => {
    console.log('🎯 Navigate to pass S1 clicked - entering navigation mode');
    setIsNavigatingToPass(true);
    setShouldCenterOnUser(true);
    
    // Center map on S1 pass location first, then show navigation route
    if (mapInstance) {
      mapInstance.easeTo({
        center: [s1PassLocation.lng, s1PassLocation.lat],
        zoom: 17,
        duration: 1500
      });
      
      // After a moment, center on user to show navigation
      setTimeout(() => {
        if (userLocation) {
          mapInstance.easeTo({
            center: [userLocation.lng, userLocation.lat],
            zoom: 16,
            duration: 1000
          });
        }
      }, 2000);
    }
  };

  // Calculate distance and direction to pass when user location or navigation state changes
  useEffect(() => {
    if (isNavigatingToPass && userLocation && s1PassLocation) {
      // Calculate distance using Haversine formula
      const R = 6371e3; // Earth's radius in meters
      const φ1 = userLocation.lat * Math.PI/180;
      const φ2 = s1PassLocation.lat * Math.PI/180;
      const Δφ = (s1PassLocation.lat - userLocation.lat) * Math.PI/180;
      const Δλ = (s1PassLocation.lng - userLocation.lng) * Math.PI/180;

      const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

      const distance = R * c; // Distance in meters
      setDistanceToPass(distance);

      // Calculate bearing (direction)
      const y = Math.sin(Δλ) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
      const bearing = (Math.atan2(y, x) * 180/Math.PI + 360) % 360;
      setDirectionToPass(bearing);

      console.log(`📍 Navigation: Distance to S1: ${distance.toFixed(0)}m, Direction: ${bearing.toFixed(0)}°`);
    }
  }, [isNavigatingToPass, userLocation, s1PassLocation]);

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
          console.error('📍 GPS error:', error);
          // Use test location near Bergvik for development
          const testLocation = { lat: 59.290707, lng: 18.388554 };
          console.log('📍 Using test location:', testLocation);
          setUserLocation(testLocation);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    }
  };

  console.log('NavigateToStand: About to render with full interface, currentHunt:', currentHunt);
  
  // Full mobile hunting interface  
  return (
    <div className="relative w-full bg-gray-900 overflow-hidden" style={{ height: '100vh' }}>
      {/* Mapbox Hunt Map Component */}
      <MapboxHuntingMap 
        userLocation={userLocation}
        onMapReady={setMapInstance}
        deviceOrientation={deviceHeading}
        showLabels={showTextLabels}
        mapStyle={mapStyleType}
        className="absolute inset-0"
        isNavigatingToPass={isNavigatingToPass}
        passLocation={s1PassLocation}
        distanceToPass={distanceToPass}
        directionToPass={directionToPass}
      />
      
      {/* Mobile Hunting Interface - Your sophisticated interface from yesterday */}
      <MobileHuntingInterface 
        isNavigatingToPass={isNavigatingToPass}
        huntMode={huntMode}
        selectedMode={selectedMode}
        buttonChoice={buttonChoice}
        distanceToPass={distanceToPass}
        passName={currentHunt.passName}
        userName={currentHunt.userName}
        huntName={currentHunt.name}
        onModeSelect={(mode) => {
          setSelectedMode(mode);
          setButtonChoice(mode);
        }}
        onNavigateToPass={handleNavigateToPass}
      />



      {/* Dev button to test hunt start - only show after navigation to pass */}
      {huntMode === 'waiting' && selectedMode && (
        <div className="absolute bottom-24 left-4 right-4 z-50">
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
      )}

      {/* Circular Navigation Controls - Above logo as in your original design */}
      <div className="absolute bottom-24 right-4 z-40 flex flex-col space-y-3">
        {/* Find My Location Button */}
        <button
          onClick={() => findMyLocation(true)}
          className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
          title="Find my location"
        >
          <MapPin className="w-6 h-6 text-gray-700" />
        </button>

        {/* Map Style Toggle Button */}
        <button
          onClick={() => setMapStyleType(mapStyleType === 'light' ? 'outdoors' : 'light')}
          className="w-12 h-12 bg-white bg-opacity-90 rounded-full flex items-center justify-center shadow-lg hover:bg-opacity-100 transition-all"
          title="Toggle map style"
        >
          {mapStyleType === 'light' ? (
            <Mountain className="w-6 h-6 text-gray-700" />
          ) : (
            <Sun className="w-6 h-6 text-gray-700" />
          )}
        </button>

        {/* Labels Toggle Button */}
        <button
          onClick={() => setShowTextLabels(!showTextLabels)}
          className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${
            showTextLabels 
              ? 'bg-orange-500 text-white' 
              : 'bg-white bg-opacity-90 text-gray-700 hover:bg-opacity-100'
          }`}
          title="Toggle labels"
        >
          <Eye className="w-6 h-6" />
        </button>
      </div>

      {/* Bottom Menu Bar - Your original navigation */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        {/* Logo */}
        <div className="flex items-center">
          <img 
            src={HuntbaseLogo}
            alt="Huntbase"
            className="h-10 w-auto"
            onError={(e) => {
              console.error('Logo failed to load:', e);
              // Fallback to text if image fails
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement!.innerHTML = '<div class="text-black font-bold text-lg">Huntbase</div>';
            }}
          />
        </div>

        {/* Menu Toggle */}
        <button
          onClick={() => console.log('Menu button clicked - slide up menu to be implemented')}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors"
        >
          <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}