import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// Set your Mapbox access token using the configured secret
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
console.log('Setting Mapbox token, length:', MAPBOX_TOKEN?.length);
mapboxgl.accessToken = MAPBOX_TOKEN || '';

interface MapboxCompassProps {
  userLocation?: {
    latitude: number;
    longitude: number;
  };
  huntData?: {
    assignedPass?: string;
    standLatitude?: number;
    standLongitude?: number;
  };
  onLocationUpdate?: (location: { latitude: number; longitude: number }) => void;
}

const MapboxCompass: React.FC<MapboxCompassProps> = ({
  userLocation,
  huntData,
  onLocationUpdate
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [isCompassActive, setIsCompassActive] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Check if token is available
    const token = mapboxgl.accessToken;
    console.log('Initializing Mapbox map with token length:', token?.length);
    
    if (!token || token.length === 0) {
      console.error('Mapbox token not available - cannot initialize map');
      return;
    }

    try {
      // Initialize map only once
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12', // Perfect for hunting
        center: userLocation ? [userLocation.longitude, userLocation.latitude] : [18.388554, 59.290707], // Default to Bergvik
        zoom: 16,
        bearing: 0,
        pitch: 0,
        attributionControl: false,
        logoPosition: 'bottom-left'
      });

      map.current.on('load', () => {
        console.log('Mapbox map loaded successfully');
      });

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e);
      });
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
    }

    // Add geolocation control with heading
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

    if (map.current) {
      map.current.addControl(geolocateControl);
    }

    // Device orientation for compass navigation
    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (!map.current) return;
      
      let heading = 0;
      
      // iOS Safari uses webkitCompassHeading
      if ((event as any).webkitCompassHeading !== undefined) {
        heading = (event as any).webkitCompassHeading;
      } else if (event.alpha !== null) {
        // Android and other browsers use alpha
        heading = 360 - event.alpha;
      }
      
      setDeviceHeading(heading);
      
      if (isCompassActive) {
        // Smooth rotation to match device orientation
        map.current.easeTo({
          bearing: heading,
          duration: 200,
          easing: (t) => t * (2 - t) // Smooth easing
        });
      }
    };

    // Request device orientation permission (iOS 13+)
    const requestOrientationPermission = async () => {
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        try {
          const permission = await (DeviceOrientationEvent as any).requestPermission();
          if (permission === 'granted') {
            window.addEventListener('deviceorientation', handleDeviceOrientation);
            setIsCompassActive(true);
          }
        } catch (error) {
          console.log('Device orientation permission denied');
        }
      } else {
        // Non-iOS devices
        window.addEventListener('deviceorientation', handleDeviceOrientation);
        setIsCompassActive(true);
      }
    };

    // Auto-start compass navigation
    requestOrientationPermission();

    // Geolocation updates
    geolocateControl.on('geolocate', (position) => {
      const { longitude, latitude } = position.coords;
      onLocationUpdate?.({ latitude, longitude });
    });

    // Add hunting stand marker if provided
    if (map.current) {
      map.current.on('load', () => {
        if (!map.current || !huntData?.standLatitude || !huntData?.standLongitude) return;

      // Add hunting stand marker
      map.current.addSource('hunting-stand', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [huntData.standLongitude, huntData.standLatitude]
          },
          properties: {
            name: huntData.assignedPass || 'Hunting Stand'
          }
        }
      });

      map.current.addLayer({
        id: 'hunting-stand',
        type: 'symbol',
        source: 'hunting-stand',
        layout: {
          'icon-image': 'marker-15',
          'icon-size': 1.5,
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-offset': [0, 1.25],
          'text-anchor': 'top',
          'text-size': 12
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#000000',
          'text-halo-width': 2
        }
      });
      });
    }

    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [userLocation, huntData, onLocationUpdate]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Map Container with explicit sizing */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0 w-full h-full"
        style={{ 
          minHeight: '100vh',
          minWidth: '100vw'
        }}
      />
      
      {/* Compass Circle with 200m radius */}
      <div 
        className="absolute border-2 border-white/70 rounded-full pointer-events-none z-10"
        style={{
          width: '80vmin',
          height: '80vmin',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)'
        }}
      />
      
      {/* Cardinal Directions */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <div 
          className="text-white font-bold text-lg drop-shadow-lg"
          style={{
            position: 'absolute',
            top: '10%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontFamily: 'Rockwell, serif'
          }}
        >
          N
        </div>
        <div 
          className="text-white font-bold text-lg drop-shadow-lg"
          style={{
            position: 'absolute',
            top: '50%',
            right: '10%',
            transform: 'translate(50%, -50%)',
            fontFamily: 'Rockwell, serif'
          }}
        >
          E
        </div>
        <div 
          className="text-white font-bold text-lg drop-shadow-lg"
          style={{
            position: 'absolute',
            bottom: '10%',
            left: '50%',
            transform: 'translate(-50%, 50%)',
            fontFamily: 'Rockwell, serif'
          }}
        >
          S
        </div>
        <div 
          className="text-white font-bold text-lg drop-shadow-lg"
          style={{
            position: 'absolute',
            top: '50%',
            left: '10%',
            transform: 'translate(-50%, -50%)',
            fontFamily: 'Rockwell, serif'
          }}
        >
          W
        </div>
      </div>
      
      {/* Compass Status */}
      <div className="absolute top-4 left-4 z-20">
        <div 
          className={`px-3 py-2 rounded-lg text-white text-sm font-bold ${
            isCompassActive ? 'bg-green-600' : 'bg-red-600'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          {isCompassActive ? 'Kompass aktiv' : 'Kompass inaktiv'}
        </div>
      </div>

      {/* Device Heading Display */}
      {isCompassActive && (
        <div className="absolute top-4 right-4 z-20">
          <div 
            className="w-16 h-16 bg-black/70 rounded-full flex items-center justify-center text-white font-bold border-2 border-white/50"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <div className="text-center">
              <div className="text-xs">°</div>
              <div className="text-sm">{Math.round(deviceHeading)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapboxCompass;