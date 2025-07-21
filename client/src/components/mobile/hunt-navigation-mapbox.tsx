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
        console.log('✅ MAPBOX MAP LOADED SUCCESSFULLY');
        console.log('Map style:', map.current?.getStyle().name);
        console.log('Map center:', map.current?.getCenter());
        console.log('Map zoom:', map.current?.getZoom());
        setMapLoaded(true);
        setMapError(null);
        
        // Add a simple marker to confirm Mapbox is working
        if (map.current) {
          new mapboxgl.Marker({ color: 'red' })
            .setLngLat([18.388554, 59.290707])
            .setPopup(new mapboxgl.Popup().setHTML('<h3>Bergvik Hunting Area</h3><p>Mapbox GL JS is working!</p>'))
            .addTo(map.current);
        }
      });

      map.current.on('error', (e) => {
        console.error('❌ MAPBOX ERROR:', e);
        setMapError(`Mapbox error: ${e.error?.message || 'Unknown error'}`);
      });

      map.current.on('styledata', () => {
        console.log('🎨 Mapbox style loaded:', map.current?.getStyle().name);
      });

      map.current.on('sourcedata', (e) => {
        if (e.isSourceLoaded) {
          console.log('📡 Mapbox source data loaded:', e.sourceId);
        }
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
    <div className="fixed inset-0 bg-gray-900">
      {/* Mapbox Map Container */}
      <div 
        ref={mapContainer} 
        className="absolute inset-0"
        style={{ 
          width: '100%', 
          height: '100%'
        }}
      />
      
      {/* Mapbox Verification Panel */}
      <div className="fixed top-4 right-4 bg-black/90 text-white p-3 rounded z-50 text-xs border border-blue-500">
        <div className="text-blue-300 font-bold mb-1">🗺️ MAPBOX GL JS</div>
        <p>Hunt ID: {huntId} | User: {userId}</p>
        <p>Token: {mapboxToken ? `✓ ${mapboxToken.substring(0, 8)}...` : '✗ Missing'}</p>
        <p>Status: {mapLoaded ? '✅ MAPBOX LOADED' : '⏳ Initializing'}</p>
        <p>Style: {mapLoaded ? 'Outdoors v12' : 'Loading...'}</p>
        {mapError && <p className="text-red-300">⚠ {mapError}</p>}
        {mapLoaded && <p className="text-green-300">🎯 Red marker at Bergvik</p>}
      </div>

      {/* Basic Control Buttons */}
      {mapLoaded && (
        <div className="fixed bottom-4 left-4 flex flex-col space-y-2 z-40">
          <button 
            className="bg-blue-600 text-white px-3 py-2 rounded text-sm"
            onClick={() => {
              if (map.current) {
                map.current.flyTo({
                  center: [18.388554, 59.290707],
                  zoom: 15
                });
              }
            }}
          >
            📍 Bergvik
          </button>
          <button 
            className="bg-green-600 text-white px-3 py-2 rounded text-sm"
            onClick={() => {
              if (map.current) {
                const currentStyle = map.current.getStyle().name;
                console.log('Current style:', currentStyle);
                const newStyle = currentStyle?.includes('outdoors') || currentStyle?.includes('Outdoors')
                  ? 'mapbox://styles/mapbox/satellite-v9' 
                  : 'mapbox://styles/mapbox/outdoors-v12';
                console.log('Switching to:', newStyle);
                map.current.setStyle(newStyle);
              }
            }}
          >
            🛰️ Satellite/Terrain
          </button>
          <button 
            className="bg-purple-600 text-white px-3 py-2 rounded text-sm"
            onClick={() => {
              if (map.current) {
                console.log('Testing Mapbox rotation...');
                map.current.rotateTo(map.current.getBearing() + 45);
              }
            }}
          >
            🧭 Rotate 45°
          </button>
        </div>
      )}
      
      {/* Loading indicator */}
      {!mapLoaded && !mapError && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center text-white z-40">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-lg">Loading Mapbox terrain...</p>
            <p className="text-sm opacity-75">Perfect for hunting navigation</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {mapError && (
        <div className="fixed inset-0 bg-red-900/90 flex items-center justify-center text-white z-40">
          <div className="text-center bg-black/80 p-6 rounded">
            <h3 className="text-xl mb-2">⚠️ Map Error</h3>
            <p className="mb-4">{mapError}</p>
            <button 
              className="bg-red-600 px-4 py-2 rounded"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}