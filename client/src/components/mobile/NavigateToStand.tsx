import { ChevronUp, Eye, MapPin, Type, Mountain, Sun, Map, Satellite } from 'lucide-react';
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
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [mapStyleType, setMapStyleType] = useState<'outdoors' | 'terrain' | 'light'>('light');
  const [shouldCenterOnUser, setShouldCenterOnUser] = useState(false);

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
            console.log('Centering map on user location only');
            setShouldCenterOnUser(true);
            
            // Center directly on user location when "Find my location" is pressed
            mapInstance.easeTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 16, // Close zoom on user
              duration: 1000
            });
            
            // Add Magnus marker directly at user's actual location
            const magnusMarker = document.createElement('div');
            magnusMarker.className = 'magnus-user-marker';
            magnusMarker.innerHTML = `
              <div style="
                background-color: #3b82f6;
                width: 20px;
                height: 20px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                position: relative;
              ">
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  color: white;
                  font-size: 10px;
                  font-weight: bold;
                ">M</div>
              </div>
            `;
            
            // Remove existing Magnus markers
            const existingMarkers = document.querySelectorAll('.magnus-user-marker');
            existingMarkers.forEach(marker => marker.remove());
            
            // Add new marker to map
            const marker = new mapboxgl.Marker(magnusMarker)
              .setLngLat([newLocation.lng, newLocation.lat])
              .addTo(mapInstance);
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

  // Load Magnus's actual GPS position on component mount
  useEffect(() => {
    // Get Magnus's actual GPS location - he needs to navigate TO S1
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const magnusActualLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          console.log('Setting Magnus actual GPS position:', magnusActualLocation);
          setUserLocation(magnusActualLocation);
          
          // Zoom map to show both Magnus position and S1 target (unless user has pressed "Find my location")
          if (mapInstance && !shouldCenterOnUser) {
            const s1Location: [number, number] = [18.395489, 59.285876]; // S1 hunting stand coordinates
            const magnusCoords: [number, number] = [magnusActualLocation.lng, magnusActualLocation.lat];
            
            // Create bounds that include both Magnus and S1
            const bounds = new mapboxgl.LngLatBounds()
              .extend(magnusCoords)
              .extend(s1Location);
            
            // Fit map to show both positions with padding - account for cammo box overlay
            mapInstance.fitBounds(bounds, {
              padding: { top: 250, bottom: 100, left: 50, right: 50 }, // Extra top padding for cammo box
              duration: 1000
            });
          }
        },
        (error) => {
          console.error('Could not get Magnus location:', error);
          // Fallback to a reasonable location near Bergvik if GPS fails
          const fallbackLocation = { lat: 59.290707, lng: 18.388554 };
          setUserLocation(fallbackLocation);
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    }
  }, [mapInstance, shouldCenterOnUser]);

  // Reset centering mode after some time or when user interacts with map
  useEffect(() => {
    if (shouldCenterOnUser) {
      const timer = setTimeout(() => {
        setShouldCenterOnUser(false);
        console.log('Reset to default view showing both Magnus and S1');
      }, 5000); // Reset after 5 seconds
      
      return () => clearTimeout(timer);
    }
  }, [shouldCenterOnUser]);
  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Map Background - Full Screen */}
      <div className="absolute inset-0">
        <MapboxHuntingMap 
          className="w-full h-full" 
          propertyId={1} 
          userLocation={userLocation}
          deviceHeading={deviceHeading}
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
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

      {/* Round Navigation Buttons - Bottom Left with safe area padding */}
      <div className="absolute left-6 flex flex-col gap-4 z-50" style={{ bottom: 'max(96px, env(safe-area-inset-bottom) + 96px)' }}>
        {/* Eye Button - Map Options */}
        <div className="relative">
          <button
            className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors relative z-20"
            onClick={() => setShowViewOptions(prev => !prev)}
            title="Map Options"
          >
            <Eye className="w-6 h-6 text-black" />
          </button>
          
          {/* Horizontal Options Bar - Growing from eye center */}
          <div 
            className={`absolute flex items-center bg-white shadow-lg transition-all duration-500 ease-out overflow-hidden ${
              showViewOptions 
                ? 'opacity-100 translate-x-0 scale-100' 
                : 'opacity-0 translate-x-8 scale-95 pointer-events-none'
            }`}
            style={{
              top: '50%',
              left: '50%',
              transform: showViewOptions ? 'translate(0, -50%)' : 'translate(-8px, -50%)',
              width: showViewOptions ? '150px' : '0px',
              height: '46px',
              zIndex: 9,
              borderTopRightRadius: '23px',
              borderBottomRightRadius: '23px'
            }}
          >
            <div className="flex items-center justify-end w-full px-3 gap-2 ml-4">
              {/* Text labels toggle */}
              <button
                onClick={() => setShowTextLabels(!showTextLabels)}
                className={`rounded-full w-11 h-11 flex items-center justify-center transition-colors ${
                  showTextLabels ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
                }`}
                title="Toggle text labels"
              >
                <Type className="w-5 h-5" />
              </button>

              {/* Map style toggle */}
              <button
                onClick={() => {
                  const styles = ['outdoors', 'terrain', 'light'] as const;
                  const currentIndex = styles.indexOf(mapStyleType);
                  const nextIndex = (currentIndex + 1) % styles.length;
                  setMapStyleType(styles[nextIndex]);
                }}
                className="rounded-full w-11 h-11 flex items-center justify-center bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                title={`Current: ${mapStyleType.charAt(0).toUpperCase() + mapStyleType.slice(1)}`}
              >
                {mapStyleType === 'outdoors' && <Mountain className="w-5 h-5" />}
                {mapStyleType === 'terrain' && <Satellite className="w-5 h-5" />}
                {mapStyleType === 'light' && <Map className="w-5 h-5" />}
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