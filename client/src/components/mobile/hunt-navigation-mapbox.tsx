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
    console.log('Mapbox token available:', !!mapboxToken);
    console.log('Mapbox token length:', mapboxToken?.length);
    console.log('Map container ref:', !!mapContainer.current);

    if (!mapContainer.current) {
      console.error('Map container ref is null');
      setMapError('Map container not available');
      return;
    }

    if (!mapboxToken) {
      console.error('Mapbox token is missing');
      setMapError('Mapbox token not available');
      return;
    }

    try {
      console.log('Initializing Mapbox with token length:', mapboxToken.length);
      
      // Set the access token
      mapboxgl.accessToken = mapboxToken;
      
      // Create the map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12',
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

      map.current.on('styledata', () => {
        console.log('Mapbox style loaded');
      });

      // Cleanup on unmount
      return () => {
        if (map.current) {
          console.log('Cleaning up Mapbox map');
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
    <div className="fixed inset-0 bg-blue-500">
      {/* Debug Info Always Visible */}
      <div className="fixed top-4 left-4 bg-black/90 text-white p-3 rounded z-50 text-xs">
        <p>Hunt Navigation Mapbox</p>
        <p>Hunt ID: {huntId}</p>
        <p>User: {userId}</p>
        <p>Token: {mapboxToken ? `${mapboxToken.substring(0, 10)}...` : 'MISSING'}</p>
        <p>Container: {mapContainer.current ? 'Ready' : 'Not Ready'}</p>
        <p>Map Loaded: {mapLoaded ? 'YES' : 'NO'}</p>
        {mapError && <p className="text-red-300">Error: {mapError}</p>}
      </div>

      {/* Mapbox Map Container */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0"
        style={{ 
          width: '100%', 
          height: '100%',
          backgroundColor: 'green'
        }}
      />
      
      {/* Loading indicator */}
      {!mapLoaded && !mapError && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center text-white z-40">
          <div className="text-center bg-black/80 p-4 rounded">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
            <p>Loading Mapbox...</p>
          </div>
        </div>
      )}
    </div>
  );
}