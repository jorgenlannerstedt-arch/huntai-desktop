import React, { useState, useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface HuntNavigationMapboxProps {
  huntId: number;
  userId: string;
}

export default function HuntNavigationMapbox({
  huntId,
  userId
}: HuntNavigationMapboxProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapboxToken] = useState(import.meta.env.VITE_MAPBOX_ACCESS_TOKEN);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) {
      setMapError('Map container or token not available');
      return;
    }

    try {
      // Initialize Mapbox map
      mapboxgl.accessToken = mapboxToken;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12', // Terrain style for hunting
        center: [18.388554, 59.290707], // Bergvik coordinates
        zoom: 15,
        bearing: 0,
        pitch: 0
      });

      map.current.on('load', () => {
        console.log('Mapbox map loaded successfully');
        setMapLoaded(true);
        setMapError(null);
      });

      map.current.on('error', (e) => {
        console.error('Mapbox error:', e);
        setMapError(`Map error: ${e.error?.message || 'Unknown error'}`);
      });

      // Cleanup on unmount
      return () => {
        if (map.current) {
          map.current.remove();
        }
      };
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
      setMapError(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [mapboxToken]);

  if (!mapboxToken) {
    return (
      <div className="fixed inset-0 bg-red-500 flex items-center justify-center text-white p-4">
        <div className="text-center">
          <p className="text-xl mb-2">Mapbox Token Missing</p>
          <p className="text-sm">VITE_MAPBOX_ACCESS_TOKEN not found</p>
        </div>
      </div>
    );
  }

  if (mapError) {
    return (
      <div className="fixed inset-0 bg-red-500 flex items-center justify-center text-white p-4">
        <div className="text-center">
          <p className="text-xl mb-2">Map Error</p>
          <p className="text-sm">{mapError}</p>
          <p className="text-xs mt-2">Check console for details</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-200">
      {/* Mapbox Map Container */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0 w-full h-full"
        style={{ 
          width: '100vw', 
          height: '100vh',
          minHeight: '100vh'
        }}
      />
      
      {/* Loading indicator */}
      {!mapLoaded && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center text-white">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>Loading Mapbox terrain...</p>
          </div>
        </div>
      )}
      
      {/* Basic UI overlay for testing */}
      {mapLoaded && (
        <div className="fixed top-4 left-4 bg-black/80 text-white p-2 rounded z-10">
          <p>Mapbox Hunt Navigation</p>
          <p>Hunt ID: {huntId}</p>
          <p>User: {userId}</p>
          <p className="text-xs text-green-300">Map Loaded</p>
        </div>
      )}
    </div>
  );
}