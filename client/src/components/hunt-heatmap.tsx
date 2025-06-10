import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Hunt } from '@shared/schema';

interface HuntHeatmapProps {
  centerLat?: number;
  centerLng?: number;
  radius?: number; // km radius to show hunts around center point
  className?: string;
}

interface HuntLocation {
  id: number;
  species: string;
  huntDate: string;
  latitude: number | null;
  longitude: number | null;
  shootingDistance: number | null;
  weapon: string | null;
  hitLocation: number | null;
  distance?: number; // distance from center point in km
}

export default function HuntHeatmap({ centerLat, centerLng, radius = 50, className }: HuntHeatmapProps) {
  const [bounds, setBounds] = useState<string>('');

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
        latitude: hunt.latitude,
        longitude: hunt.longitude,
        shootingDistance: hunt.shootingDistance,
        weapon: hunt.weapon,
        hitLocation: hunt.hitLocation,
      };
      
      if (centerLat && centerLng && hunt.latitude && hunt.longitude) {
        // Calculate distance using Haversine formula
        const distance = calculateDistance(centerLat, centerLng, hunt.latitude, hunt.longitude);
        huntLocation.distance = distance;
      }
      
      return huntLocation;
    })
    .filter(hunt => !centerLat || !centerLng || (hunt.distance && hunt.distance <= radius))
    .sort((a, b) => (a.distance || 0) - (b.distance || 0));

  // Default center on Sweden if no center provided
  const mapCenter: [number, number] = centerLat && centerLng ? [centerLat, centerLng] : [62.0, 15.0];
  const mapZoom = centerLat && centerLng ? 10 : 5;

  // Group hunts by species for color coding (green theme for wildlife locations)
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

  const getMarkerColor = (species: string): string => {
    return speciesColors[species] || speciesColors.default;
  };

  const getMarkerSize = (huntCount: number): number => {
    // Size based on number of hunts at similar location
    return Math.min(15, Math.max(5, huntCount * 3));
  };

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
                style={{ backgroundColor: getMarkerColor(species) + '20', borderColor: getMarkerColor(species) }}
              >
                {species}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="relative">
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '400px', width: '100%' }}
            className="rounded-lg border"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {filteredHunts.map((hunt) => {
              if (!hunt.latitude || !hunt.longitude) return null;
              
              return (
                <CircleMarker
                  key={hunt.id}
                  center={[hunt.latitude, hunt.longitude]}
                  radius={getMarkerSize(1)}
                  fillColor={getMarkerColor(hunt.species)}
                  color={getMarkerColor(hunt.species)}
                  weight={2}
                  opacity={0.8}
                  fillOpacity={0.6}
                >
                  <Popup>
                    <div className="p-2">
                      <h3 className="font-semibold text-charcoal">{hunt.species}</h3>
                      <p className="text-sm text-gray-600">
                        {new Date(hunt.huntDate).toLocaleDateString('sv-SE')}
                      </p>
                      {hunt.distance && (
                        <p className="text-xs text-gray-500">
                          {hunt.distance.toFixed(1)} km från vald position
                        </p>
                      )}
                      <div className="mt-2 space-y-1 text-xs">
                        {hunt.shootingDistance && (
                          <p>Skottavstånd: {hunt.shootingDistance}m</p>
                        )}
                        {hunt.weapon && (
                          <p>Vapen: {hunt.weapon}</p>
                        )}
                        {hunt.hitLocation && (
                          <p>Träffbild: {hunt.hitLocation}</p>
                        )}
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
        
        {filteredHunts.length === 0 && (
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