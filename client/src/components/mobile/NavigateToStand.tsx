import { ChevronUp, Eye, MapPin } from 'lucide-react';
import { useState, useEffect } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import WelcomeOverlay from './WelcomeOverlay';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  const [showViewOptions, setShowViewOptions] = useState(false);
  const [mapViewType, setMapViewType] = useState<'street' | 'satellite'>('street');
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);

  // Mock hunt data for welcome overlay
  const currentHunt = {
    name: "Morgonjakten vid Bergvik",
    userName: "Magnus Svensson",
    currentSat: 1,
    totalSats: 2,
    passName: "S1"
  };

  const handleNavigateToPass = () => {
    console.log('Navigate to pass S1 clicked');
    // This will be implemented to show navigation to S1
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
          
          // Center map on user location if requested and map is available
          if (centerMap && mapInstance) {
            console.log('Centering map on user location');
            mapInstance.flyTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 15,
              duration: 1000
            });
          }
        },
        (error) => {
          console.error('Location error:', error);
          alert('Could not get your location. Please check location permissions.');
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  // Device orientation tracking for direction indicator
  useEffect(() => {
    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setDeviceHeading(360 - event.alpha); // Adjust for Mapbox coordinate system
      }
    };

    // Request permission for iOS devices
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      (DeviceOrientationEvent as any).requestPermission()
        .then((response: string) => {
          if (response === 'granted') {
            window.addEventListener('deviceorientation', handleDeviceOrientation);
          }
        })
        .catch(console.error);
    } else {
      // Non-iOS devices
      window.addEventListener('deviceorientation', handleDeviceOrientation);
    }

    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
    };
  }, []);

  // Load user location on component mount - set to Magnus' position
  useEffect(() => {
    // Set Magnus' position as user location (no need for actual GPS for this demo)
    const magnusPosition = {
      lat: 59.285876, 
      lng: 18.395489
    };
    console.log('Setting Magnus position as user location:', magnusPosition);
    setUserLocation(magnusPosition);
  }, []);
  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Map Background - Full Screen */}
      <div className="absolute inset-0">
        <MapboxHuntingMap 
          className="w-full h-full" 
          propertyId={1} 
          userLocation={userLocation}
          deviceHeading={deviceHeading}
          onMapReady={(mapRef) => {
            console.log('Map is ready, storing reference');
            setMapInstance(mapRef);
            // Center map on user location if available
            if (userLocation) {
              mapRef.flyTo({
                center: [userLocation.lng, userLocation.lat],
                zoom: 15,
                duration: 1000
              });
            }
          }}
        />
      </div>

      {/* Welcome Overlay */}
      <WelcomeOverlay
        huntName={currentHunt.name}
        userName={currentHunt.userName}
        currentSat={currentHunt.currentSat}
        totalSats={currentHunt.totalSats}
        passName={currentHunt.passName}
        onNavigateToPass={handleNavigateToPass}
      />

      {/* Bottom Navigation Bar */}
      <div 
        className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-6 z-50"
        style={{
          height: '72px',
          backgroundColor: '#EFEDDE'
        }}
      >
        {/* Logo Left */}
        <div className="flex items-center">
          <img 
            src={HuntbaseLogo} 
            alt="Huntbase" 
            className="h-10"
          />
        </div>

        {/* Menu Button Right */}
        <button
          onClick={onMenuOpen}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-black/10 hover:bg-black/20 transition-colors"
          aria-label="Open menu"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>

      {/* Round Navigation Buttons - Bottom Left */}
      <div className="absolute bottom-24 left-6 flex flex-col gap-4 z-50">
        {/* Eye Button - Map Options */}
        <div className="relative">
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors relative z-20"
            onClick={() => setShowViewOptions(prev => !prev)}
            title="Map Options"
          >
            <Eye className="w-6 h-6 text-black" />
          </button>
          
          {/* Horizontal Options Bar */}
          <div 
            className={`absolute flex items-center gap-3 bg-white rounded-r-lg shadow-lg transition-all duration-300 ease-out overflow-hidden ${
              showViewOptions 
                ? 'opacity-100 translate-x-12 scale-100' 
                : 'opacity-0 translate-x-6 scale-95 pointer-events-none'
            }`}
            style={{
              top: '50%',
              left: '50%',
              transform: showViewOptions ? 'translate(-6px, -50%)' : 'translate(0, -50%)',
              width: showViewOptions ? 'auto' : '0px',
              height: '48px',
              zIndex: 10
            }}
          >
            <div className="flex items-center gap-2 px-4">
              <button
                onClick={() => setMapViewType('street')}
                className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                  mapViewType === 'street'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Street
              </button>
              <button
                onClick={() => setMapViewType('satellite')}
                className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
                  mapViewType === 'satellite'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Satellite
              </button>
            </div>
          </div>
        </div>
        
        {/* Find My Location Button */}
        <button
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
          onClick={() => findMyLocation(true)}
          title="Find My Location"
        >
          <MapPin className="w-6 h-6 text-black" />
        </button>
      </div>
    </div>
  );
}