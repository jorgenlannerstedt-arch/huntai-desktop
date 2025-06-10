import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader } from "@googlemaps/js-api-loader";

interface GoogleHuntDetailMapProps {
  huntLatitude: number;
  huntLongitude: number;
  shotLatitude?: number;
  shotLongitude?: number;
  shootingDistance?: number;
  location: string;
  shotLocation?: string;
  className?: string;
}

export default function GoogleHuntDetailMap({ 
  huntLatitude, 
  huntLongitude, 
  shotLatitude, 
  shotLongitude, 
  shootingDistance,
  location,
  shotLocation,
  className 
}: GoogleHuntDetailMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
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
        const loader = new Loader({
          apiKey: import.meta.env.VITE_GOOGLE_API_KEY || '',
          version: "weekly",
        });

        await loader.load();

        // Estimate shot location if not provided but shooting distance exists
        let estimatedShotLat = shotLatitude;
        let estimatedShotLng = shotLongitude;
        
        if (!shotLatitude && !shotLongitude && shootingDistance && shootingDistance > 0) {
          // Estimate shot location based on shooting distance (assume north direction)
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

        // Create map instance
        const mapInstance = new google.maps.Map(mapRef.current!, {
          center: { lat: centerLat, lng: centerLng },
          zoom: 16,
          mapTypeId: google.maps.MapTypeId.TERRAIN,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
        });

        // Add hunt location marker (green)
        const huntMarker = new google.maps.Marker({
          position: { lat: huntLatitude, lng: huntLongitude },
          map: mapInstance,
          title: 'Viltplats',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: '#16a34a',
            fillOpacity: 0.9,
            strokeColor: '#ffffff',
            strokeWeight: 1,
          },
        });

        // Add shot location marker (blue) if available or estimated
        if (estimatedShotLat && estimatedShotLng) {
          const shotMarker = new google.maps.Marker({
            position: { lat: estimatedShotLat, lng: estimatedShotLng },
            map: mapInstance,
            title: shotLatitude && shotLongitude ? 'Skottplats' : 'Beräknad skottplats',
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#dc2626',
              fillOpacity: shotLatitude && shotLongitude ? 0.9 : 0.6,
              strokeColor: '#ffffff',
              strokeWeight: 1,
            },
          });

          // Add distance line between markers
          const distanceLine = new google.maps.Polyline({
            path: [
              { lat: huntLatitude, lng: huntLongitude },
              { lat: estimatedShotLat, lng: estimatedShotLng }
            ],
            geodesic: true,
            strokeColor: '#fbbf24',
            strokeOpacity: shotLatitude && shotLongitude ? 0.8 : 0.5,
            strokeWeight: 3,
          });
          distanceLine.setMap(mapInstance);

          // Fit map to show both markers
          const bounds = new google.maps.LatLngBounds();
          bounds.extend({ lat: huntLatitude, lng: huntLongitude });
          bounds.extend({ lat: estimatedShotLat, lng: estimatedShotLng });
          mapInstance.fitBounds(bounds);
          
          // Add some padding
          const listener = google.maps.event.addListener(mapInstance, "idle", () => {
            if (mapInstance.getZoom()! > 18) mapInstance.setZoom(18);
            google.maps.event.removeListener(listener);
          });
        } else {
          // If no shot location, just center on hunt location
          mapInstance.setCenter({ lat: huntLatitude, lng: huntLongitude });
          mapInstance.setZoom(16);
        }

        setMap(mapInstance);
        setMapLoading(false);
      } catch (error) {
        console.error('Error initializing Google Map:', error);
        setMapError('Misslyckades att ladda kartan');
        setMapLoading(false);
      }
    };

    initMap();

    // Cleanup
    return () => {
      if (map) {
        // Google Maps cleanup is handled automatically
        setMap(null);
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
              <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 3L3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z"/>
              </svg>
              Skottavstånd: {Math.round(displayDistance)}m
              {!shotLatitude && !shotLongitude && shootingDistance && ' (beräknat)'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}