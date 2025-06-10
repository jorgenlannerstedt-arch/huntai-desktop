import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Hunt } from '@shared/schema';

interface GoogleHuntHeatmapProps {
  centerLat?: number;
  centerLng?: number;
  radius?: number; // km radius to show hunts around center point
  className?: string;
}

interface HuntLocation {
  id: number;
  species: string;
  huntDate: string;
  latitude: number;
  longitude: number;
  shootingDistance: number | null;
  weapon: string | null;
  hitLocation: string | null;
  distance?: number;
}

export default function GoogleHuntHeatmap({ centerLat, centerLng, radius = 50, className }: GoogleHuntHeatmapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);

  // Get all user hunts
  const { data: hunts = [], isLoading } = useQuery<Hunt[]>({
    queryKey: ['/api/hunts'],
  });

  // Filter hunts by location if center point is provided
  const filteredHunts: HuntLocation[] = hunts
    .filter(hunt => hunt.latitude && hunt.longitude)
    .map(hunt => {
      const huntLocation: HuntLocation = {
        id: hunt.id,
        species: hunt.species,
        huntDate: hunt.huntDate,
        latitude: hunt.latitude!,
        longitude: hunt.longitude!,
        shootingDistance: hunt.shootingDistance,
        weapon: hunt.weapon,
        hitLocation: hunt.hitLocation,
      };
      
      if (centerLat && centerLng && hunt.latitude && hunt.longitude) {
        const distance = calculateDistance(centerLat, centerLng, hunt.latitude, hunt.longitude);
        huntLocation.distance = distance;
      }
      
      return huntLocation;
    })
    .filter(hunt => !centerLat || !centerLng || (hunt.distance && hunt.distance <= radius))
    .sort((a, b) => (a.distance || 0) - (b.distance || 0));

  // Default center on central Sweden if no center provided
  const mapCenter = centerLat && centerLng ? { lat: centerLat, lng: centerLng } : { lat: 59.3293, lng: 18.0686 };
  const mapZoom = centerLat && centerLng ? 12 : 8;

  // Species colors for markers (green theme for wildlife locations)
  const speciesColors: Record<string, string> = {
    'älg': '#16a34a',
    'vildsvin': '#15803d', 
    'rådjur': '#166534',
    'kronhjort': '#14532d',
    'dovhjort': '#365314',
    'björn': '#1a2e05',
    'varg': '#052e16',
    'lodjur': '#064e3b',
    'järv': '#134e4a',
    'bäver': '#22c55e',
    'default': '#16a34a'
  };

  useEffect(() => {
    const initMap = async () => {
      try {
        // Fetch API key from backend
        const configResponse = await fetch('/api/maps-config');
        const config = await configResponse.json();
        
        if (!config.apiKey) {
          console.error('Google Maps API key not configured');
          return;
        }

        const loader = new Loader({
          apiKey: config.apiKey,
          version: 'weekly',
          libraries: ['visualization']
        });

        await loader.load();
        
        if (mapRef.current) {
          const mapInstance = new google.maps.Map(mapRef.current, {
            center: mapCenter,
            zoom: mapZoom,
            mapTypeId: google.maps.MapTypeId.TERRAIN,
            styles: [
              {
                featureType: "poi.business",
                stylers: [{ visibility: "off" }]
              }
            ],
            mapTypeControl: true,
            mapTypeControlOptions: {
              style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
              position: google.maps.ControlPosition.TOP_CENTER,
            },
            streetViewControl: false
          });

          setMap(mapInstance);
          setIsLoaded(true);
        }
      } catch (error) {
        console.error('Error loading Google Maps:', error);
      }
    };

    if (!isLoaded) {
      initMap();
    }
  }, [isLoaded, mapCenter.lat, mapCenter.lng, mapZoom]);

  useEffect(() => {
    if (map && filteredHunts.length > 0) {
      // Clear existing markers
      markers.forEach(marker => marker.setMap(null));
      
      const newMarkers: google.maps.Marker[] = [];

      filteredHunts.forEach((hunt) => {
        const color = speciesColors[hunt.species] || speciesColors.default;
        
        // Create simple colored marker
        const marker = new google.maps.Marker({
          position: { lat: hunt.latitude, lng: hunt.longitude },
          map: map,
          title: hunt.species,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: color,
            fillOpacity: 0.9,
            strokeColor: '#ffffff',
            strokeWeight: 1,
            scale: 6,
          }
        });

        // Create info window
        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 8px; min-width: 200px;">
              <h3 style="margin: 0 0 8px 0; font-weight: bold; color: #2c3e50;">${hunt.species}</h3>
              <p style="margin: 4px 0; font-size: 14px; color: #666;">
                ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}
              </p>
              ${hunt.distance ? `
                <p style="margin: 4px 0; font-size: 12px; color: #888;">
                  ${hunt.distance.toFixed(1)} km från vald position
                </p>
              ` : ''}
              <div style="margin-top: 8px; font-size: 12px;">
                ${hunt.shootingDistance ? `<p style="margin: 2px 0;">Skottavstånd: ${hunt.shootingDistance}m</p>` : ''}
                ${hunt.weapon ? `<p style="margin: 2px 0;">Vapen: ${hunt.weapon}</p>` : ''}
                ${hunt.hitLocation ? `<p style="margin: 2px 0;">Träffbild: ${hunt.hitLocation}</p>` : ''}
              </div>
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });

        newMarkers.push(marker);
      });

      setMarkers(newMarkers);

      // Add center marker if provided
      if (centerLat && centerLng) {
        const centerMarker = new google.maps.Marker({
          position: { lat: centerLat, lng: centerLng },
          map: map,
          title: 'Vald position',
          icon: {
            path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            fillColor: '#FF0000',
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
            scale: 6,
          }
        });
        newMarkers.push(centerMarker);
      }
    }
  }, [map, filteredHunts]);

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-forest border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Laddar jaktpositioner...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">
          Jaktpositioner i Området
        </CardTitle>
        <p className="text-sm text-gray-600">
          {centerLat && centerLng 
            ? `Visar jakter inom ${radius} km från vald position`
            : 'Alla dina tidigare jaktpositioner'
          }
        </p>
        {filteredHunts.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {Array.from(new Set(filteredHunts.map(h => h.species))).map(species => (
              <Badge 
                key={species}
                variant="outline" 
                className="text-xs"
                style={{ backgroundColor: (speciesColors[species] || speciesColors.default) + '20', borderColor: speciesColors[species] || speciesColors.default }}
              >
                {species}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div 
            ref={mapRef}
            className="w-full h-96 rounded-lg border"
            style={{ minHeight: '384px' }}
          />

          {!isLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-forest border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">Laddar karta...</p>
              </div>
            </div>
          )}
        </div>
        
        {filteredHunts.length === 0 && isLoaded && (
          <div className="text-center py-8 text-gray-500">
            <p>Inga tidigare jakter hittades i detta området</p>
          </div>
        )}
        
        {filteredHunts.length > 0 && (
          <div className="mt-4 text-sm text-gray-600">
            <p>Visar {filteredHunts.length} jakt{filteredHunts.length !== 1 ? 'er' : ''}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Helper function to calculate distance between two points using Haversine formula
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}