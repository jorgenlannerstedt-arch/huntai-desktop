import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// Set your Mapbox access token using the configured secret
mapboxgl.accessToken = import.meta.env.MAPBOX_PUBLIC_KEY || import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '';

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
    if (!mapContainer.current) return;

    // Check if token is available
    const token = mapboxgl.accessToken;
    console.log('Mapbox token available:', !!token);
    console.log('MAPBOX_PUBLIC_KEY env:', !!import.meta.env.MAPBOX_PUBLIC_KEY);
    console.log('VITE_MAPBOX_ACCESS_TOKEN env:', !!import.meta.env.VITE_MAPBOX_ACCESS_TOKEN);
    
    if (!token) {
      console.error('Mapbox token not available');
      return;
    }

    try {
      // Initialize map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12', // Perfect for hunting
        center: userLocation ? [userLocation.longitude, userLocation.latitude] : [18.388554, 59.290707], // Default to Bergvik
        zoom: 16,
        bearing: 0,
        pitch: 0,
        attributionControl: false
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
      map.current?.remove();
    };
  }, [userLocation, huntData, onLocationUpdate, isCompassActive]);

  return (
    <div className="relative w-full h-full">
      {/* Map container */}
      <div ref={mapContainer} className="w-full h-full" />
      
      {/* Compass status indicator */}
      <div className="absolute top-4 left-4 z-10">
        <div 
          className={`px-3 py-2 rounded-lg text-white text-sm font-bold ${
            isCompassActive ? 'bg-green-600' : 'bg-red-600'
          }`}
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          {isCompassActive ? 'Kompass aktiv' : 'Kompass inaktiv'}
        </div>
      </div>

      {/* Compass direction indicator */}
      {isCompassActive && (
        <div className="absolute top-4 right-4 z-10">
          <div 
            className="w-16 h-16 bg-black/50 rounded-full flex items-center justify-center text-white font-bold"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <div className="text-center">
              <div className="text-xs">N</div>
              <div className="text-lg">{Math.round(deviceHeading)}°</div>
            </div>
          </div>
        </div>
      )}

      {/* Toggle compass button */}
      <div className="absolute bottom-4 right-4 z-10">
        <button
          onClick={() => setIsCompassActive(!isCompassActive)}
          className={`w-12 h-12 rounded-full flex items-center justify-center ${
            isCompassActive ? 'bg-green-600' : 'bg-gray-600'
          } text-white shadow-lg`}
        >
          🧭
        </button>
      </div>
    </div>
  );
};

export default MapboxCompass;