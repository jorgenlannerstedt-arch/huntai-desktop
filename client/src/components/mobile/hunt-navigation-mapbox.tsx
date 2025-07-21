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

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    // Initialize Mapbox map
    mapboxgl.accessToken = mapboxToken;
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/outdoors-v12', // Terrain style for hunting
      center: [18.388554, 59.290707], // Bergvik coordinates
      zoom: 15,
      bearing: 0, // Initial bearing
      pitch: 0
    });

    // Cleanup on unmount
    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, [mapboxToken]);

  if (!mapboxToken) {
    return (
      <div className="fixed inset-0 bg-red-500 flex items-center justify-center text-white">
        <p>Mapbox token not available</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0">
      {/* Mapbox Map Container */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0"
        style={{ width: '100%', height: '100%' }}
      />
      
      {/* Basic UI overlay for testing */}
      <div className="fixed top-4 left-4 bg-black/80 text-white p-2 rounded">
        <p>Mapbox Hunt Navigation</p>
        <p>Hunt ID: {huntId}</p>
        <p>User: {userId}</p>
      </div>
    </div>
  );
}