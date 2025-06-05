import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LeafletHuntDetailMapProps {
  huntLatitude: number;
  huntLongitude: number;
  shotLatitude?: number;
  shotLongitude?: number;
  shootingDistance?: number;
  location: string;
  shotLocation?: string;
  className?: string;
}

export default function LeafletHuntDetailMap({ 
  huntLatitude, 
  huntLongitude, 
  shotLatitude, 
  shotLongitude, 
  shootingDistance,
  location,
  shotLocation,
  className 
}: LeafletHuntDetailMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000; // Convert to meters
  };

  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = async () => {
      try {
        // Load Leaflet dynamically with proper error handling
        if (!window.L) {
          // Load Leaflet CSS
          const cssLink = document.createElement('link');
          cssLink.rel = 'stylesheet';
          cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          cssLink.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
          cssLink.crossOrigin = '';
          document.head.appendChild(cssLink);

          // Load Leaflet JS
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
          script.crossOrigin = '';
          
          await new Promise((resolve, reject) => {
            script.onload = () => {
              // Wait a bit for Leaflet to be fully available
              setTimeout(resolve, 100);
            };
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // Estimate shot location if not provided but shooting distance exists
        let estimatedShotLat = shotLatitude;
        let estimatedShotLng = shotLongitude;
        
        if (!shotLatitude && !shotLongitude && shootingDistance && shootingDistance > 0) {
          // Estimate shot location 50 meters due north of hunt location (default assumption)
          const estimatedDistance = shootingDistance / 1000; // Convert to km
          const bearing = 0; // North (0 degrees)
          
          const lat1 = huntLatitude * Math.PI / 180;
          const lon1 = huntLongitude * Math.PI / 180;
          const angularDistance = estimatedDistance / 6371; // Earth radius in km
          const bearingRad = bearing * Math.PI / 180;
          
          const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angularDistance) + 
                               Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearingRad));
          const lon2 = lon1 + Math.atan2(Math.sin(bearingRad) * Math.sin(angularDistance) * Math.cos(lat1),
                                        Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2));
          
          estimatedShotLat = lat2 * 180 / Math.PI;
          estimatedShotLng = lon2 * 180 / Math.PI;
        }

        // Calculate center point between hunt and shot locations
        const centerLat = estimatedShotLat ? (huntLatitude + estimatedShotLat) / 2 : huntLatitude;
        const centerLng = estimatedShotLng ? (huntLongitude + estimatedShotLng) / 2 : huntLongitude;

        // Create map with terrain layer
        const mapInstance = window.L.map(mapRef.current!, {
          zoomControl: true,
          dragging: true,
          touchZoom: true,
          doubleClickZoom: true,
          scrollWheelZoom: true,
          boxZoom: true,
          keyboard: true,
        }).setView([centerLat, centerLng], 16);

        // Add OpenTopoMap terrain layer
        window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors, © OpenTopoMap',
          maxZoom: 18,
        }).addTo(mapInstance);

        // Add hunt location marker (red)
        const huntMarker = window.L.marker([huntLatitude, huntLongitude], {
          icon: window.L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #dc2626; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          }),
          title: 'Viltplats'
        }).addTo(mapInstance);

        // Add shot location marker (blue) if available or estimated
        if (estimatedShotLat && estimatedShotLng) {
          const shotMarker = window.L.marker([estimatedShotLat, estimatedShotLng], {
            icon: window.L.divIcon({
              className: 'custom-marker',
              html: '<div style="background-color: #2563eb; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>',
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            }),
            title: shotLatitude && shotLongitude ? 'Skottplats' : 'Beräknad skottplats'
          }).addTo(mapInstance);

          // Add distance line between markers
          const distanceLine = window.L.polyline([
            [huntLatitude, huntLongitude],
            [estimatedShotLat, estimatedShotLng]
          ], {
            color: '#fbbf24',
            weight: 3,
            opacity: shotLatitude && shotLongitude ? 0.8 : 0.5,
            dashArray: shotLatitude && shotLongitude ? '8, 4' : '12, 8',
            interactive: false
          }).addTo(mapInstance);

          // Fit map to show both markers
          const group = window.L.featureGroup([huntMarker, shotMarker]);
          mapInstance.fitBounds(group.getBounds().pad(0.1));
        } else {
          // If no shot location, just center on hunt location
          mapInstance.setView([huntLatitude, huntLongitude], 16);
        }

        setMap(mapInstance);
        setMapLoading(false);
      } catch (error) {
        console.error('Error initializing map:', error);
        setMapError('Misslyckades att ladda kartan');
        setMapLoading(false);
      }
    };

    initMap();

    // Cleanup
    return () => {
      if (map) {
        map.remove();
      }
    };
  }, [huntLatitude, huntLongitude, shotLatitude, shotLongitude]);

  const displayDistance = shotLatitude && shotLongitude 
    ? calculateDistance(huntLatitude, huntLongitude, shotLatitude, shotLongitude)
    : shootingDistance;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Karta med skottplats och viltplats</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full h-80 rounded-lg overflow-hidden border mb-4">
          {mapLoading && (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest mx-auto mb-2"></div>
                <p className="text-gray-600">Laddar karta...</p>
              </div>
            </div>
          )}
          {mapError && (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <p className="text-red-600 mb-2">{mapError}</p>
                <p className="text-gray-500 text-sm">Kontrollera din internetanslutning</p>
              </div>
            </div>
          )}
          <div 
            ref={mapRef} 
            className={`w-full h-full ${mapLoading || mapError ? 'hidden' : ''}`} 
          />
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-blue-600 border border-white shadow-sm mr-2"></div>
              Skottplats
            </p>
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-red-600 border border-white shadow-sm mr-2"></div>
              Viltplats
            </p>
          </div>
          
          <p className="text-sm text-gray-500 flex items-center">
            <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
            {shotLocation && shotLatitude && shotLongitude ? shotLocation : location}
          </p>
          
          {displayDistance && (
            <p className="text-sm text-gray-500 flex items-center">
              <svg className="inline w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              Skjutavstånd: {Math.round(displayDistance)}m
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}