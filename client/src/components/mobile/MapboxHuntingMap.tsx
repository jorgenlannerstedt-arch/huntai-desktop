import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN = "pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRkMWh0MGowMzQ2MmxxeHV4Zml4YnZyIn0.5RjkOoxIU_xefFZR60epOw";

// Bergvik coordinates
const BERGVIK_COORDS: [number, number] = [17.4506, 59.7249];

interface MapboxHuntingMapProps {
  className?: string;
}

export default function MapboxHuntingMap({ className = "" }: MapboxHuntingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainer.current) return;
    
    // Set token
    mapboxgl.accessToken = MAPBOX_TOKEN;

    try {
      // Initialize map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/outdoors-v12',
        center: BERGVIK_COORDS,
        zoom: 14,
        attributionControl: false // Disable default attribution to avoid overlap
      });

      // Add attribution in a custom position
      map.current.addControl(new mapboxgl.AttributionControl({
        compact: true,
        customAttribution: ''
      }), 'bottom-left');

      // Add event listeners
      map.current.on('load', () => {
        console.log('✅ Mapbox map loaded successfully!');
        setMapLoaded(true);
        
        // Add red marker at Bergvik
        if (map.current) {
          new mapboxgl.Marker({ color: 'red' })
            .setLngLat(BERGVIK_COORDS)
            .setPopup(new mapboxgl.Popup().setText('Bergvik Hunting Area'))
            .addTo(map.current);
        }
      });

      map.current.on('error', (e) => {
        console.error('❌ Mapbox error:', e);
        setError(`Map error: ${e.error?.message || 'Unknown error'}`);
      });

    } catch (err) {
      console.error('❌ Failed to initialize Mapbox:', err);
      setError(`Initialization error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, []);

  if (error) {
    return (
      <div className={`bg-red-100 border border-red-400 rounded p-4 ${className}`}>
        <h3 className="font-bold text-red-800">Map Error</h3>
        <p className="text-red-700 text-sm">{error}</p>
        <p className="text-red-600 text-xs mt-2">Token: {MAPBOX_TOKEN.substring(0, 20)}...</p>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainer} className="w-full h-full" />
      
      {/* Loading indicator */}
      {!mapLoaded && (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading Mapbox...</p>
          </div>
        </div>
      )}

      {/* Status indicator */}
      <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-1 rounded text-xs">
        {mapLoaded ? '✅ Ready' : '⏳ Loading...'}
      </div>
    </div>
  );
}