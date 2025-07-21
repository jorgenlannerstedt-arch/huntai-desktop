import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// Set Mapbox access token
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
console.log('Mapbox token length:', MAPBOX_TOKEN?.length);
mapboxgl.accessToken = MAPBOX_TOKEN || '';

interface HuntData {
  title: string;
  assignedPass: string;
  location: {
    latitude: number;
    longitude: number;
  };
  boundary: [number, number][];
  huntingStands: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
  }>;
}

interface User {
  firstName: string;
  lastName: string;
}

interface MapboxHuntNavigationProps {
  user: User;
  huntData: HuntData;
  onMenuToggle: () => void;
  onNavigateToPass: () => void;
}

const MapboxHuntNavigation: React.FC<MapboxHuntNavigationProps> = ({
  user,
  huntData,
  onMenuToggle,
  onNavigateToPass
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{latitude: number, longitude: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [isCompassActive, setIsCompassActive] = useState(false);
  const [mapType, setMapType] = useState<'standard' | 'compass'>('standard');
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    const token = mapboxgl.accessToken;
    console.log('Initializing Mapbox with token length:', token?.length);
    
    if (!token || token.length === 0) {
      console.error('Mapbox token not available');
      return;
    }

    try {
      // Initialize map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12',
        center: huntData.location ? [huntData.location.longitude, huntData.location.latitude] : [18.388554, 59.290707],
        zoom: 16,
        bearing: 0,
        pitch: 0,
        attributionControl: false,
        logoPosition: 'bottom-left'
      });

      map.current.on('load', () => {
        console.log('Mapbox map loaded successfully');
        
        // Add property boundary
        if (map.current && huntData.boundary) {
          const boundaryCoordinates = huntData.boundary.map(coord => [coord[1], coord[0]]); // Swap lat/lng for GeoJSON
          
          map.current.addSource('boundary', {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: {
                type: 'Polygon',
                coordinates: [boundaryCoordinates]
              },
              properties: {}
            }
          });

          map.current.addLayer({
            id: 'boundary-fill',
            type: 'fill',
            source: 'boundary',
            paint: {
              'fill-color': '#f97316',
              'fill-opacity': 0.1
            }
          });

          map.current.addLayer({
            id: 'boundary-line',
            type: 'line',
            source: 'boundary',
            paint: {
              'line-color': '#f97316',
              'line-width': 2,
              'line-dasharray': [5, 5]
            }
          });
        }

        // Add hunting stands
        if (map.current && huntData.huntingStands) {
          huntData.huntingStands.forEach((stand, index) => {
            const popup = new mapboxgl.Popup({ offset: 25 }).setText(stand.name);
            
            new mapboxgl.Marker({
              color: '#22c55e'
            })
            .setLngLat([stand.longitude, stand.latitude])
            .setPopup(popup)
            .addTo(map.current!);
          });
        }
      });

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e);
      });

      // Add user location tracking
      const geolocateControl = new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
          maximumAge: 30000,
          timeout: 27000
        },
        trackUserLocation: true,
        showUserHeading: true,
        showAccuracyCircle: false,
        showUserLocation: true
      });

      map.current.addControl(geolocateControl);

      // Handle geolocation updates
      geolocateControl.on('geolocate', (position) => {
        const { longitude, latitude } = position.coords;
        setUserLocation({ latitude, longitude });
      });

      // Device orientation for compass
      const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
        if (!map.current || mapType !== 'compass') return;
        
        let heading = 0;
        
        // iOS Safari uses webkitCompassHeading
        if ((event as any).webkitCompassHeading !== undefined) {
          heading = (event as any).webkitCompassHeading;
        } else if (event.alpha !== null) {
          // Android and other browsers use alpha
          heading = 360 - event.alpha;
        }
        
        setDeviceHeading(heading);
        
        // Smooth rotation to match device orientation
        map.current.easeTo({
          bearing: heading,
          duration: 200,
          easing: (t) => t * (2 - t)
        });
      };

      // Request device orientation permission (iOS 13+)
      const requestOrientationPermission = async () => {
        if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
          try {
            const permission = await (DeviceOrientationEvent as any).requestPermission();
            if (permission === 'granted') {
              window.addEventListener('deviceorientation', handleDeviceOrientation);
              setIsCompassActive(true);
              setCompassPermissionNeeded(false);
            } else {
              setCompassPermissionNeeded(true);
            }
          } catch (error) {
            setCompassPermissionNeeded(true);
          }
        } else {
          // Non-iOS devices
          window.addEventListener('deviceorientation', handleDeviceOrientation);
          setIsCompassActive(true);
        }
      };

      // Set up compass when compass mode is active
      if (mapType === 'compass') {
        requestOrientationPermission();
      }

      return () => {
        window.removeEventListener('deviceorientation', handleDeviceOrientation);
        if (map.current) {
          map.current.remove();
          map.current = null;
        }
      };
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
    }
  }, [huntData, mapType]);

  // Handle compass permission request
  const handleCompassPermission = async () => {
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        if (permission === 'granted') {
          const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
            if (!map.current || mapType !== 'compass') return;
            
            let heading = 0;
            if ((event as any).webkitCompassHeading !== undefined) {
              heading = (event as any).webkitCompassHeading;
            } else if (event.alpha !== null) {
              heading = 360 - event.alpha;
            }
            
            setDeviceHeading(heading);
            map.current.easeTo({
              bearing: heading,
              duration: 200,
              easing: (t) => t * (2 - t)
            });
          };
          
          window.addEventListener('deviceorientation', handleDeviceOrientation);
          setIsCompassActive(true);
          setCompassPermissionNeeded(false);
        }
      } catch (error) {
        console.error('Permission denied');
      }
    }
  };

  // Toggle map type between standard and compass
  const toggleMapType = () => {
    if (mapType === 'standard') {
      setMapType('compass');
    } else {
      setMapType('standard');
      // Reset bearing when switching to standard
      if (map.current) {
        map.current.easeTo({ bearing: 0, duration: 500 });
      }
    }
  };

  return (
    <div className="w-full h-screen relative bg-black">
      {/* Map Container */}
      <div 
        ref={mapContainer} 
        className="w-full h-full"
        style={{ minHeight: '100vh' }}
      />

      {/* Map Type Toggle Buttons */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={() => setMapType('standard')}
          className={`px-3 py-2 rounded text-sm font-medium ${
            mapType === 'standard' 
              ? 'bg-blue-600 text-white' 
              : 'bg-white/80 text-black'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Standard
        </button>
        <button
          onClick={() => setMapType('compass')}
          className={`px-3 py-2 rounded text-sm font-medium ${
            mapType === 'compass' 
              ? 'bg-blue-600 text-white' 
              : 'bg-white/80 text-black'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Kompass
        </button>
      </div>

      {/* Compass Permission Button (iOS) */}
      {compassPermissionNeeded && mapType === 'compass' && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
          <button
            onClick={handleCompassPermission}
            className="bg-orange-500 text-white px-6 py-3 rounded-lg"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            Aktivera kompass
          </button>
        </div>
      )}

      {/* Hunt Info Overlay */}
      <div className="absolute top-4 left-4 z-10 bg-black/70 text-white p-3 rounded-lg">
        <div className="text-lg font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
          {huntData.title}
        </div>
        <div className="text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
          Pass: {huntData.assignedPass}
        </div>
        <div className="text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
          Jägare: {user.firstName} {user.lastName}
        </div>
      </div>

      {/* Compass Indicator */}
      {mapType === 'compass' && isCompassActive && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-10">
          <div className="bg-black/70 text-white px-4 py-2 rounded-lg">
            <div className="text-sm text-center" style={{ fontFamily: 'Rockwell, serif' }}>
              Kompass aktiv
            </div>
            <div className="text-xl font-bold text-center" style={{ fontFamily: 'Rockwell, serif' }}>
              {Math.round(deviceHeading)}°
            </div>
          </div>
        </div>
      )}

      {/* Safety Circle when in compass mode */}
      {mapType === 'compass' && userLocation && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-5">
          <div 
            className="border-2 border-white/40 rounded-full bg-black/10"
            style={{ width: '300px', height: '300px' }}
          >
            <div className="relative w-full h-full">
              {/* 200m circle markers */}
              <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-white/60 text-xs" style={{ fontFamily: 'Rockwell, serif' }}>
                200m
              </div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Controls */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10 flex gap-4">
        <button
          onClick={onMenuToggle}
          className="bg-white/80 text-black px-4 py-2 rounded-lg"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Meny
        </button>
        <button
          onClick={onNavigateToPass}
          className="bg-orange-500 text-white px-4 py-2 rounded-lg"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Navigera till pass
        </button>
      </div>
    </div>
  );
};

export default MapboxHuntNavigation;