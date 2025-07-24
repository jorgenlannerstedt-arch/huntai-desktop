import React, { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Activity, Eye, MapPin } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface UniversalDogTrackingProps {
  huntId: number;
  mapRef: React.RefObject<any>;
  userLocation?: {lat: number; lng: number};
}

interface HuntDog {
  trackerId: number;
  dogName: string;
  breed?: string;
  trackerType: string;
  batteryLevel: number;
  barkCounter: number;
  handlerUserId: string;
  role: string;
  assignedArea?: string;
  isActive: boolean;
  currentPosition?: {
    latitude: number;
    longitude: number;
    timestamp: string;
    activity: string;
    speed?: number;
  };
  lastSeen?: string;
}

interface SafetyAlert {
  id: number;
  alertType: string;
  trackerId?: number;
  hunterUserId?: string;
  distance?: number;
  severity: string;
  message: string;
  acknowledged: boolean;
  timestamp: string;
}

interface GameContact {
  id: number;
  trackerId: number;
  contactType: string;
  confidence: number;
  gameSpecies?: string;
  duration: number;
  startTime: string;
  startLatitude: number;
  startLongitude: number;
  verified: boolean;
}

export function UniversalDogTracking({ huntId, mapRef, userLocation }: UniversalDogTrackingProps) {
  const trailsRef = useRef<{[key: number]: any}>({});

  // Fetch all dogs visible in this hunt (universal visibility)
  const { data: huntDogs = [] } = useQuery<HuntDog[]>({
    queryKey: [`/api/hunts/${huntId}/dogs`],
    enabled: !!huntId,
    refetchInterval: 15000, // Update every 15 seconds
  });

  // Fetch safety alerts
  const { data: safetyAlerts = [] } = useQuery<SafetyAlert[]>({
    queryKey: [`/api/hunts/${huntId}/safety-alerts`],
    enabled: !!huntId,
    refetchInterval: 5000, // Check alerts frequently
  });

  // Fetch game contact events
  const { data: gameContacts = [] } = useQuery<GameContact[]>({
    queryKey: [`/api/hunts/${huntId}/game-contacts`],
    enabled: !!huntId,
    refetchInterval: 30000, // Update every 30 seconds
  });

  // Add dogs and trails to map
  useEffect(() => {
    if (!mapRef.current || !huntDogs.length) return;

    const map = mapRef.current;

    huntDogs.forEach(async (dog) => {
      if (!dog.currentPosition) return;

      const sourceId = `hunt-dog-${dog.trackerId}`;
      const layerId = `hunt-dog-marker-${dog.trackerId}`;
      const trailLayerId = `hunt-dog-trail-${dog.trackerId}`;

      // Remove existing layers
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getLayer(trailLayerId)) map.removeLayer(trailLayerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      if (map.getSource(`${sourceId}-trail`)) map.removeSource(`${sourceId}-trail`);

      try {
        // Fetch and display dog trail
        const trailResponse = await fetch(`/api/dog-trackers/${dog.trackerId}/trail?hours=2`);
        const trail = await trailResponse.json();

        if (trail.length > 1) {
          const trailCoordinates = trail.map((p: any) => [p.longitude, p.latitude]);
          
          map.addSource(`${sourceId}-trail`, {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: trailCoordinates
              }
            }
          });

          // Color trail based on dog role
          const getTrailColor = (role: string) => {
            switch (role) {
              case 'tracking': return '#ff6b35'; // Orange for tracking dogs
              case 'driving': return '#4f46e5'; // Indigo for driving dogs
              case 'pointing': return '#dc2626'; // Red for pointing dogs
              case 'blood_trailing': return '#7c3aed'; // Purple for blood trailing
              default: return '#6b7280'; // Gray for others
            }
          };

          map.addLayer({
            id: trailLayerId,
            type: 'line',
            source: `${sourceId}-trail`,
            layout: {
              'line-join': 'round',
              'line-cap': 'round'
            },
            paint: {
              'line-color': getTrailColor(dog.role),
              'line-width': 3,
              'line-opacity': 0.8
            }
          });
        }

        // Add current dog position marker
        map.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {
              dogName: dog.dogName,
              breed: dog.breed || '',
              trackerType: dog.trackerType,
              batteryLevel: dog.batteryLevel,
              barkCounter: dog.barkCounter,
              role: dog.role,
              assignedArea: dog.assignedArea || '',
              activity: dog.currentPosition.activity,
              speed: dog.currentPosition.speed || 0,
              lastSeen: dog.lastSeen
            },
            geometry: {
              type: 'Point',
              coordinates: [dog.currentPosition.longitude, dog.currentPosition.latitude]
            }
          }
        });

        // Dog marker style based on role and activity
        const getMarkerColor = (role: string, activity: string) => {
          if (activity === 'pointing') return '#dc2626'; // Red for pointing
          if (activity === 'barking') return '#f59e0b'; // Yellow for barking
          
          switch (role) {
            case 'tracking': return '#ff6b35'; // Orange
            case 'driving': return '#4f46e5'; // Indigo
            case 'pointing': return '#dc2626'; // Red
            case 'blood_trailing': return '#7c3aed'; // Purple
            default: return '#6b7280'; // Gray
          }
        };

        const getActivityIcon = (activity: string) => {
          switch (activity?.toLowerCase()) {
            case 'pointing': return '🎯';
            case 'barking': return '🔊';
            case 'running': return '🏃';
            case 'resting': return '😴';
            default: return '🐕';
          }
        };

        map.addLayer({
          id: layerId,
          type: 'circle',
          source: sourceId,
          paint: {
            'circle-radius': 14,
            'circle-color': getMarkerColor(dog.role, dog.currentPosition.activity),
            'circle-stroke-width': 3,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.9
          }
        });

        // Dog label with universal visibility info
        map.addLayer({
          id: `${layerId}-label`,
          type: 'symbol',
          source: sourceId,
          layout: {
            'text-field': [
              'format',
              ['get', 'dogName'], { 'font-scale': 1.0, 'text-color': '#1f2937' },
              '\n', {},
              getActivityIcon(dog.currentPosition.activity), { 'font-scale': 1.2 },
              ' ', {},
              ['get', 'role'], { 'font-scale': 0.8, 'text-color': '#6b7280', 'text-transform': 'uppercase' }
            ],
            'text-font': ['Helvetica Neue', 'Arial', 'sans-serif'],
            'text-offset': [0, 2.8],
            'text-anchor': 'top',
            'text-size': 12
          },
          paint: {
            'text-color': '#1f2937',
            'text-halo-color': '#ffffff',
            'text-halo-width': 2
          }
        });

        // Click handler for dog details
        map.on('click', layerId, (e: any) => {
          const properties = e.features[0].properties;
          const coordinates = e.features[0].geometry.coordinates.slice();

          const popup = new (mapboxgl as any).Popup()
            .setLngLat(coordinates)
            .setHTML(`
              <div class="p-3 min-w-[240px]">
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-lg">${getActivityIcon(properties.activity)}</span>
                  <h3 class="font-bold text-lg">${properties.dogName}</h3>
                  <span class="text-xs bg-gray-100 px-2 py-1 rounded uppercase">${properties.role}</span>
                </div>
                
                <div class="space-y-1 text-sm">
                  <div class="flex justify-between">
                    <span class="text-gray-600">Ras:</span>
                    <span>${properties.breed || 'Okänd'}</span>
                  </div>
                  
                  <div class="flex justify-between">
                    <span class="text-gray-600">GPS-system:</span>
                    <span>${properties.trackerType.replace('_', ' ').toUpperCase()}</span>
                  </div>
                  
                  <div class="flex justify-between">
                    <span class="text-gray-600">Batteri:</span>
                    <span class="font-semibold ${properties.batteryLevel > 50 ? 'text-green-600' : properties.batteryLevel > 20 ? 'text-yellow-600' : 'text-red-600'}">${properties.batteryLevel}%</span>
                  </div>
                  
                  <div class="flex justify-between">
                    <span class="text-gray-600">Aktivitet:</span>
                    <span class="capitalize">${properties.activity}</span>
                  </div>
                  
                  ${properties.assignedArea ? `
                  <div class="flex justify-between">
                    <span class="text-gray-600">Område:</span>
                    <span>${properties.assignedArea}</span>
                  </div>
                  ` : ''}
                  
                  <div class="flex justify-between">
                    <span class="text-gray-600">Skall idag:</span>
                    <span class="font-semibold">${properties.barkCounter}</span>
                  </div>
                  
                  <div class="text-xs text-gray-500 mt-2">
                    Synlig för alla jägare i denna jakt
                  </div>
                </div>
                
                <div class="text-xs text-gray-400 mt-2">
                  Senast uppdaterad: ${new Date(properties.lastSeen).toLocaleTimeString('sv-SE')}
                </div>
              </div>
            `)
            .addTo(map);
        });

        // Hover effects
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });

        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });

      } catch (error) {
        console.error(`Error adding dog ${dog.dogName} to map:`, error);
      }
    });

  }, [mapRef, huntDogs]);

  // Calculate proximity warnings for current user
  const getProximityWarnings = () => {
    if (!userLocation || !huntDogs.length) return [];
    
    const warnings: any[] = [];
    
    huntDogs.forEach(dog => {
      if (!dog.currentPosition) return;
      
      const distance = calculateDistance(
        userLocation,
        { lat: dog.currentPosition.latitude, lng: dog.currentPosition.longitude }
      );
      
      if (distance < 100) { // Within 100 meters
        warnings.push({
          dog,
          distance: Math.round(distance),
          severity: distance < 50 ? 'critical' : 'high'
        });
      }
    });
    
    return warnings;
  };

  const calculateDistance = (point1: {lat: number, lng: number}, point2: {lat: number, lng: number}) => {
    const R = 6371e3;
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δφ = (point2.lat-point1.lat) * Math.PI/180;
    const Δλ = (point2.lng-point1.lng) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const proximityWarnings = getProximityWarnings();
  const criticalAlerts = safetyAlerts.filter(alert => alert.severity === 'critical' && !alert.acknowledged);
  const recentGameContacts = gameContacts.filter(contact => {
    const contactTime = new Date(contact.startTime);
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    return contactTime > thirtyMinutesAgo && !contact.verified;
  });

  return (
    <div className="space-y-2">
      {/* Critical Safety Alerts */}
      {criticalAlerts.length > 0 && (
        <Alert className="border-red-500 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800 font-semibold">
            SÄKERHETSVARNING: {criticalAlerts[0].message}
          </AlertDescription>
        </Alert>
      )}

      {/* Proximity Warnings */}
      {proximityWarnings.length > 0 && (
        <Alert className={proximityWarnings.some(w => w.severity === 'critical') ? "border-red-500 bg-red-50" : "border-yellow-500 bg-yellow-50"}>
          <Eye className="h-4 w-4 text-yellow-600" />
          <AlertDescription>
            <div className="font-semibold mb-1">Hundar i närheten:</div>
            {proximityWarnings.map((warning, idx) => (
              <div key={idx} className="text-sm">
                🐕 <strong>{warning.dog.dogName}</strong> - {warning.distance}m ({warning.dog.role})
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {/* Recent Game Contacts */}
      {recentGameContacts.length > 0 && (
        <Alert className="border-green-500 bg-green-50">
          <Activity className="h-4 w-4 text-green-600" />
          <AlertDescription>
            <div className="font-semibold mb-1">Potentiell viltkontakt:</div>
            {recentGameContacts.map((contact, idx) => (
              <div key={idx} className="text-sm">
                🎯 <strong>{contact.contactType}</strong> - {contact.gameSpecies || 'Okänt vilt'} 
                <span className="text-gray-600 ml-2">
                  ({Math.round(contact.confidence * 100)}% säkerhet)
                </span>
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {/* Hunt Dogs Summary */}
      {huntDogs.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-blue-800">Aktiva hundar ({huntDogs.length})</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {huntDogs.slice(0, 4).map((dog, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${
                  dog.currentPosition ? 'bg-green-500' : 'bg-gray-400'
                }`}></div>
                <span className="truncate">{dog.dogName}</span>
                <span className="text-gray-500">({dog.role.slice(0, 3)})</span>
              </div>
            ))}
            {huntDogs.length > 4 && (
              <div className="text-gray-500 col-span-2">
                +{huntDogs.length - 4} fler hundar...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}