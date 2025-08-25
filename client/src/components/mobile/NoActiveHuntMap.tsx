import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Navigation } from 'lucide-react';

// Set your Mapbox access token using the configured secret
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
mapboxgl.accessToken = MAPBOX_TOKEN || '';

interface NoActiveHuntMapProps {
  onLocationUpdate?: (location: { latitude: number; longitude: number }) => void;
}

const NoActiveHuntMap: React.FC<NoActiveHuntMapProps> = ({ onLocationUpdate }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState<string>('');

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Check if token is available
    const token = mapboxgl.accessToken;
    console.log('Initializing Mapbox map with token length:', token?.length);
    
    if (!token || token.length === 0) {
      console.error('Mapbox token not available - cannot initialize map');
      setLocationError('Kartan kunde inte laddas');
      return;
    }

    // Get user's current position first
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setUserLocation(location);
          onLocationUpdate?.(location);
          initializeMap(location);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError('Kunde inte få din position');
          // Initialize map with default location (Bergvik)
          const defaultLocation = { latitude: 59.290707, longitude: 18.388554 };
          setUserLocation(defaultLocation);
          initializeMap(defaultLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000
        }
      );
    } else {
      setLocationError('Geolokalisering stöds inte');
      // Initialize map with default location
      const defaultLocation = { latitude: 59.290707, longitude: 18.388554 };
      setUserLocation(defaultLocation);
      initializeMap(defaultLocation);
    }

    function initializeMap(location: { latitude: number; longitude: number }) {
      if (!mapContainer.current) return;

      try {
        // Initialize map
        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: 'mapbox://styles/mapbox/outdoors-v12', // Perfect for hunting
          center: [location.longitude, location.latitude],
          zoom: 14,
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
          setLocationError('Fel vid laddning av karta');
        });

        // Add geolocation control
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
          
          // Add navigation controls
          map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
        }

        // Handle geolocation updates
        geolocateControl.on('geolocate', (position) => {
          const { longitude, latitude } = position.coords;
          const newLocation = { latitude, longitude };
          setUserLocation(newLocation);
          onLocationUpdate?.(newLocation);
        });

      } catch (error) {
        console.error('Failed to initialize Mapbox:', error);
        setLocationError('Kartan kunde inte initieras');
      }
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [onLocationUpdate]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-gray-100">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-white/90 backdrop-blur-sm border-b border-gray-200">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-2">
            <Navigation className="w-5 h-5 text-orange-500" />
            <h1 className="text-lg font-semibold text-gray-900">HuntAi</h1>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <MapPin className="w-4 h-4" />
            {userLocation ? (
              <span>
                {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
              </span>
            ) : (
              <span>Hämtar position...</span>
            )}
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0 w-full h-full"
        style={{ 
          paddingTop: '80px' // Account for header
        }}
      />

      {/* Status Message */}
      <div className="absolute bottom-4 left-4 right-4 z-20">
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Ingen aktiv jakt</h3>
              <p className="text-sm text-gray-600">
                Kartan visar din nuvarande position
              </p>
            </div>
            <div className="text-orange-500">
              <Navigation className="w-6 h-6" />
            </div>
          </div>
          {locationError && (
            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-600">
              {locationError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NoActiveHuntMap;