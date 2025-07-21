import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAPBOX_TOKEN = "pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRkMWh0MGowMzQ2MmxxeHV4Zml4YnZyIn0.5RjkOoxIU_xefFZR60epOw";

// Bergvik coordinates (actual from database)
const BERGVIK_COORDS: [number, number] = [18.388554, 59.290707];

interface MapboxHuntingMapProps {
  className?: string;
  propertyId?: number;
}

export default function MapboxHuntingMap({ className = "", propertyId = 1 }: MapboxHuntingMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bergvik property data with correct coordinates (from database: 59.290707, 18.388554)
  const bergvikProperty = {
    id: 1,
    name: "Bergvik",
    boundaries: [
      { latitude: 59.290707, longitude: 18.388554 },
      { latitude: 59.295707, longitude: 18.398554 },
      { latitude: 59.300707, longitude: 18.405554 },
      { latitude: 59.295707, longitude: 18.415554 },
      { latitude: 59.285707, longitude: 18.410554 },
      { latitude: 59.280707, longitude: 18.395554 },
      { latitude: 59.285707, longitude: 18.383554 }
    ],
    huntingStands: [
      { name: "T1", latitude: 59.292707, longitude: 18.390554 },
      { name: "S1", latitude: 59.295707, longitude: 18.395554 },
      { name: "S54", latitude: 59.288707, longitude: 18.400554 }
    ],
    huntingAreas: [
      {
        name: "Såt 1",
        coordinates: [
          { latitude: 59.291707, longitude: 18.385554 },
          { latitude: 59.294707, longitude: 18.392554 },
          { latitude: 59.292707, longitude: 18.398554 },
          { latitude: 59.289707, longitude: 18.391554 }
        ]
      }
    ]
  };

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
        zoom: 13,
        attributionControl: false, // Disable default attribution to avoid overlap
        maxBounds: [
          [18.3, 59.25], // Southwest coordinates
          [18.5, 59.35]  // Northeast coordinates  
        ]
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
        
        // Add Bergvik property data
        if (map.current) {
          addPropertyToMap(bergvikProperty);
        }
      });

      map.current.on('error', (e) => {
        console.error('❌ Mapbox error:', e);
        setError(`Map error: ${e.error?.message || 'Unknown error'}`);
        // Force set as loaded even with errors to show something
        setTimeout(() => setMapLoaded(true), 2000);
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

  // Add property data when it loads
  useEffect(() => {
    if (map.current && mapLoaded) {
      addPropertyToMap(bergvikProperty);
    }
  }, [mapLoaded]);

  const addPropertyToMap = (property: any) => {
    if (!map.current) return;

    try {
      // Add property boundary if available
      if (property.boundaries && property.boundaries.length > 0) {
        const coordinates = property.boundaries.map((point: any) => [point.longitude, point.latitude]);
        
        // Close the polygon
        coordinates.push(coordinates[0]);

        // Add boundary source and layer
        if (!map.current.getSource('property-boundary')) {
          map.current.addSource('property-boundary', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: { name: property.name },
              geometry: {
                type: 'Polygon',
                coordinates: [coordinates]
              }
            }
          });

          // Add boundary fill
          map.current.addLayer({
            id: 'property-boundary-fill',
            type: 'fill',
            source: 'property-boundary',
            paint: {
              'fill-color': '#f97315',
              'fill-opacity': 0.2
            }
          });

          // Add boundary outline
          map.current.addLayer({
            id: 'property-boundary-line',
            type: 'line',
            source: 'property-boundary',
            paint: {
              'line-color': '#f97315',
              'line-width': 3
            }
          });

          // Fit map to boundary
          const bounds = coordinates.reduce((bounds: mapboxgl.LngLatBounds, coord: [number, number]) => bounds.extend(coord), new mapboxgl.LngLatBounds());
          map.current.fitBounds(bounds, { padding: 50 });
        }
      }

      // Add hunting stands if available
      if (property.huntingStands) {
        property.huntingStands.forEach((stand: any) => {
          new mapboxgl.Marker({ color: '#22c55e' })
            .setLngLat([stand.longitude, stand.latitude])
            .setPopup(new mapboxgl.Popup().setText(stand.name || 'Hunting Stand'))
            .addTo(map.current!);
        });
      }

      // Add hunting areas if available
      if (property.huntingAreas) {
        property.huntingAreas.forEach((area: any, index: number) => {
          if (area.coordinates && area.coordinates.length > 0) {
            const areaCoords = area.coordinates.map((point: any) => [point.longitude, point.latitude]);
            areaCoords.push(areaCoords[0]); // Close polygon

            const sourceId = `hunting-area-${index}`;
            
            if (!map.current!.getSource(sourceId)) {
              map.current!.addSource(sourceId, {
                type: 'geojson',
                data: {
                  type: 'Feature',
                  properties: { name: area.name },
                  geometry: {
                    type: 'Polygon',
                    coordinates: [areaCoords]
                  }
                }
              });

              map.current!.addLayer({
                id: `${sourceId}-fill`,
                type: 'fill',
                source: sourceId,
                paint: {
                  'fill-color': '#22c55e',
                  'fill-opacity': 0.3
                }
              });

              map.current!.addLayer({
                id: `${sourceId}-line`,
                type: 'line',
                source: sourceId,
                paint: {
                  'line-color': '#22c55e',
                  'line-width': 2
                }
              });
            }
          }
        });
      }

      console.log(`✅ Added ${property.name} property to map with boundaries and stands`);

    } catch (error) {
      console.error('Error adding property to map:', error);
    }
  };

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