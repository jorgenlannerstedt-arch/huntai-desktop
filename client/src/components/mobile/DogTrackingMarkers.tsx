import React from 'react';
import { Source, Layer } from 'mapbox-gl';
import { useQuery } from '@tanstack/react-query';

interface DogPosition {
  id: number;
  trackerId: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  batteryLevel?: number;
  activity?: string;
  temperature?: number;
  speed?: number;
}

interface DogTracker {
  id: number;
  dogName: string;
  breed?: string;
  trackerType: string;
  trackerModel?: string;
  batteryLevel: number;
  isActive: boolean;
  lastSeen?: string;
  barkCounter: number;
  ledStatus: boolean;
  signalStrength?: number;
}

interface DogTrackingMarkersProps {
  mapRef: React.RefObject<any>;
  userId: string;
}

export function DogTrackingMarkers({ mapRef, userId }: DogTrackingMarkersProps) {
  // Fetch user's dog trackers
  const { data: trackers = [] } = useQuery<DogTracker[]>({
    queryKey: ['/api/dog-trackers'],
    enabled: !!userId
  });

  // Fetch positions for each active tracker
  const trackerPositions = useQuery<DogPosition[][]>({
    queryKey: ['/api/dog-positions', trackers.map(t => t.id)],
    queryFn: async () => {
      if (trackers.length === 0) return [];
      
      const positionPromises = trackers
        .filter(t => t.isActive)
        .map(tracker =>
          fetch(`/api/dog-trackers/${tracker.id}/positions?hours=1`)
            .then(res => res.json())
            .catch(() => [])
        );
      
      return Promise.all(positionPromises);
    },
    enabled: trackers.length > 0,
    refetchInterval: 30000, // Update every 30 seconds
  });

  React.useEffect(() => {
    if (!mapRef.current || !trackerPositions.data) return;

    const map = mapRef.current;

    // Add dog markers to map
    trackers.forEach((tracker, trackerIndex) => {
      const positions = trackerPositions.data[trackerIndex] || [];
      const latestPosition = positions[positions.length - 1];

      if (!latestPosition) return;

      const sourceId = `dog-${tracker.id}`;
      const layerId = `dog-marker-${tracker.id}`;
      const trailLayerId = `dog-trail-${tracker.id}`;

      // Remove existing sources/layers
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getLayer(trailLayerId)) map.removeLayer(trailLayerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);

      // Add dog trail (last hour of positions)
      if (positions.length > 1) {
        const trailCoordinates = positions.map(p => [p.longitude, p.latitude]);
        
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

        map.addLayer({
          id: trailLayerId,
          type: 'line',
          source: `${sourceId}-trail`,
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': '#ff6b35', // Orange trail for dog movement
            'line-width': 3,
            'line-opacity': 0.7
          }
        });
      }

      // Add current dog position marker
      map.addSource(sourceId, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {
            dogName: tracker.dogName,
            breed: tracker.breed || '',
            trackerType: tracker.trackerType,
            batteryLevel: tracker.batteryLevel,
            activity: latestPosition.activity || 'unknown',
            speed: latestPosition.speed || 0,
            temperature: latestPosition.temperature,
            lastUpdate: latestPosition.timestamp,
            barkCounter: tracker.barkCounter,
            signalStrength: tracker.signalStrength || 0
          },
          geometry: {
            type: 'Point',
            coordinates: [latestPosition.longitude, latestPosition.latitude]
          }
        }
      });

      // Dog marker style based on activity and battery
      const getBatteryColor = (level: number) => {
        if (level > 50) return '#22c55e'; // Green
        if (level > 20) return '#f59e0b'; // Yellow
        return '#ef4444'; // Red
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
          'circle-radius': 12,
          'circle-color': getBatteryColor(tracker.batteryLevel),
          'circle-stroke-width': 3,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.9
        }
      });

      // Add dog label with name and status
      map.addLayer({
        id: `${layerId}-label`,
        type: 'symbol',
        source: sourceId,
        layout: {
          'text-field': [
            'format',
            ['get', 'dogName'], { 'font-scale': 1.0, 'text-color': '#1f2937' },
            '\n', {},
            getActivityIcon(latestPosition.activity || ''), { 'font-scale': 1.2 },
            ' ', {},
            ['concat', ['get', 'batteryLevel'], '%'], { 'font-scale': 0.8, 'text-color': '#6b7280' }
          ],
          'text-font': ['Helvetica Neue', 'Arial', 'sans-serif'],
          'text-offset': [0, 2.5],
          'text-anchor': 'top',
          'text-size': 12
        },
        paint: {
          'text-color': '#1f2937',
          'text-halo-color': '#ffffff',
          'text-halo-width': 2
        }
      });

      // Add click handler for dog marker details
      map.on('click', layerId, (e: any) => {
        const properties = e.features[0].properties;
        const coordinates = e.features[0].geometry.coordinates.slice();

        // Create popup with dog information
        const popup = new (mapboxgl as any).Popup()
          .setLngLat(coordinates)
          .setHTML(`
            <div class="p-3 min-w-[200px]">
              <div class="flex items-center gap-2 mb-2">
                <span class="text-lg">${getActivityIcon(properties.activity)}</span>
                <h3 class="font-bold text-lg">${properties.dogName}</h3>
              </div>
              
              <div class="space-y-1 text-sm">
                <div class="flex justify-between">
                  <span class="text-gray-600">Ras:</span>
                  <span>${properties.breed || 'Okänd'}</span>
                </div>
                
                <div class="flex justify-between">
                  <span class="text-gray-600">Tracker:</span>
                  <span>${properties.trackerType.replace('_', ' ').toUpperCase()}</span>
                </div>
                
                <div class="flex justify-between">
                  <span class="text-gray-600">Batteri:</span>
                  <span class="font-semibold" style="color: ${getBatteryColor(properties.batteryLevel)}">${properties.batteryLevel}%</span>
                </div>
                
                <div class="flex justify-between">
                  <span class="text-gray-600">Aktivitet:</span>
                  <span class="capitalize">${properties.activity || 'Okänd'}</span>
                </div>
                
                ${properties.speed > 0 ? `
                <div class="flex justify-between">
                  <span class="text-gray-600">Hastighet:</span>
                  <span>${Math.round(properties.speed)} km/h</span>
                </div>
                ` : ''}
                
                ${properties.temperature ? `
                <div class="flex justify-between">
                  <span class="text-gray-600">Temperatur:</span>
                  <span>${Math.round(properties.temperature)}°C</span>
                </div>
                ` : ''}
                
                <div class="flex justify-between">
                  <span class="text-gray-600">Skall idag:</span>
                  <span>${properties.barkCounter}</span>
                </div>
                
                <div class="flex justify-between">
                  <span class="text-gray-600">Signal:</span>
                  <span>${properties.signalStrength}%</span>
                </div>
                
                <div class="text-xs text-gray-500 mt-2">
                  Uppdaterad: ${new Date(properties.lastUpdate).toLocaleTimeString('sv-SE')}
                </div>
              </div>
              
              <div class="flex gap-2 mt-3">
                <button 
                  onclick="sendDogCommand(${tracker.id}, 'led_on')"
                  class="flex-1 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
                >
                  💡 LED
                </button>
                <button 
                  onclick="sendDogCommand(${tracker.id}, 'buzzer_on')"
                  class="flex-1 px-2 py-1 bg-orange-500 text-white text-xs rounded hover:bg-orange-600"
                >
                  🔊 Signal
                </button>
              </div>
            </div>
          `)
          .addTo(map);
      });

      // Change cursor to pointer when hovering over dog markers
      map.on('mouseenter', layerId, () => {
        map.getCanvas().style.cursor = 'pointer';
      });

      map.on('mouseleave', layerId, () => {
        map.getCanvas().style.cursor = '';
      });
    });

    // Add global dog command function to window for popup buttons
    (window as any).sendDogCommand = async (trackerId: number, command: string) => {
      try {
        const response = await fetch(`/api/dog-trackers/${trackerId}/command`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: command, duration: 10 })
        });
        
        if (response.ok) {
          console.log(`Command ${command} sent to tracker ${trackerId}`);
          // Close any open popups
          map.getPopups().forEach((popup: any) => popup.remove());
        }
      } catch (error) {
        console.error('Error sending dog command:', error);
      }
    };

  }, [mapRef, trackers, trackerPositions.data]);

  return null; // This component just adds layers to the map
}

// Dog tracker status indicator for mobile UI
export function DogTrackingStatus({ trackers }: { trackers: DogTracker[] }) {
  if (!trackers || trackers.length === 0) {
    return null;
  }

  const activeDogs = trackers.filter(t => t.isActive);
  const lowBatteryDogs = activeDogs.filter(t => t.batteryLevel < 20);
  const recentlyActive = activeDogs.filter(t => {
    if (!t.lastSeen) return false;
    const lastSeen = new Date(t.lastSeen);
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    return lastSeen > fiveMinutesAgo;
  });

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">🐕</span>
        <span className="font-semibold text-amber-800">Hundspårning</span>
      </div>
      
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className="text-center">
          <div className="font-bold text-green-600">{recentlyActive.length}</div>
          <div className="text-gray-600 text-xs">Aktiv</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-blue-600">{activeDogs.length}</div>
          <div className="text-gray-600 text-xs">Totalt</div>
        </div>
        <div className="text-center">
          <div className="font-bold text-red-600">{lowBatteryDogs.length}</div>
          <div className="text-gray-600 text-xs">Låg batt</div>
        </div>
      </div>
      
      {lowBatteryDogs.length > 0 && (
        <div className="mt-2 text-xs text-red-700">
          ⚠️ Låg batterinivå: {lowBatteryDogs.map(d => d.dogName).join(', ')}
        </div>
      )}
    </div>
  );
}